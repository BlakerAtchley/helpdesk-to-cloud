// A small simulated Bash shell with an in-memory filesystem.
(function (HTC) {
  "use strict";

  const dir = (children) => ({ type: "dir", children: children || {} });
  const file = (content) => ({ type: "file", content: content || "" });

  const AUTH_LOG = [
    "Nov 28 06:12:04 web01 sshd[2211]: Accepted publickey for student from 10.40.12.8 port 51122",
    "Nov 28 06:40:17 web01 sshd[2290]: Failed password for root from 203.0.113.45 port 40122",
    "Nov 28 06:40:19 web01 sshd[2290]: Failed password for root from 203.0.113.45 port 40122",
    "Nov 28 06:40:22 web01 sshd[2291]: Failed password for invalid user admin from 203.0.113.45 port 40131",
    "Nov 28 06:40:25 web01 sshd[2291]: Failed password for root from 203.0.113.45 port 40131",
    "Nov 28 07:02:51 web01 sudo: student : TTY=pts/0 ; PWD=/home/student ; USER=root ; COMMAND=/usr/bin/apt update",
    "Nov 28 07:15:09 web01 sshd[2402]: Failed password for root from 198.51.100.7 port 55300",
    "Nov 28 07:15:12 web01 sshd[2402]: Disconnecting authenticating user root 198.51.100.7: Too many authentication failures",
  ].join("\n") + "\n";

  function freshFs() {
    return dir({
      home: dir({
        student: dir({
          documents: dir({ "notes.txt": file("Welcome to the lab!\nYour first task: learn pwd, ls, cd and cat.\n"), "todo.txt": file("- study A+ Core 2\n- finish Linux lesson 1\n") }),
          downloads: dir({}),
          ".bashrc": file("# shell settings\n"),
        }),
      }),
      etc: dir({ hostname: file("web01\n"), hosts: file("127.0.0.1 localhost\n10.0.0.10 dc01\n") }),
      var: dir({ log: dir({ "auth.log": file(AUTH_LOG), syslog: file("Nov 28 06:00:01 web01 CRON[1001]: (root) CMD (run-parts /etc/cron.hourly)\n") }) }),
      tmp: dir({}),
    });
  }

  function create() {
    return { fs: freshFs(), cwd: "/home/student", user: "student", host: "web01", lastRead: null, history: [] };
  }

  function norm(s, p) {
    if (!p || p === "~") return "/home/student";
    if (p.startsWith("~/")) p = "/home/student/" + p.slice(2);
    const parts = (p.startsWith("/") ? p : s.cwd + "/" + p).split("/");
    const out = [];
    for (const part of parts) {
      if (!part || part === ".") continue;
      if (part === "..") out.pop();
      else out.push(part);
    }
    return "/" + out.join("/");
  }
  function stat(s, path) {
    const parts = path.split("/").filter(Boolean);
    let node = s.fs;
    for (const p of parts) {
      if (!node || node.type !== "dir" || !node.children[p]) return null;
      node = node.children[p];
    }
    return node;
  }
  function parentOf(s, path) {
    const i = path.lastIndexOf("/");
    return { parent: stat(s, path.slice(0, i) || "/"), name: path.slice(i + 1) };
  }
  /** Split a command line into words, honoring quotes. */
  function words(line) {
    const out = [];
    const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
    let m;
    while ((m = re.exec(line))) out.push(m[1] != null ? m[1] : m[2] != null ? m[2] : m[3]);
    return out;
  }

  const HELP = "Commands: pwd ls cd cat mkdir touch rm cp mv echo head tail grep wc whoami hostname history clear help";

  function run(s, line) {
    const raw = line.trim();
    if (!raw) return "";
    s.history.push(raw);
    // redirection: echo text > file / >> file
    let redirect = null;
    const m = raw.match(/^(.*?)\s*(>>?)\s*(\S+)$/);
    let cmdline = raw;
    if (m && /^echo\b/.test(m[1])) {
      cmdline = m[1];
      redirect = { mode: m[2], path: norm(s, m[3]) };
    }
    const [cmd, ...args] = words(cmdline);
    const flags = args.filter((a) => a.startsWith("-"));
    const operands = args.filter((a) => !a.startsWith("-"));
    const err = (msg) => ({ err: msg });

    switch (cmd) {
      case "help": return HELP;
      case "pwd": return s.cwd;
      case "whoami": return s.user;
      case "hostname": return s.host;
      case "clear": return { clear: true };
      case "history": return s.history.map((h, i) => String(i + 1).padStart(4) + "  " + h).join("\n");
      case "ls": {
        const p = norm(s, operands[0] || ".");
        const n = stat(s, p);
        if (!n) return err("ls: cannot access '" + (operands[0] || p) + "': No such file or directory");
        if (n.type === "file") return operands[0];
        const all = flags.some((f) => f.includes("a"));
        const long = flags.some((f) => f.includes("l"));
        const names = Object.keys(n.children).filter((k) => all || !k.startsWith(".")).sort();
        if (long) return names.map((k) => { const c = n.children[k]; return (c.type === "dir" ? "drwxr-xr-x" : "-rw-r--r--") + "  student student  " + String(c.type === "dir" ? 4096 : c.content.length).padStart(5) + "  " + k + (c.type === "dir" ? "/" : ""); }).join("\n");
        return names.map((k) => k + (n.children[k].type === "dir" ? "/" : "")).join("  ");
      }
      case "cd": {
        const p = norm(s, operands[0] || "~");
        const n = stat(s, p);
        if (!n) return err("cd: " + operands[0] + ": No such file or directory");
        if (n.type !== "dir") return err("cd: " + operands[0] + ": Not a directory");
        s.cwd = p;
        return "";
      }
      case "cat": {
        if (!operands.length) return err("cat: missing file operand");
        const out = [];
        for (const o of operands) {
          const p = norm(s, o);
          const n = stat(s, p);
          if (!n) return err("cat: " + o + ": No such file or directory");
          if (n.type === "dir") return err("cat: " + o + ": Is a directory");
          s.lastRead = p;
          out.push(n.content.replace(/\n$/, ""));
        }
        return out.join("\n");
      }
      case "head":
      case "tail": {
        let n = 10;
        const ni = args.indexOf("-n");
        let ops = operands;
        if (ni >= 0) { n = parseInt(args[ni + 1], 10) || 10; ops = operands.filter((o) => o !== args[ni + 1]); }
        if (!ops.length) return err(cmd + ": missing file operand");
        const p = norm(s, ops[0]);
        const f = stat(s, p);
        if (!f || f.type !== "file") return err(cmd + ": cannot open '" + ops[0] + "' for reading: No such file or directory");
        s.lastRead = p;
        const lines = f.content.replace(/\n$/, "").split("\n");
        return (cmd === "head" ? lines.slice(0, n) : lines.slice(-n)).join("\n");
      }
      case "grep": {
        if (operands.length < 2) return err("usage: grep [-i] [-c] PATTERN FILE");
        const pat = operands[0];
        const p = norm(s, operands[1]);
        const f = stat(s, p);
        if (!f || f.type !== "file") return err("grep: " + operands[1] + ": No such file or directory");
        const ci = flags.some((x) => x.includes("i"));
        const count = flags.some((x) => x.includes("c"));
        const hits = f.content.replace(/\n$/, "").split("\n").filter((l) => (ci ? l.toLowerCase().includes(pat.toLowerCase()) : l.includes(pat)));
        return count ? String(hits.length) : hits.join("\n");
      }
      case "wc": {
        const p = norm(s, operands[0] || "");
        const f = stat(s, p);
        if (!f || f.type !== "file") return err("wc: " + (operands[0] || "") + ": No such file or directory");
        const lines = f.content ? f.content.split("\n").length - (f.content.endsWith("\n") ? 1 : 0) : 0;
        return flags.some((x) => x.includes("l")) ? lines + " " + operands[0] : lines + " " + f.content.split(/\s+/).filter(Boolean).length + " " + f.content.length + " " + operands[0];
      }
      case "mkdir": {
        if (!operands.length) return err("mkdir: missing operand");
        for (const o of operands) {
          const p = norm(s, o);
          if (stat(s, p)) return err("mkdir: cannot create directory '" + o + "': File exists");
          const { parent, name } = parentOf(s, p);
          if (!parent || parent.type !== "dir") return err("mkdir: cannot create directory '" + o + "': No such file or directory");
          parent.children[name] = dir();
        }
        return "";
      }
      case "touch": {
        if (!operands.length) return err("touch: missing file operand");
        for (const o of operands) {
          const p = norm(s, o);
          if (stat(s, p)) continue;
          const { parent, name } = parentOf(s, p);
          if (!parent || parent.type !== "dir") return err("touch: cannot touch '" + o + "': No such file or directory");
          parent.children[name] = file("");
        }
        return "";
      }
      case "rm": {
        if (!operands.length) return err("rm: missing operand");
        const recursive = flags.some((x) => /r/i.test(x));
        for (const o of operands) {
          const p = norm(s, o);
          const n = stat(s, p);
          if (!n) return err("rm: cannot remove '" + o + "': No such file or directory");
          if (n.type === "dir" && !recursive) return err("rm: cannot remove '" + o + "': Is a directory");
          const { parent, name } = parentOf(s, p);
          delete parent.children[name];
        }
        return "";
      }
      case "cp":
      case "mv": {
        if (operands.length < 2) return err(cmd + ": missing destination file operand");
        const src = norm(s, operands[0]);
        let dst = norm(s, operands[1]);
        const n = stat(s, src);
        if (!n) return err(cmd + ": cannot stat '" + operands[0] + "': No such file or directory");
        const d = stat(s, dst);
        if (d && d.type === "dir") dst = dst + "/" + src.split("/").pop();
        const { parent, name } = parentOf(s, dst);
        if (!parent || parent.type !== "dir") return err(cmd + ": cannot create '" + operands[1] + "': No such file or directory");
        parent.children[name] = JSON.parse(JSON.stringify(n));
        if (cmd === "mv") { const sp = parentOf(s, src); delete sp.parent.children[sp.name]; }
        return "";
      }
      case "echo": {
        const text = operands.join(" ");
        if (redirect) {
          const { parent, name } = parentOf(s, redirect.path);
          if (!parent || parent.type !== "dir") return err("bash: " + redirect.path + ": No such file or directory");
          const existing = parent.children[name];
          if (existing && existing.type === "dir") return err("bash: " + redirect.path + ": Is a directory");
          const prev = redirect.mode === ">>" && existing ? existing.content : "";
          parent.children[name] = file(prev + text + "\n");
          return "";
        }
        return text;
      }
      case "sudo": return err("student is not in the sudoers file. This incident will be reported.");
      default: return err(cmd + ": command not found (type help)");
    }
  }

  const prompt = (s) => s.user + "@" + s.host + ":" + (s.cwd.startsWith("/home/student") ? "~" + s.cwd.slice(13) : s.cwd) + "$";

  HTC.sim.linux = { create, run, stat, prompt };
})(window.HTC);
