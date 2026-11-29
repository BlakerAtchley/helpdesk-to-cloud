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
      enableSecret: "", lines: { con: { password: "", login: false }, vty: { password: "", login: false } },
      spe: false, saved: false, history: [],
    };
  }

  function ifaceName(raw) {
    if (!raw) return null;
    const m = raw.toLowerCase().match(/^([a-z]+)\s*([\d/]+)$/);
    if (!m) return null;
    const [, kind, num] = m;
    let full = null;
    if ("gigabitethernet".startsWith(kind)) full = "GigabitEthernet";
    else if ("serial".startsWith(kind)) full = "Serial";
    if (!full) return null;
    const name = full + num;
    return IFACES.includes(name) ? name : null;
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
    config: ["hostname", "interface", "enable", "line", "service", "no", "banner", "exit", "end", "do", "?"],
    if: ["ip", "no", "shutdown", "description", "interface", "exit", "end", "do", "?"],
    line: ["password", "login", "transport", "exit", "end", "do", "?"],
  };

  function prompt(s) {
    return s.hostname + ({ user: ">", priv: "#", config: "(config)#", if: "(config-if)#", line: "(config-line)#" })[s.mode];
  }

  function runningConfig(s) {
    const L = ["Building configuration...", "", "Current configuration:", "!", "version 15.7"];
    if (s.spe) L.push("service password-encryption");
    L.push("!", "hostname " + s.hostname, "!");
    if (s.enableSecret) L.push("enable secret 9 $9$" + btoa(s.enableSecret).replace(/=/g, "").slice(0, 22));
    L.push("!");
    IFACES.forEach((n) => {
      const i = s.interfaces[n];
      L.push("interface " + n);
      if (i.desc) L.push(" description " + i.desc);
      L.push(i.ip ? " ip address " + i.ip + " " + i.mask : " no ip address");
      if (!i.up) L.push(" shutdown");
      L.push("!");
    });
    const pw = (p) => (s.spe ? "7 " + Array.from(p).map((c) => c.charCodeAt(0).toString(16).toUpperCase()).join("").slice(0, 18) : p);
    L.push("line con 0");
    if (s.lines.con.password) L.push(" password " + pw(s.lines.con.password));
    if (s.lines.con.login) L.push(" login");
    L.push("line vty 0 4");
    if (s.lines.vty.password) L.push(" password " + pw(s.lines.vty.password));
    L.push(s.lines.vty.login ? " login" : " login");
    L.push("!", "end");
    return L.join("\n");
  }

  function ipBrief(s) {
    const pad = (t, n) => (t + " ".repeat(n)).slice(0, n);
    const rows = [pad("Interface", 23) + pad("IP-Address", 16) + "OK? Method Status                Protocol"];
    IFACES.forEach((n) => {
      const i = s.interfaces[n];
      const status = i.up ? (n.startsWith("Serial") ? "down" : "up") : "administratively down";
      const proto = i.up && !n.startsWith("Serial") ? "up" : "down";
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
    const r = resolve(args[0], ["running-config", "startup-config", "ip", "version", "history", "interfaces"]);
    if (r.amb) return AMBIG(args.join(" "));
    if (r.none) return args[0] ? INVALID : INCOMPLETE;
    if (s.mode === "user" && r.ok === "running-config") return INVALID;
    switch (r.ok) {
      case "running-config": return runningConfig(s);
      case "startup-config": return s.saved ? s.savedConfig : "startup-config is not present";
      case "version": return "Cisco IOS Software, ISR4321 Software, Version 15.7 (simulated)\n" + s.hostname + " uptime is 2 hours, 14 minutes\n3 Gigabit/Serial interfaces";
      case "history": return s.history.slice(-10).join("\n");
      case "interfaces": return IFACES.map((n) => n + " is " + (s.interfaces[n].up ? "up" : "administratively down") + ", line protocol is " + (s.interfaces[n].up && !n.startsWith("Serial") ? "up" : "down")).join("\n");
      case "ip": {
        const r2 = resolve(args[1], ["interface", "route"]);
        if (r2.none || r2.amb) return INVALID;
        if (r2.ok === "route") return "Gateway of last resort is not set\n" + IFACES.filter((n) => s.interfaces[n].ip && s.interfaces[n].up).map((n) => "C        " + s.interfaces[n].ip.replace(/\.\d+$/, ".0") + " is directly connected, " + n).join("\n");
        const r3 = resolve(args[2], ["brief"]);
        if (!r3.ok) return INVALID;
        return ipBrief(s);
      }
    }
    return INVALID;
  }

  function help(s) {
    const H = {
      user: "enable        Turn on privileged commands\nping          Send echo messages\nshow          Show running system information\nexit          Exit from the EXEC",
      priv: "configure     Enter configuration mode\ncopy          Copy from one file to another\ndisable       Turn off privileged commands\nping          Send echo messages\nshow          Show running system information\nwrite         Write running configuration to memory\nexit          Exit from the EXEC",
      config: "hostname      Set system's network name\ninterface     Select an interface to configure\nenable        Modify enable password parameters\nline          Configure a terminal line\nservice       Modify use of network based services\nbanner        Define a login banner\nno            Negate a command\ndo            Run an EXEC command\nexit / end    Leave configuration mode",
      if: "ip address    Set the interface IP address\nno shutdown   Turn the interface on\nshutdown      Turn the interface off\ndescription   Interface description\nexit / end",
      line: "password      Set a password\nlogin         Require the password at login\ntransport     Allowed connection protocols\nexit / end",
    };
    return H[s.mode];
  }

  function run(s, line) {
    const raw = line.trim();
    if (!raw) return "";
    s.history.push(raw);
    const toks = raw.split(/\s+/);
    if (toks[0] === "?" || raw.endsWith("?")) return help(s);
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
      s.mode = saved;
      return out;
    }
    if (cmd === "end") { s.mode = "priv"; s.iface = null; s.line = null; return ""; }
    if (cmd === "exit" || cmd === "logout") {
      if (s.mode === "if" || s.mode === "line") { s.mode = "config"; s.iface = null; s.line = null; }
      else if (s.mode === "config") s.mode = "priv";
      else if (s.mode === "priv" || s.mode === "user") { s.mode = "user"; return "\n" + s.hostname + " con0 is now available\n\nPress RETURN to get started."; }
      return "";
    }
    if (cmd === "show") return show(s, a);
    if (cmd === "ping") {
      if (!a[0] || !validIp(a[0])) return INCOMPLETE;
      const local = IFACES.some((n) => { const i = s.interfaces[n]; return i.up && i.ip && i.ip.split(".").slice(0, 3).join(".") === a[0].split(".").slice(0, 3).join("."); });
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
        if (cmd === "banner") return "";
        if (cmd === "no") {
          const k = resolve(a[0], ["service", "ip", "hostname"]);
          if (k.ok === "service") { s.spe = false; return ""; }
          if (k.ok === "hostname") { s.hostname = "Router"; return ""; }
          if (k.ok === "ip") return "";
          return INVALID;
        }
        return INVALID;
      }
      case "if": {
        const i = s.interfaces[s.iface];
        if (cmd === "interface") {
          const n = ifaceName(a.join(""));
          if (!n) return INVALID;
          s.iface = n;
          return "";
        }
        if (cmd === "ip") {
          const k = resolve(a[0], ["address"]);
          if (!k.ok) return INVALID;
          if (!a[1] || !a[2]) return INCOMPLETE;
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
        if (cmd === "login") { L.login = true; return ""; }
        if (cmd === "transport") return "";
        return INVALID;
      }
    }
    return INVALID;
  }

  HTC.sim.ios = { create, run, prompt };
})(window.HTC);
