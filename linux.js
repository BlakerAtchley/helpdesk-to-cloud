// A simulated Bash shell with an in-memory filesystem. Supports pipes (|),
// output redirection (> and >>), file permissions and Tab completion.
// Lessons check the shell's state: s.cwd, s.lastRead, files via stat(), and s.last (last command).
(function (HTC) {
  "use strict";

  const dir = (children, mode) => ({ type: "dir", mode: mode || "rwxr-xr-x", children: children || {} });
  const file = (content, mode) => ({ type: "file", mode: mode || "rw-r--r--", content: content || "" });
  const C = { dir: "\x1b[1;34m", exe: "\x1b[1;32m", off: "\x1b[0m" };

  const AUTH_LOG = [
    "Nov 28 06:12:04 web01 sshd[2211]: Accepted publickey for student from 10.40.12.8 port 51122",
    "Nov 28 06:40:17 web01 sshd[2290]: Failed password for root from 203.0.113.45 port 40122",
    "Nov 28 06:40:19 web01 sshd[2290]: Failed password for root from 203.0.113.45 port 40122",
    "Nov 28 06:40:22 web01 sshd[2291]: Failed password for admin from 203.0.113.45 port 40131",
    "Nov 28 06:40:25 web01 sshd[2291]: Failed password for root from 203.0.113.45 port 40131",
    "Nov 28 07:02:51 web01 sudo: student : TTY=pts/0 ; PWD=/home/student ; USER=root ; COMMAND=/usr/bin/apt update",
    "Nov 28 07:15:09 web01 sshd[2402]: Failed password for root from 198.51.100.7 port 55300",
    "Nov 28 07:15:12 web01 sshd[2402]: Failed password for root from 198.51.100.7 port 55300",
    "Nov 28 08:01:44 web01 sshd[2510]: Accepted password for jlee from 10.40.12.31 port 50210",
    "Nov 28 08:30:02 web01 sshd[2588]: Failed password for jlee from 10.40.12.31 port 50388",
  ].join("\n") + "\n";

  function freshFs() {
    return dir({
      home: dir({
        student: dir({
          documents: dir({
            "notes.txt": file("Welcome to the lab!\nThis is a text file. You just read it with cat.\n"),
            "todo.txt": file("- study A+ Core 2\n- finish the Linux course\n- build a home lab\n"),
          }),
          downloads: dir({}),
          ".bashrc": file("# shell settings\nalias ll='ls -l'\n"),
        }),
      }),
      srv: dir({
        handoff: dir({
          "README.txt": file("Hi new admin,\nThe server inventory is in inventory.txt.\nThe on-call phone list is in contacts.txt.\nRead both before your shift. If anything looks like an attack, call security right away.\n- Sam (night shift)\n"),
          "inventory.txt": file("web01  Ubuntu 24.04  web server\ndb01   Ubuntu 24.04  database\nfs01   Ubuntu 22.04  file server\nbk01   Ubuntu 22.04  backups\n"),
          "contacts.txt": file("Network on-call  ext 4410\nServer on-call   ext 4420\nSecurity on-call ext 4430\n"),
        }),
      }),
      etc: dir({ hostname: file("web01\n"), hosts: file("127.0.0.1 localhost\n10.0.0.10 dc01\n"), "os-release": file('NAME="Ubuntu"\nVERSION="24.04 LTS (Noble Numbat)"\n') }),
      var: dir({ log: dir({ "auth.log": file(AUTH_LOG, "rw-r-----"), syslog: file("Nov 28 06:00:01 web01 CRON[1001]: (root) CMD (run-parts /etc/cron.hourly)\nNov 28 06:30:00 web01 systemd[1]: Started Daily apt download activities.\n") }) }),
      usr: dir({ bin: dir({}) }),
      tmp: dir({}, "rwxrwxrwt"),
    });
  }

  function create() {
    return { fs: freshFs(), cwd: "/home/student", user: "student", host: "web01", lastRead: null, history: [], last: null };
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
  /** Split a command into words, keeping quoted text together. */
  function words(line) {
    const out = [];
    const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
    let m;
    while ((m = re.exec(line))) out.push(m[1] != null ? m[1] : m[2] != null ? m[2] : m[3]);
    return out;
  }
  /** Split on | outside quotes. */
  function splitPipes(line) {
    const out = [];
    let cur = "", q = null;
    for (const ch of line) {
      if (q) { if (ch === q) q = null; cur += ch; continue; }
      if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
      if (ch === "|") { out.push(cur); cur = ""; continue; }
      cur += ch;
    }
    out.push(cur);
    return out.map((x) => x.trim());
  }
  const toLines = (t) => (t === "" ? [] : String(t).replace(/\n$/, "").split("\n"));
  const plain = (t) => HTC.stripAnsi(t);

  const MAN = {
    pwd: "pwd - print the name of the folder you are in",
    ls: "ls [-l] [-a] [folder] - list folder contents. -l long listing, -a include hidden files",
    cd: "cd [folder] - change folder. cd .. goes up, cd ~ goes home, cd / goes to the top",
    cat: "cat FILE - print a file",
    head: "head [-n N] FILE - first N lines (default 10)",
    tail: "tail [-n N] FILE - last N lines (default 10)",
    grep: "grep [-i] [-c] [-v] WORD [FILE] - lines containing WORD. -i ignore case, -c count, -v lines NOT containing",
    wc: "wc [-l] [FILE] - count lines, words and characters",
    sort: "sort [-n] [-r] [FILE] - sort lines. -n numbers, -r reverse",
    uniq: "uniq [-c] - remove repeated lines next to each other. -c count them (sort first!)",
    awk: "awk '{print $N}' [FILE] - print field number N of each line ($NF = last field)",
    mkdir: "mkdir FOLDER - make a folder",
    touch: "touch FILE - make an empty file",
    rm: "rm [-r] PATH - delete (permanent!). -r for folders",
    cp: "cp SOURCE DEST - copy",
    mv: "mv SOURCE DEST - move or rename",
    echo: "echo TEXT - print text. echo TEXT > FILE writes it to a file, >> adds to the end",
    chmod: "chmod MODE FILE - change permissions, e.g. chmod 600 report.txt",
    whoami: "whoami - your username",
    hostname: "hostname - this computer's name",
    date: "date - current date and time",
    history: "history - commands you've typed",
    clear: "clear - clear the screen (or press Ctrl+L)",
  };
  const COMMANDS = Object.keys(MAN).concat(["help", "man", "sudo", "uname"]);

  const octal = (m) => { const v = (x) => (x[0] === "r" ? 4 : 0) + (x[1] === "w" ? 2 : 0) + (x[2] === "x" ? 1 : 0); return "" + v(m.slice(0, 3)) + v(m.slice(3, 6)) + v(m.slice(6, 9)); };
  const fromOctal = (d) => d.split("").map((n) => { n = Number(n); return (n & 4 ? "r" : "-") + (n & 2 ? "w" : "-") + (n & 1 ? "x" : "-"); }).join("");

  /** Run one command (no pipes). stdin is text from the previous command, or null. */
  function exec(s, argv, stdin) {
    const [cmd, ...args] = argv;
    const flags = args.filter((a) => /^-\w/.test(a));
    const ops = args.filter((a) => !/^-\w/.test(a));
    const has = (ch) => flags.some((f) => f.includes(ch));
    const err = (msg) => ({ err: msg });
    const readFile = (name) => {
      const p = norm(s, name);
      const n = stat(s, p);
      if (!n) return err(cmd + ": " + name + ": No such file or directory");
      if (n.type === "dir") return err(cmd + ": " + name + ": Is a directory");
      s.lastRead = p;
      return { text: n.content };
    };
    /** Input text: from a file operand or from the pipe. */
    const input = (name) => {
      if (name) return readFile(name);
      if (stdin != null) return { text: stdin };
      return err(cmd + ": missing file operand");
    };

    switch (cmd) {
      case "help": return "These commands work here:\n" + COMMANDS.filter((c) => c !== "help" && c !== "sudo").join("  ") + "\nType  man COMMAND  to learn about one, e.g. man grep";
      case "man": return ops[0] ? (MAN[ops[0]] || "No manual entry for " + ops[0]) : "What manual page do you want? Try: man ls";
      case "pwd": return s.cwd;
      case "whoami": return s.user;
      case "hostname": return s.host;
      case "uname": return has("a") ? "Linux web01 6.8.0-45-generic x86_64 GNU/Linux" : "Linux";
      case "date": return new Date().toString().replace(/\s\(.+\)$/, "");
      case "clear": return { clear: true };
      case "history": return s.history.map((h, i) => String(i + 1).padStart(5) + "  " + h).join("\n");
      case "ls": {
        const target = ops[0] || ".";
        const p = norm(s, target);
        const n = stat(s, p);
        if (!n) return err("ls: cannot access '" + target + "': No such file or directory");
        if (n.type === "file") return target;
        const names = Object.keys(n.children).filter((k) => has("a") || !k.startsWith(".")).sort();
        const color = (k, c) => (c.type === "dir" ? C.dir + k + C.off : c.mode.includes("x") ? C.exe + k + C.off : k);
        if (has("l")) {
          return "total " + names.length * 4 + "\n" + names.map((k) => {
            const c = n.children[k];
            const size = c.type === "dir" ? 4096 : c.content.length;
            const owner = p.startsWith("/home/student") ? "student student" : "root    root   ";
            return (c.type === "dir" ? "d" : "-") + c.mode + " 1 " + owner + " " + String(size).padStart(5) + " Nov 28 09:14 " + color(k, c);
          }).join("\n");
        }
        return names.map((k) => color(k, n.children[k])).join("  ");
      }
      case "cd": {
        const p = norm(s, ops[0] || "~");
        const n = stat(s, p);
        if (!n) return err("bash: cd: " + ops[0] + ": No such file or directory");
        if (n.type !== "dir") return err("bash: cd: " + ops[0] + ": Not a directory");
        s.cwd = p;
        return "";
      }
      case "cat": {
        if (!ops.length) return stdin != null ? stdin.replace(/\n$/, "") : err("cat: missing file operand");
        const out = [];
        for (const o of ops) { const r = readFile(o); if (r.err) return r; out.push(r.text.replace(/\n$/, "")); }
        return out.join("\n");
      }
      case "head":
      case "tail": {
        let n = 10;
        let files = ops;
        const ni = args.indexOf("-n");
        if (ni >= 0) { n = parseInt(args[ni + 1], 10) || 10; files = ops.filter((o) => o !== args[ni + 1]); }
        const r = input(files[0]);
        if (r.err) return r;
        const lines = toLines(r.text);
        return (cmd === "head" ? lines.slice(0, n) : lines.slice(-n)).join("\n");
      }
      case "grep": {
        if (!ops.length) return err("Usage: grep [-i] [-c] [-v] WORD [FILE]");
        const pat = ops[0];
        const r = input(ops[1]);
        if (r.err) return r;
        const ci = has("i");
        const want = (l) => (ci ? l.toLowerCase().includes(pat.toLowerCase()) : l.includes(pat));
        const hits = toLines(r.text).filter((l) => (has("v") ? !want(l) : want(l)));
        return has("c") ? String(hits.length) : hits.join("\n");
      }
      case "wc": {
        const r = input(ops[0]);
        if (r.err) return r;
        const lines = toLines(r.text).length;
        const tail = ops[0] ? " " + ops[0] : "";
        if (has("l")) return lines + tail;
        return String(lines).padStart(3) + " " + String(r.text.split(/\s+/).filter(Boolean).length).padStart(4) + " " + String(r.text.length).padStart(5) + tail;
      }
      case "sort": {
        const r = input(ops[0]);
        if (r.err) return r;
        const lines = toLines(r.text);
        lines.sort(has("n") ? (a, b) => parseFloat(a) - parseFloat(b) : undefined);
        if (has("r")) lines.reverse();
        return lines.join("\n");
      }
      case "uniq": {
        const r = input(ops[0]);
        if (r.err) return r;
        const out = [];
        toLines(r.text).forEach((l) => {
          const last = out[out.length - 1];
          if (last && last.l === l) last.n++;
          else out.push({ l, n: 1 });
        });
        return out.map((x) => (has("c") ? String(x.n).padStart(7) + " " + x.l : x.l)).join("\n");
      }
      case "awk": {
        const prog = args[0] || "";
        const m = prog.match(/^\{\s*print\s+\$(\d+|NF)\s*\}$/);
        if (!m) return err("awk: this lab supports  awk '{print $N}'  (N = field number, or $NF for the last field)");
        const r = input(args[1]);
        if (r.err) return r;
        return toLines(r.text).map((l) => { const f = l.trim().split(/\s+/); return m[1] === "NF" ? f[f.length - 1] : f[Number(m[1]) - 1] || ""; }).join("\n");
      }
      case "mkdir": {
        if (!ops.length) return err("mkdir: missing operand");
        for (const o of ops) {
          const p = norm(s, o);
          if (stat(s, p)) return err("mkdir: cannot create directory '" + o + "': File exists");
          const { parent, name } = parentOf(s, p);
          if (!parent || parent.type !== "dir") return err("mkdir: cannot create directory '" + o + "': No such file or directory");
          parent.children[name] = dir();
        }
        return "";
      }
      case "touch": {
        if (!ops.length) return err("touch: missing file operand");
        for (const o of ops) {
          const p = norm(s, o);
          if (stat(s, p)) continue;
          const { parent, name } = parentOf(s, p);
          if (!parent || parent.type !== "dir") return err("touch: cannot touch '" + o + "': No such file or directory");
          parent.children[name] = file("");
        }
        return "";
      }
      case "rm": {
        if (!ops.length) return err("rm: missing operand");
        for (const o of ops) {
          const p = norm(s, o);
          const n = stat(s, p);
          if (!n) return err("rm: cannot remove '" + o + "': No such file or directory");
          if (n.type === "dir" && !has("r")) return err("rm: cannot remove '" + o + "': Is a directory");
          if (!p.startsWith("/home/student") && !p.startsWith("/tmp")) return err("rm: cannot remove '" + o + "': Permission denied");
          const { parent, name } = parentOf(s, p);
          delete parent.children[name];
        }
        return "";
      }
      case "cp":
      case "mv": {
        if (ops.length < 2) return err(cmd + ": missing destination file operand after '" + (ops[0] || "") + "'");
        const src = norm(s, ops[0]);
        let dst = norm(s, ops[1]);
        const n = stat(s, src);
        if (!n) return err(cmd + ": cannot stat '" + ops[0] + "': No such file or directory");
        if (n.type === "dir" && cmd === "cp" && !has("r")) return err("cp: -r not specified; omitting directory '" + ops[0] + "'");
        const d = stat(s, dst);
        if (d && d.type === "dir") dst = dst + "/" + src.split("/").pop();
        if (!dst.startsWith("/home/student") && !dst.startsWith("/tmp")) return err(cmd + ": cannot create '" + ops[1] + "': Permission denied");
        const { parent, name } = parentOf(s, dst);
        if (!parent || parent.type !== "dir") return err(cmd + ": cannot create '" + ops[1] + "': No such file or directory");
        parent.children[name] = JSON.parse(JSON.stringify(n));
        if (cmd === "mv") {
          if (!src.startsWith("/home/student") && !src.startsWith("/tmp")) return err("mv: cannot move '" + ops[0] + "': Permission denied");
          const sp = parentOf(s, src); delete sp.parent.children[sp.name];
        }
        return "";
      }
      case "echo": return args.join(" ").replace(/\$USER/g, s.user).replace(/\$HOME/g, "/home/student");
      case "chmod": {
        if (ops.length < 2) return err("chmod: missing operand");
        const n = stat(s, norm(s, ops[1]));
        if (!n) return err("chmod: cannot access '" + ops[1] + "': No such file or directory");
        if (/^[0-7]{3}$/.test(ops[0])) { n.mode = fromOctal(ops[0]); return ""; }
        const m = ops[0].match(/^([ugoa]*)([+-])([rwx]+)$/);
        if (!m) return err("chmod: invalid mode: '" + ops[0] + "'");
        const who = m[1] && m[1] !== "a" ? m[1] : "ugo";
        const arr = n.mode.split("");
        "ugo".split("").forEach((w, wi) => {
          if (!who.includes(w)) return;
          m[3].split("").forEach((p) => { const idx = wi * 3 + "rwx".indexOf(p); arr[idx] = m[2] === "+" ? p : "-"; });
        });
        n.mode = arr.join("");
        return "";
      }
      case "sudo": return err("[sudo] password for student: \nstudent is not in the sudoers file. This incident will be reported.");
      case undefined: return "";
      default: return err(cmd + ": command not found");
    }
  }

  /** Run a full command line: pipes, then optional > or >> redirection. */
  function run(s, line) {
    const raw = line.trim();
    s.last = { cmd: raw };
    if (!raw) return "";
    s.history.push(raw);
    const segs = splitPipes(raw);
    let redirect = null;
    // find a > that sits outside quotes in the last segment
    const lastSeg = segs[segs.length - 1];
    let q = null, at = -1;
    for (let i = 0; i < lastSeg.length; i++) {
      const ch = lastSeg[i];
      if (q) { if (ch === q) q = null; continue; }
      if (ch === '"' || ch === "'") { q = ch; continue; }
      if (ch === ">") { at = i; break; }
    }
    if (at >= 0) {
      const append = lastSeg[at + 1] === ">";
      const target = lastSeg.slice(at + (append ? 2 : 1)).trim();
      if (!target) return { err: "bash: syntax error near unexpected token `newline'" };
      segs[segs.length - 1] = lastSeg.slice(0, at).trim();
      redirect = { mode: append ? ">>" : ">", path: norm(s, target), name: target };
    }
    let out = null;
    for (let i = 0; i < segs.length; i++) {
      const r = exec(s, words(segs[i]), i === 0 ? null : out == null ? "" : plain(out));
      if (r && r.err) return r;
      if (r && r.clear) return r;
      out = r;
    }
    s.last.out = plain(out || "");
    if (redirect) {
      const { parent, name } = parentOf(s, redirect.path);
      if (!parent || parent.type !== "dir") return { err: "bash: " + redirect.name + ": No such file or directory" };
      if (!redirect.path.startsWith("/home/student") && !redirect.path.startsWith("/tmp")) return { err: "bash: " + redirect.name + ": Permission denied" };
      const existing = parent.children[name];
      if (existing && existing.type === "dir") return { err: "bash: " + redirect.name + ": Is a directory" };
      const text = plain(out || "");
      const prev = redirect.mode === ">>" && existing ? existing.content : "";
      parent.children[name] = file(prev + (text ? text + "\n" : ""), existing ? existing.mode : undefined);
      return "";
    }
    return out;
  }

  /** Tab completion: command names for the first word, file names after that. */
  function complete(s, line) {
    const parts = line.split(/\s+/);
    const word = parts[parts.length - 1];
    if (parts.length === 1) return COMMANDS.filter((c) => c.startsWith(word));
    const slash = word.lastIndexOf("/");
    const base = slash >= 0 ? word.slice(0, slash + 1) : "";
    const frag = word.slice(slash + 1);
    const d = stat(s, norm(s, base || "."));
    if (!d || d.type !== "dir") return [];
    return Object.keys(d.children)
      .filter((k) => k.startsWith(frag) && (frag.startsWith(".") || !k.startsWith(".")))
      .map((k) => base + k + (d.children[k].type === "dir" ? "/" : ""));
  }

  const shortCwd = (s) => (s.cwd.startsWith("/home/student") ? "~" + s.cwd.slice(13) : s.cwd);
  const prompt = (s) => "\x1b[1;32m" + s.user + "@" + s.host + "\x1b[0m:\x1b[1;34m" + shortCwd(s) + "\x1b[0m$ ";
  const title = (s) => s.user + "@" + s.host + ": " + shortCwd(s);
  const banner = "Welcome to Ubuntu 24.04 LTS (GNU/Linux 6.8.0-45-generic x86_64)\n\n  This is a practice server. Nothing you do here can break anything.\n  Type \x1b[1mhelp\x1b[0m to see the commands, or \x1b[1mman ls\x1b[0m to read about one.\n\nLast login: Fri Nov 28 08:58:10 2026 from 10.40.12.8";

  HTC.sim.linux = { create, run, stat, prompt, title, complete, banner, octal };
})(window.HTC);
