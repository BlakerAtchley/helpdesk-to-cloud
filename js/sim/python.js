// Real Python in the browser through Pyodide (loaded from the jsDelivr CDN on first use, about 10 MB).
(function (HTC) {
  "use strict";
  const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
  let loading = null;

  function load() {
    if (loading) return loading;
    loading = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = PYODIDE + "pyodide.js";
      s.onload = () => window.loadPyodide({ indexURL: PYODIDE }).then(resolve, reject);
      s.onerror = () => reject(new Error("Couldn't download Python. Check your internet connection and try again."));
      document.head.appendChild(s);
    }).catch((e) => {
      loading = null;
      throw e;
    });
    return loading;
  }

  /** Last line of a Python traceback, e.g. "AssertionError: hostname should be ..." */
  function lastLine(msg) {
    const lines = String(msg).trim().split("\n").filter(Boolean);
    return lines[lines.length - 1] || String(msg);
  }

  /** Put a lesson's starting files (e.g. auth.log, servers.csv) in Python's working folder. */
  function seed(py, files) {
    // start every run from a clean folder so files from an earlier lesson can't fake a pass
    const wipe = (d) => py.FS.readdir(d).forEach((n) => {
      if (n === "." || n === "..") return;
      const p = d + "/" + n, st = py.FS.stat(p);
      if (py.FS.isDir(st.mode)) { wipe(p); try { py.FS.rmdir(p); } catch (e) { /* keep */ } } else py.FS.unlink(p);
    });
    try { wipe("."); } catch (e) { /* first run */ }
    if (!files) return;
    Object.entries(files).forEach(([name, content]) => {
      const parts = name.split("/");
      let d = "";
      parts.slice(0, -1).forEach((x) => { d += (d ? "/" : "") + x; try { py.FS.mkdir(d); } catch (e) { /* exists */ } });
      py.FS.writeFile(name, content);
    });
  }
  /** List and read files in the working folder (for the lesson terminal's ls and cat). */
  function listFiles() {
    if (!loading) return null;
    return loading.then((py) => py.FS.readdir(".").filter((n) => n !== "." && n !== ".." && py.FS.isFile(py.FS.stat(n).mode)));
  }
  function readFile(name) {
    return loading.then((py) => { try { return py.FS.readFile(name, { encoding: "utf8" }); } catch (e) { return null; } });
  }

  /** Run the learner's code, then the lesson's tests in the same namespace. */
  async function run(code, tests, files) {
    const py = await load();
    seed(py, files);
    const out = [];
    py.setStdout({ batched: (t) => out.push(t) });
    py.setStderr({ batched: (t) => out.push(t) });
    const ns = py.globals.get("dict")();
    try {
      py.runPython(code, { globals: ns });
    } catch (e) {
      ns.destroy && ns.destroy();
      return { out: out.join("\n"), error: lastLine(e.message), passed: false };
    }
    if (!tests) return { out: out.join("\n"), passed: null };
    ns.set("__out__", out.join("\n"));
    ns.set("__src__", code);
    try {
      py.runPython(tests, { globals: ns });
      return { out: out.join("\n"), passed: true };
    } catch (e) {
      const ln = lastLine(e.message);
      return { out: out.join("\n"), passed: false, fail: ln.replace(/^AssertionError:\s*/, "") || "A check failed." };
    } finally {
      ns.destroy && ns.destroy();
    }
  }

  // Runs each top-level assert in the lesson's tests separately, so the learner sees
  // Test #1, Test #2... each passing or failing on its own (like a code-practice site).
  const HARNESS = [
    "import ast as __ast",
    "__results = []",
    "__n = 0",
    "for __node in __ast.parse(__tests__).body:",
    "    __mod = __ast.Module(body=[__node], type_ignores=[])",
    "    __is_test = isinstance(__node, __ast.Assert)",
    "    try:",
    "        exec(compile(__mod, '<test>', 'exec'), globals())",
    "        if __is_test:",
    "            __n += 1",
    "            __results.append([__n, True, ''])",
    "    except AssertionError as __e:",
    "        __n += 1",
    "        __results.append([__n, False, str(__e) or 'This check failed.'])",
    "    except Exception as __e:",
    "        __n += 1",
    "        __results.append([__n, False, type(__e).__name__ + ': ' + str(__e)])",
  ].join("\n");

  /** Run the learner's code, then each test. Returns { out, error, results: [{n, ok, msg}] }. */
  async function runTests(code, tests, files) {
    const py = await load();
    seed(py, files);
    const out = [];
    py.setStdout({ batched: (t) => out.push(t) });
    py.setStderr({ batched: (t) => out.push(t) });
    const ns = py.globals.get("dict")();
    try {
      try {
        py.runPython(code, { globals: ns });
      } catch (e) {
        return { out: out.join("\n"), error: lastLine(e.message), results: [] };
      }
      ns.set("__out__", out.join("\n"));
      ns.set("__src__", code);
      ns.set("__tests__", tests);
      py.runPython(HARNESS, { globals: ns });
      const res = ns.get("__results").toJs().map(([n, ok, msg]) => ({ n, ok, msg }));
      return { out: out.join("\n"), results: res };
    } finally {
      ns.destroy && ns.destroy();
    }
  }

  // Interactive Python (>>> prompt). One namespace that lasts until reset.
  let replNs = null;
  async function repl(line) {
    const py = await load();
    if (!replNs) replNs = py.globals.get("dict")();
    const out = [];
    py.setStdout({ batched: (t) => out.push(t) });
    py.setStderr({ batched: (t) => out.push(t) });
    replNs.set("__src__", line);
    try {
      // compile in "single" mode so a bare expression prints its value, like the real REPL
      py.runPython("exec(compile(__src__, '<stdin>', 'single'))", { globals: replNs });
      return { out: out.join("\n") };
    } catch (e) {
      return { out: out.join("\n"), error: lastLine(e.message) };
    }
  }
  function resetRepl() {
    if (replNs && replNs.destroy) replNs.destroy();
    replNs = null;
  }

  HTC.sim.python = { load, run, runTests, repl, resetRepl, listFiles, readFile, ready: () => !!loading };
})(window.HTC);
