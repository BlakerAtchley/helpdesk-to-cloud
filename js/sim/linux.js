// A simulated Ubuntu server (web01) for the Linux course. It's an in-memory model, not a real
// shell, but it behaves like one for everything the course teaches:
//   files and folders, pipes (|) and redirection (> >>), permissions and ownership,
//   users, groups and sudo, processes and services (systemctl, journalctl),
//   packages (apt), networking (ip, ping, dig, ss, curl) and the ufw firewall,
//   shell scripts (nano, bash, variables, if, for), find, df/du, tar and cron.
// Lessons check the state: s.cwd, s.lastRead, files via stat(), s.last ({ cmd, out, status }),
// s.users, s.services, s.pkgs, s.fw, s.crontab, s.procs.
(function (HTC) {
  "use strict";

  const dir = (children, mode, owner, group) => ({ type: "dir", mode: mode || "rwxr-xr-x", owner, group, children: children || {} });
  const file = (content, mode, owner, group) => ({ type: "file", mode: mode || "rw-r--r--", owner, group, content: content || "" });
  const C = { dir: "\x1b[1;34m", exe: "\x1b[1;32m", red: "\x1b[1;31m", off: "\x1b[0m" };
  const HOME = "/home/student";
  const MAC_HOME = "/Users/student";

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

  /** Fill in owner and group for nodes that don't set them: home folders belong to student. */
  function ownTree(node, path) {
    if (!node.owner) node.owner = path.startsWith(HOME) || path.startsWith(MAC_HOME) ? "student" : "root";
    if (!node.group) node.group = path.startsWith(HOME) ? "student" : path.startsWith(MAC_HOME) ? "staff" : node.owner === "root" ? (path.startsWith("/Applications") || path.startsWith("/opt") ? "admin" : "wheel") : node.owner;
    if (node.type === "dir") Object.entries(node.children).forEach(([k, c]) => ownTree(c, (path === "/" ? "" : path) + "/" + k));
  }
  function freshFs() {
    const fs = dir({
      home: dir({
        student: dir({
          documents: dir({
            "notes.txt": file("Welcome to the lab!\nThis is a text file. You just read it with cat.\n"),
            "todo.txt": file("- study A+ Core 2\n- finish the Linux course\n- build a home lab\n"),
          }),
          downloads: dir({}),
          ".bashrc": file("# shell settings\nalias ll='ls -l'\n"),
        }, "rwxr-x---"),
      }),
      root: dir({}, "rwx------"),
      srv: dir({
        handoff: dir({
          "README.txt": file("Hi new admin,\nThe server inventory is in inventory.txt.\nThe on-call phone list is in contacts.txt.\nRead both before your shift. If anything looks like an attack, call security right away.\n- Sam (night shift)\n"),
          "inventory.txt": file("web01  Ubuntu 24.04  web server\ndb01   Ubuntu 24.04  database\nfs01   Ubuntu 22.04  file server\nbk01   Ubuntu 22.04  backups\n"),
          "contacts.txt": file("Network on-call  ext 4410\nServer on-call   ext 4420\nSecurity on-call ext 4430\n"),
        }),
      }),
      etc: dir({
        hostname: file("web01\n"), hosts: file("127.0.0.1 localhost\n127.0.1.1 web01\n10.0.0.10 dc01\n10.40.12.21 db01\n"),
        "os-release": file('NAME="Ubuntu"\nVERSION="24.04 LTS (Noble Numbat)"\n'), "resolv.conf": file("nameserver 10.0.0.10\nsearch corp.local\n"),
        passwd: file(""), group: file(""), shadow: file("", "rw-r-----", "root", "shadow"),
        nginx: dir({}),
      }),
      var: dir({
        log: dir({ "auth.log": file(AUTH_LOG, "rw-r-----", "root", "adm"), syslog: file("Nov 28 06:00:01 web01 CRON[1001]: (root) CMD (run-parts /etc/cron.hourly)\nNov 28 06:30:00 web01 systemd[1]: Started Daily apt download activities.\n", "rw-r-----", "root", "adm"), nginx: dir({}) }),
        www: dir({ html: dir({}) }),
        backups: dir({}),
      }),
      usr: dir({ bin: dir({}) }),
      tmp: dir({}, "rwxrwxrwt"),
    });
    ownTree(fs, "/");
    return fs;
  }

  const CATALOG = {
    nginx: { ver: "1.24.0-2ubuntu7", desc: "small, powerful, scalable web/proxy server", service: "nginx", port: 80, size: "1,520 kB" },
    htop: { ver: "3.3.0-4build1", desc: "interactive processes viewer", size: "434 kB" },
    tree: { ver: "2.1.1-2ubuntu3", desc: "displays an indented directory tree", size: "131 kB" },
    git: { ver: "1:2.43.0-1ubuntu7", desc: "fast, scalable, distributed revision control system", size: "4,060 kB" },
    curl: { ver: "8.5.0-2ubuntu10", desc: "command line tool for transferring data with URL syntax", size: "227 kB" },
    ufw: { ver: "0.36.2-6", desc: "program for managing a Netfilter firewall", size: "169 kB" },
    "openssh-server": { ver: "1:9.6p1-3ubuntu13", desc: "secure shell (SSH) server", service: "ssh", port: 22, size: "510 kB" },
    telnet: { ver: "0.17+2.5-3ubuntu4", desc: "basic telnet client (unencrypted!)", size: "71 kB" },
    vsftpd: { ver: "3.0.5-0ubuntu3", desc: "lightweight, efficient FTP server", service: "vsftpd", port: 21, size: "123 kB" },
    fail2ban: { ver: "1.0.2-3", desc: "ban hosts that cause multiple authentication errors", service: "fail2ban", size: "394 kB" },
    "python3": { ver: "3.12.3-0ubuntu1", desc: "interactive high-level object-oriented language", size: "23 kB" },
  };
  const SVC_DESC = { ssh: "OpenBSD Secure Shell server", cron: "Regular background program processing daemon", rsyslog: "System Logging Service", nginx: "A high performance web server and a reverse proxy server", vsftpd: "vsftpd FTP server", fail2ban: "Fail2Ban Service" };
  const DNS = { "google.com": "142.250.190.78", "www.google.com": "142.250.190.78", "ubuntu.com": "185.125.190.20", "dc01.corp.local": "10.0.0.10", "intranet.corp.local": "10.0.8.40", "db01.corp.local": "10.40.12.21", "github.com": "140.82.112.4", "microsoft.com": "20.70.246.20" };
  const MY_IP = "10.40.12.20";

  function create(opts) {
    opts = opts || {};
    if (opts.profile === "mac" && HTC.sim.macos) return HTC.sim.macos.create(baseState);
    return baseState();
  }
  function baseState() {
    const s = {
      profile: "ubuntu", home: HOME, aliases: {}, clipboard: "",
      fs: freshFs(), cwd: HOME, user: "student", host: "web01", lastRead: null, history: [], last: null, vars: {}, status: 0,
      users: {
        root: { uid: 0, home: "/root", shell: "/bin/bash", groups: ["root"], pw: true },
        "www-data": { uid: 33, home: "/var/www", shell: "/usr/sbin/nologin", groups: ["www-data"], pw: false, system: true },
        student: { uid: 1000, home: HOME, shell: "/bin/bash", groups: ["student", "adm"], pw: true },
      },
      groupIds: { root: 0, adm: 4, sudo: 27, "www-data": 33, shadow: 42, student: 1000 },
      services: {
        ssh: { active: true, enabled: true, failed: false },
        cron: { active: true, enabled: true, failed: false },
        rsyslog: { active: true, enabled: true, failed: false },
      },
      journal: { ssh: ["Nov 29 06:00:02 web01 sshd[812]: Server listening on 0.0.0.0 port 22."], cron: ["Nov 29 06:00:01 web01 cron[640]: (CRON) INFO (Running @reboot jobs)"], rsyslog: ["Nov 29 06:00:01 web01 rsyslogd[655]: rsyslogd started"] },
      procs: [
        { pid: 1, user: "root", cpu: 0.0, mem: 0.3, cmd: "/sbin/init" },
        { pid: 640, user: "root", cpu: 0.0, mem: 0.1, cmd: "/usr/sbin/cron -f", svc: "cron" },
        { pid: 655, user: "syslog", cpu: 0.0, mem: 0.2, cmd: "/usr/sbin/rsyslogd -n", svc: "rsyslog" },
        { pid: 812, user: "root", cpu: 0.0, mem: 0.3, cmd: "sshd: /usr/sbin/sshd -D", svc: "ssh", port: 22 },
        { pid: 2715, user: "student", cpu: 0.0, mem: 0.2, cmd: "-bash" },
      ],
      nextPid: 3100,
      pkgs: { "openssh-server": true, curl: true, ufw: true, python3: true },
      aptUpdated: false,
      fw: { enabled: false, rules: [] },
      crontab: "", rootShell: false, sudoUsed: false, edit: null,
      disk: { size: 40, used: 11.6 },
    };
    syncAccounts(s);
    return s;
  }

  // ---------- paths and files ----------
  function norm(s, p) {
    const home = s.rootShell ? (s.profile === "mac" ? "/var/root" : "/root") : s.home;
    if (!p || p === "~") return home;
    if (p.startsWith("~/")) p = home + "/" + p.slice(2);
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
  const who = (s, ctx) => (ctx && ctx.root) || s.rootShell ? "root" : s.user;
  const inGroup = (s, user, g) => !!s.users[user] && s.users[user].groups.includes(g);
  /** Does `user` have permission bit r/w/x on node? Root always does (except x on plain files). */
  function can(s, node, bit, ctx) {
    const u = who(s, ctx);
    if (u === "root") return bit !== "x" || node.type === "dir" || node.mode.includes("x");
    const i = { r: 0, w: 1, x: 2 }[bit];
    if (node.owner === u) return node.mode[i] === bit;
    if (inGroup(s, u, node.group)) return node.mode[3 + i] === bit;
    return node.mode[6 + i] === bit;
  }
  /** Write a file, creating it if needed, as the current user. Returns an error string or "". */
  function writeFile(s, path, content, ctx, append) {
    const { parent, name } = parentOf(s, path);
    if (!parent || parent.type !== "dir") return path + ": No such file or directory";
    const existing = parent.children[name];
    if (existing && existing.type === "dir") return path + ": Is a directory";
    if (existing ? !can(s, existing, "w", ctx) : !can(s, parent, "w", ctx)) return path + ": Permission denied";
    const u = who(s, ctx);
    if (existing) existing.content = (append ? existing.content : "") + content;
    else parent.children[name] = file(content, "rw-r--r--", u, u === "root" ? "root" : primaryGroup(s, u));
    return "";
  }
  const primaryGroup = (s, u) => (s.users[u] ? s.users[u].groups[0] : u);

  /** Keep /etc/passwd, /etc/group and /etc/shadow in step with the account database. */
  function syncAccounts(s) {
    if (s.profile === "mac") return;
    const etc = stat(s, "/etc");
    const us = Object.entries(s.users);
    etc.children.passwd.content = us.map(([n, u]) => [n, "x", u.uid, s.groupIds[u.groups[0]] || u.uid, "", u.home, u.shell].join(":")).join("\n") + "\n";
    const allGroups = Object.keys(s.groupIds).sort((a, b) => s.groupIds[a] - s.groupIds[b]);
    etc.children.group.content = allGroups.map((g) => g + ":x:" + s.groupIds[g] + ":" + us.filter(([n, u]) => u.groups.includes(g) && u.groups[0] !== g).map(([n]) => n).join(",")).join("\n") + "\n";
    etc.children.shadow.content = us.map(([n, u]) => n + ":" + (u.pw ? "$y$j9T$" + btoa(n + "salt").slice(0, 12) + "..." : u.system ? "*" : "!") + ":20056:0:99999:7:::").join("\n") + "\n";
  }

  // ---------- parsing helpers ----------
  /** Split a command line into words like a shell: quotes group text and can sit mid-word (ll='ls -l'). */
  function wordsQ(line) {
    const out = [];
    let cur = "", q = null, any = false, quoted = false;
    for (const c of String(line)) {
      if (q) { if (c === q) q = null; else cur += c; continue; }
      if (c === '"' || c === "'") { q = c; any = true; quoted = true; continue; }
      if (/\s/.test(c)) { if (any) out.push({ t: cur, q: quoted }); cur = ""; any = false; quoted = false; continue; }
      cur += c; any = true;
    }
    if (any) out.push({ t: cur, q: quoted });
    return out;
  }
  const words = (line) => wordsQ(line).map((w) => w.t);

  /** Split on a character outside quotes (used for | and ;). */
  function splitOutside(line, ch) {
    const out = [];
    let cur = "", q = null, depth = 0;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (q) { if (c === q) q = null; cur += c; continue; }
      if (c === '"' || c === "'") { q = c; cur += c; continue; }
      if (c === "(") depth++;
      if (c === ")") depth--;
      if (c === ch && depth === 0 && !(ch === "|" && line[i + 1] === "|")) { out.push(cur); cur = ""; continue; }
      cur += c;
    }
    out.push(cur);
    return out.map((x) => x.trim());
  }
  const toLines = (t) => (t === "" || t == null ? [] : String(t).replace(/\n$/, "").split("\n"));
  const plain = (t) => HTC.stripAnsi(t);
  const fmtDate = (fmt) => {
    const d = new Date(), p = (n) => String(n).padStart(2, "0");
    const map = { F: d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()), T: p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds()), Y: d.getFullYear(), m: p(d.getMonth() + 1), d: p(d.getDate()), H: p(d.getHours()), M: p(d.getMinutes()), S: p(d.getSeconds()), s: Math.floor(d / 1000) };
    return fmt.replace(/%([FTYmdHMSs])/g, (_, k) => map[k]);
  };

  /** Expand $VAR, ${VAR}, $1..$9, $#, $@, $? and $(command), leaving single-quoted text alone. */
  function expand(s, line, vars) {
    let out = "", q = null;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (q === "'") { out += c; if (c === "'") q = null; continue; }
      if (c === "'" && !q) { q = "'"; out += c; continue; }
      if (c === '"') { q = q === '"' ? null : '"'; out += c; continue; }
      if (c !== "$") { out += c; continue; }
      const rest = line.slice(i + 1);
      if (rest[0] === "(") {
        let depth = 0, j = 0;
        for (; j < rest.length; j++) { if (rest[j] === "(") depth++; if (rest[j] === ")") { depth--; if (!depth) break; } }
        const inner = rest.slice(1, j);
        const r = runLine(s, inner, vars, { quiet: true });
        out += plain(r && typeof r === "object" ? r.text || "" : r || "").replace(/\n+$/, "");
        i += j + 1;
        continue;
      }
      let m = rest.match(/^\{(\w+)\}/) || rest.match(/^([A-Za-z_]\w*|[0-9#@?])/);
      if (!m) { out += c; continue; }
      const name = m[1];
      const env = Object.assign({ HOME: s.rootShell ? "/root" : s.home, USER: who(s), PWD: s.cwd, HOSTNAME: s.host, SHELL: s.profile === "mac" ? "/bin/zsh" : "/bin/bash", PATH: s.profile === "mac" ? "/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin" : "/usr/local/bin:/usr/bin:/bin", "?": String(s.status) }, s.vars, vars || {});
      out += env[name] != null ? env[name] : "";
      i += m[0].length;
    }
    return out;
  }

  // ---------- manual pages ----------
  const MAN = {
    pwd: "pwd - print the folder you are in", ls: "ls [-l] [-a] [-h] [folder] - list folder contents", cd: "cd [folder] - change folder",
    cat: "cat FILE - print a file", head: "head [-n N] FILE - first lines", tail: "tail [-n N] FILE - last lines", less: "less FILE - this lab prints the file (press q in real life)",
    grep: "grep [-i] [-c] [-v] [-n] [-r] WORD [FILE] - matching lines", wc: "wc [-l] [FILE] - count lines/words/characters", sort: "sort [-n] [-r] - sort lines", uniq: "uniq [-c] - collapse repeated lines",
    awk: "awk '{print $N}' - print field N", mkdir: "mkdir [-p] DIR - make folder(s)", touch: "touch FILE", rm: "rm [-r] [-f] PATH - delete (permanent!)", cp: "cp [-r] SRC DEST", mv: "mv SRC DEST",
    echo: "echo TEXT", chmod: "chmod MODE FILE (e.g. 600, 755, +x)", chown: "chown USER[:GROUP] PATH [-R] - change owner (needs sudo)", chgrp: "chgrp GROUP PATH",
    whoami: "whoami - your username", id: "id [USER] - user and group IDs", groups: "groups [USER] - group memberships", sudo: "sudo COMMAND - run as root (if you're in the sudo group). sudo -l lists your rights. sudo -i opens a root shell",
    useradd: "useradd [-m] [-s SHELL] [-G GROUPS] NAME - create a user (-m makes a home folder)", userdel: "userdel [-r] NAME - delete a user (-r removes the home folder)", passwd: "passwd [USER] - set a password",
    usermod: "usermod -aG GROUP USER - add a user to a group (-a = append, don't forget it!)", groupadd: "groupadd NAME - create a group",
    ps: "ps aux - every process", top: "top - live process list (this lab shows one snapshot)", kill: "kill [-9] PID - stop a process (-15 asks nicely, -9 forces)", pkill: "pkill NAME", pgrep: "pgrep NAME - find process IDs",
    systemctl: "systemctl status|start|stop|restart|enable|disable|is-active|is-enabled NAME, systemctl list-units --type=service, systemctl --failed",
    journalctl: "journalctl -u SERVICE [-n N] - a service's log", uptime: "uptime - how long the server has run", free: "free -h - memory use",
    apt: "apt update | apt install PKG | apt remove PKG | apt search WORD | apt list --installed (installing needs sudo)", dpkg: "dpkg -l - installed packages", which: "which CMD - where a program lives",
    ip: "ip a (addresses), ip route (routes)", ping: "ping [-c N] HOST", dig: "dig NAME - DNS lookup", nslookup: "nslookup NAME", ss: "ss -tulpn - listening ports (sudo shows which program)", curl: "curl [-I] URL",
    ufw: "ufw status|enable|disable|allow PORT[/tcp]|deny PORT|delete N (needs sudo)", hostname: "hostname [-I]",
    nano: "nano FILE - edit a file (Save writes it)", bash: "bash SCRIPT [args] - run a script", find: "find [PATH] [-name PATTERN] [-type f|d] [-size +N[kM]]",
    du: "du -sh PATH - size of a folder", df: "df -h - free space per disk", tar: "tar -czf OUT.tar.gz PATHS | tar -tzf FILE | tar -xzf FILE [-C DIR]",
    crontab: "crontab -l (list) | crontab -e (edit) | crontab FILE (install)", date: "date [+%F] - date and time", history: "history", clear: "clear", env: "env - environment variables",
  };
  const COMMANDS = Object.keys(MAN).concat(["help", "man", "exit", "su", "test"]);

  const octal = (m) => { const v = (x) => (x[0] === "r" ? 4 : 0) + (x[1] === "w" ? 2 : 0) + (x[2] === "x" ? 1 : 0); return "" + v(m.slice(0, 3)) + v(m.slice(3, 6)) + v(m.slice(6, 9)); };
  const fromOctal = (d) => d.split("").map((n) => { n = Number(n); return (n & 4 ? "r" : "-") + (n & 2 ? "w" : "-") + (n & 1 ? "x" : "-"); }).join("");
  const human = (b) => (b < 1024 ? b + "B" : b < 1048576 ? (b / 1024).toFixed(1) + "K" : (b / 1048576).toFixed(1) + "M");
  const sizeOf = (n) => (n.type === "file" ? n.content.length : Object.values(n.children).reduce((t, c) => t + sizeOf(c), 4096));
  const pad = (t, n) => (String(t) + " ".repeat(n)).slice(0, n);
  const lpad = (t, n) => String(t).padStart(n);
  const ok = (text, status) => ({ text: text == null ? "" : text, status: status || 0 });
  const NEEDS_ROOT = (what) => ({ err: what + ": Permission denied (are you root? try sudo)" });

  // ---------- processes and services ----------
  function svcStart(s, name) {
    const sv = s.services[name];
    const pkg = Object.values(CATALOG).find((p) => p.service === name);
    const port = pkg && pkg.port;
    const hog = port && s.procs.find((p) => p.port === port && p.svc !== name);
    const ts = "Nov 29 " + fmtDate("%T") + " web01 ";
    if (hog) {
      sv.active = false; sv.failed = true;
      (s.journal[name] = s.journal[name] || []).push(ts + "systemd[1]: Starting " + name + ".service - " + (SVC_DESC[name] || name) + "...", ts + name + "[" + s.nextPid + "]: [emerg] bind() to 0.0.0.0:" + port + " failed (98: Address already in use)", ts + "systemd[1]: " + name + ".service: Failed with result 'exit-code'.", ts + "systemd[1]: Failed to start " + name + ".service.");
      return "Job for " + name + ".service failed because the control process exited with error code.\nSee \"systemctl status " + name + ".service\" and \"journalctl -xeu " + name + ".service\" for details.";
    }
    sv.active = true; sv.failed = false;
    s.procs = s.procs.filter((p) => p.svc !== name);
    s.procs.push({ pid: s.nextPid++, user: "root", cpu: 0.0, mem: 0.4, cmd: name === "nginx" ? "nginx: master process /usr/sbin/nginx -g daemon on;" : name === "ssh" ? "sshd: /usr/sbin/sshd -D" : "/usr/sbin/" + name, svc: name, port });
    (s.journal[name] = s.journal[name] || []).push(ts + "systemd[1]: Starting " + name + ".service - " + (SVC_DESC[name] || name) + "...", ts + "systemd[1]: Started " + name + ".service - " + (SVC_DESC[name] || name) + ".");
    return "";
  }
  function svcStop(s, name) {
    const sv = s.services[name];
    sv.active = false; sv.failed = false;
    s.procs = s.procs.filter((p) => p.svc !== name);
    (s.journal[name] = s.journal[name] || []).push("Nov 29 " + fmtDate("%T") + " web01 systemd[1]: Stopped " + name + ".service.");
  }
  function listening(s) {
    const out = [];
    s.procs.filter((p) => p.port).forEach((p) => out.push({ port: p.port, proc: p }));
    return out.sort((a, b) => a.port - b.port);
  }

  // ---------- extensions, profiles, globs ----------
  const EXT = {};
  /** Other simulators add commands here: register("git", { run(s, args, api), man, profiles, which }). */
  const register = (name, def) => {
    const prev = EXT[name];
    // the same command can mean different things per profile (az on Ubuntu vs az from Homebrew)
    if (prev && prev.profiles && def.profiles && !prev.profiles.some((p) => def.profiles.includes(p))) {
      const pick = (s) => (def.profiles.includes(s.profile) ? def : prev);
      EXT[name] = { profiles: prev.profiles.concat(def.profiles), man: def.man || prev.man, run: (s, a, x) => pick(s).run(s, a, x), which: (s) => (pick(s).which ? pick(s).which(s) : "/usr/bin/" + name) };
    } else EXT[name] = def;
  };
  /** Other simulators can answer curl for addresses they own (cluster nodes, load balancers). */
  const HTTP_HOOKS = [];
  const httpHook = (fn) => HTTP_HOOKS.push(fn);
  const MAC_MISSING = ["apt", "apt-get", "dpkg", "systemctl", "journalctl", "ufw", "ip", "ss", "useradd", "usermod", "userdel", "groupadd", "adduser", "free", "netstat"];
  const MAC_HINT = { apt: "macOS uses Homebrew: brew install NAME", "apt-get": "macOS uses Homebrew: brew install NAME", systemctl: "macOS uses launchctl and brew services", ip: "On a Mac use ifconfig or ipconfig getifaddr en0", ss: "On a Mac use lsof -i -P or netstat -an", free: "On a Mac use top -l 1 | head or vm_stat", ufw: "The macOS firewall is in System Settings > Network > Firewall", useradd: "On a Mac use System Settings > Users & Groups, or sysadminctl" };
  const sudoGroup = (s) => (s.profile === "mac" ? "admin" : "sudo");
  const commandsFor = (s) => {
    const base = COMMANDS.filter((c) => !(s.profile === "mac" && MAC_MISSING.includes(c)));
    const ext = Object.keys(EXT).filter((k) => !EXT[k].profiles || EXT[k].profiles.includes(s.profile));
    return Array.from(new Set(base.concat(ext, ["alias", "source", "export"]))).sort();
  };
  /** Expand unquoted * and ? in arguments against the folder, like the shell does. */
  function globArgs(s, seg, argv) {
    if (!/[*?]/.test(seg)) return argv;
    const quoted = new Set(wordsQ(seg).filter((w) => w.q).map((w) => w.t));
    const out = [argv[0]];
    for (const a of argv.slice(1)) {
      if (!/[*?]/.test(a) || quoted.has(a) || a.startsWith("-") || /^[\[{]/.test(a)) { out.push(a); continue; }
      const slash = a.lastIndexOf("/");
      const dirPart = slash >= 0 ? a.slice(0, slash + 1) : "";
      const pat = a.slice(slash + 1);
      const d = stat(s, norm(s, dirPart || "."));
      const rx = new RegExp("^" + pat.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$");
      const hits = d && d.type === "dir" ? Object.keys(d.children).filter((k) => rx.test(k) && (pat.startsWith(".") || !k.startsWith("."))).sort().map((k) => dirPart + k) : [];
      if (hits.length) out.push(...hits); else out.push(a);
    }
    return out;
  }

  // ---------- one simple command ----------
  function exec(s, argv, stdin, ctx) {
    let [cmd, ...args] = argv;
    const flags = args.filter((a) => /^-\w/.test(a) || /^--/.test(a));
    const ops = args.filter((a) => !(/^-\w/.test(a) || /^--/.test(a)));
    const has = (ch) => flags.some((f) => !f.startsWith("--") && f.includes(ch));
    const err = (msg, status) => ({ err: msg, status: status || 1 });
    const root = who(s, ctx) === "root";
    const readFile = (name) => {
      const p = norm(s, name);
      const n = stat(s, p);
      if (!n) return err(cmd + ": " + name + ": No such file or directory");
      if (n.type === "dir") return err(cmd + ": " + name + ": Is a directory");
      if (!can(s, n, "r", ctx)) return err(cmd + ": " + name + ": Permission denied");
      s.lastRead = p;
      return { text: n.content };
    };
    const input = (name) => (name ? readFile(name) : stdin != null ? { text: stdin } : err(cmd + ": missing file operand"));

    // commands added by other simulators (git, docker, kubectl, brew...)
    const ext = EXT[cmd];
    if (ext && (!ext.profiles || ext.profiles.includes(s.profile))) {
      return ext.run(s, args, { flags, ops, has, err, ok, ctx, root, stdin, readFile, input, cmd });
    }
    if (s.profile === "mac" && MAC_MISSING.includes(cmd)) return err("zsh: command not found: " + cmd + (MAC_HINT[cmd] ? "\n\x1b[2m(" + MAC_HINT[cmd] + ")\x1b[0m" : ""), 127);

    switch (cmd) {
      case undefined: return "";
      case "help": return "Commands in this lab:\n" + commandsFor(s).filter((c) => !["help", "test"].includes(c)).join("  ") + "\nType  man COMMAND  to learn about one, e.g. man " + (s.profile === "mac" ? "brew" : "systemctl");
      case "man": return ops[0] ? ((EXT[ops[0]] && EXT[ops[0]].man) || MAN[ops[0]] || "No manual entry for " + ops[0]) : "What manual page do you want? Try: man ls";
      case "alias": {
        if (!args.length) return Object.entries(s.aliases).map(([k, v]) => k + "='" + v + "'").join("\n");
        for (const a of args) { const m = a.match(/^([\w.-]+)=(.*)$/); if (!m) return s.aliases[a] ? a + "='" + s.aliases[a] + "'" : err("alias: " + a + ": not found"); s.aliases[m[1]] = m[2]; }
        return "";
      }
      case "unalias": ops.forEach((a) => delete s.aliases[a]); return "";
      case "export": {
        for (const a of args) { const m = a.match(/^([A-Za-z_]\w*)=(.*)$/); if (m) s.vars[m[1]] = m[2]; }
        return "";
      }
      case "source":
      case ".": {
        const r = readFile(ops[0] || "");
        if (r.err) return r;
        const outs = [];
        toLines(r.text).forEach((l) => { const t = l.trim(); if (!t || t.startsWith("#")) return; const x = runLine(s, t, null, { quiet: true }); const tx = x && typeof x === "object" ? x.err || x.text : x; if (tx) outs.push(plain(tx)); });
        return outs.join("\n");
      }
      case "pwd": return s.cwd;
      case "whoami": return who(s, ctx);
      case "hostname": return has("I") ? MY_IP : s.host;
      case "uname": return has("a") ? "Linux web01 6.8.0-45-generic #45-Ubuntu SMP x86_64 GNU/Linux" : "Linux";
      case "date": return ops[0] && ops[0].startsWith("+") ? fmtDate(ops[0].slice(1)) : new Date().toString().replace(/\s\(.+\)$/, "");
      case "clear": return { clear: true };
      case "history": return s.history.map((h, i) => String(i + 1).padStart(5) + "  " + h).join("\n");
      case "env": return Object.entries(Object.assign({ HOME: s.home, USER: who(s, ctx), SHELL: s.profile === "mac" ? "/bin/zsh" : "/bin/bash", PATH: s.profile === "mac" ? "/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin" : "/usr/local/bin:/usr/bin:/bin" }, s.vars)).map(([k, v]) => k + "=" + v).join("\n");
      case "true": return ok("");
      case "false": return ok("", 1);
      case "sleep": return "";
      case "ls": {
        const target = ops[0] || ".";
        const p = norm(s, target);
        const n = stat(s, p);
        if (!n) return err("ls: cannot access '" + target + "': No such file or directory", 2);
        if (n.type === "file") return target;
        if (!can(s, n, "r", ctx)) return err("ls: cannot open directory '" + target + "': Permission denied", 2);
        const names = Object.keys(n.children).filter((k) => has("a") || !k.startsWith(".")).sort();
        const color = (k, c) => (c.type === "dir" ? C.dir + k + C.off : c.mode.includes("x") ? C.exe + k + C.off : /\.(gz|tgz|tar)$/.test(k) ? C.red + k + C.off : k);
        if (has("l")) {
          return "total " + names.length * 4 + "\n" + names.map((k) => {
            const c = n.children[k];
            const size = c.type === "dir" ? 4096 : c.content.length;
            return (c.type === "dir" ? "d" : "-") + c.mode + " 1 " + String(c.owner).padEnd(8) + " " + String(c.group).padEnd(10) + " " + lpad(has("h") ? human(size) : size, 6) + " Nov 29 09:14 " + color(k, c);
          }).join("\n");
        }
        return names.map((k) => color(k, n.children[k])).join("  ");
      }
      case "cd": {
        const p = norm(s, ops[0] || "~");
        const n = stat(s, p);
        if (!n) return err("bash: cd: " + ops[0] + ": No such file or directory");
        if (n.type !== "dir") return err("bash: cd: " + ops[0] + ": Not a directory");
        if (!can(s, n, "x", ctx)) return err("bash: cd: " + ops[0] + ": Permission denied");
        s.cwd = p;
        return "";
      }
      case "cat":
      case "less":
      case "more": {
        if (!ops.length) return stdin != null ? stdin.replace(/\n$/, "") : err("cat: missing file operand");
        const out = [];
        for (const o of ops) { const r = readFile(o); if (r.err) return r; out.push(r.text.replace(/\n$/, "")); }
        return out.join("\n");
      }
      case "head":
      case "tail": {
        let n = 10, files = ops;
        const ni = args.indexOf("-n");
        if (ni >= 0) { n = parseInt(args[ni + 1], 10) || 10; files = ops.filter((o) => o !== args[ni + 1]); }
        const r = input(files[0]);
        if (r.err) return r;
        const lines = toLines(r.text);
        return (cmd === "head" ? lines.slice(0, n) : lines.slice(-n)).join("\n");
      }
      case "grep": {
        if (!ops.length) return err("Usage: grep [-i] [-c] [-v] [-n] [-r] WORD [FILE]", 2);
        const pat = ops[0];
        const want = (l) => (has("i") ? l.toLowerCase().includes(pat.toLowerCase()) : l.includes(pat));
        const pick = (l) => (has("v") ? !want(l) : want(l));
        if (has("r")) {
          const base = norm(s, ops[1] || ".");
          const hits = [];
          walk(s, base, (path, node) => { if (node.type === "file" && can(s, node, "r", ctx)) toLines(node.content).forEach((l) => { if (pick(l)) hits.push(path + ":" + l); }); });
          return hits.length ? hits.join("\n") : ok("", 1);
        }
        const r = input(ops[1]);
        if (r.err) return r;
        const lines = toLines(r.text);
        const hits = lines.map((l, i) => [i + 1, l]).filter(([, l]) => pick(l));
        if (has("q")) return ok("", hits.length ? 0 : 1);
        if (has("c")) return ok(String(hits.length), hits.length ? 0 : 1);
        return hits.length ? hits.map(([i, l]) => (has("n") ? i + ":" : "") + l).join("\n") : ok("", 1);
      }
      case "wc": {
        const r = input(ops[0]);
        if (r.err) return r;
        const lines = toLines(r.text).length;
        const tail = ops[0] ? " " + ops[0] : "";
        if (has("l")) return lines + tail;
        return lpad(lines, 3) + " " + lpad(r.text.split(/\s+/).filter(Boolean).length, 4) + " " + lpad(r.text.length, 5) + tail;
      }
      case "sort": {
        const r = input(ops[0]);
        if (r.err) return r;
        const lines = toLines(r.text);
        lines.sort(has("n") ? (a, b) => parseFloat(a) - parseFloat(b) : undefined);
        if (has("r")) lines.reverse();
        if (has("u")) return lines.filter((l, i) => i === 0 || l !== lines[i - 1]).join("\n"); // -u: drop repeated lines
        return lines.join("\n");
      }
      case "uniq": {
        const r = input(ops[0]);
        if (r.err) return r;
        const out = [];
        toLines(r.text).forEach((l) => { const last = out[out.length - 1]; if (last && last.l === l) last.n++; else out.push({ l, n: 1 }); });
        return out.map((x) => (has("c") ? lpad(x.n, 7) + " " + x.l : x.l)).join("\n");
      }
      case "awk": {
        const prog = args[0] || "";
        const m = prog.match(/^\{\s*print\s+\$(\d+|NF)\s*\}$/);
        if (!m) return err("awk: this lab supports  awk '{print $N}'  (N = field number, or $NF for the last field)");
        const r = input(args[1]);
        if (r.err) return r;
        return toLines(r.text).map((l) => { const f = l.trim().split(/\s+/); return m[1] === "NF" ? f[f.length - 1] : f[Number(m[1]) - 1] || ""; }).join("\n");
      }
      case "echo": return args.filter((a) => a !== "-e" && a !== "-n").join(" ");
      case "mkdir": {
        if (!ops.length) return err("mkdir: missing operand");
        for (const o of ops) {
          const p = norm(s, o);
          if (stat(s, p)) { if (has("p")) continue; return err("mkdir: cannot create directory '" + o + "': File exists"); }
          const chain = p.split("/").filter(Boolean);
          let cur = "";
          for (let i = 0; i < chain.length; i++) {
            cur += "/" + chain[i];
            if (stat(s, cur)) continue;
            if (i < chain.length - 1 && !has("p")) return err("mkdir: cannot create directory '" + o + "': No such file or directory");
            const { parent, name } = parentOf(s, cur);
            if (!can(s, parent, "w", ctx)) return err("mkdir: cannot create directory '" + o + "': Permission denied");
            const u = who(s, ctx);
            parent.children[name] = dir({}, "rwxr-xr-x", u, u === "root" ? "root" : primaryGroup(s, u));
          }
        }
        return "";
      }
      case "touch": {
        if (!ops.length) return err("touch: missing file operand");
        for (const o of ops) { const p = norm(s, o); if (stat(s, p)) continue; const e = writeFile(s, p, "", ctx); if (e) return err("touch: cannot touch '" + o + "': " + e.split(": ").pop()); }
        return "";
      }
      case "rm": {
        if (!ops.length) return err("rm: missing operand");
        for (const o of ops) {
          const p = norm(s, o);
          const n = stat(s, p);
          if (!n) { if (has("f")) continue; return err("rm: cannot remove '" + o + "': No such file or directory"); }
          if (n.type === "dir" && !has("r") && !has("R")) return err("rm: cannot remove '" + o + "': Is a directory");
          const { parent, name } = parentOf(s, p);
          if (!can(s, parent, "w", ctx)) return err("rm: cannot remove '" + o + "': Permission denied");
          delete parent.children[name];
        }
        return "";
      }
      case "cp":
      case "mv": {
        if (ops.length < 2) return err(cmd + ": missing destination file operand after '" + (ops[0] || "") + "'");
        if (ops.length > 2) {
          const dest = ops[ops.length - 1], dn = stat(s, norm(s, dest));
          if (!dn || dn.type !== "dir") return err(cmd + ": target '" + dest + "' is not a directory");
          for (const src of ops.slice(0, -1)) { const r = exec(s, [cmd].concat(flags, [src, dest]), null, ctx); if (r && r.err) return r; }
          return "";
        }
        const src = norm(s, ops[0]);
        let dst = norm(s, ops[1]);
        const n = stat(s, src);
        if (!n) return err(cmd + ": cannot stat '" + ops[0] + "': No such file or directory");
        if (n.type === "dir" && cmd === "cp" && !has("r")) return err("cp: -r not specified; omitting directory '" + ops[0] + "'");
        if (!can(s, n, "r", ctx)) return err(cmd + ": cannot open '" + ops[0] + "' for reading: Permission denied");
        const d = stat(s, dst);
        if (d && d.type === "dir") dst = dst + "/" + src.split("/").pop();
        const { parent, name } = parentOf(s, dst);
        if (!parent || parent.type !== "dir") return err(cmd + ": cannot create '" + ops[1] + "': No such file or directory");
        if (!can(s, parent, "w", ctx)) return err(cmd + ": cannot create '" + ops[1] + "': Permission denied");
        const copy = JSON.parse(JSON.stringify(n));
        if (cmd === "cp") { const u = who(s, ctx); const re = (x) => { x.owner = u; x.group = u === "root" ? "root" : primaryGroup(s, u); if (x.type === "dir") Object.values(x.children).forEach(re); }; re(copy); }
        parent.children[name] = copy;
        if (cmd === "mv") {
          const sp = parentOf(s, src);
          if (!can(s, sp.parent, "w", ctx)) { delete parent.children[name]; return err("mv: cannot move '" + ops[0] + "': Permission denied"); }
          delete sp.parent.children[sp.name];
        }
        return "";
      }
      case "chmod": {
        if (ops.length < 2) return err("chmod: missing operand");
        for (const target of ops.slice(1)) {
          const n = stat(s, norm(s, target));
          if (!n) return err("chmod: cannot access '" + target + "': No such file or directory");
          if (!root && n.owner !== s.user) return err("chmod: changing permissions of '" + target + "': Operation not permitted");
          if (/^[0-7]{3}$/.test(ops[0])) { n.mode = fromOctal(ops[0]); continue; }
          const m = ops[0].match(/^([ugoa]*)([+-=])([rwx]+)$/);
          if (!m) return err("chmod: invalid mode: '" + ops[0] + "'");
          const whoBits = m[1] && m[1] !== "a" ? m[1] : "ugo";
          const arr = n.mode.split("");
          "ugo".split("").forEach((w, wi) => {
            if (!whoBits.includes(w)) return;
            if (m[2] === "=") "rwx".split("").forEach((p, pi) => (arr[wi * 3 + pi] = "-"));
            m[3].split("").forEach((p) => { const idx = wi * 3 + "rwx".indexOf(p); arr[idx] = m[2] === "-" ? "-" : p; });
          });
          n.mode = arr.join("");
        }
        return "";
      }
      case "chown":
      case "chgrp": {
        if (!root) return err(cmd + ": changing ownership of '" + (ops[1] || "") + "': Operation not permitted (use sudo)");
        if (ops.length < 2) return err(cmd + ": missing operand");
        let [u, g] = cmd === "chgrp" ? [null, ops[0]] : ops[0].split(":");
        if (u && !s.users[u]) return err(cmd + ": invalid user: '" + ops[0] + "'");
        if (g && s.groupIds[g] == null) return err(cmd + ": invalid group: '" + ops[0] + "'");
        for (const target of ops.slice(1)) {
          const p = norm(s, target), n = stat(s, p);
          if (!n) return err(cmd + ": cannot access '" + target + "': No such file or directory");
          const apply = (x) => { if (u) x.owner = u; if (g) x.group = g; if (has("R") && x.type === "dir") Object.values(x.children).forEach(apply); };
          apply(n);
        }
        return "";
      }
      // ----- users and groups -----
      case "id": {
        const u = ops[0] || who(s, ctx);
        const rec = s.users[u];
        if (!rec) return err("id: '" + u + "': no such user");
        return "uid=" + rec.uid + "(" + u + ") gid=" + (s.groupIds[rec.groups[0]] || rec.uid) + "(" + rec.groups[0] + ") groups=" + rec.groups.map((g) => s.groupIds[g] + "(" + g + ")").join(",");
      }
      case "groups": {
        const u = ops[0] || who(s, ctx);
        if (!s.users[u]) return err("groups: '" + u + "': no such user");
        return (ops[0] ? u + " : " : "") + s.users[u].groups.join(" ");
      }
      case "who": return s.user + "   pts/0        2026-11-29 08:58 (10.40.12.8)";
      case "useradd":
      case "adduser": {
        if (!root) return err(cmd + ": Permission denied.\n" + cmd + ": cannot lock /etc/passwd; try again later. (use sudo)");
        const name = ops[ops.length - 1];
        if (!name || !/^[a-z_][a-z0-9_-]*$/.test(name)) return err(cmd + ": invalid user name '" + (name || "") + "'");
        if (s.users[name]) return err(cmd + ": user '" + name + "' already exists", 9);
        const gi = args.indexOf("-G"), si = args.indexOf("-s");
        const extra = gi >= 0 ? (args[gi + 1] || "").split(",").filter(Boolean) : [];
        for (const g of extra) if (s.groupIds[g] == null) return err(cmd + ": group '" + g + "' does not exist", 6);
        const uid = Math.max(...Object.values(s.users).map((x) => x.uid).filter((x) => x >= 1000)) + 1;
        s.groupIds[name] = uid;
        s.users[name] = { uid, home: "/home/" + name, shell: si >= 0 ? args[si + 1] : "/bin/sh", groups: [name].concat(extra), pw: false };
        if (has("m") || cmd === "adduser") stat(s, "/home").children[name] = dir({ ".bashrc": file("# shell settings\n", "rw-r--r--", name, name) }, "rwxr-x---", name, name);
        syncAccounts(s);
        return cmd === "adduser" ? "info: Adding user `" + name + "' ...\ninfo: Creating home directory `/home/" + name + "' ...\n(set a password with: sudo passwd " + name + ")" : "";
      }
      case "userdel": {
        if (!root) return err("userdel: Permission denied. (use sudo)");
        const name = ops[0];
        if (!s.users[name]) return err("userdel: user '" + name + "' does not exist", 6);
        if (name === "root" || name === s.user) return err("userdel: user " + name + " is currently used by process 2715", 8);
        delete s.users[name];
        if (has("r")) delete stat(s, "/home").children[name];
        syncAccounts(s);
        return "";
      }
      case "passwd": {
        const name = ops[0] || who(s, ctx);
        if (!s.users[name]) return err("passwd: user '" + name + "' does not exist");
        if (name !== s.user && !root) return err("passwd: You may not view or modify password information for " + name + ". (use sudo)");
        s.users[name].pw = true;
        syncAccounts(s);
        return "New password: \nRetype new password: \npasswd: password updated successfully\n" + C.off + "(This lab sets the password for you; nothing you type is stored.)";
      }
      case "usermod": {
        if (!root) return err("usermod: Permission denied. (use sudo)");
        const name = ops[ops.length - 1];
        if (!s.users[name]) return err("usermod: user '" + name + "' does not exist", 6);
        const gIdx = args.findIndex((a) => /^-a?G$|^-aG$|^-Ga$/.test(a));
        if (gIdx < 0) return err("usermod: this lab supports  usermod -aG GROUP USER");
        const append = /a/.test(args[gIdx]);
        const groupsArg = (args[gIdx + 1] || "").split(",").filter(Boolean);
        for (const g of groupsArg) if (s.groupIds[g] == null) return err("usermod: group '" + g + "' does not exist", 6);
        const rec = s.users[name];
        rec.groups = append ? Array.from(new Set(rec.groups.concat(groupsArg))) : [rec.groups[0]].concat(groupsArg);
        syncAccounts(s);
        return append ? "" : "(Without -a, every other extra group was removed! Usually you want usermod -aG.)";
      }
      case "groupadd": {
        if (!root) return err("groupadd: Permission denied. (use sudo)");
        const g = ops[0];
        if (!g) return err("groupadd: missing group name");
        if (s.groupIds[g] != null) return err("groupadd: group '" + g + "' already exists", 9);
        s.groupIds[g] = 1000 + Object.keys(s.groupIds).length * 3 + 5;
        syncAccounts(s);
        return "";
      }
      // ----- processes -----
      case "ps": {
        if (!has("a") && !has("e") && !args.includes("aux")) return "    PID TTY          TIME CMD\n" + s.procs.filter((p) => p.user === s.user).map((p) => lpad(p.pid, 7) + " pts/0    00:00:00 " + p.cmd.split(" ")[0].replace(/^-/, "")).join("\n");
        return "USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND\n" + s.procs.map((p) => pad(p.user, 10) + lpad(p.pid, 6) + lpad(p.cpu.toFixed(1), 5) + lpad(p.mem.toFixed(1), 5) + lpad(Math.round(p.mem * 40000 + 9000), 7) + lpad(Math.round(p.mem * 9000 + 1200), 6) + " " + pad(p.user === s.user ? "pts/0" : "?", 8) + " " + pad(p.cpu > 50 ? "R" : "Ss", 4) + " 08:58   " + (p.cpu > 50 ? "4:12" : "0:00") + " " + p.cmd).join("\n");
      }
      case "top":
      case "htop": {
        if (cmd === "htop" && !s.pkgs.htop) return err("Command 'htop' not found, but can be installed with:\nsudo apt install htop", 127);
        const load = s.procs.reduce((t, p) => t + p.cpu, 0) / 100;
        const rows = s.procs.slice().sort((a, b) => b.cpu - a.cpu).slice(0, 10);
        return "top - " + fmtDate("%T") + " up 3:14,  1 user,  load average: " + load.toFixed(2) + ", " + (load * 0.8).toFixed(2) + ", " + (load * 0.5).toFixed(2) + "\nTasks: " + s.procs.length + " total,   " + s.procs.filter((p) => p.cpu > 50).length + " running\n%Cpu(s): " + Math.min(99.9, load * 100 / 2).toFixed(1) + " us,  0.7 sy, " + Math.max(0, 100 - load * 50).toFixed(1) + " id\nMiB Mem :   3916.2 total,   2301.4 free,    812.6 used\n\n    PID USER      %CPU  %MEM COMMAND\n" + rows.map((p) => lpad(p.pid, 7) + " " + pad(p.user, 9) + lpad(p.cpu.toFixed(1), 5) + lpad(p.mem.toFixed(1), 6) + " " + p.cmd.split(" ").slice(0, 3).join(" ")).join("\n") + "\n\x1b[2m(One snapshot. A real top keeps updating; press q to quit it.)\x1b[0m";
      }
      case "pgrep": {
        const hits = s.procs.filter((p) => p.cmd.includes(ops[0] || "§"));
        return hits.length ? hits.map((p) => p.pid).join("\n") : ok("", 1);
      }
      case "kill":
      case "pkill": {
        const targets = cmd === "kill" ? ops.map(Number) : s.procs.filter((p) => p.cmd.includes(ops[0] || "§")).map((p) => p.pid);
        if (!targets.length) return err(cmd + ": usage: " + (cmd === "kill" ? "kill [-9] PID" : "pkill NAME"));
        for (const pid of targets) {
          const p = s.procs.find((x) => x.pid === pid);
          if (!p) return err("bash: kill: (" + pid + ") - No such process");
          if (p.user !== who(s, ctx) && !root) return err("bash: kill: (" + pid + ") - Operation not permitted");
          if (p.pid === 1) return err("bash: kill: (1) - Operation not permitted");
          s.procs = s.procs.filter((x) => x !== p);
          if (p.svc && s.services[p.svc]) { s.services[p.svc].active = false; s.services[p.svc].failed = true; }
        }
        return "";
      }
      case "uptime": return " " + fmtDate("%T") + " up 3:14,  1 user,  load average: " + (s.procs.reduce((t, p) => t + p.cpu, 0) / 100).toFixed(2) + ", 0.20, 0.11";
      case "free": return "               total        used        free      shared  buff/cache   available\nMem:           3.8Gi       812Mi       2.2Gi        12Mi       1.0Gi       3.0Gi\nSwap:          2.0Gi          0B       2.0Gi";
      case "systemctl": {
        const verb = ops[0];
        if (!verb || verb === "list-units") return "  UNIT                    LOAD   ACTIVE SUB     DESCRIPTION\n" + Object.entries(s.services).map(([n, v]) => "  " + pad(n + ".service", 24) + pad("loaded", 7) + pad(v.active ? "active" : v.failed ? "failed" : "inactive", 7) + pad(v.active ? "running" : v.failed ? "failed" : "dead", 8) + (SVC_DESC[n] || n)).join("\n");
        if (args.includes("--failed")) { const f = Object.entries(s.services).filter(([, v]) => v.failed); return f.length ? f.map(([n]) => "● " + n + ".service loaded failed failed " + (SVC_DESC[n] || n)).join("\n") : "0 loaded units listed."; }
        const name = (ops[1] || "").replace(/\.service$/, "");
        const sv = s.services[name];
        const quiet = args.includes("--quiet") || has("q");
        if (verb === "is-active") return sv && sv.active ? ok(quiet ? "" : "active") : ok(quiet ? "" : sv && sv.failed ? "failed" : "inactive", 3);
        if (verb === "is-enabled") return sv && sv.enabled ? ok(quiet ? "" : "enabled") : ok(quiet ? "" : "disabled", 1);
        if (!sv) return err("Unit " + name + ".service could not be found.", 4);
        if (verb === "status") {
          const p = s.procs.find((x) => x.svc === name);
          const dot = sv.active ? "\x1b[1;32m●\x1b[0m" : sv.failed ? "\x1b[1;31m×\x1b[0m" : "○";
          return dot + " " + name + ".service - " + (SVC_DESC[name] || name) + "\n     Loaded: loaded (/usr/lib/systemd/system/" + name + ".service; " + (sv.enabled ? "enabled" : "disabled") + "; preset: enabled)\n     Active: " + (sv.active ? "\x1b[1;32mactive (running)\x1b[0m since Sat 2026-11-29 06:00:02 CST" : sv.failed ? "\x1b[1;31mfailed\x1b[0m (Result: exit-code)" : "inactive (dead)") + (p ? "\n   Main PID: " + p.pid + " (" + name + ")" : "") + "\n\n" + (s.journal[name] || []).slice(-4).join("\n");
        }
        if (["start", "stop", "restart", "enable", "disable", "reload"].includes(verb)) {
          if (!root) return err("==== AUTHENTICATING FOR org.freedesktop.systemd1.manage-units ====\nAuthentication is required to " + verb + " '" + name + ".service'.\nFailed: run it with sudo.");
          if (verb === "start" || verb === "restart" || verb === "reload") { if (verb !== "start") svcStop(s, name); const r = svcStart(s, name); return r ? err(r) : ""; }
          if (verb === "stop") { svcStop(s, name); return ""; }
          if (verb === "enable") { sv.enabled = true; const now = args.includes("--now"); const r = now ? svcStart(s, name) : ""; return "Created symlink /etc/systemd/system/multi-user.target.wants/" + name + ".service → /usr/lib/systemd/system/" + name + ".service." + (r ? "\n" + r : ""); }
          if (verb === "disable") { sv.enabled = false; if (args.includes("--now")) svcStop(s, name); return "Removed \"/etc/systemd/system/multi-user.target.wants/" + name + ".service\"."; }
        }
        return err("Unknown command verb '" + verb + "'.");
      }
      case "journalctl": {
        const ui = args.indexOf("-u");
        const name = ui >= 0 ? (args[ui + 1] || "").replace(/\.service$/, "") : null;
        const ni = args.indexOf("-n");
        const n = ni >= 0 ? parseInt(args[ni + 1], 10) || 10 : 50;
        const lines = name ? s.journal[name] || [] : Object.values(s.journal).flat();
        if (name && !lines.length) return "-- No entries --";
        return lines.slice(-n).join("\n");
      }
      // ----- packages -----
      case "apt":
      case "apt-get": {
        const verb = ops[0];
        const pkgs = ops.slice(1);
        if (verb === "update") {
          if (!root) return err("Reading package lists... Done\nE: Could not open lock file /var/lib/apt/lists/lock - open (13: Permission denied)\nE: Unable to lock directory /var/lib/apt/lists/ (try sudo)", 100);
          s.aptUpdated = true;
          return "Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease\nGet:2 http://security.ubuntu.com/ubuntu noble-security InRelease [126 kB]\nGet:3 http://archive.ubuntu.com/ubuntu noble-updates InRelease [126 kB]\nFetched 252 kB in 1s (241 kB/s)\nReading package lists... Done\nBuilding dependency tree... Done\n3 packages can be upgraded. Run 'apt list --upgradable' to see them.";
        }
        if (verb === "search") return Object.entries(CATALOG).filter(([n, p]) => (n + " " + p.desc).includes(pkgs[0] || "")).map(([n, p]) => "\x1b[1;32m" + n + "\x1b[0m/noble " + p.ver + " amd64\n  " + p.desc + "\n").join("\n") || "Sorting... Done\nFull Text Search... Done";
        if (verb === "list") return "Listing... Done\n" + Object.keys(s.pkgs).sort().map((n) => n + "/noble,now " + (CATALOG[n] ? CATALOG[n].ver : "1.0") + " amd64 [installed]").join("\n");
        if (verb === "show") { const p = CATALOG[pkgs[0]]; return p ? "Package: " + pkgs[0] + "\nVersion: " + p.ver + "\nInstalled-Size: " + p.size + "\nDescription: " + p.desc : err("N: Unable to locate package " + pkgs[0], 100); }
        if (verb === "install" || verb === "remove" || verb === "purge") {
          if (!root) return err("E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)\nE: Unable to acquire the dpkg frontend lock (/var/lib/dpkg/lock-frontend), are you root?", 100);
          if (!pkgs.length) return err("E: No packages given", 100);
          const out = ["Reading package lists... Done", "Building dependency tree... Done"];
          for (const n of pkgs) {
            const p = CATALOG[n];
            if (verb === "install") {
              if (!p || (!s.aptUpdated && !s.pkgs[n])) return err(out.join("\n") + "\nE: Unable to locate package " + n + (p ? "\n(The package list is out of date. Run sudo apt update first.)" : ""), 100);
              if (s.pkgs[n]) { out.push(n + " is already the newest version (" + p.ver + ")."); continue; }
              s.pkgs[n] = true;
              out.push("The following NEW packages will be installed:", "  " + n, "Need to get " + p.size + " of archives.", "Unpacking " + n + " (" + p.ver + ") ...", "Setting up " + n + " (" + p.ver + ") ...");
              if (p.service) {
                s.services[p.service] = { active: false, enabled: true, failed: false };
                const r = svcStart(s, p.service);
                out.push(r ? r : "Created symlink /etc/systemd/system/multi-user.target.wants/" + p.service + ".service.");
                if (n === "nginx") {
                  stat(s, "/var/www/html").children["index.nginx-debian.html"] = file("<!DOCTYPE html>\n<html><head><title>Welcome to nginx!</title></head>\n<body><h1>Welcome to nginx!</h1></body></html>\n", "rw-r--r--", "root", "root");
                  stat(s, "/etc/nginx").children["nginx.conf"] = file("user www-data;\nworker_processes auto;\nhttp { include /etc/nginx/sites-enabled/*; }\n", "rw-r--r--", "root", "root");
                }
              }
            } else {
              if (!s.pkgs[n]) { out.push("Package '" + n + "' is not installed, so not removed"); continue; }
              delete s.pkgs[n];
              if (p && p.service && s.services[p.service]) { svcStop(s, p.service); delete s.services[p.service]; }
              out.push("The following packages will be REMOVED:", "  " + n, "Removing " + n + " (" + (p ? p.ver : "") + ") ...");
            }
          }
          return out.join("\n");
        }
        if (verb === "upgrade") return root ? "Calculating upgrade... Done\n0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded. (This lab keeps the server up to date.)" : err("E: Could not open lock file (are you root?)", 100);
        return err("apt: try apt update, apt install PKG, apt remove PKG, apt search WORD, apt list --installed", 1);
      }
      case "dpkg": return has("l") ? "Desired=Unknown/Install/Remove/Purge/Hold\n||/ Name           Version              Architecture Description\n+++-==============-====================-============-=========================\n" + Object.keys(s.pkgs).sort().map((n) => "ii  " + pad(n, 15) + pad(CATALOG[n] ? CATALOG[n].ver : "1.0", 21) + pad("amd64", 13) + (CATALOG[n] ? CATALOG[n].desc : "")).join("\n") : err("dpkg: try dpkg -l");
      case "which": {
        const bins = { nginx: "/usr/sbin/nginx", htop: "/usr/bin/htop", tree: "/usr/bin/tree", git: "/usr/bin/git", curl: "/usr/bin/curl", ufw: "/usr/sbin/ufw", telnet: "/usr/bin/telnet", python3: "/usr/bin/python3", vsftpd: "/usr/sbin/vsftpd" };
        const n = ops[0];
        if (EXT[n] && (!EXT[n].profiles || EXT[n].profiles.includes(s.profile))) return EXT[n].which ? EXT[n].which(s) || ok("", 1) : "/usr/bin/" + n;
        if (s.profile === "mac") return s.pkgs[n] ? "/opt/homebrew/bin/" + n : COMMANDS.includes(n) && !MAC_MISSING.includes(n) ? "/usr/bin/" + n : ok("", 1);
        if (COMMANDS.includes(n) && !CATALOG[n]) return "/usr/bin/" + n;
        return s.pkgs[n] && bins[n] ? bins[n] : ok("", 1);
      }
      case "tree": {
        if (!s.pkgs.tree) return err("Command 'tree' not found, but can be installed with:\nsudo apt install tree", 127);
        const base = norm(s, ops[0] || ".");
        const lines = [ops[0] || "."];
        const rec = (node, prefix) => { const ks = Object.keys(node.children).filter((k) => !k.startsWith(".")).sort(); ks.forEach((k, i) => { const last = i === ks.length - 1; const c = node.children[k]; lines.push(prefix + (last ? "└── " : "├── ") + (c.type === "dir" ? C.dir + k + C.off : k)); if (c.type === "dir") rec(c, prefix + (last ? "    " : "│   ")); }); };
        rec(stat(s, base), "");
        return lines.join("\n");
      }
      case "telnet": return s.pkgs.telnet ? "Trying " + (ops[0] || "") + "...\ntelnet: Unable to connect to remote host: Connection refused" : err("Command 'telnet' not found", 127);
      // ----- networking -----
      case "ip": {
        const sub = ops[0] || "";
        if (/^a(ddr(ess)?)?$/.test(sub)) {
          if (args.includes("-br")) return "lo               UNKNOWN        127.0.0.1/8 ::1/128\nens33            UP             " + MY_IP + "/24 fe80::20c:29ff:fe4a:1b2c/64";
          return "1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN\n    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00\n    inet 127.0.0.1/8 scope host lo\n2: ens33: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP\n    link/ether 00:0c:29:4a:1b:2c brd ff:ff:ff:ff:ff:ff\n    inet " + MY_IP + "/24 brd 10.40.12.255 scope global ens33\n    inet6 fe80::20c:29ff:fe4a:1b2c/64 scope link";
        }
        if (/^r(oute?)?$/.test(sub)) return "default via 10.40.12.1 dev ens33 proto static\n10.40.12.0/24 dev ens33 proto kernel scope link src " + MY_IP;
        if (/^l(ink)?$/.test(sub)) return "1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 state UNKNOWN\n2: ens33: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 state UP";
        return err("ip: try ip a, ip route, ip link");
      }
      case "ifconfig": return err("Command 'ifconfig' not found. It's from the old net-tools package; use  ip a  instead.", 127);
      case "ping": {
        const ci = args.indexOf("-c");
        const count = ci >= 0 ? Math.min(10, parseInt(args[ci + 1], 10) || 4) : 4;
        const host = ops.filter((o) => o !== args[ci + 1]).pop();
        if (!host) return err("ping: usage error: Destination address required", 2);
        const ip = resolve(s, host);
        if (!ip) return err("ping: " + host + ": Temporary failure in name resolution", 2);
        const reach = ip === "127.0.0.1" || ip.startsWith("10.") || DNS[host] || Object.values(DNS).includes(ip) || ip === "8.8.8.8" || ip === "1.1.1.1";
        const head = "PING " + host + " (" + ip + ") 56(84) bytes of data.";
        if (!reach) return { err: head + "\n\n--- " + host + " ping statistics ---\n" + count + " packets transmitted, 0 received, 100% packet loss", status: 1 };
        const ms = ip.startsWith("10.") || ip.startsWith("127") ? 0.4 : 12.8;
        return head + "\n" + Array.from({ length: count }, (_, i) => "64 bytes from " + ip + ": icmp_seq=" + (i + 1) + " ttl=" + (ip.startsWith("10.") ? 64 : 117) + " time=" + (ms + i * 0.1).toFixed(1) + " ms").join("\n") + "\n\n--- " + host + " ping statistics ---\n" + count + " packets transmitted, " + count + " received, 0% packet loss" + (ci < 0 ? "\n\x1b[2m(A real ping keeps going until you press Ctrl+C. Use -c 4 to stop after 4.)\x1b[0m" : "");
      }
      case "dig":
      case "nslookup":
      case "host": {
        const name = ops.filter((o) => !o.startsWith("+"))[0];
        if (!name) return err(cmd + ": missing name");
        const ip = DNS[name] || (stat(s, "/etc/hosts").content.match(new RegExp("^(\\S+)\\s+.*\\b" + name.replace(/\./g, "\\.") + "\\b", "m")) || [])[1];
        if (cmd === "nslookup") return ip ? "Server:\t\t10.0.0.10\nAddress:\t10.0.0.10#53\n\nName:\t" + name + "\nAddress: " + ip : err("** server can't find " + name + ": NXDOMAIN");
        if (cmd === "host") return ip ? name + " has address " + ip : err("Host " + name + " not found: 3(NXDOMAIN)");
        if (args.includes("+short")) return ip || "";
        return "; <<>> DiG 9.18.28 <<>> " + name + "\n;; global options: +cmd\n;; Got answer:\n;; ->>HEADER<<- opcode: QUERY, status: " + (ip ? "NOERROR" : "NXDOMAIN") + "\n\n;; QUESTION SECTION:\n;" + name + ".\t\t\tIN\tA\n" + (ip ? "\n;; ANSWER SECTION:\n" + name + ".\t\t300\tIN\tA\t" + ip + "\n" : "") + "\n;; SERVER: 10.0.0.10#53(10.0.0.10) (UDP)\n;; Query time: 3 msec";
      }
      case "ss":
      case "netstat": {
        if (cmd === "netstat") return err("Command 'netstat' not found. It's from the old net-tools package; use  ss -tulpn  instead.", 127);
        const L = listening(s);
        const showP = has("p") && root;
        return "Netid State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process\n" + L.map(({ port, proc }) => pad("tcp", 6) + pad("LISTEN", 7) + pad("0", 7) + pad("4096", 7) + pad("0.0.0.0:" + port, 20) + pad("0.0.0.0:*", 18) + (showP ? 'users:(("' + proc.cmd.split(/[\s:]/)[0].replace(/^\/usr\/s?bin\//, "") + '",pid=' + proc.pid + ",fd=6))" : "")).join("\n") + (has("p") && !root ? "\n\x1b[2m(Run with sudo to see which program owns each port.)\x1b[0m" : "");
      }
      case "curl": {
        if (!s.pkgs.curl) return err("Command 'curl' not found", 127);
        const url = ops[0];
        if (!url) return err("curl: try 'curl --help' for more information", 2);
        const m = url.match(/^(?:https?:\/\/)?([^/:]+)(?::(\d+))?/);
        const host = m[1], port = Number(m[2] || (url.startsWith("https") ? 443 : 80));
        const ip = resolve(s, host);
        if (!ip) return err("curl: (6) Could not resolve host: " + host, 6);
        if (ip === "127.0.0.1" || ip === "127.0.1.1" || ip === MY_IP) {
          const l = listening(s).find((x) => x.port === port);
          if (!l) return err("curl: (7) Failed to connect to " + host + " port " + port + " after 0 ms: Couldn't connect to server", 7);
          if (l.proc.http != null) { const body = typeof l.proc.http === "function" ? l.proc.http(s) : l.proc.http; return has("I") ? "HTTP/1.1 200 OK\nServer: " + (l.proc.server || "nginx") + "\nContent-Type: text/html" : String(body).replace(/\n$/, ""); }
          if (l.proc.svc === "nginx") return has("I") ? "HTTP/1.1 200 OK\nServer: nginx/1.24.0 (Ubuntu)\nContent-Type: text/html" : (stat(s, "/var/www/html/index.html") || stat(s, "/var/www/html/index.nginx-debian.html")).content.replace(/\n$/, "");
          return has("I") ? "HTTP/1.0 200 OK\nServer: SimpleHTTP/0.6 Python/3.12.3" : "<html><body><h1>Directory listing for /</h1></body></html>";
        }
        for (const hook of HTTP_HOOKS) { const body = hook(s, host, port, ip); if (body != null) return typeof body === "object" ? body : has("I") ? "HTTP/1.1 200 OK\nContent-Type: text/html" : String(body).replace(/\n$/, ""); }
        if (/^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/.test(ip)) return err("curl: (7) Failed to connect to " + host + " port " + port + " after 3 ms: Couldn't connect to server", 7);
        return has("I") ? "HTTP/2 200\ncontent-type: text/html; charset=UTF-8" : "<!doctype html><html><head><title>" + host + "</title></head>...</html>";
      }
      case "ufw": {
        if (!root) return err("ERROR: You need to be root to run this script (use sudo)");
        const verb = ops[0];
        const fw = s.fw;
        const rulesTable = (numbered) => "\nTo                         Action      From\n--                         ------      ----\n" + fw.rules.map((r, i) => (numbered ? "[" + lpad(i + 1, 2) + "] " : "") + pad(r.to, 27) + pad(r.action, 12) + "Anywhere").join("\n");
        if (verb === "status") return "Status: " + (fw.enabled ? "active" : "inactive") + (fw.enabled && args.includes("verbose") ? "\nLogging: on (low)\nDefault: deny (incoming), allow (outgoing), disabled (routed)" : "") + (fw.enabled && fw.rules.length ? rulesTable(args.includes("numbered")) : "");
        if (verb === "enable") { fw.enabled = true; return "Command may disrupt existing ssh connections. Proceed with operation (y|n)? y\nFirewall is active and enabled on system startup" + (fw.rules.some((r) => /^22\b|OpenSSH/.test(r.to)) ? "" : "\n\x1b[1;31mWarning: no rule allows SSH (22/tcp). On a real remote server you just locked yourself out!\x1b[0m"); }
        if (verb === "disable") { fw.enabled = false; return "Firewall stopped and disabled on system startup"; }
        if (verb === "default") return "Default incoming policy changed to '" + (ops[1] || "deny") + "'";
        if (verb === "allow" || verb === "deny") {
          let to = ops[1];
          if (!to) return err("ERROR: Need 'to' or 'from' clause");
          const names = { ssh: "22/tcp", http: "80/tcp", https: "443/tcp", OpenSSH: "OpenSSH", "Nginx Full": "Nginx Full", ftp: "21/tcp" };
          to = names[to] || to;
          if (!/^\d+(\/(tcp|udp))?$|^OpenSSH$|^Nginx/.test(to)) return err("ERROR: Bad port '" + to + "'");
          const action = verb === "allow" ? "ALLOW" : "DENY";
          const ex = fw.rules.find((r) => r.to === to);
          if (ex) { ex.action = action; return "Rule updated"; }
          fw.rules.push({ to, action });
          return fw.enabled ? "Rule added" : "Rules updated\n\x1b[2m(The firewall is still off. sudo ufw enable turns it on.)\x1b[0m";
        }
        if (verb === "delete") {
          const n = Number(ops[1]);
          if (n) { if (!fw.rules[n - 1]) return err("ERROR: Could not find rule '" + n + "'"); fw.rules.splice(n - 1, 1); return "Rule deleted"; }
          const to = ops[2]; const i = fw.rules.findIndex((r) => r.to === to || r.to === to + "/tcp");
          if (i < 0) return err("Could not delete non-existent rule"); fw.rules.splice(i, 1); return "Rule deleted";
        }
        return err("ERROR: Invalid syntax. Try ufw status, ufw allow 22/tcp, ufw enable");
      }
      // ----- find, disks, archives, cron -----
      case "find": {
        const start = ops[0] && !ops[0].startsWith("-") ? ops[0] : ".";
        const ni = args.indexOf("-name") >= 0 ? args.indexOf("-name") : args.indexOf("-iname");
        const ti = args.indexOf("-type"), zi = args.indexOf("-size");
        const re = ni >= 0 ? new RegExp("^" + args[ni + 1].replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$", args.includes("-iname") ? "i" : "") : null;
        let minSize = null;
        if (zi >= 0) { const m = (args[zi + 1] || "").match(/^\+(\d+)([kM]?)$/); if (m) minSize = Number(m[1]) * (m[2] === "M" ? 1048576 : m[2] === "k" ? 1024 : 512); }
        const base = norm(s, start), out = [], denied = [];
        walk(s, base, (path, node) => {
          if (re && !re.test(path.split("/").pop())) return;
          if (ti >= 0 && (args[ti + 1] === "f" ? node.type !== "file" : node.type !== "dir")) return;
          if (minSize != null && (node.type !== "file" || node.content.length < minSize)) return;
          out.push(start === "." ? "." + path.slice(base.length) || "." : path);
        }, (path) => denied.push("find: '" + path + "': Permission denied"), ctx);
        return out.concat(denied).join("\n");
      }
      case "du": {
        const targets = ops.length ? ops : ["."];
        return targets.map((t) => { const n = stat(s, norm(s, t)); return n ? (has("h") ? human(sizeOf(n)) : Math.ceil(sizeOf(n) / 1024)) + "\t" + t : "du: cannot access '" + t + "': No such file or directory"; }).join("\n");
      }
      case "df": {
        const used = s.disk.used + sizeOf(stat(s, "/var/backups")) / 1073741824;
        return "Filesystem      Size  Used Avail Use% Mounted on\n/dev/sda2        " + s.disk.size + "G  " + used.toFixed(1) + "G  " + (s.disk.size - used).toFixed(1) + "G  " + Math.round((used / s.disk.size) * 100) + "% /\ntmpfs           1.9G     0  1.9G   0% /dev/shm\n/dev/sda1       1.1G  6.1M  1.1G   1% /boot/efi";
      }
      case "tar": {
        const f = (flags[0] || "").replace(/^-/, "") + (ops[0] && /^[ctxzvfC]+$/.test(ops[0]) && !flags.length ? ops.shift() : "");
        const fi = args.indexOf(flags[0]);
        const archive = ops[0];
        if (!archive || !/f/.test(f)) return err("tar: You must give the archive name with f, e.g. tar -czf backup.tar.gz FOLDER");
        if (/c/.test(f)) {
          const items = ops.slice(1);
          if (!items.length) return err("tar: Cowardly refusing to create an empty archive");
          const pack = {}, listed = [];
          for (const it of items) {
            const p = norm(s, it), n = stat(s, p);
            if (!n) return err("tar: " + it + ": Cannot stat: No such file or directory");
            const rel = it.replace(/^\/+/, "");
            pack[rel] = JSON.parse(JSON.stringify(n));
            walk(s, p, (path) => listed.push(rel + path.slice(p.length) + (stat(s, path).type === "dir" ? "/" : "")));
          }
          const e = writeFile(s, norm(s, archive), "TARGZ1\n" + JSON.stringify(pack), ctx);
          if (e) return err("tar: " + e);
          return /v/.test(f) ? listed.join("\n") + (items.some((x) => x.startsWith("/")) ? "\ntar: Removing leading `/' from member names" : "") : items.some((x) => x.startsWith("/")) ? "tar: Removing leading `/' from member names" : "";
        }
        const r = readFile(archive);
        if (r.err) return r;
        if (!r.text.startsWith("TARGZ1\n")) return err("tar: This does not look like a tar archive");
        const pack = JSON.parse(r.text.slice(7));
        if (/t/.test(f)) { const out = []; Object.entries(pack).forEach(([rel, n]) => { const rec = (x, p) => { out.push(p + (x.type === "dir" ? "/" : "")); if (x.type === "dir") Object.entries(x.children).forEach(([k, c]) => rec(c, p + "/" + k)); }; rec(n, rel); }); return out.join("\n"); }
        if (/x/.test(f)) {
          const ci = args.indexOf("-C");
          const dest = norm(s, ci >= 0 ? args[ci + 1] : ".");
          const dn = stat(s, dest);
          if (!dn || dn.type !== "dir") return err("tar: " + (args[ci + 1] || ".") + ": Cannot open: No such file or directory");
          if (!can(s, dn, "w", ctx)) return err("tar: Cannot open: Permission denied");
          Object.entries(pack).forEach(([rel, n]) => {
            const parts = rel.split("/");
            let cur = dn;
            parts.slice(0, -1).forEach((p) => { cur.children[p] = cur.children[p] || dir({}, "rwxr-xr-x", who(s, ctx), who(s, ctx)); cur = cur.children[p]; });
            cur.children[parts[parts.length - 1]] = JSON.parse(JSON.stringify(n));
          });
          return "";
        }
        return err("tar: You must specify one of the '-ctx' options");
      }
      case "crontab": {
        if (has("l")) return s.crontab ? s.crontab.replace(/\n$/, "") : err("no crontab for " + s.user);
        if (has("e")) return { edit: { path: "crontab", content: s.crontab || "# m h  dom mon dow   command\n# Example: run backup.sh at 2:00 every night\n# 0 2 * * * /home/student/backup.sh\n" } };
        if (has("r")) { s.crontab = ""; return ""; }
        if (ops[0]) { const r = readFile(ops[0]); if (r.err) return r; const v = checkCron(r.text); if (v) return err(v); s.crontab = r.text; return ""; }
        return err("usage: crontab -l | -e | -r | FILE");
      }
      // ----- editing and scripts -----
      case "nano":
      case "vi":
      case "vim": {
        if (!ops[0]) return err(cmd + ": give a file name, e.g. nano script.sh");
        const p = norm(s, ops[0]), n = stat(s, p);
        if (n && n.type === "dir") return err(cmd + ": " + ops[0] + " is a directory");
        if (n && !can(s, n, "r", ctx)) return err(cmd + ": " + ops[0] + ": Permission denied");
        return { edit: { path: p, content: n ? n.content : "", root: !!(ctx && ctx.root) } };
      }
      case "bash":
      case "sh": {
        if (!ops[0]) return err("This lab doesn't start a second interactive shell. Run a script: bash script.sh");
        const r = readFile(ops[0]);
        if (r.err) return r;
        return runScript(s, r.text, ops.slice(1), ctx, ops[0]);
      }
      case "test":
      case "[": return ok("", testExpr(s, cmd === "[" ? args.slice(0, -1) : args, ctx) ? 0 : 1);
      // ----- sudo and root -----
      case "su": return err("su: Authentication failure (the root account has no password on Ubuntu; use sudo -i)");
      case "exit": if (s.rootShell) { s.rootShell = false; s.cwd = s.home; return "logout"; } return "\x1b[2m(This would log you out. The lab keeps you signed in.)\x1b[0m";
      default:
        if (cmd && (cmd.startsWith("./") || cmd.startsWith("~/"))) {
          const p = norm(s, cmd), n = stat(s, p);
          if (!n) return err("bash: " + cmd + ": No such file or directory", 127);
          if (!can(s, n, "x", ctx) || !n.mode.includes("x")) return err("bash: " + cmd + ": Permission denied (make it runnable: chmod +x " + cmd.slice(2) + ")", 126);
          return runScript(s, n.content, args, ctx, cmd.slice(2));
        }
        if (cmd && cmd.startsWith("/")) {
          const n = stat(s, cmd);
          if (n && n.type === "file" && n.mode.includes("x")) return runScript(s, n.content, args, ctx, cmd);
        }
        return err(cmd + ": command not found", 127);
    }
  }

  function resolve(s, host) {
    if (/^(\d{1,3}\.){3}\d{1,3}$/.test(host)) return host;
    if (host === "localhost") return "127.0.0.1";
    const m = stat(s, "/etc/hosts").content.match(new RegExp("^(\\S+)\\s+(?:.*\\s)?" + host.replace(/\./g, "\\.") + "(\\s|$)", "m"));
    if (m) return m[1];
    return DNS[host] || DNS[host + ".corp.local"] || null;
  }

  function walk(s, base, fn, onDenied, ctx) {
    const n = stat(s, base);
    if (!n) return;
    fn(base, n);
    if (n.type !== "dir") return;
    if (!can(s, n, "r", ctx)) { if (onDenied) onDenied(base); return; }
    Object.keys(n.children).sort().forEach((k) => walk(s, (base === "/" ? "" : base) + "/" + k, fn, onDenied, ctx));
  }

  function checkCron(text) {
    const bad = toLines(text).map((l, i) => [i + 1, l.trim()]).filter(([, l]) => l && !l.startsWith("#") && !/^(@(reboot|daily|hourly|weekly|monthly)\s+\S|(\S+\s+){5}\S)/.test(l));
    return bad.length ? 'crontab: errors in crontab file, can\'t install.\n"-":' + bad[0][0] + ": bad minute (a schedule needs 5 fields: minute hour day-of-month month day-of-week, then the command)" : "";
  }

  function testExpr(s, a, ctx) {
    if (a[0] === "!") return !testExpr(s, a.slice(1), ctx);
    if (a.length === 2) {
      const [op, v] = a, n = stat(s, norm(s, v || ""));
      if (op === "-f") return !!n && n.type === "file";
      if (op === "-d") return !!n && n.type === "dir";
      if (op === "-e") return !!n;
      if (op === "-z") return !v;
      if (op === "-n") return !!v;
      if (op === "-x") return !!n && n.mode.includes("x");
    }
    if (a.length === 3) {
      const [x, op, y] = a;
      const nx = Number(x), ny = Number(y);
      switch (op) {
        case "=": case "==": return x === y;
        case "!=": return x !== y;
        case "-eq": return nx === ny; case "-ne": return nx !== ny;
        case "-gt": return nx > ny; case "-lt": return nx < ny;
        case "-ge": return nx >= ny; case "-le": return nx <= ny;
      }
    }
    if (a.length === 1) return !!a[0];
    return false;
  }

  /** Run a bash script: variables, $1..$9, if/elif/else/fi, for/do/done, exit, comments. */
  function runScript(s, text, argv, ctx, name) {
    const vars = { "#": String(argv.length), "@": argv.join(" "), 0: name || "script" };
    argv.forEach((a, i) => (vars[i + 1] = a));
    // split into statements: lines, then ; outside quotes, separating "then"/"do"
    const stmts = [];
    toLines(text).forEach((line, ln) => {
      const t = line.replace(/^\s+/, "");
      if (!t || t.startsWith("#")) return;
      splitOutside(t.replace(/\s+#[^'"]*$/, ""), ";").forEach((part) => {
        let p = part.trim();
        if (!p) return;
        const m = p.match(/^(then|do|else)\s+(.+)$/);
        if (m) { stmts.push({ t: m[1], ln }); p = m[2]; }
        stmts.push({ t: p, ln });
      });
    });
    let i = 0;
    function parse(ends) {
      const body = [];
      while (i < stmts.length) {
        const st = stmts[i];
        const head = st.t.split(/\s+/)[0];
        if (ends.includes(head)) return body;
        i++;
        if (head === "if" || head === "elif") {
          const node = { k: "if", branches: [] };
          let cond = st.t.replace(/^(if|elif)\s+/, "");
          for (;;) {
            if (stmts[i] && stmts[i].t === "then") i++;
            const blk = parse(["elif", "else", "fi"]);
            node.branches.push({ cond, blk });
            const nx = stmts[i];
            if (!nx) break;
            if (nx.t.startsWith("elif")) { cond = nx.t.replace(/^elif\s+/, ""); i++; continue; }
            if (nx.t === "else") { i++; node.branches.push({ cond: null, blk: parse(["fi"]) }); }
            i++; // fi
            break;
          }
          body.push(node);
        } else if (head === "for") {
          const m = st.t.match(/^for\s+(\w+)\s+in\s+(.*)$/);
          if (stmts[i] && stmts[i].t === "do") i++;
          const blk = parse(["done"]);
          i++;
          body.push({ k: "for", v: m ? m[1] : "x", list: m ? m[2] : "", blk, ln: st.ln });
        } else if (head === "while") {
          if (stmts[i] && stmts[i].t === "do") i++;
          parse(["done"]); i++;
          body.push({ k: "cmd", t: "echo 'while loops are not supported in this lab; use for'", ln: st.ln });
        } else body.push({ k: "cmd", t: st.t, ln: st.ln });
      }
      return body;
    }
    const prog = parse([]);
    const out = [];
    let exitCode = 0, stop = false, steps = 0;
    const evalCond = (c) => { const r = runLine(s, c, vars, { ctx, quiet: true }); return (r && typeof r === "object" ? r.status || (r.err ? 1 : 0) : 0) === 0; };
    function exec2(nodes) {
      for (const n of nodes) {
        if (stop || ++steps > 500) return;
        if (n.k === "if") { for (const b of n.branches) { if (b.cond == null || evalCond(b.cond)) { exec2(b.blk); break; } } continue; }
        if (n.k === "for") { const items = words(expand(s, n.list, vars)); for (const it of items) { vars[n.v] = it; exec2(n.blk); if (stop) return; } continue; }
        const line = n.t;
        const ex = line.match(/^exit(?:\s+(\d+))?$/);
        if (ex) { exitCode = Number(ex[1] || 0); stop = true; return; }
        const r = runLine(s, line, vars, { ctx, script: true });
        if (r == null) continue;
        if (typeof r === "object") {
          if (r.clear) continue;
          if (r.err) out.push((name || "script") + ": line " + (n.ln + 1) + ": " + plain(r.err));
          else if (r.text) out.push(plain(r.text));
          exitCode = r.status || (r.err ? 1 : 0);
        } else if (r !== "") out.push(plain(r));
      }
    }
    exec2(prog);
    return ok(out.join("\n"), exitCode);
  }

  /** Run one command line: variables, assignments, sudo, pipes and > / >> redirection. */
  function runLine(s, raw, vars, opt) {
    opt = opt || {};
    let line = raw.trim();
    if (!line) return "";
    // VAR=value (no spaces) sets a variable
    const asg = line.match(/^([A-Za-z_]\w*)=(.*)$/);
    if (asg) {
      const v = words(expand(s, asg[2], vars)).join(" ");
      if (vars && opt.script) vars[asg[1]] = v; else s.vars[asg[1]] = v;
      return "";
    }
    // && and || between commands
    const andParts = line.split(/\s+&&\s+/);
    if (andParts.length > 1) {
      let last = "";
      for (const p of andParts) { last = runLine(s, p, vars, opt); const st = last && typeof last === "object" ? last.status || (last.err ? 1 : 0) : 0; if (st) return last; if (!opt.quiet && last && !opt.script) { /* show output of each */ } }
      return last;
    }
    line = expand(s, line, vars);
    let ctx = opt.ctx || null;
    // sudo
    let sudoNote = "";
    if (/^sudo(\s|$)/.test(line)) {
      if (!inGroup(s, s.user, sudoGroup(s)) && !s.rootShell) return { err: (s.profile === "mac" ? "Password:\n" : "[sudo] password for " + s.user + ": \n") + s.user + " is not in the sudoers file.", status: 1 };
      const rest = line.replace(/^sudo\s*/, "");
      if (!rest) return { err: "usage: sudo COMMAND", status: 1 };
      if (rest === "-l") return "User " + s.user + " may run the following commands on web01:\n    (ALL : ALL) ALL";
      if (rest === "-i" || rest === "su" || rest === "su -" || rest === "-s") { s.rootShell = true; s.cwd = "/root"; return s.sudoUsed ? "" : (s.sudoUsed = true, "[sudo] password for " + s.user + ": "); }
      if (!s.sudoUsed && !opt.quiet) { sudoNote = (s.profile === "mac" ? "Password:" : "[sudo] password for " + s.user + ":") + " \x1b[2m(accepted: this lab fills it in)\x1b[0m\n"; s.sudoUsed = true; }
      line = rest;
      ctx = { root: true };
    }
    const segs = splitOutside(line, "|");
    let redirect = null;
    const lastSeg = segs[segs.length - 1];
    let q = null, at = -1;
    for (let i = 0; i < lastSeg.length; i++) {
      const ch = lastSeg[i];
      if (q) { if (ch === q) q = null; continue; }
      if (ch === '"' || ch === "'") { q = ch; continue; }
      if (ch === ">" && lastSeg[i - 1] !== "2") { at = i; break; }
    }
    if (at >= 0) {
      const append = lastSeg[at + 1] === ">";
      const target = lastSeg.slice(at + (append ? 2 : 1)).trim();
      if (!target) return { err: "bash: syntax error near unexpected token `newline'", status: 2 };
      segs[segs.length - 1] = lastSeg.slice(0, at).trim();
      redirect = { append, path: norm(s, target), name: target };
    }
    let out = null, status = 0;
    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i].replace(/\s+2>\s*\/dev\/null\s*$/, "").replace(/\s+2>&1\s*$/, "");
      let sctx = ctx;
      let argv = words(seg);
      if (argv[0] === "sudo" && inGroup(s, s.user, sudoGroup(s))) { argv = argv.slice(1); sctx = { root: true }; }
      if (argv[0] && s.aliases[argv[0]] && !opt.noAlias) argv = words(s.aliases[argv[0]]).concat(argv.slice(1));
      argv = globArgs(s, seg, argv);
      const r = exec(s, argv, i === 0 ? null : out == null ? "" : plain(typeof out === "object" ? out.text || "" : out), sctx);
      if (r && r.err) return Object.assign({}, r, { err: sudoNote + r.err });
      if (r && r.clear) return r;
      if (r && r.edit) { s.edit = r.edit; return r; }
      status = r && typeof r === "object" ? r.status || 0 : 0;
      out = r;
    }
    const text = out && typeof out === "object" ? out.text : out;
    if (redirect) {
      const e = writeFile(s, redirect.path, plain(text || "") ? plain(text) + "\n" : "", ctx, redirect.append);
      if (e) return { err: "bash: " + redirect.name + ": " + e.split(": ").pop(), status: 1 };
      return ok(sudoNote.replace(/\n$/, ""), status);
    }
    if (sudoNote) return ok(sudoNote + (text || ""), status);
    return out && typeof out === "object" ? out : ok(text, status);
  }

  /** Entry point for the terminal. */
  function run(s, line) {
    const raw = line.trim();
    s.last = { cmd: raw };
    if (!raw) return "";
    s.history.push(raw);
    const r = runLine(s, raw, null, {});
    const text = r && typeof r === "object" ? (r.err ? r.err : r.text) : r;
    s.last.out = plain(text || "");
    s.status = r && typeof r === "object" ? (r.status != null ? r.status : r.err ? 1 : 0) : 0;
    s.last.status = s.status;
    if (r && typeof r === "object" && (r.clear || r.edit)) return r;
    if (r && typeof r === "object" && r.err) return { err: r.err };
    return text || "";
  }

  /** Save from the nano editor. */
  function saveEdit(s, path, content) {
    const ed = s.edit || {};
    if (path === "crontab") { const v = checkCron(content); if (v) return { err: v }; s.crontab = content; s.edit = null; return { ok: "crontab: installing new crontab" }; }
    const e = writeFile(s, path, content.endsWith("\n") || !content ? content : content + "\n", ed.root ? { root: true } : null);
    if (e) return /No such file/.test(e) ? { err: "[ Error writing " + path + ": No such file or directory ] (make the folder first with mkdir)" } : { err: "[ Error writing " + path + ": Permission denied ]" + (ed.root ? "" : " (open it with sudo nano)") };
    s.edit = null;
    return { ok: "[ Wrote " + toLines(content).length + " lines ]" };
  }

  /** Tab completion: commands first, then file names. */
  function complete(s, line) {
    const parts = line.split(/\s+/);
    const word = parts[parts.length - 1];
    if (parts.length === 1 || (parts.length === 2 && parts[0] === "sudo")) return commandsFor(s).filter((c) => c.startsWith(word));
    if (parts[0] === "systemctl" && parts.length === 2) return ["status", "start", "stop", "restart", "enable", "disable", "is-active"].filter((c) => c.startsWith(word));
    if ((parts[0] === "systemctl" || parts[1] === "systemctl") && parts.length >= 3) return Object.keys(s.services).filter((c) => c.startsWith(word));
    const slash = word.lastIndexOf("/");
    const base = slash >= 0 ? word.slice(0, slash + 1) : "";
    const frag = word.slice(slash + 1);
    const d = stat(s, norm(s, base || "."));
    if (!d || d.type !== "dir") return [];
    return Object.keys(d.children).filter((k) => k.startsWith(frag) && (frag.startsWith(".") || !k.startsWith("."))).map((k) => base + k + (d.children[k].type === "dir" ? "/" : ""));
  }

  const shortCwd = (s) => (s.rootShell ? s.cwd.replace(/^\/(var\/)?root/, "~") : s.cwd.startsWith(s.home) ? "~" + s.cwd.slice(s.home.length) : s.cwd);
  const prompt = (s) => s.profile === "mac" ? (s.rootShell ? "\x1b[1;31mroot@" + s.host + "\x1b[0m " + shortCwd(s) + " # " : s.user + "@" + s.host + " \x1b[1;34m" + (s.cwd === s.home ? "~" : shortCwd(s).split("/").pop() || "/") + "\x1b[0m % ") : s.rootShell ? "\x1b[1;31mroot@" + s.host + "\x1b[0m:\x1b[1;34m" + shortCwd(s) + "\x1b[0m# " : "\x1b[1;32m" + s.user + "@" + s.host + "\x1b[0m:\x1b[1;34m" + shortCwd(s) + "\x1b[0m$ ";
  const title = (s) => (s.rootShell ? "root" : s.user) + "@" + s.host + ": " + shortCwd(s);
  const ubuntuBanner = "Welcome to Ubuntu 24.04 LTS (GNU/Linux 6.8.0-45-generic x86_64)\n\n  This is a practice server. Nothing you do here can break anything.\n  Type \x1b[1mhelp\x1b[0m to see the commands, or \x1b[1mman ls\x1b[0m to read about one.\n\nLast login: Sat Nov 29 08:58:10 2026 from 10.40.12.8";

  /** Lesson setup helpers. */
  const grantSudo = (s) => { if (!s.users.student.groups.includes("sudo")) s.users.student.groups.push("sudo"); syncAccounts(s); };
  function addProc(s, p) { const proc = Object.assign({ pid: s.nextPid++, cpu: 0.1, mem: 0.2 }, p); s.procs.push(proc); return proc; }
  function install(s, pkg) { grantSudo(s); s.aptUpdated = true; const was = s.sudoUsed; runLine(s, "sudo apt install " + pkg, null, { quiet: true }); s.sudoUsed = was; }
  function put(s, path, content, mode, owner) {
    const p = norm(s, path);
    const segs = p.split("/").filter(Boolean); let cur = "";
    for (const d of segs.slice(0, -1)) { cur += "/" + d; if (!stat(s, cur)) { const pp = parentOf(s, cur); pp.parent.children[pp.name] = dir({}, "rwxr-xr-x", owner || "student", s.profile === "mac" ? "staff" : owner || "student"); } }
    const { parent, name } = parentOf(s, p);
    parent.children[name] = file(content, mode || "rw-r--r--", owner || "student", owner && owner !== "student" ? owner : "student");
  }

  const banner = (s) => (s && s.profile === "mac" && HTC.sim.macos ? HTC.sim.macos.banner : ubuntuBanner);
  HTC.sim.linux = { create, run, stat, prompt, title, complete, banner, octal, saveEdit, grantSudo, addProc, install, put, syncAccounts, norm, register, httpHook, EXT, runLine, ownTree, writeFile, parentOf, dir, file, can, who, toLines, plain, words, walk, listening, fmtDate, svcStart, svcStop, lpad, pad, human, sizeOf };
})(window.HTC);
