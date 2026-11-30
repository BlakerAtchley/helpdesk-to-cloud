// Docker, added to the Ubuntu shell simulator as `docker` (with `docker compose`).
// Images come from a small "Docker Hub" catalog or from your own Dockerfile; containers
// have names, ports, environment variables, volumes and networks. Published ports really
// answer `curl localhost:PORT`, and containers on the same network reach each other by name.
(function (HTC) {
  "use strict";
  const L = () => HTC.sim.linux;
  const OFF = "\x1b[0m", DIM = "\x1b[2m";
  const NGINX_PAGE = "<!DOCTYPE html>\n<html>\n<head><title>Welcome to nginx!</title></head>\n<body><h1>Welcome to nginx!</h1><p>If you see this page, the nginx web server is successfully installed and working.</p></body>\n</html>\n";

  // Docker Hub, as far as this lab is concerned
  const HUB = {
    "hello-world": { tags: ["latest"], size: 0.0133, kind: "hello", cmd: ["/hello"] },
    nginx: { tags: ["latest", "alpine", "1.27"], size: 192, sizes: { alpine: 47.9 }, kind: "nginx", port: 80, html: "/usr/share/nginx/html" },
    httpd: { tags: ["latest", "2.4"], size: 148, kind: "httpd", port: 80, html: "/usr/local/apache2/htdocs" },
    python: { tags: ["3.12-slim", "3.12", "latest"], size: 130, sizes: { "3.12": 1020, latest: 1020 }, kind: "python" },
    postgres: { tags: ["16", "latest"], size: 432, kind: "postgres", port: 5432 },
    redis: { tags: ["7", "latest"], size: 117, kind: "redis", port: 6379 },
    alpine: { tags: ["3.20", "latest"], size: 7.8, kind: "os" },
    ubuntu: { tags: ["24.04", "latest"], size: 78.1, kind: "os" },
    busybox: { tags: ["latest"], size: 4.3, kind: "os" },
  };

  function D(s) {
    if (s.docker) return s.docker;
    s.docker = { images: {}, containers: [], volumes: {}, networks: { bridge: { driver: "bridge", builtin: true }, host: { driver: "host", builtin: true }, none: { driver: "null", builtin: true } }, logins: {}, registry: {}, n: 0 };
    if (s.groupIds && s.groupIds.docker == null) s.groupIds.docker = 988;
    if (s.services && !s.services.docker) { s.services.docker = { active: true, enabled: true, failed: false }; s.services.containerd = { active: true, enabled: true, failed: false }; }
    if (s.procs && !s.procs.some((p) => p.svc === "docker")) s.procs.push({ pid: 901, user: "root", cpu: 0.2, mem: 1.8, cmd: "/usr/bin/dockerd -H fd:// --containerd=/run/containerd/containerd.sock", svc: "docker" });
    if (s.journal) s.journal.docker = ["Nov 29 06:00:04 web01 dockerd[901]: API listen on /run/docker.sock"];
    return s.docker;
  }
  const hex = (s, n) => { let h = (Math.imul(++D(s).n + 7, 2654435761) >>> 0).toString(16); while (h.length < (n || 12)) h += (Math.imul(h.length + D(s).n, 40503) >>> 0).toString(16); return h.slice(0, n || 12); };
  const NAMES_A = ["brave", "calm", "eager", "jolly", "keen", "lucid", "quirky", "sharp", "tender", "vivid"], NAMES_B = ["turing", "hopper", "lovelace", "knuth", "ritchie", "torvalds", "hamilton", "babbage", "shannon", "liskov"];
  const ref = (name) => { name = name || ""; const at = name.lastIndexOf(":"); return at > name.lastIndexOf("/") ? name : name + ":latest"; };
  const sizeStr = (mb) => (mb < 1 ? (mb * 1000).toFixed(1) + "kB" : mb >= 1000 ? (mb / 1000).toFixed(2) + "GB" : mb.toFixed(1) + "MB");
  const ago = (n, s) => { const d = D(s).n - n; return d < 2 ? "3 seconds ago" : d < 6 ? d * 9 + " seconds ago" : Math.round(d / 4) + " minutes ago"; };

  function hubImage(s, name) {
    const r = ref(name), [repo, tag] = [r.slice(0, r.lastIndexOf(":")), r.slice(r.lastIndexOf(":") + 1)];
    const base = repo.replace(/^(docker\.io\/)?(library\/)?/, "");
    const h = HUB[base];
    if (h && h.tags.includes(tag)) {
      const files = {};
      if (h.kind === "nginx") files[h.html + "/index.html"] = NGINX_PAGE;
      if (h.kind === "httpd") files[h.html + "/index.html"] = "<html><body><h1>It works!</h1></body></html>\n";
      files["/etc/os-release"] = h.kind === "os" && base === "ubuntu" ? 'PRETTY_NAME="Ubuntu 24.04.1 LTS"\n' : 'PRETTY_NAME="' + (tag === "alpine" || base === "alpine" ? "Alpine Linux v3.20" : "Debian GNU/Linux 12 (bookworm)") + '"\n';
      return { ref: base + ":" + tag, id: hex(s), size: (h.sizes && h.sizes[tag]) || h.size, kind: h.kind, port: h.port, html: h.html, files, env: {}, workdir: "/", cmd: h.cmd || (h.kind === "nginx" ? ["/docker-entrypoint.sh", "nginx", "-g", "daemon off;"] : h.kind === "postgres" ? ["docker-entrypoint.sh", "postgres"] : h.kind === "redis" ? ["docker-entrypoint.sh", "redis-server"] : h.kind === "httpd" ? ["httpd-foreground"] : null), n: D(s).n, layers: Math.max(1, Math.round(((h.sizes && h.sizes[tag]) || h.size) / 40)) };
    }
    if (D(s).registry[r]) return JSON.parse(JSON.stringify(D(s).registry[r]));
    return null;
  }
  function pull(s, name, out) {
    const r = ref(name);
    if (D(s).images[r]) return D(s).images[r];
    const needsLogin = /\.azurecr\.io\//.test(r) && !D(s).logins[r.split("/")[0]];
    const img = needsLogin ? null : hubImage(s, r);
    if (!img) return { err: "Error response from daemon: pull access denied for " + r.slice(0, r.lastIndexOf(":")) + ", repository does not exist or may require 'docker login': denied: requested access to the resource is denied" };
    img.ref = r;
    D(s).images[r] = img;
    if (out) out.push(r.slice(r.lastIndexOf(":") + 1) + ": Pulling from " + (r.includes("/") ? r.slice(0, r.lastIndexOf(":")) : "library/" + r.slice(0, r.lastIndexOf(":"))), ...Array.from({ length: img.layers }, (_, i) => hex(s) + ": Pull complete"), "Digest: sha256:" + hex(s, 64), "Status: Downloaded newer image for " + r);
    return img;
  }

  // ---------- containers ----------
  const findC = (s, key) => D(s).containers.find((c) => c.name === key || c.id.startsWith(key));
  const hostPortBusy = (s, port, except) => s.procs.some((p) => p.port === port && (except == null || p.cid !== except)) || D(s).containers.some((c) => c.id !== except && c.state === "running" && c.ports.some(([h]) => h === port));
  function cfs(s, c, path) {
    const m = c.mounts.find((m) => path === m.dst || path.startsWith(m.dst + "/"));
    if (m) {
      const relp = path.slice(m.dst.length).replace(/^\//, "");
      if (m.type === "volume") return { get: () => D(s).volumes[m.src].data[relp], set: (v) => (D(s).volumes[m.src].data[relp] = v), list: () => Object.keys(D(s).volumes[m.src].data).filter((k) => !relp || k.startsWith(relp + "/")).map((k) => k.slice(relp ? relp.length + 1 : 0).split("/")[0]) };
      const hostP = m.src + (relp ? "/" + relp : "");
      return { get: () => { const n = L().stat(s, hostP); return n && n.type === "file" ? n.content : undefined; }, set: (v) => L().writeFile(s, hostP, v, { root: true }), list: () => { const n = L().stat(s, m.src + (relp ? "/" + relp : "")); return n && n.type === "dir" ? Object.keys(n.children) : []; } };
    }
    return { get: () => c.fs[path], set: (v) => (c.fs[path] = v), list: () => Object.keys(c.fs).filter((k) => k.startsWith(path.replace(/\/$/, "") + "/")).map((k) => k.slice(path.replace(/\/$/, "").length + 1).split("/")[0]) };
  }
  function webBody(s, c) {
    const img = c.img;
    if (img.kind === "nginx" || img.kind === "httpd") return cfs(s, c, img.html + "/index.html").get() || "<html><body><h1>403 Forbidden</h1></body></html>";
    if (img.kind === "app") { const html = Object.keys(c.fs).find((k) => k.endsWith(".html")); const page = html ? cfs(s, c, html).get() : "OK"; return String(page).replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => c.env[k] || ""); }
    return "";
  }
  /** Decide what happens when a container starts: logs, exit code, listening port. */
  function boot(s, c) {
    const img = c.img, k = img.kind;
    c.logs = c.logs || [];
    const cmd = c.cmd && c.cmd.length ? c.cmd : img.cmd || [];
    const exit = (code, lines) => { c.state = "exited"; c.exit = code; c.logs.push(...lines); return code; };
    if (k === "hello") return exit(0, ["", "Hello from Docker!", "This message shows that your installation appears to be working correctly.", "", "To generate this message, Docker took the following steps:", " 1. The Docker client contacted the Docker daemon.", " 2. The Docker daemon pulled the \"hello-world\" image from the Docker Hub.", " 3. The Docker daemon created a new container from that image which runs the", "    executable that produces the output you are currently reading.", " 4. The Docker daemon streamed that output to the Docker client, which sent it", "    to your terminal.", ""]);
    if (k === "postgres") {
      if (!c.env.POSTGRES_PASSWORD) return exit(1, ["Error: Database is uninitialized and superuser password is not specified.", "       You must specify POSTGRES_PASSWORD to a non-empty value for the", "       superuser. For example, \"-e POSTGRES_PASSWORD=password\" on \"docker run\"."]);
      c.state = "running"; c.logs.push("PostgreSQL init process complete; ready for start up.", "LOG:  listening on IPv4 address \"0.0.0.0\", port 5432", "LOG:  database system is ready to accept connections"); return 0;
    }
    if (k === "redis") { c.state = "running"; c.logs.push("1:M * Server initialized", "1:M * Ready to accept connections tcp"); return 0; }
    if (k === "nginx") { c.state = "running"; c.logs.push("/docker-entrypoint.sh: Configuration complete; ready for start up", "nginx: [notice] start worker processes"); return 0; }
    if (k === "httpd") { c.state = "running"; c.logs.push("AH00094: Command line: 'httpd -D FOREGROUND'"); return 0; }
    if (k === "app") {
      const need = (img.needsEnv || []).filter((e) => !c.env[e]);
      if (need.length) return exit(1, ["Traceback (most recent call last):", "  File \"/app/" + (img.main || "app.py") + "\", line 4, in <module>", "    " + need[0] + " = os.environ[\"" + need[0] + "\"]", "KeyError: '" + need[0] + "'"]);
      c.state = "running"; c.logs.push("Serving HTTP on 0.0.0.0 port " + (img.port || 8000) + " ..."); return 0;
    }
    // plain OS / python images run their command and stop
    const line = cmd.join(" ");
    if (!line || /^(sh|bash|python3?)$/.test(line)) return exit(0, []);
    if (/^python3? -m http\.server/.test(line)) { c.state = "running"; img.port = Number(cmd[cmd.length - 1]) || 8000; c.logs.push("Serving HTTP on 0.0.0.0 port " + img.port + " (http://0.0.0.0:" + img.port + "/) ..."); return 0; }
    if (/^sleep\b/.test(line)) { c.state = "running"; return 0; }
    return exit(0, [inside(s, c, cmd).text]);
  }
  function startNet(s, c) {
    s.procs = s.procs.filter((p) => p.cid !== c.id);
    if (c.state !== "running") return;
    c.ports.forEach(([h, cp]) => s.procs.push({ pid: s.nextPid++, user: "root", cpu: 0, mem: 0.1, cmd: "/usr/bin/docker-proxy -proto tcp -host-ip 0.0.0.0 -host-port " + h + " -container-port " + cp, port: h, cid: c.id, server: c.img.kind === "httpd" ? "Apache/2.4.62 (Unix)" : c.img.kind === "app" ? "SimpleHTTP/0.6 Python/3.12" : "nginx/1.27.3", http: (cp === (c.img.port || 80) || c.img.kind === "app") ? () => webBody(s, c) : "" }));
  }
  const netOf = (c) => c.network || "bridge";
  function peer(s, c, host) {
    if (netOf(c) === "bridge") return null; // the default bridge has no name lookup
    return D(s).containers.find((o) => o.state === "running" && netOf(o) === netOf(c) && (o.name === host || o.alias === host));
  }
  /** A command run inside a container (docker exec / docker run IMAGE CMD). */
  function inside(s, c, argv) {
    let a = argv.slice();
    if ((a[0] === "sh" || a[0] === "bash") && a[1] === "-c") a = L().words(a.slice(2).join(" "));
    const [cmd, ...rest] = a;
    const ok = (t) => ({ text: t });
    switch (cmd) {
      case "hostname": return ok(c.id.slice(0, 12));
      case "whoami": return ok("root");
      case "pwd": return ok(c.img.workdir || "/");
      case "env": return ok(["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin", "HOSTNAME=" + c.id.slice(0, 12)].concat(Object.entries(c.env).map(([k, v]) => k + "=" + v)).join("\n"));
      case "echo": {
        const gt = rest.indexOf(">");
        if (gt >= 0) { cfs(s, c, rest[gt + 1]).set(rest.slice(0, gt).join(" ") + "\n"); return ok(""); }
        return ok(rest.join(" "));
      }
      case "cat": { const v = cfs(s, c, rest[0] || "").get(); return v == null ? { err: "cat: can't open '" + rest[0] + "': No such file or directory" } : ok(v.replace(/\n$/, "")); }
      case "ls": { const p = rest.filter((x) => !x.startsWith("-"))[0] || c.img.workdir || "/"; const items = Array.from(new Set(cfs(s, c, p).list())).sort(); return ok(items.join("  ")); }
      case "ps": return ok("PID   USER     TIME  COMMAND\n    1 root      0:00 " + ((c.cmd && c.cmd.join(" ")) || (c.img.cmd || [c.img.kind]).join(" ")) + "\n   " + (7 + c.logs.length) + " root      0:00 ps");
      case "ping": {
        const host = rest.filter((x) => !x.startsWith("-") && !/^\d+$/.test(x))[0];
        const o = peer(s, c, host);
        if (!o) return { err: "ping: bad address '" + host + "'" + (netOf(c) === "bridge" ? "\n" + DIM + "(Containers on the default bridge network can't find each other by name. Put them on a network you create: docker network create NAME)" + OFF : "") };
        const ip = "172.18.0." + (2 + D(s).containers.indexOf(o));
        return ok("PING " + host + " (" + ip + "): 56 data bytes\n64 bytes from " + ip + ": seq=0 ttl=64 time=0.081 ms\n64 bytes from " + ip + ": seq=1 ttl=64 time=0.094 ms\n\n--- " + host + " ping statistics ---\n2 packets transmitted, 2 packets received, 0% packet loss");
      }
      case "curl":
      case "wget": {
        const url = rest.filter((x) => !x.startsWith("-"))[0] || "";
        const m = url.match(/^(?:https?:\/\/)?([^/:]+)(?::(\d+))?/);
        const o = m && peer(s, c, m[1]);
        if (!o) return { err: (cmd === "curl" ? "curl: (6) Could not resolve host: " : "wget: bad address '") + (m ? m[1] : url) + (cmd === "wget" ? "'" : "") };
        return ok(webBody(s, o).replace(/\n$/, ""));
      }
      case "cat-os":
      case "uname": return ok("Linux");
      case "python":
      case "python3": return ok(rest[0] === "--version" || rest[0] === "-V" ? "Python 3.12.8" : rest[0] === "-c" ? String(rest.slice(1).join(" ").match(/print\((["'])(.*)\1\)/) ? RegExp.$2 : "") : "");
      case "nginx": return ok(rest[0] === "-v" ? "nginx version: nginx/1.27.3" : "");
      case "psql": return ok(c.img.kind === "postgres" ? " ?column? \n----------\n        1\n(1 row)" : "");
      case "redis-cli": return ok(c.img.kind === "redis" ? (rest[0] || "").toUpperCase() === "PING" ? "PONG" : "OK" : "");
    }
    return { err: "OCI runtime exec failed: exec failed: unable to start container process: exec: \"" + cmd + "\": executable file not found in $PATH: unknown" };
  }

  function parseRun(args) {
    const o = { ports: [], env: {}, vols: [], name: null, detach: false, rm: false, network: null, cmd: [] };
    let i = 0;
    const takes = ["-p", "--publish", "-e", "--env", "-v", "--volume", "--name", "--network", "--net", "--restart", "-w", "--workdir", "--hostname", "-h", "--env-file", "-m", "--memory", "--cpus", "--user", "-u", "--entrypoint", "--mount"];
    for (; i < args.length; i++) {
      let a = args[i];
      if (!a.startsWith("-")) break;
      let v = null;
      if (a.includes("=") && a.startsWith("--")) { v = a.slice(a.indexOf("=") + 1); a = a.slice(0, a.indexOf("=")); }
      if (takes.includes(a)) { if (v == null) v = args[++i]; }
      else if (/^-[a-z]{2,}$/.test(a)) { if (a.includes("d")) o.detach = true; continue; }
      if (a === "-d" || a === "--detach") o.detach = true;
      else if (a === "--rm") o.rm = true;
      else if (a === "-p" || a === "--publish") { const m = String(v).match(/^(?:[\d.]+:)?(\d+):(\d+)(\/tcp)?$/); if (!m) return { err: "docker: invalid publish opts format (should be name=value but got '" + v + "').\nUse -p HOSTPORT:CONTAINERPORT, for example -p 8080:80" }; o.ports.push([Number(m[1]), Number(m[2])]); }
      else if (a === "-e" || a === "--env") { const m = String(v).match(/^(\w+)=(.*)$/); if (m) o.env[m[1]] = m[2]; }
      else if (a === "-v" || a === "--volume") { const [src, dst] = String(v).split(":"); if (!dst) return { err: "docker: invalid volume specification: '" + v + "'. Use -v NAME:/path/in/container" }; o.vols.push([src, dst]); }
      else if (a === "--name") o.name = v;
      else if (a === "--network" || a === "--net") o.network = v;
    }
    o.image = args[i];
    o.cmd = args.slice(i + 1);
    return o;
  }

  function createContainer(s, o, out, extra) {
    const img = pull(s, o.image, out);
    if (img.err) return img;
    const d = D(s);
    if (o.name && d.containers.some((c) => c.name === o.name)) { const ex = d.containers.find((c) => c.name === o.name); return { err: "docker: Error response from daemon: Conflict. The container name \"/" + o.name + "\" is already in use by container \"" + ex.id + "\". You have to remove (or rename) that container to be able to reuse that name." }; }
    if (o.network && !d.networks[o.network]) return { err: "docker: Error response from daemon: network " + o.network + " not found." };
    for (const [h] of o.ports) if (hostPortBusy(s, h)) return { err: "docker: Error response from daemon: driver failed programming external connectivity on endpoint " + (o.name || "container") + ": Bind for 0.0.0.0:" + h + " failed: port is already allocated." };
    const mounts = [];
    for (const [src, dst] of o.vols) {
      if (src.startsWith("/") || src.startsWith(".") || src.startsWith("~")) { const p = L().norm(s, src); if (!L().stat(s, p)) L().runLine(s, "mkdir -p " + p, null, { quiet: true }); mounts.push({ type: "bind", src: p, dst }); }
      else {
        if (!d.volumes[src]) d.volumes[src] = { data: {}, n: d.n };
        const vol = d.volumes[src];
        // like Docker: an empty named volume is filled with what the image has at that path
        if (!Object.keys(vol.data).length) Object.entries(img.files || {}).forEach(([p, c]) => { if (p.startsWith(dst + "/")) vol.data[p.slice(dst.length + 1)] = c; });
        mounts.push({ type: "volume", src, dst });
      }
    }
    const c = Object.assign({ id: hex(s, 64), name: o.name || NAMES_A[d.n % 10] + "_" + NAMES_B[(d.n * 7) % 10], img, image: img.ref.replace(/:latest$/, ""), cmd: o.cmd, env: Object.assign({}, img.env, o.env), ports: o.ports, mounts, network: o.network, state: "created", n: d.n, logs: [], fs: JSON.parse(JSON.stringify(img.files || {})), rm: o.rm }, extra || {});
    d.containers.push(c);
    return c;
  }

  // ---------- Dockerfile builds ----------
  function build(s, args, x) {
    const t = args.indexOf("-t") >= 0 ? args[args.indexOf("-t") + 1] : (args.find((a) => a.startsWith("--tag=")) || "").slice(6) || null;
    const fIdx = args.indexOf("-f");
    const ctxArg = args.filter((a, i) => !a.startsWith("-") && args[i - 1] !== "-t" && args[i - 1] !== "-f")[0];
    if (!ctxArg) return x.err("ERROR: docker buildx build requires 1 argument\nUsage: docker build [OPTIONS] PATH\n" + DIM + "(Don't forget the dot at the end: docker build -t NAME .)" + OFF);
    const ctxDir = L().norm(s, ctxArg);
    const dfPath = fIdx >= 0 ? L().norm(s, args[fIdx + 1]) : ctxDir + "/Dockerfile";
    const df = L().stat(s, dfPath);
    if (!df) return x.err("ERROR: failed to solve: failed to read dockerfile: open Dockerfile: no such file or directory");
    const lines = df.content.split("\n");
    const steps = [];
    let img = null, n = 0;
    const out = ["[+] Building 3.4s (" + lines.filter((l) => /^\s*[A-Z]/.test(l)).length + "/" + lines.filter((l) => /^\s*[A-Z]/.test(l)).length + ") FINISHED", " => [internal] load build definition from Dockerfile", " => [internal] load .dockerignore"];
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i].trim();
      if (!raw || raw.startsWith("#")) continue;
      const m = raw.match(/^(\w+)\s+(.*)$/);
      if (!m) return x.err("ERROR: failed to solve: dockerfile parse error on line " + (i + 1) + ": unknown instruction: " + raw);
      const ins = m[1].toUpperCase(), arg = m[2].trim();
      n++;
      if (ins !== m[1]) { /* lowercase works in real Docker too, but warn style */ }
      if (!img && ins !== "FROM" && ins !== "ARG") return x.err("ERROR: failed to solve: dockerfile parse error on line " + (i + 1) + ": no build stage in current context (the first instruction must be FROM)");
      switch (ins) {
        case "FROM": {
          const base = pull(s, arg.split(/\s+/)[0], null);
          if (base.err) return x.err("ERROR: failed to solve: " + arg + ": failed to resolve source metadata for docker.io/library/" + ref(arg) + ": pull access denied, repository does not exist or may require authorization");
          img = JSON.parse(JSON.stringify(base)); img.from = base.ref; img.files = img.files || {};
          if (img.kind === "python") { img.kind = "app"; img.port = null; }
          out.push(" => [1/N] FROM docker.io/library/" + base.ref);
          break;
        }
        case "WORKDIR": img.workdir = arg; out.push(" => [" + n + "/N] WORKDIR " + arg); break;
        case "COPY":
        case "ADD": {
          out.push(" => [" + n + "/N] " + ins + " " + arg);
          const parts = arg.replace(/^--chown=\S+\s+/, "").split(/\s+/);
          const dest = parts.pop();
          for (const src of parts) {
            const sp = L().norm(s, ctxDir + "/" + src), node = L().stat(s, sp);
            if (!node) return x.err("ERROR: failed to solve: failed to compute cache key: failed to calculate checksum of ref: \"/" + src + "\": not found");
            const destBase = dest.startsWith("/") ? dest : (img.workdir || "/") + "/" + dest;
            const put = (p, nd, rp) => { if (nd.type === "file") img.files[(destBase.endsWith("/") || parts.length > 1 || node.type === "dir" || dest === "." ? destBase.replace(/\/\.?$/, "") + "/" + rp : destBase).replace(/\/+/g, "/")] = nd.content; else Object.entries(nd.children).forEach(([k, c]) => { if (k !== ".git" && k !== "Dockerfile") put(p + "/" + k, c, (rp ? rp + "/" : "") + k); }); };
            put(sp, node, node.type === "file" ? src.split("/").pop() : "");
            img.size += Math.max(0.001, L().sizeOf(node) / 1048576);
          }
          break;
        }
        case "RUN": {
          if (/pip install/.test(arg)) { img.size += 18.4; out.push(" => [" + n + "/N] RUN " + arg, " => => # Successfully installed " + (arg.match(/install\s+(.*)$/) || [, "packages"])[1].replace(/-r\s+\S+/, "flask requests")); }
          else if (/apt-get|apk add/.test(arg)) { img.size += 24.7; out.push(" => [" + n + "/N] RUN " + arg); }
          else out.push(" => [" + n + "/N] RUN " + arg);
          break;
        }
        case "ENV": { out.push(" => [" + n + "/N] ENV " + arg); const kv = arg.match(/^(\w+)[=\s]+(.*)$/); if (kv) img.env[kv[1]] = kv[2].replace(/^"|"$/g, ""); break; }
        case "EXPOSE": img.port = Number(arg.split("/")[0]); break;
        case "CMD":
        case "ENTRYPOINT": {
          let cmd; try { cmd = arg.startsWith("[") ? JSON.parse(arg) : arg.split(/\s+/); } catch (e) { return x.err("ERROR: failed to solve: dockerfile parse error on line " + (i + 1) + ": CMD in JSON form needs double quotes: [\"python\", \"app.py\"]"); }
          img.cmd = cmd;
          if (img.kind === "app") {
            const main = cmd.find((c) => /\.py$/.test(c));
            const src = main && img.files[((img.workdir || "/") + "/" + main).replace(/\/+/g, "/")];
            if (main && src == null) return x.err("ERROR: CMD runs " + main + " but it was never copied into the image (add COPY " + main + " .)");
            img.main = main;
            img.needsEnv = src ? Array.from(src.matchAll(/os\.environ\[["'](\w+)["']\]/g)).map((mm) => mm[1]) : [];
            if (/http\.server/.test(cmd.join(" ")) && !img.port) img.port = Number(cmd[cmd.length - 1]) || 8000;
            if (src && !img.port) img.port = Number((src.match(/PORT\s*=\s*(\d+)/) || [])[1]) || 8000;
          }
          break;
        }
        case "LABEL": case "USER": case "ARG": case "HEALTHCHECK": case "VOLUME": case "SHELL": case "STOPSIGNAL": case "ONBUILD": break;
        default: return x.err("ERROR: failed to solve: dockerfile parse error on line " + (i + 1) + ": unknown instruction: " + m[1]);
      }
    }
    if (!img) return x.err("ERROR: failed to solve: the Dockerfile has no FROM line");
    if (img.kind === "app" && !img.cmd) img.cmd = ["python3"];
    img.id = hex(s); img.n = D(s).n; img.layers = img.layers + n;
    img.ref = ref(t || "<none>:<none>");
    if (t) D(s).images[img.ref] = img; else D(s).images["<none>:" + img.id] = img;
    out.push(" => exporting to image", " => => writing image sha256:" + img.id + hex(s, 52), t ? " => => naming to docker.io/library/" + ref(t) : "");
    return out.filter(Boolean).join("\n").replace(/\/N\]/g, "/" + n + "]");
  }

  // ---------- compose ----------
  function compose(s, args, x) {
    const sub = args.filter((a) => !a.startsWith("-"))[0];
    const fi = args.indexOf("-f");
    const names = fi >= 0 ? [args[fi + 1]] : ["compose.yaml", "compose.yml", "docker-compose.yml", "docker-compose.yaml"];
    const file = names.map((n) => L().norm(s, n)).find((p) => L().stat(s, p));
    if (!file) return x.err("no configuration file provided: not found\n" + DIM + "(Make compose.yaml in this folder first: nano compose.yaml)" + OFF);
    let spec;
    try { spec = HTC.yaml.parse(L().stat(s, file).content); } catch (e) { return x.err("yaml: " + e.message); }
    if (!spec || typeof spec !== "object" || !spec.services || typeof spec.services !== "object") return x.err("validating " + file + ": (root) Additional property " + Object.keys(spec || {})[0] + " is not allowed\n" + DIM + "(A compose file needs a top-level 'services:' section)" + OFF);
    const project = file.split("/").slice(-2, -1)[0].toLowerCase().replace(/[^a-z0-9_-]/g, "");
    const net = project + "_default";
    const d = D(s);
    const mine = () => d.containers.filter((c) => c.project === project);
    if (sub === "config") return L().stat(s, file).content.replace(/\n$/, "");
    if (sub === "ps") return "NAME" + " ".repeat(20) + "IMAGE" + " ".repeat(16) + "SERVICE   STATUS          PORTS\n" + mine().map((c) => (c.name).padEnd(24) + c.image.padEnd(21) + c.service.padEnd(10) + (c.state === "running" ? "Up 10 seconds" : "Exited (" + c.exit + ")").padEnd(16) + c.ports.map(([h, p]) => "0.0.0.0:" + h + "->" + p + "/tcp").join(", ")).join("\n");
    if (sub === "logs") { const svc = args.filter((a) => !a.startsWith("-"))[1]; return mine().filter((c) => !svc || c.service === svc).flatMap((c) => c.logs.map((l) => c.name + "  | " + l)).join("\n"); }
    if (sub === "down") {
      const out = [];
      mine().forEach((c) => { s.procs = s.procs.filter((p) => p.cid !== c.id); out.push(" ✔ Container " + c.name + "  Removed"); });
      d.containers = d.containers.filter((c) => c.project !== project);
      if (d.networks[net]) { delete d.networks[net]; out.push(" ✔ Network " + net + "  Removed"); }
      if (args.includes("-v") || args.includes("--volumes")) Object.keys(spec.volumes || {}).forEach((v) => { delete d.volumes[project + "_" + v]; out.push(" ✔ Volume " + project + "_" + v + "  Removed"); });
      return out.join("\n");
    }
    if (sub === "up" || sub === "start" || sub === "build") {
      const out = [];
      const svcs = Object.entries(spec.services);
      for (const [name, sv] of svcs) {
        if (!sv || (!sv.image && !sv.build)) return x.err("service \"" + name + "\" has neither an image nor a build context specified: invalid compose project");
        for (const p of sv.ports || []) if (!/^(\d+:)?\d+$/.test(String(p).replace(/"/g, ""))) return x.err("services." + name + ".ports: invalid port \"" + p + "\" (use \"HOST:CONTAINER\" in quotes, for example \"8080:80\")");
        for (const dep of [].concat(sv.depends_on ? (Array.isArray(sv.depends_on) ? sv.depends_on : Object.keys(sv.depends_on)) : [])) if (!spec.services[dep]) return x.err("service \"" + name + "\" depends on undefined service \"" + dep + "\": invalid compose project");
      }
      if (sub === "build" || args.includes("--build")) { /* builds below */ }
      if (!d.networks[net]) { d.networks[net] = { driver: "bridge", project }; out.push(" ✔ Network " + net + "  Created"); }
      Object.keys(spec.volumes || {}).forEach((v) => { if (!d.volumes[project + "_" + v]) { d.volumes[project + "_" + v] = { data: {}, n: d.n }; out.push(" ✔ Volume \"" + project + "_" + v + "\"  Created"); } });
      const order = []; const visit = (n) => { if (order.includes(n)) return; const sv = spec.services[n]; [].concat(sv.depends_on ? (Array.isArray(sv.depends_on) ? sv.depends_on : Object.keys(sv.depends_on)) : []).forEach(visit); order.push(n); };
      Object.keys(spec.services).forEach(visit);
      for (const name of order) {
        const sv = spec.services[name];
        let image = sv.image;
        if (sv.build) {
          const ctxDir = typeof sv.build === "string" ? sv.build : sv.build.context || ".";
          image = image || project + "-" + name;
          const prev = s.cwd; s.cwd = file.slice(0, file.lastIndexOf("/")) || "/";
          const b = build(s, ["-t", image, ctxDir], x); s.cwd = prev;
          if (b && b.err) return x.err("failed to solve for service " + name + ":\n" + b.err);
          out.push(" ✔ Service " + name + "  Built");
        }
        if (sub === "build") continue;
        const env = Array.isArray(sv.environment) ? Object.fromEntries(sv.environment.map((e) => String(e).split("="))) : Object.assign({}, sv.environment || {});
        Object.keys(env).forEach((k) => (env[k] = String(env[k])));
        const cname = sv.container_name || project + "-" + name + "-1";
        const existing = d.containers.find((c) => c.name === cname);
        if (existing && existing.state === "running") { out.push(" ✔ Container " + cname + "  Running"); continue; }
        if (existing) { d.containers = d.containers.filter((c) => c !== existing); }
        const vols = (sv.volumes || []).map((v) => { const [a, b] = String(v).split(":"); return [spec.volumes && spec.volumes[a] !== undefined && !a.startsWith(".") && !a.startsWith("/") ? project + "_" + a : a, b]; });
        const ports = (sv.ports || []).map((p) => { const [h, c] = String(p).replace(/"/g, "").split(":"); return [Number(c ? h : h), Number(c || h)]; });
        const c = createContainer(s, { image, name: cname, ports, env, vols, network: net, cmd: sv.command ? (Array.isArray(sv.command) ? sv.command : String(sv.command).split(/\s+/)) : [] }, null, { project, service: name, alias: name });
        if (c.err) return { err: out.concat(" ✘ Container " + cname + "  Error", "Error response from daemon: " + c.err.replace(/^docker: Error response from daemon: /, "")).join("\n"), status: 1 };
        boot(s, c); startNet(s, c);
        out.push(" ✔ Container " + cname + "  " + (c.state === "running" ? "Started" : "Exited (" + c.exit + ")"));
      }
      return out.join("\n");
    }
    return x.err("docker compose: try up -d, ps, logs, down, config, build");
  }

  // ---------- the docker command ----------
  function docker(s, args, x) {
    const d = D(s);
    const err = (m, st) => ({ err: m, status: st || 1 });
    if (!x.root && !(s.users[s.user] && s.users[s.user].groups.includes("docker"))) return err("permission denied while trying to connect to the Docker daemon socket at unix:///var/run/docker.sock: Get \"http://%2Fvar%2Frun%2Fdocker.sock/v1.47/containers/json\": dial unix /var/run/docker.sock: connect: permission denied\n" + DIM + "(Only root and the docker group can use Docker. Add yourself: sudo usermod -aG docker " + s.user + ")" + OFF);
    let [sub, ...rest] = args;
    if (sub === "container" || sub === "image") { const map = { ls: sub === "image" ? "images" : "ps", rm: sub === "image" ? "rmi" : "rm", prune: "system" }; sub = map[rest[0]] || rest[0]; rest = rest.slice(1); }
    const ops = rest.filter((a) => !a.startsWith("-"));
    const has = (f) => rest.includes(f);
    switch (sub) {
      case undefined: case "help": case "--help": return "Usage:  docker [OPTIONS] COMMAND\n\nCommon Commands:\n  run         Create and run a new container from an image\n  exec        Execute a command in a running container\n  ps          List containers\n  build       Build an image from a Dockerfile\n  pull        Download an image from a registry\n  push        Upload an image to a registry\n  images      List images\n  login       Log in to a registry\n  compose     Define and run multi-container applications\n\nManagement Commands: container, image, network, volume, system\nOther: logs, stop, start, restart, rm, rmi, inspect, tag, stats";
      case "--version": case "-v": return "Docker version 27.4.0, build bde2b89";
      case "version": return "Client: Docker Engine - Community\n Version:           27.4.0\n API version:       1.47\n OS/Arch:           linux/amd64\n\nServer: Docker Engine - Community\n Engine:\n  Version:          27.4.0\n  OS/Arch:          linux/amd64\n containerd:\n  Version:          1.7.24";
      case "info": return "Client: Docker Engine - Community\n Version:    27.4.0\n\nServer:\n Containers: " + d.containers.length + "\n  Running: " + d.containers.filter((c) => c.state === "running").length + "\n  Stopped: " + d.containers.filter((c) => c.state !== "running").length + "\n Images: " + Object.keys(d.images).length + "\n Storage Driver: overlay2\n Cgroup Driver: systemd\n Operating System: Ubuntu 24.04.1 LTS\n CPUs: 2\n Total Memory: 3.8GiB\n Name: web01";
      case "pull": { const out = []; const img = pull(s, ops[0], out); if (!ops[0]) return err("\"docker pull\" requires exactly 1 argument."); if (img.err) return err(img.err); return out.length ? out.join("\n") + "\ndocker.io/library/" + img.ref : ref(ops[0]).split(":")[1] + ": Pulling from library/" + ops[0].split(":")[0] + "\nDigest: sha256:" + hex(s, 64) + "\nStatus: Image is up to date for " + img.ref; }
      case "images": {
        const rows = Object.values(d.images).filter((i) => !ops[0] || i.ref.startsWith(ops[0]));
        if (has("-q")) return rows.map((i) => i.id).join("\n");
        return "REPOSITORY" + " ".repeat(22) + "TAG         IMAGE ID       CREATED          SIZE\n" + rows.sort((a, b) => b.n - a.n).map((i) => { const at = i.ref.lastIndexOf(":"); return i.ref.slice(0, at).padEnd(32) + i.ref.slice(at + 1).padEnd(12) + i.id.padEnd(15) + ago(i.n, s).padEnd(17) + sizeStr(i.size); }).join("\n");
      }
      case "run": {
        const o = parseRun(rest);
        if (o.err) return err(o.err, 125);
        if (!o.image) return err("\"docker run\" requires at least 1 argument.\nUsage:  docker run [OPTIONS] IMAGE [COMMAND] [ARG...]", 125);
        const out = [];
        const known = d.images[ref(o.image)];
        if (!known) out.push("Unable to find image '" + ref(o.image) + "' locally");
        const c = createContainer(s, o, out);
        if (c.err) return err(out.concat(c.err.replace(/^Error/, "docker: Error")).join("\n"), 125);
        boot(s, c); startNet(s, c);
        if (o.rm && c.state !== "running") d.containers = d.containers.filter((z) => z !== c);
        if (o.detach) { out.push(c.id); if (c.state !== "running") out.push(DIM + "(It started and stopped right away: check docker ps -a and docker logs " + c.name + ")" + OFF); return out.join("\n"); }
        out.push(...c.logs);
        if (c.state === "running") out.push(DIM + "(In a real terminal this would keep running in the foreground until Ctrl+C. Next time add -d to run it in the background. The lab left it running.)" + OFF);
        return c.exit ? { err: out.join("\n"), status: c.exit } : out.join("\n");
      }
      case "ps": {
        const all = has("-a") || has("--all");
        const rows = d.containers.filter((c) => all || c.state === "running");
        if (has("-q")) return rows.map((c) => c.id.slice(0, 12)).join("\n");
        return "CONTAINER ID   IMAGE" + " ".repeat(16) + "COMMAND                  CREATED          STATUS                     PORTS                  NAMES\n" + rows.map((c) => c.id.slice(0, 12).padEnd(15) + c.image.slice(0, 20).padEnd(21) + ('"' + (((c.cmd && c.cmd.length ? c.cmd : c.img.cmd || ["sh"]).join(" ")).slice(0, 20)) + '…"').padEnd(25) + ago(c.n, s).padEnd(17) + (c.state === "running" ? "Up " + ago(c.n, s).replace(" ago", "") : c.state === "created" ? "Created" : "Exited (" + c.exit + ") " + ago(c.n, s)).padEnd(27) + c.ports.map(([h, p]) => "0.0.0.0:" + h + "->" + p + "/tcp").join(", ").padEnd(23) + c.name).join("\n");
      }
      case "stop": case "start": case "restart": case "kill": {
        if (!ops.length) return err("\"docker " + sub + "\" requires at least 1 argument.");
        const out = [];
        for (const k of ops) {
          const c = findC(s, k);
          if (!c) return err("Error response from daemon: No such container: " + k);
          if (sub === "stop" || sub === "kill" || sub === "restart") { if (c.state === "running") { c.state = "exited"; c.exit = sub === "kill" ? 137 : 0; s.procs = s.procs.filter((p) => p.cid !== c.id); } }
          if (sub === "start" || sub === "restart") { for (const [h] of c.ports) if (hostPortBusy(s, h, c.id)) return err("Error response from daemon: driver failed programming external connectivity: Bind for 0.0.0.0:" + h + " failed: port is already allocated"); c.n = ++d.n; boot(s, c); startNet(s, c); }
          if (c.rm && c.state !== "running") d.containers = d.containers.filter((z) => z !== c);
          out.push(k);
        }
        return out.join("\n");
      }
      case "rm": {
        if (!ops.length) return err("\"docker rm\" requires at least 1 argument.");
        const out = [];
        for (const k of ops) {
          const c = findC(s, k);
          if (!c) return err("Error response from daemon: No such container: " + k);
          if (c.state === "running" && !has("-f") && !has("--force")) return err("Error response from daemon: cannot remove container \"/" + c.name + "\": container is running: stop the container before removing or force remove");
          s.procs = s.procs.filter((p) => p.cid !== c.id);
          d.containers = d.containers.filter((z) => z !== c);
          out.push(k);
        }
        return out.join("\n");
      }
      case "rmi": {
        const out = [];
        for (const k of ops) {
          const r = d.images[ref(k)] ? ref(k) : Object.keys(d.images).find((i) => d.images[i].id.startsWith(k));
          if (!r) return err("Error response from daemon: No such image: " + k);
          const user = d.containers.find((c) => c.img.ref === r);
          if (user && !has("-f")) return err("Error response from daemon: conflict: unable to remove repository reference \"" + k + "\" (must force) - container " + user.id.slice(0, 12) + " is using its referenced image " + d.images[r].id);
          out.push("Untagged: " + r, "Deleted: sha256:" + d.images[r].id + hex(s, 52));
          delete d.images[r];
        }
        return out.join("\n");
      }
      case "logs": {
        const c = findC(s, ops[0] || "");
        if (!c) return err("Error response from daemon: No such container: " + (ops[0] || ""));
        const ti = rest.indexOf("--tail"), n = ti >= 0 ? Number(rest[ti + 1]) : Infinity;
        return c.logs.slice(-n).join("\n") + (has("-f") || has("--follow") ? "\n" + DIM + "(-f keeps following new lines until Ctrl+C; the lab shows what's there now.)" + OFF : "");
      }
      case "exec": {
        let i = 0; while (rest[i] && rest[i].startsWith("-")) { if (rest[i] === "-e" || rest[i] === "-u" || rest[i] === "-w") i++; i++; }
        const c = findC(s, rest[i] || "");
        if (!c) return err("Error response from daemon: No such container: " + (rest[i] || ""));
        if (c.state !== "running") return err("Error response from daemon: container " + c.id + " is not running");
        const cmd = rest.slice(i + 1);
        if (!cmd.length) return err("\"docker exec\" requires at least 2 arguments.");
        if (cmd.length === 1 && /^(sh|bash|\/bin\/sh|\/bin\/bash)$/.test(cmd[0])) return DIM + "(An interactive shell inside the container would open here. This lab runs one command at a time: docker exec " + c.name + " ls /)" + OFF;
        const r = inside(s, c, cmd);
        return r.err ? err(r.err, 126) : r.text;
      }
      case "inspect": {
        const fi = rest.indexOf("--format") >= 0 ? rest.indexOf("--format") : rest.indexOf("-f");
        const fmt = fi >= 0 ? rest[fi + 1] : null;
        const name = ops.filter((o) => o !== fmt)[0];
        const c = findC(s, name || "");
        if (!c) { const im = d.images[ref(name || "")]; if (im) return JSON.stringify([{ Id: "sha256:" + im.id, RepoTags: [im.ref], Config: { Env: Object.entries(im.env).map(([k, v]) => k + "=" + v), Cmd: im.cmd, WorkingDir: im.workdir, ExposedPorts: im.port ? { [im.port + "/tcp"]: {} } : {} }, Size: Math.round(im.size * 1048576) }], null, 4); return err("Error: No such object: " + name); }
        const ip = netOf(c) === "bridge" ? "172.17.0." + (2 + d.containers.indexOf(c)) : "172.18.0." + (2 + d.containers.indexOf(c));
        const obj = { Id: c.id, Name: "/" + c.name, State: { Status: c.state, Running: c.state === "running", ExitCode: c.exit || 0 }, Image: c.img.ref, Config: { Env: Object.entries(c.env).map(([k, v]) => k + "=" + v), Image: c.image }, Mounts: c.mounts.map((m) => ({ Type: m.type, Name: m.type === "volume" ? m.src : undefined, Source: m.type === "volume" ? "/var/lib/docker/volumes/" + m.src + "/_data" : m.src, Destination: m.dst })), NetworkSettings: { IPAddress: netOf(c) === "bridge" ? ip : "", Networks: { [netOf(c)]: { IPAddress: ip } }, Ports: Object.fromEntries(c.ports.map(([h, p]) => [p + "/tcp", [{ HostIp: "0.0.0.0", HostPort: String(h) }]])) } };
        if (fmt) { const path = fmt.replace(/^\{\{\s*(json\s+)?\./, "").replace(/\s*\}\}$/, "").split("."); let v = obj; for (const k of path) v = v == null ? undefined : v[k]; return typeof v === "object" ? JSON.stringify(v) : String(v); }
        return JSON.stringify([obj], null, 4);
      }
      case "tag": {
        const src = d.images[ref(ops[0] || "")];
        if (!src || !ops[1]) return err("Error response from daemon: No such image: " + (ops[0] || ""));
        d.images[ref(ops[1])] = Object.assign({}, src, { ref: ref(ops[1]) });
        return "";
      }
      case "login": {
        const server = ops[0] || "docker.io";
        const ui = rest.indexOf("-u");
        d.logins[server] = ui >= 0 ? rest[ui + 1] : "student";
        return (server.endsWith(".azurecr.io") ? "" : "Log in with your Docker ID or email address to push and pull images from Docker Hub.\n") + "Username: " + d.logins[server] + "\nPassword: " + DIM + "(the lab fills this in)" + OFF + "\n\nLogin Succeeded";
      }
      case "logout": delete d.logins[ops[0] || "docker.io"]; return "Removing login credentials for " + (ops[0] || "https://index.docker.io/v1/");
      case "push": {
        const r = ref(ops[0] || "");
        const img = d.images[r];
        if (!img) return err("An image does not exist locally with the tag: " + (ops[0] || ""));
        const server = r.includes("/") && /[.:]/.test(r.split("/")[0]) ? r.split("/")[0] : "docker.io";
        if (server === "docker.io" && !r.includes("/")) return err("The push refers to repository [docker.io/library/" + r.split(":")[0] + "]\ndenied: requested access to the resource is denied\n" + DIM + "(Tag it with your account name first: docker tag " + r.split(":")[0] + " student/" + r.split(":")[0] + ":1.0)" + OFF);
        if (!d.logins[server]) return err("The push refers to repository [" + (server === "docker.io" ? "docker.io/" : "") + r.split(":")[0] + "]\ndenied: requested access to the resource is denied\n" + DIM + "(Log in first: docker login" + (server === "docker.io" ? "" : " " + server) + ")" + OFF);
        d.registry[r] = JSON.parse(JSON.stringify(img));
        return "The push refers to repository [" + (server === "docker.io" ? "docker.io/" : "") + r.slice(0, r.lastIndexOf(":")) + "]\n" + Array.from({ length: Math.min(4, img.layers) }, () => hex(s) + ": Pushed").join("\n") + "\n" + r.slice(r.lastIndexOf(":") + 1) + ": digest: sha256:" + hex(s, 64) + " size: 1573";
      }
      case "build": return build(s, rest, Object.assign({}, x, { err: (m) => err(m) }));
      case "network": {
        const v = ops[0];
        if (v === "ls") return "NETWORK ID     NAME" + " ".repeat(16) + "DRIVER    SCOPE\n" + Object.entries(d.networks).map(([n, o]) => hex(s).padEnd(15) + n.padEnd(20) + o.driver.padEnd(10) + "local").join("\n");
        if (v === "create") { if (d.networks[ops[1]]) return err("Error response from daemon: network with name " + ops[1] + " already exists"); d.networks[ops[1]] = { driver: "bridge" }; return hex(s, 64); }
        if (v === "rm") { const n = d.networks[ops[1]]; if (!n || n.builtin) return err("Error response from daemon: network " + ops[1] + " not found"); if (d.containers.some((c) => c.network === ops[1] && c.state === "running")) return err("Error response from daemon: error while removing network: network " + ops[1] + " has active endpoints"); delete d.networks[ops[1]]; return ops[1]; }
        if (v === "connect") { const c = findC(s, ops[2] || ""); if (!c || !d.networks[ops[1]]) return err("Error response from daemon: No such container or network"); c.network = ops[1]; return ""; }
        if (v === "inspect") { const n = d.networks[ops[1]]; if (!n) return err("Error: No such network: " + ops[1]); return JSON.stringify([{ Name: ops[1], Driver: n.driver, Containers: Object.fromEntries(d.containers.filter((c) => netOf(c) === ops[1]).map((c) => [c.id.slice(0, 12), { Name: c.name }])) }], null, 4); }
        return err("Usage:  docker network COMMAND (ls, create, rm, connect, inspect)");
      }
      case "volume": {
        const v = ops[0];
        if (v === "ls") return "DRIVER    VOLUME NAME\n" + Object.keys(d.volumes).map((n) => "local     " + n).join("\n");
        if (v === "create") { d.volumes[ops[1]] = d.volumes[ops[1]] || { data: {}, n: d.n }; return ops[1]; }
        if (v === "rm") { if (!d.volumes[ops[1]]) return err("Error response from daemon: get " + ops[1] + ": no such volume"); if (d.containers.some((c) => c.mounts.some((m) => m.src === ops[1]))) return err("Error response from daemon: remove " + ops[1] + ": volume is in use"); delete d.volumes[ops[1]]; return ops[1]; }
        if (v === "inspect") { if (!d.volumes[ops[1]]) return err("Error: No such volume: " + ops[1]); return JSON.stringify([{ Driver: "local", Mountpoint: "/var/lib/docker/volumes/" + ops[1] + "/_data", Name: ops[1], Scope: "local" }], null, 4); }
        return err("Usage:  docker volume COMMAND (ls, create, rm, inspect)");
      }
      case "system": {
        if (ops[0] === "df") return "TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE\nImages          " + Object.keys(d.images).length + "         " + new Set(d.containers.map((c) => c.img.ref)).size + "         " + sizeStr(Object.values(d.images).reduce((t, i) => t + i.size, 0)) + "\nContainers      " + d.containers.length + "         " + d.containers.filter((c) => c.state === "running").length + "\nLocal Volumes   " + Object.keys(d.volumes).length;
        if (ops[0] === "prune") { const gone = d.containers.filter((c) => c.state !== "running"); d.containers = d.containers.filter((c) => c.state === "running"); return "Deleted Containers:\n" + gone.map((c) => c.id).join("\n") + "\n\nTotal reclaimed space: " + sizeStr(gone.length * 0.3); }
        return err("Usage:  docker system df | prune");
      }
      case "stats": return "CONTAINER ID   NAME" + " ".repeat(16) + "CPU %     MEM USAGE / LIMIT     MEM %\n" + d.containers.filter((c) => c.state === "running").map((c) => c.id.slice(0, 12).padEnd(15) + c.name.padEnd(20) + "0.0" + (d.containers.indexOf(c) % 9) + "%     " + (12 + d.containers.indexOf(c) * 7) + "MiB / 3.8GiB     0." + (3 + d.containers.indexOf(c)) + "%").join("\n");
      case "compose": return compose(s, rest, Object.assign({}, x, { err: (m) => err(m) }));
    }
    return err("docker: unknown command: docker " + sub + "\n\nRun 'docker --help' for more information");
  }

  L().register("docker", { profiles: ["ubuntu"], man: "docker COMMAND - run and build containers. Try: docker help", run: docker, which: () => "/usr/bin/docker" });
  L().register("newgrp", { profiles: ["ubuntu"], man: "newgrp GROUP - start using a group you were just added to (instead of logging out and in)", run: () => "" });
  HTC.sim.docker = {
    init: D,
    /** Lesson setup: Docker installed and the student allowed to use it. */
    ready(s) { D(s); if (!s.users.student.groups.includes("docker")) s.users.student.groups.push("docker"); L().syncAccounts(s); },
    findC, HUB,
  };
})(window.HTC);
