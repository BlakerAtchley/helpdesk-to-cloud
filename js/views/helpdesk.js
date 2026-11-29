// Help Desk tier: queue, ticket workstation (Directory, Remote Desktop, Knowledge Base), grading, quiz.
(function (HTC) {
  "use strict";
  const { esc, $, $$ } = HTC;

  const CATS = ["Access", "Network", "Hardware", "Software", "Security"];
  const RANKS = [
    { min: 0, name: "Trainee" },
    { min: 5, name: "Tier 1 Technician" },
    { min: 12, name: "Senior Tier 1 Technician" },
  ];
  const MASTERY = { tickets: 20, avg: 85, perCat: 2, quiz: 80 };

  /** Numbers for the profile, top bar and mastery check. */
  HTC.hdStats = () => {
    const h = HTC.state.helpdesk.history;
    const passed = h.filter((x) => x.passed);
    const last = h.slice(-MASTERY.tickets);
    const avg = last.length ? Math.round(last.reduce((s, x) => s + x.score, 0) / last.length) : 0;
    const byCat = {};
    CATS.forEach((c) => {
      const xs = h.filter((x) => x.cat === c);
      byCat[c] = { n: xs.length, passed: xs.filter((x) => x.passed).length, avg: xs.length ? Math.round(xs.reduce((s, x) => s + x.score, 0) / xs.length) : 0 };
    });
    const checks = [
      { ok: passed.length >= MASTERY.tickets, text: "Resolve " + MASTERY.tickets + " tickets with a passing score (" + Math.min(passed.length, MASTERY.tickets) + "/" + MASTERY.tickets + ")" },
      { ok: last.length >= MASTERY.tickets && avg >= MASTERY.avg, text: "Average " + MASTERY.avg + "+ over your last " + MASTERY.tickets + " tickets (now " + (last.length ? avg : "—") + ")" },
      { ok: CATS.every((c) => byCat[c].passed >= MASTERY.perCat), text: "Pass at least " + MASTERY.perCat + " in every category: " + CATS.map((c) => c + " " + Math.min(byCat[c].passed, MASTERY.perCat) + "/" + MASTERY.perCat).join(", ") },
      { ok: HTC.state.helpdesk.quizBest >= MASTERY.quiz, text: "Score " + MASTERY.quiz + "%+ on the Help Desk knowledge check (best " + HTC.state.helpdesk.quizBest + "%)" },
    ];
    const mastered = checks.every((c) => c.ok);
    let rank = RANKS.filter((r) => passed.length >= r.min).pop().name;
    if (mastered) rank = "Help Desk Lead";
    return { total: h.length, passed: passed.length, avg, byCat, checks, mastered, rank };
  };

  // ---------- session (not saved: tickets in flight) ----------
  const S = (HTC.hdSession = HTC.hdSession || { queue: [], active: null, view: "queue", result: null, quiz: null });
  function fillQueue() {
    while (S.queue.length < 3) S.queue.push(HTC.newTicket());
  }

  // ---------- queue view ----------
  function renderQueue(main) {
    fillQueue();
    const st = HTC.hdStats();
    const hist = HTC.state.helpdesk.history.slice(-8).reverse();
    main.innerHTML = `
<h1>Help Desk queue</h1>
<p class="muted">You're Tier 1 at a mid-sized organization. Work tickets the way you would on the job: identify the user, fix it or escalate it, classify it, and write notes.</p>
<div class="hd-top">
  <section>
    <h2>Waiting for you</h2>
    <div class="queue">${S.queue.map((t, i) => queueItem(t, i)).join("")}</div>
    <div class="row" style="margin-top:14px"><button class="btn" data-act="refresh">Get different tickets</button><button class="btn" data-act="quiz">Take the knowledge check</button></div>
    <h2>Recent tickets</h2>
    ${hist.length ? `<div class="scroll"><table><thead><tr><th>Ticket</th><th>Category</th><th class="num">Score</th><th>Date</th></tr></thead><tbody>${hist.map((h) => `<tr><td>${esc(h.title)}</td><td>${esc(h.cat)}</td><td class="num">${h.score}</td><td>${esc(HTC.fmtDate(h.date))}</td></tr>`).join("")}</tbody></table></div>` : `<p class="muted">No tickets yet. Open the first one above: they get harder to fake as you go.</p>`}
  </section>
  <aside class="panel">
    <h3 style="margin-top:0">${esc(st.rank)}</h3>
    <p class="small muted">${st.passed} passed · ${st.total} worked · average ${st.avg || "—"}</p>
    <h3>Mastery for this stage</h3>
    <ul class="mastery">${st.checks.map((c) => `<li class="${c.ok ? "ok" : ""}">${esc(c.text)}</li>`).join("")}</ul>
    ${st.mastered ? `<p class="status-ok">Stage mastered. The Systems Administrator stage is next on your career map.</p>` : `<p class="small muted">Master this stage to unlock Systems Administrator.</p>`}
  </aside>
</div>`;
    $$("[data-open]", main).forEach((b) =>
      b.addEventListener("click", () => {
        S.active = S.queue.splice(Number(b.dataset.open), 1)[0];
        S.active.res = { type: "", priority: "", action: "resolve", team: "", notes: "" };
        S.active.ui = { tab: "directory", dirQ: "", dirSel: null, pc: null, pane: "system", cmdOut: [], showHints: 0 };
        S.view = "ticket";
        render(main);
      })
    );
    $("[data-act=refresh]", main).addEventListener("click", () => { S.queue = []; render(main); });
    $("[data-act=quiz]", main).addEventListener("click", () => { S.view = "quiz"; S.quiz = null; render(main); });
  }
  function queueItem(t, i) {
    return `<button class="qitem" data-open="${i}">
      <span class="pill">${esc(t.text.channel)}</span>
      <span><span class="t">${esc(t.text.title)}</span><br><span class="m">${esc(t.id)} · ${esc(t.text.requester.name)}, ${esc(t.text.requester.dept)}</span></span>
      <span class="pill">${esc(t.tpl.cat)}</span></button>`;
  }

  // ---------- ticket workstation ----------
  function renderTicket(main) {
    const tk = S.active, w = tk.world, ui = tk.ui, res = tk.res;
    const r = tk.text.requester;
    main.innerHTML = `
<div class="row" style="justify-content:space-between"><button class="btn small" data-act="back">Back to queue</button><span class="muted small">${esc(tk.id)} · opened ${esc(new Date(tk.opened).toLocaleTimeString())}</span></div>
<div class="ws" style="margin-top:14px">
  <section>
    <article class="ticket-card">
      <h1 style="font-size:28px">${esc(tk.text.title)}</h1>
      <div class="meta"><span>From <strong>${esc(r.name)}</strong> (${esc(r.username)})</span><span>${esc(r.title)}, ${esc(r.dept)}</span><span>Via ${esc(tk.text.channel)}</span></div>
      <blockquote>${esc(tk.text.body)}</blockquote>
    </article>
    <div class="tabs" role="tablist">
      ${["directory:Directory", "remote:Remote Desktop", "kb:Knowledge base", "help:Hints"].map((x) => { const [k, l] = x.split(":"); return `<button role="tab" aria-selected="${ui.tab === k}" data-tab="${k}">${l}</button>`; }).join("")}
    </div>
    <div class="tabpanel" id="tool"></div>
  </section>
  <aside class="resolve panel">
    <h3 style="margin:0">Classify and close</h3>
    <div><div class="small muted" style="margin-bottom:6px">Ticket type</div>
      <div class="seg">${radio("type", "incident", "Incident", res.type)}${radio("type", "request", "Service request", res.type)}</div></div>
    <div><div class="small muted" style="margin-bottom:6px">Priority <a href="#" data-kb="kb-priority" class="small">(matrix)</a></div>
      <div class="seg">${["P1", "P2", "P3", "P4"].map((p) => radio("priority", p, p, res.priority)).join("")}</div></div>
    <div><div class="small muted" style="margin-bottom:6px">Outcome</div>
      <div class="seg">${radio("action", "resolve", "Resolve", res.action)}${radio("action", "escalate", "Escalate", res.action)}</div></div>
    <label class="field" ${res.action === "escalate" ? "" : "hidden"} id="teamWrap">Escalate to
      <select id="team"><option value="">Choose a team</option>${HTC.data.TEAMS.map((t) => `<option ${res.team === t ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>
    <label class="field">Work notes<textarea id="notes" placeholder="What you found, what you did, how you confirmed it.">${esc(res.notes)}</textarea></label>
    <button class="btn primary" data-act="submit">${res.action === "escalate" ? "Escalate ticket" : "Resolve ticket"}</button>
    <p class="small muted" id="formMsg" role="alert"></p>
  </aside>
</div>`;

    $("[data-act=back]", main).addEventListener("click", () => {
      S.queue.unshift(S.active); S.queue = S.queue.slice(0, 3); S.active = null; S.view = "queue"; render(main);
    });
    $$("[data-tab]", main).forEach((b) => b.addEventListener("click", () => { ui.tab = b.dataset.tab; renderTool(); $$("[data-tab]", main).forEach((x) => x.setAttribute("aria-selected", x === b)); }));
    $$(".resolve input[type=radio]", main).forEach((inp) => inp.addEventListener("change", () => {
      res[inp.name] = inp.value;
      if (inp.name === "action") {
        $("#teamWrap", main).hidden = inp.value !== "escalate";
        $("[data-act=submit]", main).textContent = inp.value === "escalate" ? "Escalate ticket" : "Resolve ticket";
      }
    }));
    $("#team", main).addEventListener("change", (e) => (res.team = e.target.value));
    $("#notes", main).addEventListener("input", (e) => (res.notes = e.target.value));
    $("[data-kb=kb-priority]", main).addEventListener("click", (e) => { e.preventDefault(); ui.tab = "kb"; ui.kb = "kb-priority"; renderTool(); $$("[data-tab]", main).forEach((x) => x.setAttribute("aria-selected", x.dataset.tab === "kb")); });
    $("[data-act=submit]", main).addEventListener("click", () => {
      const msg = $("#formMsg", main);
      if (!res.type || !res.priority) { msg.textContent = "Pick a ticket type and a priority first."; return; }
      if (res.action === "escalate" && !res.team) { msg.textContent = "Choose the team to escalate to."; return; }
      if (!res.notes.trim()) { msg.textContent = "Add work notes before closing: the next technician depends on them."; return; }
      const g = HTC.gradeTicket(tk, res);
      HTC.state.helpdesk.history.push({ tpl: tk.tpl.id, cat: tk.tpl.cat, title: tk.text.title, score: g.total, passed: g.passed, date: new Date().toISOString() });
      HTC.save();
      HTC.renderWho();
      S.result = { tk, g };
      S.active = null;
      S.view = "result";
      render(main);
      main.focus();
    });

    function renderTool() {
      const el = $("#tool", main);
      if (ui.tab === "directory") return renderDirectory(el, tk);
      if (ui.tab === "remote") return renderRemote(el, tk);
      if (ui.tab === "kb") return renderKb(el, tk);
      return renderHints(el, tk);
    }
    renderTool();
  }
  const radio = (name, val, label, cur) => `<label><input type="radio" name="${name}" value="${val}" ${cur === val ? "checked" : ""}>${esc(label)}</label>`;

  // ---------- Directory ----------
  function renderDirectory(el, tk) {
    const w = tk.world, ui = tk.ui;
    const q = (ui.dirQ || "").toLowerCase();
    const list = w.users.filter((u) => !q || (u.name + " " + u.username + " " + u.dept).toLowerCase().includes(q));
    const u = w.users.find((x) => x.username === ui.dirSel);
    el.innerHTML = `
<div class="grid2">
  <div>
    <label class="field">Search people<input type="text" id="dirQ" value="${esc(ui.dirQ)}" placeholder="Name, username or department"></label>
    <div class="userlist" style="margin-top:10px">${list.map((x) => `<button aria-pressed="${x.username === ui.dirSel}" data-u="${esc(x.username)}"><span>${esc(x.name)}</span><span class="muted small">${esc(x.dept)}</span></button>`).join("") || `<p class="muted">No one matches.</p>`}</div>
  </div>
  <div>${u ? userCard(u, tk) : `<p class="muted">Select a person to see their account.</p>`}</div>
</div>`;
    const qi = $("#dirQ", el);
    qi.addEventListener("input", () => { ui.dirQ = qi.value; const pos = qi.selectionStart; renderDirectory(el, tk); const n = $("#dirQ", el); n.focus(); n.setSelectionRange(pos, pos); });
    $$("[data-u]", el).forEach((b) => b.addEventListener("click", () => { ui.dirSel = b.dataset.u; ui.verifyOpen = false; ui.resetOpen = false; renderDirectory(el, tk); }));
    if (u) wireUser(el, u, tk);
  }

  function userCard(u, tk) {
    const ui = tk.ui;
    const verified = tk.world.log.filter((a) => a.t === "verify" && a.u === u.username).pop();
    const status = !u.enabled ? `<span class="status-bad">Disabled</span>` : u.locked ? `<span class="status-bad">Locked out</span>` : `<span class="status-ok">Active</span>`;
    return `<div class="panel">
  <h3 style="margin-top:0">${esc(u.name)}</h3>
  <dl class="kv">
    <dt>Username</dt><dd>${esc(u.username)}</dd><dt>Title</dt><dd>${esc(u.title)}</dd><dt>Department</dt><dd>${esc(u.dept)}</dd>
    <dt>Employee ID</dt><dd>${esc(u.empId)}</dd><dt>Manager</dt><dd>${esc(u.manager)}</dd>
    <dt>Status</dt><dd>${status}</dd><dt>MFA</dt><dd>${esc(u.mfa)}</dd>
    <dt>Password</dt><dd>${u.mustChange ? "Temporary (must change at next sign-in)" : "Last changed " + u.pwdChangedDaysAgo + " days ago"}</dd>
    <dt>Groups</dt><dd>${u.groups.map(esc).join(", ")}</dd>
    <dt>Identity check</dt><dd>${verified ? (verified.ok ? `<span class="status-ok">Verified</span>` : `<span class="status-bad">Failed</span>`) : "Not done this call"}</dd>
  </dl>
  <div class="row">
    <button class="btn small" data-a="verify">Verify identity</button>
    <button class="btn small" data-a="unlock" ${u.locked ? "" : "disabled"}>Unlock</button>
    <button class="btn small" data-a="reset">Reset password</button>
    <button class="btn small" data-a="mfa">Reset MFA</button>
    <button class="btn small" data-a="${u.enabled ? "disable" : "enable"}">${u.enabled ? "Disable" : "Enable"}</button>
  </div>
  ${ui.verifyOpen ? `<div class="hint" style="margin-top:12px"><p><strong>Compare</strong> what the caller told you (in the ticket) with this record: employee ID <strong>${esc(u.empId)}</strong>, manager <strong>${esc(u.manager)}</strong>.</p><div class="row"><button class="btn small primary" data-v="1">Identity verified</button><button class="btn small danger" data-v="0">Identity failed</button></div></div>` : ""}
  ${ui.resetOpen ? `<div class="hint" style="margin-top:12px"><label class="field">Temporary password (12+ characters, mixed types)<input type="text" id="tmpPw" autocomplete="off" value="${esc(ui.tmpPw || "")}"></label><label class="row small" style="margin:8px 0"><input type="checkbox" id="mustChange" ${ui.mustChange !== false ? "checked" : ""}> User must change password at next sign-in</label><div class="row"><button class="btn small primary" data-a="doReset">Set password</button><button class="btn small" data-a="cancelReset">Cancel</button></div><p class="small" id="pwMsg" role="alert"></p></div>` : ""}
  <h3>Groups</h3>
  <div class="row"><select id="grp" style="max-width:240px">${HTC.data.GROUPS.filter((g) => !u.groups.includes(g)).map((g) => `<option>${esc(g)}</option>`).join("")}</select><button class="btn small" data-a="gadd">Add to group</button></div>
  <div class="row" style="margin-top:8px">${u.groups.filter((g) => g !== "All-Staff").map((g) => `<button class="btn small" data-grem="${esc(g)}">Remove ${esc(g)}</button>`).join("")}</div>
</div>`;
  }

  function wireUser(el, u, tk) {
    const w = tk.world, ui = tk.ui;
    const log = (a) => w.log.push(Object.assign({ u: u.username, at: Date.now() }, a));
    const again = () => renderDirectory(el, tk);
    $$("[data-a]", el).forEach((b) => b.addEventListener("click", () => {
      const a = b.dataset.a;
      if (a === "verify") { ui.verifyOpen = true; ui.resetOpen = false; return again(); }
      if (a === "unlock") { u.locked = false; log({ t: "unlock" }); HTC.toast("Account unlocked"); return again(); }
      if (a === "reset") { ui.resetOpen = true; ui.verifyOpen = false; return again(); }
      if (a === "cancelReset") { ui.resetOpen = false; return again(); }
      if (a === "doReset") {
        const pw = $("#tmpPw", el).value;
        const must = $("#mustChange", el).checked;
        const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length;
        if (pw.length < 12 || kinds < 3) { $("#pwMsg", el).textContent = "That doesn't meet policy: 12+ characters with at least three of upper, lower, number, symbol."; return; }
        u.mustChange = must; u.locked = false; u.pwdChangedDaysAgo = 0;
        log({ t: "reset", must });
        ui.resetOpen = false; ui.tmpPw = "";
        HTC.toast("Password reset");
        return again();
      }
      if (a === "mfa") { u.mfa = "Not registered (user will enroll at next sign-in)"; log({ t: "mfa" }); HTC.toast("MFA registration reset"); return again(); }
      if (a === "enable") { u.enabled = true; log({ t: "enable" }); HTC.toast("Account enabled"); return again(); }
      if (a === "disable") { u.enabled = false; log({ t: "disable" }); HTC.toast("Account disabled"); return again(); }
      if (a === "gadd") { const g = $("#grp", el).value; if (!g) return; u.groups.push(g); log({ t: "groupAdd", g }); HTC.toast("Added to " + g); return again(); }
    }));
    $$("[data-v]", el).forEach((b) => b.addEventListener("click", () => { log({ t: "verify", ok: b.dataset.v === "1" }); ui.verifyOpen = false; again(); }));
    $$("[data-grem]", el).forEach((b) => b.addEventListener("click", () => { const g = b.dataset.grem; u.groups = u.groups.filter((x) => x !== g); log({ t: "groupRemove", g }); again(); }));
    const tp = $("#tmpPw", el);
    if (tp) tp.addEventListener("input", () => (ui.tmpPw = tp.value));
  }

  // ---------- Remote Desktop ----------
  function renderRemote(el, tk) {
    const w = tk.world, ui = tk.ui;
    const pc = w.pcs.find((p) => p.host === ui.pc);
    if (!pc || w.remote.host !== pc.host) {
      el.innerHTML = `
<p class="muted">Pick the computer to connect to. The ticket usually names it.</p>
<div class="scroll"><table><thead><tr><th>Computer</th><th>Assigned to</th><th></th></tr></thead><tbody>
${w.pcs.map((p) => { const o = w.users.find((u) => u.username === p.owner); return `<tr><td>${esc(p.host)}</td><td>${esc(o.name)}</td><td><button class="btn small" data-pc="${esc(p.host)}">Connect</button></td></tr>`; }).join("")}
</tbody></table></div>
${ui.pendingPc ? `<div class="hint"><p>Connecting to <strong>${esc(ui.pendingPc)}</strong>. The user will see your session.</p><div class="row"><button class="btn small primary" data-c="1">Connect with the user's permission</button><button class="btn small" data-c="0">Connect without asking</button></div></div>` : ""}`;
      $$("[data-pc]", el).forEach((b) => b.addEventListener("click", () => { ui.pendingPc = b.dataset.pc; renderRemote(el, tk); }));
      $$("[data-c]", el).forEach((b) => b.addEventListener("click", () => {
        const consent = b.dataset.c === "1";
        w.log.push({ t: "connect", host: ui.pendingPc, consent, at: Date.now() });
        w.remote = { host: ui.pendingPc, consent };
        ui.pc = ui.pendingPc; ui.pendingPc = null;
        renderRemote(el, tk);
      }));
      return;
    }
    const panes = [["system", "System"], ["network", "Network"], ["cmd", "Command Prompt"], ["printers", "Printers"], ["drives", "Drives"], ["display", "Display"], ["software", "Software Center"], ["storage", "Storage"]];
    el.innerHTML = `
<div class="desk">
  <div class="desk-bar"><span>Remote session: <strong>${esc(pc.host)}</strong></span><button class="btn small" data-act="disc" style="min-height:28px;padding:2px 10px;background:transparent;color:#fff;border-color:#fff6">Disconnect</button></div>
  <div class="desk-body">
    <nav class="desk-nav">${panes.map(([k, l]) => `<button aria-pressed="${ui.pane === k}" data-pane="${k}">${l}</button>`).join("")}</nav>
    <div class="desk-pane" id="pane"></div>
  </div>
</div>`;
    $("[data-act=disc]", el).addEventListener("click", () => { w.remote = { host: null, consent: null }; ui.pc = null; renderRemote(el, tk); });
    $$("[data-pane]", el).forEach((b) => b.addEventListener("click", () => { ui.pane = b.dataset.pane; renderRemote(el, tk); }));
    renderPane($("#pane", el), pc, tk, () => renderRemote(el, tk));
  }

  function renderPane(el, pc, tk, again) {
    const ui = tk.ui, w = tk.world;
    const owner = w.users.find((u) => u.username === pc.owner);
    switch (ui.pane) {
      case "system":
        el.innerHTML = `<dl class="kv"><dt>Computer</dt><dd>${esc(pc.host)}</dd><dt>Signed in</dt><dd>${esc(owner.username)}</dd><dt>OS</dt><dd>${esc(pc.os)}</dd><dt>Time zone</dt><dd>${esc(pc.tz)}</dd></dl>
<label class="field">Time zone<select id="tz">${HTC.data.TIMEZONES.map((z) => `<option ${z === pc.tz ? "selected" : ""}>${esc(z)}</option>`).join("")}</select></label>
<div><button class="btn small primary" data-x="tz">Apply</button></div>`;
        $("[data-x=tz]", el).addEventListener("click", () => { pc.tz = $("#tz", el).value; w.log.push({ t: "tz", host: pc.host, v: pc.tz }); HTC.toast("Time zone set"); again(); });
        break;
      case "network": {
        const n = pc.net;
        el.innerHTML = `<p class="small muted">Ethernet adapter · IPv4 settings</p>
<div class="seg"><label><input type="radio" name="dhcp" value="1" ${n.dhcp ? "checked" : ""}>Obtain an IP address automatically</label><label><input type="radio" name="dhcp" value="0" ${!n.dhcp ? "checked" : ""}>Use this IP address</label></div>
<div class="grid2"><label class="field">IP address<input type="text" id="ip" value="${esc(n.ip)}" ${n.dhcp ? "disabled" : ""}></label><label class="field">Subnet mask<input type="text" id="mask" value="${esc(n.mask)}" ${n.dhcp ? "disabled" : ""}></label><label class="field">Default gateway<input type="text" id="gw" value="${esc(n.gw)}" ${n.dhcp ? "disabled" : ""}></label><label class="field">DNS server<input type="text" id="dns" value="${esc(n.dns[0] || "")}" ${n.dhcp ? "disabled" : ""}></label></div>
<div><button class="btn small primary" data-x="net">Apply</button></div>`;
        $$("input[name=dhcp]", el).forEach((r) => r.addEventListener("change", () => $$("#ip,#mask,#gw,#dns", el).forEach((i) => (i.disabled = r.value === "1" && r.checked))));
        $("[data-x=net]", el).addEventListener("click", () => {
          const dhcp = $("input[name=dhcp]:checked", el).value === "1";
          if (dhcp) {
            if (!n.dhcp) { n.dhcp = true; n.ip = "0.0.0.0"; n.mask = "0.0.0.0"; n.gw = ""; n.dns = ["10.0.0.10", "10.0.0.11"]; }
          } else {
            n.dhcp = false; n.ip = $("#ip", el).value.trim(); n.mask = $("#mask", el).value.trim(); n.gw = $("#gw", el).value.trim(); n.dns = [$("#dns", el).value.trim()];
          }
          w.log.push({ t: "net", host: pc.host, dhcp });
          HTC.toast(dhcp ? "Set to automatic. Renew to get an address." : "Static address saved");
          again();
        });
        break;
      }
      case "cmd": {
        ui.cmdOut = ui.cmdOut || [];
        el.innerHTML = `<div class="term" id="term"><div class="out" id="cout"></div><form id="cform" autocomplete="off"><span>C:\\Users\\${esc(owner.username)}&gt;</span><input id="cin" aria-label="Command" spellcheck="false"></form></div><p class="small muted">Try <code>ipconfig</code>, <code>ipconfig /all</code>, <code>ping 8.8.8.8</code>, <code>nslookup intranet.corp.local</code>, <code>help</code>.</p>`;
        const out = $("#cout", el);
        const paint = () => { out.innerHTML = ui.cmdOut.map((l) => `<div class="${l.c || ""}">${esc(l.t)}</div>`).join(""); $("#term", el).scrollTop = 1e9; };
        paint();
        $("#cform", el).addEventListener("submit", (e) => {
          e.preventDefault();
          const inp = $("#cin", el);
          const cmd = inp.value;
          inp.value = "";
          ui.cmdOut.push({ t: "C:\\Users\\" + owner.username + ">" + cmd, c: "dim" });
          const r = winCmd(cmd, pc, tk);
          if (r === "__cls") ui.cmdOut = [];
          else if (r) ui.cmdOut.push({ t: r });
          paint();
        });
        $("#term", el).addEventListener("click", () => $("#cin", el).focus());
        $("#cin", el).focus();
        break;
      }
      case "printers":
        el.innerHTML = `<p>Installed printers</p><ul>${pc.printers.map((p) => `<li>${esc(p)} ${p === pc.defaultPrinter ? '<span class="pill good">Default</span>' : `<button class="btn small" data-def="${esc(p)}">Set default</button>`}</li>`).join("")}</ul>
<label class="field">Add a printer from the print server<select id="addp"><option value="">Choose…</option>${["\\\\print01\\FL1-Canon-C5840", "\\\\print01\\FL2-HP-M507", "\\\\print01\\FL3-Xerox-B415", "\\\\print01\\Legal-Brother-L6"].map((p) => `<option>${esc(p)}</option>`).join("")}</select></label>
<div><button class="btn small primary" data-x="addp">Add printer</button></div>`;
        $$("[data-def]", el).forEach((b) => b.addEventListener("click", () => { pc.defaultPrinter = b.dataset.def; w.log.push({ t: "defprinter", host: pc.host }); again(); }));
        $("[data-x=addp]", el).addEventListener("click", () => { const p = $("#addp", el).value; if (!p) return; if (!pc.printers.includes(p)) pc.printers.push(p); w.log.push({ t: "addprinter", host: pc.host }); HTC.toast("Printer added"); again(); });
        break;
      case "drives":
        el.innerHTML = `<p>Mapped network drives</p><ul>${pc.drives.map((d) => `<li><code>${esc(d.letter)}</code> → <code>${esc(d.path)}</code> <button class="btn small" data-rm="${esc(d.letter)}">Disconnect</button></li>`).join("")}</ul>
<div class="grid2"><label class="field">Drive letter<select id="dl">${["G:", "I:", "J:", "P:", "S:", "T:"].map((l) => `<option>${l}</option>`).join("")}</select></label><label class="field">Folder<input type="text" id="dp" placeholder="\\\\server\\share"></label></div>
<div><button class="btn small primary" data-x="map">Map drive</button></div>`;
        $$("[data-rm]", el).forEach((b) => b.addEventListener("click", () => { pc.drives = pc.drives.filter((d) => d.letter !== b.dataset.rm); again(); }));
        $("[data-x=map]", el).addEventListener("click", () => {
          const letter = $("#dl", el).value, path = $("#dp", el).value.trim();
          if (!/^\\\\[\w.-]+\\[\w$.-]+/.test(path)) { HTC.toast("Use a UNC path like \\\\fs01\\shared"); return; }
          pc.drives = pc.drives.filter((d) => d.letter !== letter).concat([{ letter, path }]);
          w.log.push({ t: "map", host: pc.host });
          HTC.toast(letter + " mapped");
          again();
        });
        break;
      case "display":
        el.innerHTML = `<p>${pc.display.monitors} displays detected.</p><label class="field">Multiple displays<select id="dm">${["Duplicate", "Extend", "Second screen only", "PC screen only"].map((m) => `<option ${m === pc.display.mode ? "selected" : ""}>${m}</option>`).join("")}</select></label><div><button class="btn small primary" data-x="dm">Apply</button></div>`;
        $("[data-x=dm]", el).addEventListener("click", () => { pc.display.mode = $("#dm", el).value; w.log.push({ t: "display", host: pc.host }); HTC.toast("Display mode: " + pc.display.mode); again(); });
        break;
      case "software":
        el.innerHTML = `<p>Software Center: approved applications</p><div class="scroll"><table><tbody>${pc.catalog.map((a) => `<tr><td>${esc(a)}</td><td>${pc.apps.includes(a) ? '<span class="pill good">Installed</span>' : `<button class="btn small" data-inst="${esc(a)}">Install</button>`}</td></tr>`).join("")}</tbody></table></div><p class="small muted">Installed: ${pc.apps.map(esc).join(", ")}</p>`;
        $$("[data-inst]", el).forEach((b) => b.addEventListener("click", () => { pc.apps.push(b.dataset.inst); w.log.push({ t: "install", host: pc.host, app: b.dataset.inst }); HTC.toast("Installed " + b.dataset.inst); again(); }));
        break;
      case "storage": {
        const d = pc.disk;
        const usedPct = Math.round(((d.total - d.free) / d.total) * 100);
        el.innerHTML = `<p>Local disk (C:) · ${d.free} GB free of ${d.total} GB</p><div class="meter"><i style="width:${usedPct}%;background:${usedPct > 95 ? "var(--bad)" : "var(--cobalt)"}"></i></div>
<p class="small muted">Temporary files, Windows Update cleanup and Recycle Bin: ${d.cleaned ? 0 : d.cleanable} GB can be cleaned.</p>
<div><button class="btn small primary" data-x="clean">Run Disk Cleanup</button></div>`;
        $("[data-x=clean]", el).addEventListener("click", () => { if (!d.cleaned) { d.free += d.cleanable; d.cleaned = true; } w.log.push({ t: "cleanup", host: pc.host }); HTC.toast("Disk Cleanup finished"); again(); });
        break;
      }
    }
  }

  /** Simulated Windows command prompt on the remote PC. */
  function winCmd(raw, pc, tk) {
    const line = raw.trim();
    const low = line.toLowerCase().replace(/\s+/g, " ");
    const n = pc.net;
    const w = tk.world;
    w.log.push({ t: "cmd", host: pc.host, cmd: low });
    const ok = n.ip && !n.ip.startsWith("169.254") && n.ip !== "0.0.0.0";
    const officeIp = () => "10.40." + n.subnet + "." + HTC.randInt(20, 220);
    if (!low) return "";
    if (low === "cls" || low === "clear") return "__cls";
    if (low === "help") return "ipconfig [/all | /release | /renew | /flushdns]\nping <host>\nnslookup <name>\ngpupdate /force\nnet use [<letter> <\\\\server\\share>]\nhostname\nwhoami\ncls";
    if (low === "hostname") return pc.host;
    if (low === "whoami") return "corp\\" + pc.owner;
    if (low === "ipconfig" || low === "ipconfig /all") {
      let s = "Windows IP Configuration\n\nEthernet adapter Ethernet:\n";
      if (low.endsWith("/all")) s += "   DHCP Enabled. . . . . . . . . . . : " + (n.dhcp ? "Yes" : "No") + "\n";
      s += "   IPv4 Address. . . . . . . . . . . : " + n.ip + (n.ip.startsWith("169.254") ? "(Preferred)  [Autoconfiguration]" : "") + "\n   Subnet Mask . . . . . . . . . . . : " + n.mask + "\n   Default Gateway . . . . . . . . . : " + (n.gw || "");
      if (low.endsWith("/all")) s += "\n   DNS Servers . . . . . . . . . . . : " + n.dns.join("\n                                       ");
      return s;
    }
    if (low === "ipconfig /release") {
      if (!n.dhcp) return "The operation failed as no adapter is in the state permissible for this operation.\n(This adapter uses a static address. DHCP isn't enabled.)";
      n.ip = "0.0.0.0"; n.mask = "0.0.0.0"; n.gw = "";
      return "Ethernet adapter Ethernet:\n   IPv4 Address. . . . . . . . . . . : 0.0.0.0";
    }
    if (low === "ipconfig /renew") {
      if (!n.dhcp) return "The operation failed as no adapter is in the state permissible for this operation.\n(This adapter uses a static address. DHCP isn't enabled.)";
      n.ip = officeIp(); n.mask = "255.255.255.0"; n.gw = "10.40." + n.subnet + ".1"; n.apipa = false; n.dns = ["10.0.0.10", "10.0.0.11"];
      return "Ethernet adapter Ethernet:\n   IPv4 Address. . . . . . . . . . . : " + n.ip + "\n   Subnet Mask . . . . . . . . . . . : " + n.mask + "\n   Default Gateway . . . . . . . . . : " + n.gw;
    }
    if (low === "ipconfig /flushdns") { n.dnsStale = false; return "Windows IP Configuration\n\nSuccessfully flushed the DNS Resolver Cache."; }
    if (low.startsWith("ping ")) {
      const host = low.slice(5).trim();
      const office = ok && n.ip.startsWith("10.40.");
      if (!office) return "Pinging " + host + " with 32 bytes of data:\nPING: transmit failed. General failure.\n(4 sent, 0 received, 100% loss)";
      if (host.includes("intranet") && n.dnsStale) return "Pinging intranet.corp.local [10.0.5.20] with 32 bytes of data:\nRequest timed out.\nRequest timed out.\n(4 sent, 0 received, 100% loss)";
      const ip = host.includes("intranet") ? "10.0.8.40" : /^\d/.test(host) ? host : "10.0.0." + HTC.randInt(20, 90);
      return "Pinging " + host + (ip !== host ? " [" + ip + "]" : "") + " with 32 bytes of data:\nReply from " + ip + ": bytes=32 time=3ms TTL=118\nReply from " + ip + ": bytes=32 time=2ms TTL=118\n(4 sent, 4 received, 0% loss)";
    }
    if (low.startsWith("nslookup")) {
      const name = low.split(" ")[1] || "intranet.corp.local";
      if (!ok || !n.ip.startsWith("10.40.")) return "DNS request timed out.\n*** Can't find server name for address " + (n.dns[0] || "") + ": Timed out";
      const ip = name.includes("intranet") ? (n.dnsStale ? "10.0.5.20" : "10.0.8.40") : "10.0.0." + HTC.randInt(20, 90);
      return "Server:  dc01.corp.local\nAddress:  10.0.0.10\n\nName:    " + name + "\nAddress:  " + ip + (name.includes("intranet") && n.dnsStale ? "\n\n(Cached answer. The intranet moved to 10.0.8.40 yesterday.)" : "");
    }
    if (low === "gpupdate /force" || low === "gpupdate") {
      if (pc.gpoPending) { pc.gpoItems.forEach((p) => { if (!pc.printers.includes(p)) pc.printers.push(p); }); pc.gpoPending = false; }
      return "Updating policy...\n\nComputer Policy update has completed successfully.\nUser Policy update has completed successfully.";
    }
    if (low === "net use") return "New connections will be remembered.\n\nStatus       Local     Remote\n" + pc.drives.map((d) => "OK           " + d.letter + "        " + d.path).join("\n") + "\nThe command completed successfully.";
    const m = line.match(/^net use\s+([a-zA-Z]:)\s+(\\\\\S+)/i);
    if (m) {
      const letter = m[1].toUpperCase();
      pc.drives = pc.drives.filter((d) => d.letter !== letter).concat([{ letter, path: m[2] }]);
      w.log.push({ t: "map", host: pc.host });
      return "The command completed successfully.";
    }
    return "'" + line.split(" ")[0] + "' is not recognized as an internal or external command,\noperable program or batch file. (type help)";
  }

  // ---------- Knowledge base + hints ----------
  function renderKb(el, tk) {
    const ui = tk.ui;
    const art = HTC.kbById(ui.kb);
    el.innerHTML = `<div class="grid2"><div><p class="small muted">Articles related to this ticket are listed first.</p><ul class="lessons">${kbOrder(tk).map((a) => `<li><button data-kb="${a.id}"><span>${esc(a.title)}</span><span class="muted small">${esc(a.area)}</span></button></li>`).join("")}</ul></div><div>${art ? `<article class="panel"><h3 style="margin-top:0">${esc(art.title)}</h3>${art.body}</article>` : `<p class="muted">Pick an article.</p>`}</div></div>`;
    $$("[data-kb]", el).forEach((b) => b.addEventListener("click", () => { ui.kb = b.dataset.kb; renderKb(el, tk); }));
  }
  const kbOrder = (tk) => {
    const rel = tk.tpl.kb || [];
    return rel.map(HTC.kbById).filter(Boolean).concat(HTC.data.kb.filter((a) => !rel.includes(a.id)));
  };

  function renderHints(el, tk) {
    const ui = tk.ui, t = tk.tpl;
    el.innerHTML = `
<p>Stuck? Hints cost 3 points each and the full solution costs 20, so try the knowledge base first.</p>
<ol>${t.hints.slice(0, ui.showHints).map((h) => `<li class="hint">${esc(h)}</li>`).join("")}</ol>
<div class="row">${ui.showHints < t.hints.length ? `<button class="btn small" data-h="hint">Show hint ${ui.showHints + 1} of ${t.hints.length}</button>` : ""}
${tk.solutionShown ? "" : `<button class="btn small" data-h="sol">Show the solution</button>`}</div>
${tk.solutionShown ? `<div class="hint"><strong>Solution:</strong> ${esc(t.solution)}</div>` : ""}
<p class="small muted" style="margin-top:12px">Exam objectives: ${t.obj.map(esc).join(" · ")}</p>
<div id="ai"></div>`;
    const b = $("[data-h=hint]", el);
    if (b) b.addEventListener("click", () => { ui.showHints++; tk.hintsUsed = ui.showHints; renderHints(el, tk); });
    const s = $("[data-h=sol]", el);
    if (s) s.addEventListener("click", () => { tk.solutionShown = true; renderHints(el, tk); });
    HTC.aiBox($("#ai", el), () => {
      const acts = tk.world.log.map((a) => a.t + (a.cmd ? " " + a.cmd : "") + (a.u ? " " + a.u : "")).join("; ") || "nothing yet";
      return "Ticket: " + tk.text.title + "\nUser's message: " + tk.text.body + "\nActions the trainee has taken so far: " + acts +
        "\nTools available: Directory (verify identity, unlock, reset password, reset MFA, enable, groups), Remote Desktop (system time zone, network adapter, command prompt, printers, drives, display, Software Center, storage), escalation teams: " + HTC.data.TEAMS.join(", ") + ".";
    });
  }

  // ---------- result ----------
  function renderResult(main) {
    const { tk, g } = S.result;
    main.innerHTML = `
<div class="result ${g.passed ? "pass" : "fail"}">
  <div class="row" style="justify-content:space-between;align-items:flex-start">
    <div><p class="muted" style="margin:0">${esc(tk.id)} · ${esc(tk.text.title)}</p><h1 style="margin-top:6px">${g.passed ? "Ticket closed" : "Ticket reopened by your lead"}</h1></div>
    <div class="score" aria-label="Score">${g.total}<span class="muted" style="font-size:20px">/100</span></div>
  </div>
  <div class="grid2" style="margin-top:12px">
    <div><table class="breakdown"><tbody>${g.lines.map((l) => `<tr><td>${esc(l[0])}</td><td>${l[2] ? l[1] + " / " + l[2] : l[1]}</td></tr>`).join("")}</tbody></table></div>
    <ul class="fb">${g.fb.map(([k, t]) => `<li class="${k}">${k === "ok" ? "✓" : "✗"} ${esc(t)}</li>`).join("")}</ul>
  </div>
</div>
<h2>How a senior tech would work it</h2>
<p>${esc(tk.tpl.solution)}</p>
<p class="small muted">Exam objectives: ${tk.tpl.obj.map(esc).join(" · ")}</p>
<h3>Read more</h3>
<div class="row">${(tk.tpl.kb || []).map((id) => `<button class="btn small" data-kb="${id}">${esc(HTC.kbById(id).title)}</button>`).join("")}</div>
<div id="kbView"></div>
<div class="row" style="margin-top:24px"><button class="btn primary" data-act="next">Next ticket</button><button class="btn" data-act="queue">Back to queue</button></div>`;
    $$("[data-kb]", main).forEach((b) => b.addEventListener("click", () => { const a = HTC.kbById(b.dataset.kb); $("#kbView", main).innerHTML = `<article class="panel" style="margin-top:12px"><h3 style="margin-top:0">${esc(a.title)}</h3>${a.body}</article>`; }));
    $("[data-act=next]", main).addEventListener("click", () => {
      fillQueue();
      S.active = S.queue.shift();
      S.active.res = { type: "", priority: "", action: "resolve", team: "", notes: "" };
      S.active.ui = { tab: "directory", dirQ: "", dirSel: null, pc: null, pane: "system", cmdOut: [], showHints: 0 };
      S.view = "ticket"; render(main); main.focus();
    });
    $("[data-act=queue]", main).addEventListener("click", () => { S.view = "queue"; render(main); });
  }

  // ---------- knowledge check ----------
  function renderQuiz(main) {
    if (!S.quiz) S.quiz = { qs: HTC.shuffle(HTC.data.quiz).slice(0, 15), i: 0, right: 0, picked: null };
    const Q = S.quiz;
    if (Q.i >= Q.qs.length) {
      const pct = Math.round((Q.right / Q.qs.length) * 100);
      const hd = HTC.state.helpdesk;
      hd.quizHistory.push({ pct, date: new Date().toISOString() });
      hd.quizBest = Math.max(hd.quizBest, pct);
      HTC.save();
      main.innerHTML = `<h1>Knowledge check: ${pct}%</h1><p>${Q.right} of ${Q.qs.length} correct. ${pct >= MASTERY.quiz ? "That meets the mastery bar." : "You need " + MASTERY.quiz + "% for mastery. Review the knowledge base and try again: the questions reshuffle."}</p><div class="row"><button class="btn primary" data-act="again">Try again</button><button class="btn" data-act="queue">Back to queue</button></div>`;
      S.quiz = null;
      $("[data-act=again]", main).addEventListener("click", () => render(main));
      $("[data-act=queue]", main).addEventListener("click", () => { S.view = "queue"; render(main); });
      return;
    }
    const q = Q.qs[Q.i];
    main.innerHTML = `<p class="muted">Help Desk knowledge check · question ${Q.i + 1} of ${Q.qs.length}</p><h1 style="font-size:26px">${esc(q.q)}</h1>
<div>${q.a.map((a, i) => `<button class="quiz-opt ${Q.picked == null ? "" : i === q.c ? "right" : i === Q.picked ? "wrong" : ""}" data-i="${i}" ${Q.picked == null ? "" : "disabled"}>${esc(a)}</button>`).join("")}</div>
${Q.picked == null ? "" : `<div class="hint"><strong>${Q.picked === q.c ? "Correct." : "Not quite."}</strong> ${esc(q.why)} <span class="muted small">(${esc(q.obj)})</span></div><button class="btn primary" data-act="next">${Q.i + 1 === Q.qs.length ? "See my score" : "Next question"}</button>`}
<p style="margin-top:20px"><button class="btn small" data-act="quit">Quit the check</button></p>`;
    $$("[data-i]", main).forEach((b) => b.addEventListener("click", () => { Q.picked = Number(b.dataset.i); if (Q.picked === q.c) Q.right++; renderQuiz(main); }));
    const n = $("[data-act=next]", main);
    if (n) n.addEventListener("click", () => { Q.i++; Q.picked = null; renderQuiz(main); });
    $("[data-act=quit]", main).addEventListener("click", () => { S.quiz = null; S.view = "queue"; render(main); });
  }

  function render(main) {
    if (S.view === "ticket" && S.active) return renderTicket(main);
    if (S.view === "result" && S.result) return renderResult(main);
    if (S.view === "quiz") return renderQuiz(main);
    S.view = "queue";
    return renderQueue(main);
  }

  HTC.views.helpdesk = render;
})(window.HTC);
