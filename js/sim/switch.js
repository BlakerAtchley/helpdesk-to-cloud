// A simulated Cisco Catalyst access switch (IOS), enough for CCNA switching basics:
// VLANs, access ports, trunks, interface ranges, and the show commands to check them.
// Ports: FastEthernet0/1-8 for PCs and GigabitEthernet0/1-2 for uplinks to other switches.
(function (HTC) {
  "use strict";

  const PORTS = ["Fa0/1", "Fa0/2", "Fa0/3", "Fa0/4", "Fa0/5", "Fa0/6", "Fa0/7", "Fa0/8", "Gi0/1", "Gi0/2"];
  const LONG = (p) => (p.startsWith("Fa") ? "FastEthernet" : "GigabitEthernet") + p.slice(2);

  function create(name) {
    const ports = {};
    PORTS.forEach((p) => (ports[p] = { mode: "access", vlan: 1, trunk: false, allowed: "all", up: true, desc: "", connected: false }));
    return {
      kind: "switch", mode: "user", hostname: name || "Switch", ports, sel: [], vlanEdit: null,
      vlans: { 1: "default" }, enableSecret: "", spe: false, lineCon: { password: "", login: false },
      saved: false, savedConfig: "", history: [], last: null, macs: {}, awaitReturn: false,
    };
  }

  function resolve(tok, cands) {
    const t = (tok || "").toLowerCase();
    if (!t) return { none: true };
    if (cands.includes(t)) return { ok: t };
    const hits = cands.filter((c) => c.startsWith(t));
    if (hits.length === 1) return { ok: hits[0] };
    return hits.length ? { amb: true } : { none: true };
  }

  /** "fa0/1", "f0/1", "gi0/1", "FastEthernet0/1" -> "Fa0/1" */
  function portName(raw) {
    const m = String(raw || "").toLowerCase().replace(/\s+/g, "").match(/^([a-z]+)(\d+\/\d+)$/);
    if (!m) return null;
    let kind = null;
    if ("fastethernet".startsWith(m[1])) kind = "Fa";
    else if ("gigabitethernet".startsWith(m[1])) kind = "Gi";
    const n = kind && kind + m[2];
    return PORTS.includes(n) ? n : null;
  }
  /** "fa0/1 - 4", "fa0/1-4", "fa0/1 , fa0/3" -> ["Fa0/1", ...] */
  function portRange(raw) {
    const out = [];
    for (const part of raw.split(",")) {
      const m = part.replace(/\s+/g, "").toLowerCase().match(/^([a-z]+)(\d+)\/(\d+)(?:-(\d+))?$/);
      if (!m) return null;
      const lo = Number(m[3]), hi = Number(m[4] || m[3]);
      for (let i = lo; i <= hi; i++) { const p = portName(m[1] + m[2] + "/" + i); if (!p) return null; out.push(p); }
    }
    return out.length ? out : null;
  }

  const MODES = {
    user: ["enable", "exit", "show", "ping"],
    priv: ["configure", "copy", "disable", "exit", "show", "write", "ping"],
    config: ["hostname", "interface", "vlan", "enable", "line", "service", "no", "exit", "end", "do"],
    if: ["switchport", "shutdown", "no", "description", "interface", "exit", "end", "do"],
    vlan: ["name", "exit", "end", "do", "vlan"],
    line: ["password", "login", "exit", "end", "do"],
  };
  const SUFFIX = { user: ">", priv: "#", config: "(config)#", if: "(config-if)#", vlan: "(config-vlan)#", line: "(config-line)#" };
  const prompt = (s) => s.hostname + (s.sel.length > 1 && s.mode === "if" ? "(config-if-range)#" : SUFFIX[s.mode]);

  const INVALID = { err: "% Invalid input detected at '^' marker." };
  const INCOMPLETE = { err: "% Incomplete command." };
  const pad = (t, n) => (String(t) + " ".repeat(n)).slice(0, n);
  const isTrunk = (p) => p.mode === "trunk";
  const allows = (p, v) => p.allowed === "all" || p.allowed.split(",").map((x) => x.trim()).some((r) => { const [a, b] = r.split("-").map(Number); return b ? v >= a && v <= b : v === a; });

  function vlanBrief(s) {
    const rows = ["VLAN Name                             Status    Ports", "---- -------------------------------- --------- -------------------------------"];
    Object.keys(s.vlans).map(Number).sort((a, b) => a - b).forEach((v) => {
      const ports = PORTS.filter((p) => !isTrunk(s.ports[p]) && s.ports[p].vlan === v);
      rows.push(pad(v, 5) + pad(s.vlans[v], 33) + pad("active", 10) + ports.join(", "));
    });
    rows.push("1002 fddi-default                     act/unsup", "1003 token-ring-default               act/unsup");
    return rows.join("\n");
  }
  function trunks(s) {
    const t = PORTS.filter((p) => isTrunk(s.ports[p]));
    if (!t.length) return "";
    return ["Port        Mode         Encapsulation  Status        Native vlan"].concat(t.map((p) => pad(p, 12) + pad("on", 13) + pad("802.1q", 15) + pad(s.ports[p].connected ? "trunking" : "not-connect", 14) + "1"))
      .concat(["", "Port        Vlans allowed on trunk"]).concat(t.map((p) => pad(p, 12) + (s.ports[p].allowed === "all" ? "1-4094" : s.ports[p].allowed))).join("\n");
  }
  function status(s) {
    const rows = ["Port      Name               Status       Vlan       Duplex  Speed Type"];
    PORTS.forEach((p) => {
      const x = s.ports[p];
      const st = !x.up ? "disabled" : x.connected ? "connected" : "notconnect";
      rows.push(pad(p, 10) + pad(x.desc, 19) + pad(st, 13) + pad(isTrunk(x) ? "trunk" : x.vlan, 11) + pad("a-full", 8) + pad(p.startsWith("Gi") ? "a-1000" : "a-100", 6) + (p.startsWith("Gi") ? "10/100/1000BaseTX" : "10/100BaseTX"));
    });
    return rows.join("\n");
  }
  function macTable(s) {
    const rows = ["          Mac Address Table", "-------------------------------------------", "", "Vlan    Mac Address       Type        Ports", "----    -----------       --------    -----"];
    Object.entries(s.macs).forEach(([mac, e]) => rows.push(pad(e.vlan, 8) + pad(mac, 18) + pad("DYNAMIC", 12) + e.port));
    rows.push("Total Mac Addresses for this criterion: " + Object.keys(s.macs).length);
    return rows.join("\n");
  }
  function runningConfig(s) {
    const L = ["Building configuration...", "", "Current configuration:", "!", "version 15.2"];
    if (s.spe) L.push("service password-encryption");
    L.push("!", "hostname " + s.hostname, "!");
    if (s.enableSecret) L.push("enable secret 9 $9$" + btoa(s.enableSecret).replace(/=/g, "").slice(0, 22), "!");
    Object.keys(s.vlans).map(Number).filter((v) => v !== 1).sort((a, b) => a - b).forEach((v) => L.push("vlan " + v, " name " + s.vlans[v], "!"));
    PORTS.forEach((p) => {
      const x = s.ports[p];
      L.push("interface " + LONG(p));
      if (x.desc) L.push(" description " + x.desc);
      if (isTrunk(x)) { L.push(" switchport mode trunk"); if (x.allowed !== "all") L.push(" switchport trunk allowed vlan " + x.allowed); }
      else { if (x.vlan !== 1) L.push(" switchport access vlan " + x.vlan); if (x.modeSet) L.push(" switchport mode access"); }
      if (!x.up) L.push(" shutdown");
      L.push("!");
    });
    L.push("line con 0");
    if (s.lineCon.password) L.push(" password " + (s.spe ? "7 0822455D0A16" : s.lineCon.password));
    if (s.lineCon.login) L.push(" login");
    L.push("!", "end");
    return L.join("\n");
  }

  function show(s, a) {
    const r = resolve(a[0], ["vlan", "interfaces", "mac", "mac-address-table", "running-config", "startup-config", "version"]);
    if (!r.ok) return a[0] ? INVALID : INCOMPLETE;
    if (r.ok === "vlan") return vlanBrief(s);
    if (r.ok === "interfaces") {
      const r2 = resolve(a[1], ["trunk", "status"]);
      if (r2.ok === "trunk") return trunks(s);
      if (r2.ok === "status") return status(s);
      return status(s);
    }
    if (r.ok === "mac" || r.ok === "mac-address-table") return macTable(s);
    if (r.ok === "running-config") return s.mode === "user" ? INVALID : runningConfig(s);
    if (r.ok === "startup-config") return s.saved ? s.savedConfig : "startup-config is not present";
    return "Cisco IOS Software, C2960 Software (C2960-LANBASEK9-M), Version 15.2 (practice simulator)\n" + s.hostname + " uptime is 1 hour, 3 minutes\n8 FastEthernet interfaces, 2 Gigabit Ethernet interfaces";
  }

  function help(s) {
    return {
      user: "enable    Turn on privileged commands\nshow      Show running system information\nexit",
      priv: "configure Enter configuration mode\ncopy      Copy configuration (copy run start)\nshow      vlan brief | interfaces trunk | interfaces status | mac address-table | running-config\ndisable\nexit",
      config: "hostname   Set the switch name\ninterface  Select a port (interface fa0/1) or several (interface range fa0/1 - 4)\nvlan       Create a VLAN (vlan 10)\nenable     enable secret PASSWORD\nline       line console 0\nservice    service password-encryption\nno         Undo a command (no vlan 30)\ndo         Run a show command from here\nexit / end",
      if: "switchport mode access | trunk\nswitchport access vlan N\nswitchport trunk allowed vlan LIST\nshutdown / no shutdown\ndescription TEXT\nexit / end",
      vlan: "name NAME   Name this VLAN\nexit / end",
      line: "password PASSWORD\nlogin\nexit / end",
    }[s.mode];
  }

  function run(s, line) {
    const raw = line.trim();
    s.last = { cmd: raw };
    if (!raw) return "";
    s.history.push(raw);
    if (raw === "?" || raw.endsWith("?")) return help(s);
    const toks = raw.split(/\s+/);
    // like real IOS: a global command typed in a sub-mode leaves the sub-mode and runs
    if (["if", "vlan", "line"].includes(s.mode) && resolve(toks[0], MODES[s.mode]).none && resolve(toks[0], MODES.config).ok) { s.mode = "config"; s.sel = []; s.vlanEdit = null; }
    const r = resolve(toks[0], MODES[s.mode]);
    if (r.amb) return { err: '% Ambiguous command:  "' + toks[0] + '"' };
    if (r.none) return INVALID;
    const cmd = r.ok, a = toks.slice(1);

    if (cmd === "do") {
      if (s.mode === "user" || s.mode === "priv") return INVALID;
      const keep = s.mode, keepSel = s.sel;
      s.mode = "priv";
      const out = run(s, a.join(" "));
      s.history.pop();
      s.last = { cmd: raw };
      s.mode = keep; s.sel = keepSel;
      return out;
    }
    if (cmd === "end") { s.mode = "priv"; s.sel = []; s.vlanEdit = null; return ""; }
    if (cmd === "exit") {
      if (["if", "vlan", "line"].includes(s.mode)) { s.mode = "config"; s.sel = []; s.vlanEdit = null; }
      else if (s.mode === "config") s.mode = "priv";
      else s.mode = "user";
      return "";
    }
    if (cmd === "show") return show(s, a);
    if (cmd === "ping") return { err: "% Use a PC to test: click a PC in the diagram and ping from there." };

    if (s.mode === "user") { if (cmd === "enable") s.mode = "priv"; return ""; }
    if (s.mode === "priv") {
      if (cmd === "disable") { s.mode = "user"; return ""; }
      if (cmd === "configure") { if (a[0] && !resolve(a[0], ["terminal"]).ok) return INVALID; s.mode = "config"; return "Enter configuration commands, one per line.  End with CNTL/Z."; }
      if (cmd === "copy") { if (resolve(a[0], ["running-config"]).ok && resolve(a[1], ["startup-config"]).ok) { s.saved = true; s.savedConfig = runningConfig(s); return "Destination filename [startup-config]?\nBuilding configuration...\n[OK]"; } return INVALID; }
      if (cmd === "write") { s.saved = true; s.savedConfig = runningConfig(s); return "Building configuration...\n[OK]"; }
      return INVALID;
    }
    if (s.mode === "config" || (s.mode === "vlan" && cmd === "vlan") || (s.mode === "if" && cmd === "interface")) {
      if (cmd === "hostname") { if (!a[0]) return INCOMPLETE; s.hostname = a[0]; return ""; }
      if (cmd === "vlan") {
        const v = Number(a[0]);
        if (!a[0] || !Number.isInteger(v) || v < 1 || v > 4094) return { err: "% Bad VLAN list - VLAN IDs are 1 to 4094" };
        if (!s.vlans[v]) s.vlans[v] = "VLAN" + String(v).padStart(4, "0");
        s.mode = "vlan"; s.vlanEdit = v; s.sel = [];
        return "";
      }
      if (cmd === "interface") {
        const rng = resolve(a[0], ["range"]);
        const ports = rng.ok ? portRange(a.slice(1).join(" ")) : (portName(a.join("")) ? [portName(a.join(""))] : null);
        if (!ports) return INVALID;
        s.mode = "if"; s.sel = ports;
        return "";
      }
      if (cmd === "enable") { if (resolve(a[0], ["secret"]).ok && a[1]) { s.enableSecret = a.slice(1).join(" "); return ""; } return INCOMPLETE; }
      if (cmd === "line") { if (resolve(a[0], ["console"]).ok) { s.mode = "line"; return ""; } return INVALID; }
      if (cmd === "service") { if (resolve(a[0], ["password-encryption"]).ok) { s.spe = true; return ""; } return INVALID; }
      if (cmd === "no") {
        if (resolve(a[0], ["vlan"]).ok) {
          const v = Number(a[1]);
          if (v === 1) return { err: "%Default VLAN 1 may not be deleted." };
          delete s.vlans[v]; return "";
        }
        return INVALID;
      }
      return INVALID;
    }
    if (s.mode === "vlan") {
      if (cmd === "name") { if (!a[0]) return INCOMPLETE; s.vlans[s.vlanEdit] = a.join("_").toUpperCase().slice(0, 32); return ""; }
      return INVALID;
    }
    if (s.mode === "line") {
      if (cmd === "password") { if (!a[0]) return INCOMPLETE; s.lineCon.password = a.join(" "); return ""; }
      if (cmd === "login") { s.lineCon.login = true; return ""; }
      return INVALID;
    }
    // interface mode: applies to every selected port
    const each = (fn) => s.sel.forEach((p) => fn(s.ports[p], p));
    if (cmd === "description") { each((p) => (p.desc = a.join(" "))); return ""; }
    if (cmd === "shutdown") { each((p) => (p.up = false)); return s.sel.map((p) => "%LINK-5-CHANGED: Interface " + LONG(p) + ", changed state to administratively down").join("\n"); }
    if (cmd === "no") {
      if (resolve(a[0], ["shutdown"]).ok) { each((p) => (p.up = true)); return s.sel.filter((p) => s.ports[p].connected).map((p) => "%LINK-3-UPDOWN: Interface " + LONG(p) + ", changed state to up").join("\n"); }
      return INVALID;
    }
    if (cmd === "switchport") {
      const k = resolve(a[0], ["mode", "access", "trunk"]);
      if (k.ok === "mode") {
        const m = resolve(a[1], ["access", "trunk"]);
        if (!m.ok) return INCOMPLETE;
        each((p) => { p.mode = m.ok; p.modeSet = true; });
        return m.ok === "trunk" ? s.sel.filter((p) => s.ports[p].connected).map((p) => "%LINEPROTO-5-UPDOWN: Line protocol on Interface " + LONG(p) + ", changed state to up").join("\n") : "";
      }
      if (k.ok === "access") {
        if (!resolve(a[1], ["vlan"]).ok) return INCOMPLETE;
        const v = Number(a[2]);
        if (!Number.isInteger(v) || v < 1 || v > 4094) return INCOMPLETE;
        let note = "";
        if (!s.vlans[v]) { s.vlans[v] = "VLAN" + String(v).padStart(4, "0"); note = "% Access VLAN does not exist. Creating vlan " + v; }
        each((p) => (p.vlan = v));
        return note;
      }
      if (k.ok === "trunk") {
        if (!resolve(a[1], ["allowed"]).ok || !resolve(a[2], ["vlan"]).ok || !a[3]) return INCOMPLETE;
        each((p) => (p.allowed = a.slice(3).join("").replace(/^add,?/, "")));
        return "";
      }
      return INVALID;
    }
    return INVALID;
  }

  const SECOND = {
    show: ["vlan", "interfaces", "mac", "running-config", "startup-config", "version"],
    switchport: ["mode", "access", "trunk"], interface: ["range", "fa0/", "gi0/"], configure: ["terminal"],
    copy: ["running-config", "startup-config"], no: ["shutdown", "vlan"], enable: ["secret"], line: ["console"], service: ["password-encryption"],
  };
  function complete(s, line) {
    const parts = line.split(/\s+/);
    if (parts.length === 1) return MODES[s.mode].filter((c) => c.startsWith(parts[0].toLowerCase()));
    if (parts.length === 2) {
      const f = resolve(parts[0], MODES[s.mode]);
      return (SECOND[f.ok] || []).filter((c) => c.startsWith(parts[1].toLowerCase()));
    }
    return [];
  }
  const title = (s) => "Console: " + s.hostname;
  const banner = "Switch Ports Model              SW Version\n------ ----- -----              ----------\n     1 10    WS-C2960-8TC-L     15.2(7)E (practice simulator)\n\nPress RETURN to get started.";

  HTC.sim.sw = { create, run, prompt, complete, title, banner, allows, PORTS, LONG };
})(window.HTC);
