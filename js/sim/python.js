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

  /** Run the learner's code, then the lesson's tests in the same namespace. */
  async function run(code, tests) {
    const py = await load();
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

  HTC.sim.python = { load, run };
})(window.HTC);
