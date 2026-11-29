// Network lab for the CCNA course: a clickable diagram of switches, routers and PCs.
// Click a device to open its console. Link colors show VLANs, dashed links are trunks,
// and PCs can ping each other only when the switches are configured correctly.
//
//   const lab = HTC.netlab.create({ devices: [...], links: [[devA, portA, devB, portB], ...] });
//   HTC.netlab.mount(element, lab, { onCommand(devId, line) {...} });
(function (HTC) {
  "use strict";
  const { esc } = HTC;

  const VLAN_COLORS = { 1: "#8d887f", 10: "#e0863f", 20: "#4cc38a", 30: "#e2b340", 40: "#d9779a", 50: "#c9a27a", 99: "#ef6461" };
  const vcolor = (v) => VLAN_COLORS[v] || "#c9a27a";
  const mac = (i) => "0050." + (0x7a00 + i).toString(16) + "." + (0x1100 + i * 17).toString(16).padStart(4, "0");

  function create(def) {
    const lab = { devices: [], links: def.links || [], last: null, selected: null };
    def.devices.forEach((d, i) => {
      let state;
      if (d.kind === "switch") state = HTC.sim.sw.create(d.hostname || d.id);
      else if (d.kind === "router") { state = HTC.sim.ios.create(); if (d.hostname) state.hostname = d.hostname; }
      else if (d.kind === "pc") state = { kind: "pc", name: d.id, ip: d.ip || "", mask: d.mask || "255.255.255.0", gw: d.gw || "", mac: mac(i), history: [], last: null };
      else state = { kind: d.kind };
      lab.devices.push(Object.assign({}, d, { state }));
    });
    // mark connected switch ports
    lab.links.forEach(([a, pa, b, pb]) => {
      [[a, pa], [b, pb]].forEach(([id, p]) => { const d = dev(lab, id); if (d && d.kind === "switch" && d.state.ports[p]) d.state.ports[p].connected = true; });
    });
    if (def.setup) def.setup(lab);
    lab.selected = (lab.devices.find((d) => d.console !== false && (d.kind === "switch" || d.kind === "router")) || lab.devices.find((d) => d.kind === "pc")).id;
    return lab;
  }
  const dev = (lab, id) => lab.devices.find((d) => d.id === id);
  const linkAt = (lab, id, port) => {
    for (const [a, pa, b, pb] of lab.links) {
      if (a === id && pa === port) return { id: b, port: pb };
      if (b === id && pb === port) return { id: a, port: pa };
    }
    return null;
  };
  const linksOf = (lab, id) => lab.links.filter((l) => l[0] === id || l[2] === id).map((l) => (l[0] === id ? { port: l[1], to: l[2], toPort: l[3] } : { port: l[3], to: l[0], toPort: l[1] }));

  const toInt = (ip) => ip.split(".").reduce((n, o) => n * 256 + Number(o), 0) >>> 0;
  const validIp = (a) => /^(\d{1,3}\.){3}\d{1,3}$/.test(a) && a.split(".").every((o) => Number(o) <= 255);
  const validMask = (m) => validIp(m) && /^1*0*$/.test(toInt(m).toString(2).padStart(32, "0"));
  const sameNet = (a, b, mask) => ((toInt(a) & toInt(mask)) >>> 0) === ((toInt(b) & toInt(mask)) >>> 0);

  /**
   * Layer 2: can a frame sent from `from` ({ dev, port, tag }) reach a device that `isTarget`
   * accepts? Walks the links carrying the VLAN: access ports put frames in their VLAN, trunks
   * carry tagged frames for the VLANs they allow. Returns the switch hops (for MAC learning) or null.
   */
  function l2(lab, from, isTarget) {
    const first = linkAt(lab, from.dev, from.port);
    if (!first) return null;
    const seen = new Set();
    const queue = [{ id: first.id, port: first.port, tagged: from.tag != null, vlan: from.tag || 1, trail: [] }];
    while (queue.length) {
      const cur = queue.shift();
      const d = dev(lab, cur.id);
      if (!d) continue;
      if (d.kind !== "switch") { if (isTarget(d, cur.port, cur.tagged, cur.vlan)) return cur.trail; continue; }
      const sw = d.state, inP = sw.ports[cur.port];
      if (!inP || !inP.up) continue;
      let v;
      if (inP.mode === "trunk") { if (cur.tagged) { if (!HTC.sim.sw.allows(inP, cur.vlan)) continue; v = cur.vlan; } else v = 1; }
      else { if (cur.tagged && cur.vlan !== 1) continue; v = inP.vlan; }
      const key = d.id + ":" + v;
      if (seen.has(key)) continue;
      seen.add(key);
      const trail = cur.trail.concat([{ sw: d.id, inPort: cur.port, vlan: v }]);
      linksOf(lab, d.id).forEach((l) => {
        if (l.port === cur.port) return;
        const out = sw.ports[l.port];
        if (!out || !out.up) return;
        if (out.mode === "trunk") { if (HTC.sim.sw.allows(out, v)) queue.push({ id: l.to, port: l.toPort, tagged: true, vlan: v, trail }); }
        else if (out.vlan === v) queue.push({ id: l.to, port: l.toPort, tagged: false, vlan: v, trail });
      });
    }
    return null;
  }

  // endpoints and targets
  const pcEnd = (d) => ({ dev: d.id, port: "eth0", tag: null }); // every PC's link is its eth0
  const ifEnd = (r, n) => ({ dev: r.id, port: n.split(".")[0], tag: r.state.interfaces[n].dot1q || null });
  const isPc = (t) => (d, port, tagged) => d.id === t.id && !tagged;
  const isIf = (r, n) => { const tag = r.state.interfaces[n].dot1q || null; const phys = n.split(".")[0]; return (d, port, tagged, vlan) => d.id === r.id && port === phys && (tag ? tagged && vlan === tag : !tagged); };
  const routers = (lab) => lab.devices.filter((d) => d.kind === "router");
  const upIfaces = (r) => Object.keys(r.state.interfaces).filter((n) => r.state.interfaces[n].ip && HTC.sim.ios.isUp(r.state, n));
  function ifByIp(lab, ip) {
    for (const r of routers(lab)) for (const n of upIfaces(r)) if (r.state.interfaces[n].ip === ip) return { r, n };
    return null;
  }
  const pcByIp = (lab, ip) => lab.devices.find((x) => x.kind === "pc" && x.state.ip === ip);
  const plen = (m) => toInt(m).toString(2).replace(/0+$/, "").length;

  /** Layer 3: deliver a packet from PC `src` to `dstIp`, through gateways and static routes. */
  function l3(lab, src, dstIp) {
    const s = src.state;
    if (!s.ip) return { ok: false, why: "nonet" };
    const deliverOnLan = (from, ip) => {
      const t = pcByIp(lab, ip);
      if (t) return l2(lab, from, isPc(t)) ? { ok: true } : { ok: false };
      const f = ifByIp(lab, ip);
      if (f) return l2(lab, from, isIf(f.r, f.n)) ? { ok: true } : { ok: false };
      return { ok: false };
    };
    if (sameNet(s.ip, dstIp, s.mask)) return deliverOnLan(pcEnd(src), dstIp);
    if (!s.gw || !sameNet(s.ip, s.gw, s.mask)) return { ok: false, why: "nogw" };
    const g = ifByIp(lab, s.gw);
    if (!g || !l2(lab, pcEnd(src), isIf(g.r, g.n))) return { ok: false };
    let r = g.r;
    for (let hops = 0; hops < 8; hops++) {
      const conn = upIfaces(r).find((n) => sameNet(r.state.interfaces[n].ip, dstIp, r.state.interfaces[n].mask));
      if (conn) {
        if (r.state.interfaces[conn].ip === dstIp) return { ok: true };
        return deliverOnLan(ifEnd(r, conn), dstIp);
      }
      const route = r.state.routes.filter((x) => sameNet(x.net, dstIp, x.mask)).sort((a, b) => plen(b.mask) - plen(a.mask))[0];
      if (!route) return { ok: false };
      const out = upIfaces(r).find((n) => sameNet(r.state.interfaces[n].ip, route.nh, r.state.interfaces[n].mask));
      const nh = ifByIp(lab, route.nh);
      if (!out || !nh || !l2(lab, ifEnd(r, out), isIf(nh.r, nh.n))) return { ok: false };
      r = nh.r;
    }
    return { ok: false };
  }

  /** For the same-network case, the switches learn both PCs' MAC addresses. */
  function learn(lab, a, b) {
    const fwd = l2(lab, pcEnd(a), isPc(b)) || [];
    const back = l2(lab, pcEnd(b), isPc(a)) || [];
    fwd.forEach((h) => (dev(lab, h.sw).state.macs[a.state.mac] = { vlan: h.vlan, port: h.inPort }));
    back.forEach((h) => (dev(lab, h.sw).state.macs[b.state.mac] = { vlan: h.vlan, port: h.inPort }));
  }
  const path = (lab, a, b) => l2(lab, pcEnd(a), isPc(b));

  /** PC command prompt: ipconfig, ping, hostname, help, cls. */
  function pcRun(lab, d, raw) {
    const pc = d.state;
    const line = raw.trim();
    pc.last = { cmd: line };
    lab.last = { dev: d.id, cmd: line };
    if (!line) return "";
    pc.history.push(line);
    const low = line.toLowerCase();
    if (low === "cls" || low === "clear") return { clear: true };
    if (low === "help") return "ipconfig                          show this PC's address\nipconfig ADDRESS MASK [GATEWAY]   set this PC's address\nping ADDRESS                      test if another device answers\nhostname                          this PC's name\ncls                               clear the screen";
    if (low === "hostname") return d.id;
    if (low === "ipconfig" || low === "ipconfig /all") return "Ethernet adapter Ethernet0:\n\n   Physical Address. . . . . . . . . : " + pc.mac + "\n   IPv4 Address. . . . . . . . . . . : " + (pc.ip || "(none)") + "\n   Subnet Mask . . . . . . . . . . . : " + pc.mask + "\n   Default Gateway . . . . . . . . . : " + (pc.gw || "");
    const set = line.match(/^ipconfig\s+(\S+)\s+(\S+)(?:\s+(\S+))?$/i);
    if (set) {
      const [, ip, mask, gw] = set;
      if (!validIp(ip) || !validMask(mask) || (gw && !validIp(gw))) return { err: "Usage: ipconfig ADDRESS MASK [GATEWAY]   e.g. ipconfig 172.16.40.10 255.255.255.192 172.16.40.1" };
      const net = toInt(ip) & toInt(mask), bc = net | (~toInt(mask) >>> 0);
      if ((toInt(ip) >>> 0) === (net >>> 0) || (toInt(ip) >>> 0) === (bc >>> 0)) return { err: ip + " is the " + ((toInt(ip) >>> 0) === (net >>> 0) ? "network" : "broadcast") + " address of that subnet. Pick a host address between them." };
      if (gw && !sameNet(ip, gw, mask)) return { err: "The gateway " + gw + " isn't in the same subnet as " + ip + "/" + plen(mask) + "." };
      pc.ip = ip; pc.mask = mask; pc.gw = gw || "";
      return "IP configuration updated.\n   IPv4 Address: " + ip + "   Mask: " + mask + "   Gateway: " + (gw || "(none)");
    }
    const m = low.match(/^ping\s+(\S+)$/);
    if (m) {
      let ip = m[1];
      const byName = lab.devices.find((x) => x.kind === "pc" && x.id.toLowerCase() === ip);
      if (byName) ip = byName.state.ip;
      const head = "\nPinging " + ip + " with 32 bytes of data:\n";
      const fail = (why) => { pc.lastPing = { to: ip, ok: false }; return head + (why + "\n").repeat(4) + "\nPing statistics for " + ip + ":\n    Packets: Sent = 4, Received = 0, Lost = 4 (100% loss)"; };
      if (!pc.ip) return fail("PING: transmit failed. This PC has no IP address (use ipconfig ADDRESS MASK GATEWAY).");
      if (ip === pc.ip) return head + "Reply from " + ip + ": bytes=32 time<1ms TTL=128\n".repeat(4);
      const go = l3(lab, d, ip);
      if (!go.ok) return fail(go.why === "nogw" ? "PING: transmit failed. General failure. (No default gateway for other networks.)" : "Request timed out.");
      const t = pcByIp(lab, ip);
      if (t && !l3(lab, t, pc.ip).ok) return fail("Request timed out.");
      if (t && sameNet(pc.ip, ip, pc.mask)) learn(lab, d, t);
      pc.lastPing = { to: ip, ok: true, target: t ? t.id : null };
      const ttl = sameNet(pc.ip, ip, pc.mask) ? 128 : 127;
      return head + ("Reply from " + ip + ": bytes=32 time=1ms TTL=" + ttl + "\n").repeat(4) + "\nPing statistics for " + ip + ":\n    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)";
    }
    return { err: "'" + line.split(" ")[0] + "' is not recognized as an internal or external command. Type help." };
  }

  // ---------- drawing ----------
  function linkStyle(lab, [a, pa, b, pb]) {
    const ends = [[a, pa], [b, pb]].map(([id, p]) => ({ d: dev(lab, id), p }));
    const sws = ends.filter((e) => e.d && e.d.kind === "switch");
    if (!sws.length) {
      const r = ends.find((e) => e.d && e.d.kind === "router");
      const up = r ? !!(r.d.state.interfaces[r.p] || {}).up : true;
      return { color: up ? "#8d887f" : "#4d4945", dash: up ? "" : "4 5", width: 3, label: "" };
    }
    const ports = sws.map((e) => e.d.state.ports[e.p]);
    if (ports.some((p) => !p.up)) return { color: "#4d4945", dash: "4 5", width: 3, label: "down" };
    if (ports.every((p) => p.mode === "trunk")) return { color: "#ece8e1", dash: "10 5", width: 4, label: "trunk" };
    const v = ports.find((p) => p.mode !== "trunk").vlan;
    return { color: vcolor(v), dash: "", width: 4, label: "VLAN " + v };
  }

  function icon(d) {
    const k = d.kind;
    if (k === "switch") {
      const ports = HTC.sim.sw.PORTS.slice(0, 8);
      return `<rect x="-62" y="-17" width="124" height="34" rx="5" fill="#1c1a18" stroke="#6b665f" stroke-width="2"/>` +
        ports.map((p, i) => { const s = d.state.ports[p]; const c = !s.connected ? "#33302c" : !s.up ? "#ef6461" : s.mode === "trunk" ? "#ece8e1" : vcolor(s.vlan); return `<rect x="${-54 + i * 13}" y="-6" width="9" height="12" rx="1.5" fill="${c}"/>`; }).join("") +
        `<circle cx="52" cy="0" r="3" fill="${d.state.ports["Gi0/1"].connected ? "#4cc38a" : "#33302c"}"/>`;
    }
    if (k === "router") return `<circle r="26" fill="#1c1a18" stroke="#6b665f" stroke-width="2"/><path d="M-12 -4h20l-5-5M12 4h-20l5 5" fill="none" stroke="#e0863f" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (k === "pc") return `<rect x="-22" y="-20" width="44" height="30" rx="3" fill="#1c1a18" stroke="#6b665f" stroke-width="2"/><rect x="-16" y="-14" width="32" height="18" fill="${d.vlanHint ? vcolor(d.vlanHint) : "#252321"}" opacity=".35"/><path d="M-8 16h16M0 10v6" stroke="#6b665f" stroke-width="2"/>`;
    return `<path d="M-30 8a14 14 0 0 1 4-26a18 18 0 0 1 32-4a12 12 0 0 1 24 14a10 10 0 0 1-4 16z" fill="#1c1a18" stroke="#6b665f" stroke-width="2"/>`;
  }

  function svg(lab) {
    const W = 760, H = Math.max(...lab.devices.map((d) => d.y)) + 70;
    const P = (d) => [d.x, d.y];
    // which VLAN is each PC in (for tinting the screen)
    lab.devices.filter((d) => d.kind === "pc").forEach((d) => {
      const l = linksOf(lab, d.id)[0]; const sw = l && dev(lab, l.to);
      d.vlanHint = sw && sw.kind === "switch" && sw.state.ports[l.toPort].mode !== "trunk" ? sw.state.ports[l.toPort].vlan : null;
    });
    const lines = lab.links.map((l) => {
      const [a, pa, b, pb] = l;
      const A = dev(lab, a), B = dev(lab, b), st = linkStyle(lab, l);
      const [x1, y1] = P(A), [x2, y2] = P(B);
      const lx = (t) => x1 + (x2 - x1) * t, ly = (t) => y1 + (y2 - y1) * t;
      const ta = A.kind === "switch" ? (B.kind === "switch" ? 0.3 : 0.4) : 0.3, tb = B.kind === "switch" ? (A.kind === "switch" ? 0.7 : 0.6) : 0.7;
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${st.color}" stroke-width="${st.width}" stroke-dasharray="${st.dash}" stroke-linecap="round"/>` +
        `<text x="${lx(ta) + 6}" y="${ly(ta) - 6}" class="nl-port">${esc(A.kind === "pc" || A.kind === "cloud" ? "" : pa.replace("GigabitEthernet", "G"))}</text><text x="${lx(tb) + 6}" y="${ly(tb) - 6}" class="nl-port">${esc(B.kind === "pc" || B.kind === "cloud" ? "" : pb.replace("GigabitEthernet", "G"))}</text>` +
        (st.label === "trunk" ? `<text x="${lx(0.5) + 8}" y="${ly(0.5) + 4}" class="nl-port">trunk</text>` : "");
    }).join("");
    const nodes = lab.devices.map((d) => {
      const name = d.kind === "switch" || d.kind === "router" ? d.state.hostname : d.label || d.id;
      const can = d.console !== false && d.kind !== "cloud";
      const sub = d.kind === "pc" ? d.state.ip : d.kind === "cloud" ? (d.label || "Internet") : "";
      const below = d.kind === "switch" ? -26 : d.kind === "router" ? 44 : 34;
      return `<g class="nl-node ${can ? "can" : ""} ${lab.selected === d.id ? "sel" : ""}" transform="translate(${d.x},${d.y})" ${can ? `data-dev="${esc(d.id)}" role="button" tabindex="0" aria-label="Open console for ${esc(name)}"` : ""}>
<rect class="nl-hit" x="-70" y="${d.kind === "switch" ? -46 : -34}" width="140" height="${d.kind === "switch" ? 72 : below + 26}" rx="8"/>${icon(d)}
<text y="${below - 4}" class="nl-name">${esc(d.kind === "cloud" ? "" : name)}</text>${sub ? `<text y="${below + 12}" class="nl-sub">${esc(sub)}</text>` : ""}</g>`;
    }).join("");
    const vlansUsed = new Set();
    lab.devices.filter((d) => d.kind === "switch").forEach((d) => Object.keys(d.state.vlans).forEach((v) => vlansUsed.add(Number(v))));
    const legend = [...vlansUsed].sort((a, b) => a - b).map((v, i) => `<g transform="translate(${12 + i * 96},14)"><rect width="22" height="6" y="-3" rx="2" fill="${vcolor(v)}"/><text x="28" y="4" class="nl-legend">VLAN ${v}</text></g>`).join("");
    return `<svg class="nl-svg" viewBox="0 0 ${W} ${H + 34}" role="img" aria-label="Network diagram">${legend}<g transform="translate(0,34)">${lines}${nodes}</g></svg>`;
  }

  /** Draw the lab and its consoles into `el`. opts.onCommand(devId, line, result) runs after each command. */
  function mount(el, lab, opts) {
    opts = opts || {};
    const consoles = lab.devices.filter((d) => d.console !== false && (d.kind === "switch" || d.kind === "router" || d.kind === "pc"));
    el.innerHTML = `<div class="nl-diagram" id="nlDiagram"></div>
<div class="nl-tabs" role="tablist">${consoles.map((d) => `<button role="tab" data-tab="${esc(d.id)}">${esc(d.kind === "pc" ? d.label || d.id : d.state.hostname === d.id ? d.id : d.state.hostname + " (" + d.id + ")")}</button>`).join("")}</div>
${consoles.map((d) => `<div class="nl-con" data-con="${esc(d.id)}" hidden></div>`).join("")}`;
    const terms = {};
    consoles.forEach((d) => {
      const box = el.querySelector(`[data-con="${CSS.escape(d.id)}"]`);
      if (d.kind === "pc") {
        terms[d.id] = HTC.term(box, {
          title: () => "Command Prompt · " + (d.label || d.id),
          prompt: () => "C:\\>",
          banner: "Microsoft Windows [Version 10.0.26100]\nType help for the commands this PC knows.",
          complete: (line) => ["ipconfig", "ping", "hostname", "help", "cls"].filter((c) => c.startsWith(line)),
          onCommand: (line) => { const r = pcRun(lab, d, line); after(d, line); return r; },
        });
      } else {
        const api = d.kind === "switch" ? HTC.sim.sw : HTC.sim.ios;
        terms[d.id] = HTC.term(box, {
          title: () => api.title(d.state),
          prompt: () => api.prompt(d.state),
          banner: d.state.awaitReturn ? api.banner : api.banner.replace(/\n*\S*Press RETURN to get started\.\S*$/, ""),
          size: "short",
          complete: (line) => api.complete(d.state, line),
          onCommand: (line) => { const r = api.run(d.state, line); lab.last = { dev: d.id, cmd: line.trim() }; after(d, line); return r; },
        });
      }
    });
    function after(d, line) {
      paint();
      if (opts.onCommand) opts.onCommand(d.id, line);
    }
    function paint() {
      el.querySelector("#nlDiagram").innerHTML = svg(lab);
      el.querySelectorAll("[data-dev]").forEach((g) => {
        const go = () => select(g.dataset.dev);
        g.addEventListener("click", go);
        g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
      });
    }
    function select(id) {
      if (!terms[id]) return;
      lab.selected = id;
      el.querySelectorAll("[data-con]").forEach((c) => (c.hidden = c.dataset.con !== id));
      el.querySelectorAll("[data-tab]").forEach((t) => t.setAttribute("aria-selected", t.dataset.tab === id));
      paint();
      terms[id].focus();
    }
    el.querySelectorAll("[data-tab]").forEach((t) => t.addEventListener("click", () => select(t.dataset.tab)));
    select(lab.selected);
    return { select, type: (line) => terms[lab.selected].type(line), run: (id, line) => { select(id); return terms[id].run(line); }, focus: () => terms[lab.selected].focus() };
  }

  HTC.netlab = { create, mount, dev, path, l3 };
})(window.HTC);
