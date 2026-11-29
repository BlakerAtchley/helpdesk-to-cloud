// A small simulated Cisco IOS command line (router), enough for CCNA basics:
// modes, abbreviations, hostname, interfaces, addressing, passwords, show and save.
(function (HTC) {
  "use strict";

  const IFACES = ["GigabitEthernet0/0", "GigabitEthernet0/1", "Serial0/0/0"];

  function create() {
    const interfaces = {};
    IFACES.forEach((n) => (interfaces[n] = { ip: "", mask: "", up: false, desc: "" }));
    return {
      mode: "user", hostname: "Router", iface: null, line: null, interfaces,
      enableSecret: "", lines: { con: { password: "", login: false, local: false, transport: "" }, vty: { password: "", login: false, local: false, transport: "" } },
      spe: false, saved: false, history: [], last: null, routes: [],
      banner: "", domain: "", users: {}, rsa: false, sshv2: false, awaitReturn: true,
    };
  }

  /** "g0/0" -> "GigabitEthernet0/0"; "g0/0.10" -> "GigabitEthernet0/0.10" (a subinterface). */
  function ifaceName(raw) {
    if (!raw) return null;
    const m = raw.toLowerCase().match(/^([a-z]+)\s*([\d/]+)(\.\d+)?$/);
    if (!m) return null;
    const [, kind, num, sub] = m;
    let full = null;
    if ("gigabitethernet".startsWith(kind)) full = "GigabitEthernet";
    else if ("serial".startsWith(kind)) full = "Serial";
    if (!full) return null;
    const name = full + num;
    if (!IFACES.includes(name)) return null;
    return sub && full === "GigabitEthernet" ? name + sub : sub ? null : name;
  }
  /** Physical interfaces first, each followed by its subinterfaces. */
  const allIfaces = (s) => Object.keys(s.interfaces).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  /** A subinterface is only up when its physical interface is up. */
  const isUp = (s, n) => s.interfaces[n].up && (!s.interfaces[n].parent || s.interfaces[n.split(".")[0]].up);
  const toInt = (ip) => ip.split(".").reduce((n, o) => n * 256 + Number(o), 0) >>> 0;
  const toIp = (n) => [24, 16, 8, 0].map((b) => (n >>> b) & 255).join(".");
  const prefixLen = (mask) => toInt(mask).toString(2).replace(/0+$/, "").length;
  const netOf = (ip, mask) => toIp((toInt(ip) & toInt(mask)) >>> 0);
  function ensureIface(s, n) {
    if (!s.interfaces[n]) s.interfaces[n] = { ip: "", mask: "", up: true, desc: "", parent: n.split(".")[0], dot1q: null };
  }

  /** Resolve an abbreviation against candidate keywords. */
  function resolve(tok, cands) {
    const t = (tok || "").toLowerCase();
    if (!t) return { none: true };
    if (cands.includes(t)) return { ok: t };
    const hits = cands.filter((c) => c.startsWith(t));
    if (hits.length === 1) return { ok: hits[0] };
    if (hits.length > 1) return { amb: true };
    return { none: true };
  }

  const MODES = {
    user: ["enable", "exit", "logout", "ping", "show", "?"],
    priv: ["configure", "copy", "disable", "exit", "ping", "show", "write", "reload", "?"],
    config: ["hostname", "interface", "enable", "line", "service", "no", "banner", "ip", "username", "crypto", "exit", "end", "do", "?"],
    if: ["ip", "no", "shutdown", "description", "interface", "encapsulation", "exit", "end", "do", "?"],
    line: ["password", "login", "transport", "exit", "end", "do", "?"],
  };

  function prompt(s) {
    if (s.awaitReturn) return "";
    return s.hostname + ({ user: ">", priv: "#", config: "(config)#", if: "(config-if)#", line: "(config-line)#" })[s.mode];
  }

  function runningConfig(s) {
    const L = ["Building configuration...", "", "Current configuration:", "!", "version 15.7"];
    if (s.spe) L.push("service password-encryption");
    L.push("!", "hostname " + s.hostname, "!");
    if (s.domain) L.push("ip domain name " + s.domain);
    if (s.sshv2) L.push("ip ssh version 2");
    Object.keys(s.users).forEach((u) => L.push("username " + u + " secret 9 $9$" + btoa(s.users[u]).replace(/=/g, "").slice(0, 22)));
    if (s.enableSecret) L.push("enable secret 9 $9$" + btoa(s.enableSecret).replace(/=/g, "").slice(0, 22));
    L.push("!");
    allIfaces(s).forEach((n) => {
      const i = s.interfaces[n];
      L.push("interface " + n);
      if (i.desc) L.push(" description " + i.desc);
      if (i.dot1q) L.push(" encapsulation dot1Q " + i.dot1q);
      L.push(i.ip ? " ip address " + i.ip + " " + i.mask : " no ip address");
      if (!i.up) L.push(" shutdown");
      L.push("!");
    });
    const pw = (p) => (s.spe ? "7 " + Array.from(p).map((c) => c.charCodeAt(0).toString(16).toUpperCase()).join("").slice(0, 18) : p);
    s.routes.forEach((r) => L.push("ip route " + r.net + " " + r.mask + " " + r.nh));
    if (s.routes.length) L.push("!");
    if (s.banner) L.push("banner motd ^C" + s.banner + "^C", "!");
    ["con", "vty"].forEach((k) => {
      const ln = s.lines[k];
      L.push(k === "con" ? "line con 0" : "line vty 0 4");
      if (ln.password) L.push(" password " + pw(ln.password));
      if (ln.local) L.push(" login local");
      else if (ln.login) L.push(" login");
      if (ln.transport) L.push(" transport input " + ln.transport);
    });
    L.push("!", "end");
    return L.join("\n");
  }

  function ipBrief(s) {
    const pad = (t, n) => (t + " ".repeat(n)).slice(0, n);
    const rows = [pad("Interface", 23) + pad("IP-Address", 16) + "OK? Method Status                Protocol"];
    allIfaces(s).forEach((n) => {
      const i = s.interfaces[n];
      const up = isUp(s, n);
      const status = up ? (n.startsWith("Serial") ? "down" : "up") : i.up ? "down" : "administratively down";
      const proto = up && !n.startsWith("Serial") ? "up" : "down";
      rows.push(pad(n, 23) + pad(i.ip || "unassigned", 16) + "YES " + pad(i.ip ? "manual" : "unset", 7) + pad(status, 22) + proto);
    });
    return rows.join("\n");
  }

  const validIp = (a) => /^(\d{1,3}\.){3}\d{1,3}$/.test(a) && a.split(".").every((o) => Number(o) <= 255);
  const validMask = (m) => validIp(m) && /^1*0*$/.test(m.split(".").map((o) => Number(o).toString(2).padStart(8, "0")).join(""));

  const INVALID = { err: "% Invalid input detected at '^' marker." };
  const AMBIG = (t) => ({ err: '% Ambiguous command:  "' + t + '"' });
  const INCOMPLETE = { err: "% Incomplete command." };

  function show(s, args) {
    const r = resolve(args[0], ["running-config", "startup-config", "ip", "version", "history", "interfaces", "clock"]);
    if (r.amb) return AMBIG(args.join(" "));
    if (r.none) return args[0] ? INVALID : INCOMPLETE;
    if (s.mode === "user" && r.ok === "running-config") return INVALID;
    switch (r.ok) {
      case "running-config": return runningConfig(s);
      case "startup-config": return s.saved ? s.savedConfig : "startup-config is not present";
      case "version": return "Cisco IOS Software, ISR4321 Software, Version 15.7 (simulated)\n" + s.hostname + " uptime is 2 hours, 14 minutes\n3 Gigabit/Serial interfaces";
      case "history": return s.history.slice(-10).join("\n");
      case "clock": return "*" + new Date().toTimeString().slice(0, 8) + ".123 UTC " + new Date().toDateString();
      case "interfaces": return IFACES.map((n) => n + " is " + (s.interfaces[n].up ? "up" : "administratively down") + ", line protocol is " + (s.interfaces[n].up && !n.startsWith("Serial") ? "up" : "down")).join("\n");
      case "ip": {
        const r2 = resolve(args[1], ["interface", "route", "ssh"]);
        if (r2.none || r2.amb) return INVALID;
        if (r2.ok === "ssh") return s.rsa ? "SSH Enabled - version " + (s.sshv2 ? "2.0" : "1.99") + "\nAuthentication timeout: 120 secs; Authentication retries: 3" : "SSH Disabled - version 1.99\n%Please create RSA keys to enable SSH (and of atleast 768 bits for SSH v2).";
        if (r2.ok === "route") return routeTable(s);
        const r3 = resolve(args[2], ["brief"]);
        if (!r3.ok) return INVALID;
        return ipBrief(s);
      }
    }
    return INVALID;
  }

  function routeTable(s) {
    const def = s.routes.find((r) => r.net === "0.0.0.0" && r.mask === "0.0.0.0");
    const L = ["Codes: L - local, C - connected, S - static, * - candidate default", "", def ? "Gateway of last resort is " + def.nh + " to network 0.0.0.0" : "Gateway of last resort is not set", ""];
    if (def) L.push("S*    0.0.0.0/0 [1/0] via " + def.nh);
    allIfaces(s).filter((n) => s.interfaces[n].ip && isUp(s, n)).forEach((n) => {
      const i = s.interfaces[n];
      L.push("C        " + netOf(i.ip, i.mask) + "/" + prefixLen(i.mask) + " is directly connected, " + n);
      L.push("L        " + i.ip + "/32 is directly connected, " + n);
    });
    s.routes.filter((r) => r !== def).forEach((r) => L.push("S        " + r.net + "/" + prefixLen(r.mask) + " [1/0] via " + r.nh));
    return L.join("\n");
  }

  function help(s) {
    const H = {
      user: "enable        Turn on privileged commands\nping          Send echo messages\nshow          Show running system information\nexit          Exit from the EXEC",
      priv: "configure     Enter configuration mode\ncopy          Copy from one file to another\ndisable       Turn off privileged commands\nping          Send echo messages\nshow          Show running system information\nwrite         Write running configuration to memory\nexit          Exit from the EXEC",
      config: "banner        Define a login banner\ncrypto        Encryption module (crypto key generate rsa)\ndo            Run an EXEC command\nenable        Modify enable password parameters\nhostname      Set system's network name\ninterface     Select an interface to configure\nip            Global IP settings (ip domain-name, ip ssh version 2)\nline          Configure a terminal line\nno            Negate a command\nservice       Modify use of network based services\nusername      Create a local user account\nexit / end    Leave configuration mode",
      if: "ip address    Set the interface IP address\nno shutdown   Turn the interface on\nshutdown      Turn the interface off\ndescription   Interface description\nexit / end",
      line: "password      Set a password\nlogin         Require the password at login (login local = use usernames)\ntransport     Allowed connection protocols (transport input ssh)\nexit / end",
    };
    return H[s.mode];
  }

  function run(s, line) {
    const raw = line.trim();
    s.last = { cmd: raw };
    if (s.awaitReturn) { s.awaitReturn = false; return s.banner ? "\n" + s.banner + "\n\nUser Access Verification" : ""; }
    if (!raw) return "";
    s.history.push(raw);
    const toks = raw.split(/\s+/);
    if (toks[0] === "?" || raw.endsWith("?")) return help(s);
    const cfg = MODES.config.filter((c) => c !== "?");
    if ((s.mode === "if" || s.mode === "line") && resolve(toks[0], MODES[s.mode].filter((c) => c !== "?")).none && resolve(toks[0], cfg).ok) { s.mode = "config"; s.iface = null; s.line = null; }
    const r = resolve(toks[0], MODES[s.mode].filter((c) => c !== "?"));
    if (r.amb) return AMBIG(toks[0]);
    if (r.none) return INVALID;
    const a = toks.slice(1);
    const cmd = r.ok;

    // commands that work in several modes
    if (cmd === "do") {
      if (s.mode === "user" || s.mode === "priv") return INVALID;
      const saved = s.mode;
      s.mode = "priv";
      const out = run(s, a.join(" "));
      s.history.pop();
      s.last = { cmd: raw };
      if (s.mode === "priv") s.mode = saved;
      return out;
    }
    if (cmd === "end") { s.mode = "priv"; s.iface = null; s.line = null; return ""; }
    if (cmd === "exit" || cmd === "logout") {
      if (s.mode === "if" || s.mode === "line") { s.mode = "config"; s.iface = null; s.line = null; }
      else if (s.mode === "config") s.mode = "priv";
      else if (s.mode === "priv" || s.mode === "user") { s.mode = "user"; s.awaitReturn = true; return "\n" + s.hostname + " con0 is now available\n\nPress RETURN to get started."; }
      return "";
    }
    if (cmd === "show") return show(s, a);
    if (cmd === "ping") {
      if (!a[0] || !validIp(a[0])) return INCOMPLETE;
      const local = allIfaces(s).some((n) => { const i = s.interfaces[n]; return isUp(s, n) && i.ip && netOf(i.ip, i.mask) === netOf(a[0], i.mask); });
      return "Type escape sequence to abort.\nSending 5, 100-byte ICMP Echos to " + a[0] + ", timeout is 2 seconds:\n" + (local ? "!!!!!\nSuccess rate is 100 percent (5/5)" : ".....\nSuccess rate is 0 percent (0/5)");
    }

    switch (s.mode) {
      case "user":
        if (cmd === "enable") { s.mode = "priv"; return ""; }
        return INVALID;
      case "priv":
        if (cmd === "disable") { s.mode = "user"; return ""; }
        if (cmd === "configure") {
          const t = resolve(a[0], ["terminal"]);
          if (!a[0]) return "Configuring from terminal, memory, or network [terminal]? (type: configure terminal)";
          if (!t.ok) return INVALID;
          s.mode = "config";
          return "Enter configuration commands, one per line.  End with CNTL/Z.";
        }
        if (cmd === "copy") {
          const x = resolve(a[0], ["running-config", "startup-config"]);
          const y = resolve(a[1], ["running-config", "startup-config"]);
          if (x.ok === "running-config" && y.ok === "startup-config") { s.saved = true; s.savedConfig = runningConfig(s); return "Destination filename [startup-config]?\nBuilding configuration...\n[OK]"; }
          return INVALID;
        }
        if (cmd === "write") { s.saved = true; s.savedConfig = runningConfig(s); return "Building configuration...\n[OK]"; }
        if (cmd === "reload") return "Proceed with reload? (This simulator skips the reboot.)";
        return INVALID;
      case "config": {
        if (cmd === "hostname") {
          if (!a[0]) return INCOMPLETE;
          if (!/^[A-Za-z][A-Za-z0-9-]{0,62}$/.test(a[0])) return { err: "% Hostname contains illegal characters" };
          s.hostname = a[0];
          return "";
        }
        if (cmd === "interface") {
          const n = ifaceName(a.join(""));
          if (!n) return INVALID;
          ensureIface(s, n);
          s.mode = "if"; s.iface = n;
          return "";
        }
        if (cmd === "enable") {
          const k = resolve(a[0], ["secret", "password"]);
          if (!k.ok || !a[1]) return INCOMPLETE;
          if (k.ok === "secret") s.enableSecret = a.slice(1).join(" ");
          return "";
        }
        if (cmd === "line") {
          const k = resolve(a[0], ["console", "vty"]);
          if (!k.ok || a[1] == null) return INCOMPLETE;
          s.mode = "line"; s.line = k.ok === "console" ? "con" : "vty";
          return "";
        }
        if (cmd === "service") {
          const k = resolve(a[0], ["password-encryption"]);
          if (!k.ok) return INVALID;
          s.spe = true;
          return "";
        }
        if (cmd === "banner") {
          const k = resolve(a[0], ["motd"]);
          if (!k.ok) return INVALID;
          const rest = raw.replace(/^\S+\s+\S+\s*/, "");
          const d = rest[0];
          const end = rest.indexOf(d, 1);
          if (!d || end < 0) return { err: "% Put the message between two matching characters, e.g. banner motd #Authorized users only#" };
          s.banner = rest.slice(1, end);
          return "";
        }
        if (cmd === "ip") {
          const k = resolve(a[0], ["domain-name", "domain", "ssh", "route"]);
          if (k.ok === "domain-name" || k.ok === "domain") {
            const name = k.ok === "domain" ? a[2] : a[1];
            if (!name) return INCOMPLETE;
            s.domain = name; return "";
          }
          if (k.ok === "ssh") { if (resolve(a[1], ["version"]).ok && a[2] === "2") { s.sshv2 = true; return ""; } return INCOMPLETE; }
          if (k.ok === "route") {
            const [net, mask, nh] = a.slice(1);
            if (!net || !mask || !nh) return INCOMPLETE;
            if (!validIp(net) || !validMask(mask) || !validIp(nh)) return { err: "% Invalid destination prefix or next hop" };
            if (netOf(net, mask) !== net) return { err: "%Inconsistent address and mask" };
            if (!s.routes.some((r) => r.net === net && r.mask === mask && r.nh === nh)) s.routes.push({ net, mask, nh });
            return "";
          }
          return INVALID;
        }
        if (cmd === "username") {
          if (!a[0] || !a[1] || !a[2]) return INCOMPLETE;
          const k = resolve(a[1], ["secret", "password"]);
          if (!k.ok) return INVALID;
          s.users[a[0]] = a.slice(2).join(" ");
          return "";
        }
        if (cmd === "crypto") {
          if (!/^key\s+gen\w*\s+rsa/i.test(a.join(" "))) return INVALID;
          if (s.hostname === "Router") return { err: "% Please define a hostname other than Router." };
          if (!s.domain) return { err: "% Please define a domain-name first." };
          const bits = (a.join(" ").match(/modulus\s+(\d+)/) || [])[1] || "2048";
          s.rsa = true;
          return "The name for the keys will be: " + s.hostname + "." + s.domain + "\n% The key modulus size is " + bits + " bits\n% Generating " + bits + " bit RSA keys, keys will be non-exportable...\n[OK] (elapsed time was 1 seconds)\n%SSH-5-ENABLED: SSH 1.99 has been enabled";
        }
        if (cmd === "no") {
          const k = resolve(a[0], ["service", "ip", "hostname"]);
          if (k.ok === "service") { s.spe = false; return ""; }
          if (k.ok === "hostname") { s.hostname = "Router"; return ""; }
          if (k.ok === "ip") {
            if (resolve(a[1], ["route"]).ok) { const [net, mask, nh] = a.slice(2); s.routes = s.routes.filter((r) => !(r.net === net && r.mask === mask && (!nh || r.nh === nh))); }
            return "";
          }
          return INVALID;
        }
        return INVALID;
      }
      case "if": {
        const i = s.interfaces[s.iface];
        if (cmd === "interface") {
          const n = ifaceName(a.join(""));
          if (!n) return INVALID;
          ensureIface(s, n);
          s.iface = n;
          return "";
        }
        if (cmd === "encapsulation") {
          if (!i.parent) return { err: "% Encapsulation goes on a subinterface, like interface g0/0.10" };
          if (!resolve(a[0], ["dot1q"]).ok || !a[1]) return INCOMPLETE;
          const v = Number(a[1]);
          if (!Number.isInteger(v) || v < 1 || v > 4094) return INVALID;
          i.dot1q = v;
          return "";
        }
        if (cmd === "ip") {
          const k = resolve(a[0], ["address"]);
          // "ip route", "ip domain-name"... are global: leave the interface and run them there
          if (!k.ok && resolve(a[0], ["route", "domain-name", "domain", "ssh"]).ok) { s.mode = "config"; s.iface = null; s.history.pop(); return run(s, raw); }
          if (!k.ok) return INVALID;
          if (!a[1] || !a[2]) return INCOMPLETE;
          if (i.parent && !i.dot1q) return { err: "% Configuring IP routing on a LAN subinterface is only allowed if that subinterface is already configured as part of an IEEE 802.10, IEEE 802.1Q, or ISL vLAN." };
          if (!validIp(a[1]) || !validMask(a[2])) return { err: "% Bad mask or address " + a.slice(1).join(" ") };
          i.ip = a[1]; i.mask = a[2];
          return "";
        }
        if (cmd === "description") { i.desc = a.join(" "); return ""; }
        if (cmd === "shutdown") { i.up = false; return "%LINK-5-CHANGED: Interface " + s.iface + ", changed state to administratively down"; }
        if (cmd === "no") {
          const k = resolve(a[0], ["shutdown", "ip", "description"]);
          if (k.ok === "shutdown") {
            i.up = true;
            return "%LINK-5-CHANGED: Interface " + s.iface + ", changed state to " + (s.iface.startsWith("Serial") ? "down" : "up") +
              (s.iface.startsWith("Serial") ? "" : "\n%LINEPROTO-5-UPDOWN: Line protocol on Interface " + s.iface + ", changed state to up");
          }
          if (k.ok === "ip") { i.ip = ""; i.mask = ""; return ""; }
          if (k.ok === "description") { i.desc = ""; return ""; }
          return INVALID;
        }
        return INVALID;
      }
      case "line": {
        const L = s.lines[s.line];
        if (cmd === "password") { if (!a[0]) return INCOMPLETE; L.password = a.join(" "); return ""; }
        if (cmd === "login") {
          if (a[0] && resolve(a[0], ["local"]).ok) { L.local = true; L.login = true; return ""; }
          L.login = true; L.local = false; return "";
        }
        if (cmd === "transport") {
          if (!resolve(a[0], ["input"]).ok || !a[1]) return INCOMPLETE;
          L.transport = a.slice(1).join(" ").toLowerCase();
          return "";
        }
        return INVALID;
      }
    }
    return INVALID;
  }

  /** Tab completion for the first and second word. */
  const SECOND = {
    show: ["running-config", "startup-config", "ip", "version", "interfaces", "clock", "history"],
    configure: ["terminal"], copy: ["running-config", "startup-config"],
    interface: ["GigabitEthernet0/0", "GigabitEthernet0/1", "Serial0/0/0"],
    line: ["console", "vty"], ip: ["address", "domain-name", "ssh", "interface"], enable: ["secret"],
    service: ["password-encryption"], no: ["shutdown"], crypto: ["key"], transport: ["input"], banner: ["motd"],
  };
  function complete(s, line) {
    const parts = line.split(/\s+/);
    if (s.awaitReturn) return [];
    if (parts.length === 1) return MODES[s.mode].filter((c) => c !== "?" && c.startsWith(parts[0].toLowerCase()));
    if (parts.length === 2) {
      const first = resolve(parts[0], MODES[s.mode].filter((c) => c !== "?"));
      const list = SECOND[first.ok] || [];
      return list.filter((c) => c.toLowerCase().startsWith(parts[1].toLowerCase()));
    }
    return [];
  }
  const title = (s) => "Console: " + s.hostname + " (9600 baud)";
  const banner = "System Bootstrap, Version 16.9(4r), RELEASE SOFTWARE\nCopyright (c) 1994-2019 by cisco Systems, Inc.\n\nInitializing hardware ... OK\nLoading isr4300-universalk9.SPA.bin ... OK\n\nCisco IOS Software, ISR Software (X86_64_LINUX_IOSD-UNIVERSALK9-M), Version 15.7 (practice simulator)\n\nProcessor board ID FDO2153A0XY\n3 Gigabit/Serial interfaces\n\n\x1b[1mPress RETURN to get started.\x1b[0m";

  HTC.sim.ios = { create, run, prompt, complete, title, banner, isUp, allIfaces };
})(window.HTC);
