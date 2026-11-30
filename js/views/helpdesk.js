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
    const h = HTC.state.helpdesk.history.filter((x) => !x.training);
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
  /** Make a ticket the active one and set up its working state. */
  function openTicket(tk) {
    S.active = tk;
    tk.res = tk.res || { type: "", priority: "", action: "resolve", team: "", notes: "" };
    tk.ui = tk.ui || { tab: "chat", dirQ: "", dirSel: null, pc: null, pane: "system", cmdLog: [], showHints: 0 };
    HTC.caller.start(tk);
    S.view = "ticket";
  }
  HTC.startTraining = () => { openTicket(HTC.newTrainingTicket()); location.hash = "#helpdesk"; HTC.views.helpdesk(document.getElementById("main")); };

  /** The guided training ticket's checklist. Each step checks the live ticket. */
  const GUIDE = [
    ["Read the ticket, then go to the Chat tab and say hello.", (tk) => tk.chat.msgs.some((m) => m.from === "me")],
    ["Ask the caller for their employee ID and their manager (tap the suggested questions or type your own).", (tk) => tk.chat.learned.empId && tk.chat.learned.manager],
    ["Open Directory and select the caller's account.", (tk) => tk.ui.dirSel === tk.tpl.target],
    ["Click Verify identity, then Send code: a 6-digit code goes by text to the phone on file, and the caller reads it back in Chat.", (tk) => tk.verifyCode && tk.chat.learned.code === tk.verifyCode.code],
    ["Everything matches (ID, manager and code)? Choose Identity verified.", (tk) => tk.world.log.some((a) => a.t === "verify" && a.ok)],
    ["The status says Locked out and they know their password, so click Unlock (no reset needed).", (tk) => { const u = tk.world.users.find((x) => x.username === tk.tpl.target); return u && !u.locked; }],
    ["Back in Chat, ask them to try signing in again.", (tk) => tk.chat.confirmed],
    ["Classify it: something is broken, so Incident. Then answer the two priority questions: one person, and they can't work. That makes P3.", (tk) => tk.res.type === "incident" && tk.res.priority === "P3"],
    ["Write work notes: what was wrong, how you verified, what you did, how you confirmed.", (tk) => (tk.res.notes || "").trim().length >= 40],
    ["Click Resolve ticket.", () => false],
  ];

  // ---------- queue view ----------
  function renderQueue(main) {
    fillQueue();
    const st = HTC.hdStats();
    const hist = HTC.state.helpdesk.history.slice(-8).reverse();
    main.innerHTML = `
<div class="pagehead"><div><h1>Help Desk queue</h1>
<p class="lead">You're Tier 1 at a mid-sized organization. Chat with the user, fix it or escalate it, classify it, and write notes.</p></div>
<a class="btn" href="#records">Ticket records</a></div>
<div class="hd-top">
  <section>
    ${HTC.state.helpdesk.trainingDone ? "" : `<button class="qitem training" data-act="train"><span class="pill accent">Start here</span><span><span class="t">Guided training ticket</span><br><span class="m">A locked-out user. A checklist walks you through every step and checks it as you go.</span></span><span class="pill">5 min</span></button><h2>Waiting for you</h2>`}
    <div class="queue">${S.queue.map((t, i) => queueItem(t, i)).join("")}</div>
    <div class="row" style="margin-top:14px"><button class="btn" data-act="refresh">Get different tickets</button><button class="btn" data-act="quiz">Take the knowledge check</button>${HTC.state.helpdesk.trainingDone ? `<button class="btn ghost" data-act="train">Redo the training ticket</button>` : ""}</div>
    <h2>Recent tickets</h2>
    ${hist.length ? `<div class="scroll"><table><thead><tr><th>Ticket</th><th>Category</th><th class="num">Score</th><th>Date</th></tr></thead><tbody>${hist.map((h) => `<tr><td><a href="#records" data-rec="${esc(h.id || "")}">${esc(h.title)}</a></td><td>${esc(h.cat)}</td><td class="num">${h.score}</td><td>${esc(HTC.fmtDate(h.date))}</td></tr>`).join("")}</tbody></table></div>` : `<p class="muted">No tickets yet. Open one above. Every ticket you close is saved in Ticket records with the official procedure next to what you did.</p>`}
  </section>
  <aside class="panel">
    <h3 style="margin-top:0">${esc(st.rank)}</h3>
    <p class="small muted">${st.passed} passed · ${st.total} worked · average ${st.avg || "—"}</p>
    <h3>Mastery for this stage</h3>
    <ul class="mastery">${st.checks.map((c) => `<li class="${c.ok ? "ok" : ""}">${esc(c.text)}</li>`).join("")}</ul>
    ${st.mastered ? `<p class="ok-t">Stage mastered. The Systems Administrator stage is next on your career map.</p>` : `<p class="small muted">Master this stage to unlock Systems Administrator.</p>`}
  </aside>
</div>`;
    $$("[data-open]", main).forEach((b) =>
      b.addEventListener("click", () => {
        openTicket(S.queue.splice(Number(b.dataset.open), 1)[0]);
        render(main);
        main.focus();
      })
    );
    $("[data-act=refresh]", main).addEventListener("click", () => { S.queue = []; render(main); });
    $$("[data-act=train]", main).forEach((b) => b.addEventListener("click", () => { openTicket(HTC.newTrainingTicket()); render(main); main.focus(); }));
    $$("[data-rec]", main).forEach((a) => a.addEventListener("click", () => { HTC.recordsOpen = a.dataset.rec; }));
    $("[data-act=quiz]", main).addEventListener("click", () => { S.view = "quiz"; S.quiz = null; render(main); });
  }
  function queueItem(t, i) {
    const p = t.expected.priorities[0];
    return `<button class="qitem" data-open="${i}">
      <span class="pill">${esc(t.text.channel)}</span>
      <span><span class="t">${esc(t.text.title)}</span><br><span class="m">${esc(t.id)} · ${esc(t.text.requester.name)}, ${esc(t.text.requester.dept)}</span></span>
      <span class="pill">${esc(t.tpl.cat)}</span></button>`;
  }

  // ---------- ticket workstation ----------
  function renderTicket(main) {
    const tk = S.active, ui = tk.ui, res = tk.res;
    const r = tk.text.requester;
    const TABS = [["chat", "Chat"], ["directory", "Directory"], ["remote", "Remote Desktop"], ["kb", "Knowledge base"], ["help", "Hints"]];
    main.innerHTML = `
<div class="row spread"><button class="btn small" data-act="back">${tk.training ? "Leave training" : "Back to queue"}</button><span class="muted small">${esc(tk.id)} · opened ${esc(new Date(tk.opened).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }))}</span></div>
<div class="ws" style="margin-top:14px">
  <section>
    <article class="ticket-card">
      ${tk.training ? `<p class="pill accent" style="margin-bottom:8px">Training ticket</p>` : ""}
      <h1 style="font-size:28px">${esc(tk.text.title)}</h1>
      <div class="meta"><span>From <strong>${esc(r.name)}</strong> (${esc(r.username)})</span><span>${esc(r.title)}, ${esc(r.dept)}</span><span>Via ${esc(tk.text.channel)}</span></div>
      <p style="white-space:pre-wrap;margin:12px 0 0">${esc(tk.text.body)}</p>
    </article>
    <div class="tabs" role="tablist">
      ${TABS.map(([k, l]) => `<button role="tab" aria-selected="${ui.tab === k}" data-tab="${k}">${l}</button>`).join("")}
    </div>
    <div class="tabpanel" id="tool"></div>
  </section>
  <aside class="side">
    ${tk.training ? `<div class="panel" id="guide"></div>` : ""}
    <div class="resolve panel" style="display:grid;gap:14px">
    <h3 style="margin:0">Classify and close</h3>
    <div><div class="small muted" style="margin-bottom:6px">Ticket type</div>
      <div class="seg">${radio("type", "incident", "Incident", res.type)}${radio("type", "request", "Service request", res.type)}</div>
      <p class="small muted" style="margin:6px 0 0"><strong>Incident:</strong> something is broken or not working right. <strong>Service request:</strong> the user is asking for something normal (access, a reset, an install).</p></div>
    <div><div class="small muted" style="margin-bottom:6px">How many people are affected?</div>
      <div class="seg">${radio("impact", "Low", "One person", res.impact)}${radio("impact", "Medium", "A team or department", res.impact)}${radio("impact", "High", "Whole site or many teams", res.impact)}</div></div>
    <div><div class="small muted" style="margin-bottom:6px">Can they still work?</div>
      <div class="seg">${radio("urgency", "High", "No, they're stopped", res.urgency)}${radio("urgency", "Medium", "Slowed down", res.urgency)}${radio("urgency", "Low", "Yes, it can wait", res.urgency)}</div></div>
    <div><div class="small muted" style="margin-bottom:6px">Priority</div>
      <div class="seg">${["P1", "P2", "P3", "P4"].map((p) => radio("priority", p, p, res.priority)).join("")}</div>
      <p class="small" id="priWhy" style="margin:6px 0 0">${priWhy(res)}</p></div>
    <div><div class="small muted" style="margin-bottom:6px">Outcome</div>
      <div class="seg">${radio("action", "resolve", "Resolve", res.action)}${radio("action", "escalate", "Escalate", res.action)}</div></div>
    <label class="field" ${res.action === "escalate" ? "" : "hidden"} id="teamWrap">Escalate to
      <select id="team"><option value="">Choose a team</option>${HTC.data.TEAMS.map((t) => `<option ${res.team === t ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>
    <label class="field">Work notes<textarea id="notes" placeholder="What was reported, what you checked, what you did, how you confirmed it.">${esc(res.notes)}</textarea></label>
    <button class="btn primary" data-act="submit">${res.action === "escalate" ? "Escalate ticket" : "Resolve ticket"}</button>
    <p class="small bad-t" id="formMsg" role="alert" style="margin:0"></p>
    </div>
  </aside>
</div>`;

    const refreshGuide = () => {
      const g = $("#guide", main);
      if (!g) return;
      let current = -1;
      const items = GUIDE.map(([text, ok], i) => {
        const done = current === -1 && ok(tk) ? true : false;
        if (!done && current === -1) current = i;
        return `<li class="${done ? "ok" : i === current ? "now" : ""}">${esc(text)}</li>`;
      });
      g.innerHTML = `<h3 style="margin-top:0">Your checklist</h3><p class="small muted" style="margin:0">Steps tick themselves off as you do them.</p><ol class="checklist">${items.join("")}</ol>`;
    };
    S.changed = () => refreshGuide();

    $("[data-act=back]", main).addEventListener("click", () => {
      if (!tk.training) { S.queue.unshift(S.active); S.queue = S.queue.slice(0, 3); }
      S.active = null; S.view = "queue"; render(main);
    });
    $$("[data-tab]", main).forEach((b) => b.addEventListener("click", () => { ui.tab = b.dataset.tab; renderTool(); $$("[data-tab]", main).forEach((x) => x.setAttribute("aria-selected", x === b)); }));
    $$(".resolve input[type=radio]", main).forEach((inp) => inp.addEventListener("change", () => {
      res[inp.name] = inp.value;
      if ((inp.name === "impact" || inp.name === "urgency") && res.impact && res.urgency) {
        res.priority = HTC.priorityFor(res.impact, res.urgency);
        const pr = $("input[name=priority][value=" + res.priority + "]", main);
        if (pr) pr.checked = true;
      }
      $("#priWhy", main).innerHTML = priWhy(res);
      if (inp.name === "action") {
        $("#teamWrap", main).hidden = inp.value !== "escalate";
        $("[data-act=submit]", main).textContent = inp.value === "escalate" ? "Escalate ticket" : "Resolve ticket";
      }
      refreshGuide();
    }));
    $("#team", main).addEventListener("change", (e) => (res.team = e.target.value));
    $("#notes", main).addEventListener("input", (e) => { res.notes = e.target.value; refreshGuide(); });
    $("[data-act=submit]", main).addEventListener("click", () => {
      const msg = $("#formMsg", main);
      if (!res.type || !res.priority) { msg.textContent = "Pick a ticket type and a priority first."; return; }
      if (res.action === "escalate" && !res.team) { msg.textContent = "Choose the team to escalate to."; return; }
      if (!res.notes.trim()) { msg.textContent = "Add work notes before closing: the next technician depends on them."; return; }
      const g = HTC.gradeTicket(tk, res);
      HTC.state.helpdesk.history.push(makeRecord(tk, res, g));
      if (HTC.state.helpdesk.history.length > 200) HTC.state.helpdesk.history.splice(0, HTC.state.helpdesk.history.length - 200);
      if (tk.training) HTC.state.helpdesk.trainingDone = true;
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
      if (ui.tab === "chat") renderChat(el, tk);
      else if (ui.tab === "directory") renderDirectory(el, tk);
      else if (ui.tab === "remote") renderRemote(el, tk);
      else if (ui.tab === "kb") renderKb(el, tk);
      else renderHints(el, tk);
      refreshGuide();
    }
    renderTool();
  }
  const changed = () => S.changed && S.changed();

  /** What gets saved for Ticket records: enough to replay what happened. */
  function makeRecord(tk, res, g) {
    const sum = (a) => {
      const T = { verify: a.ok ? "Identity verified" : "Identity check failed", reset: "Password reset" + (a.must ? " (must change at next sign-in)" : ""), unlock: "Account unlocked", mfa: "MFA registration reset", enable: "Account enabled", disable: "Account disabled", groupAdd: "Added to group " + a.g, groupRemove: "Removed from group " + a.g, connect: "Remote session to " + a.host + (a.consent ? " (with permission)" : " (without asking)"), cmd: "Ran: " + a.cmd, tz: "Time zone set to " + a.v, net: "Network adapter set to " + (a.dhcp ? "automatic (DHCP)" : "static"), addprinter: "Printer added", defprinter: "Default printer changed", map: "Drive mapped", display: "Display mode changed", install: "Installed " + a.app, cleanup: "Ran Disk Cleanup" };
      return (T[a.t] || a.t) + (a.u ? " · " + a.u : "");
    };
    return {
      id: tk.id, tpl: tk.tpl.id, cat: tk.tpl.cat, title: tk.text.title, training: !!tk.training,
      requester: tk.text.requester.name + " (" + tk.text.requester.dept + ")", channel: tk.text.channel, body: tk.text.body,
      score: g.total, passed: g.passed, date: new Date().toISOString(),
      yours: { type: res.type, priority: res.priority, impact: res.impact, urgency: res.urgency, action: res.action, team: res.team, notes: res.notes },
      expected: { type: tk.expected.type, priorities: tk.expected.priorities, escalate: tk.expected.escalate },
      actions: tk.world.log.filter((a) => a.t !== "cmd" || a.cmd).map(sum).slice(0, 60),
      chat: (tk.chat ? tk.chat.msgs : []).slice(0, 60).map((m) => ({ from: m.from, text: tk.tempPw ? m.text.split(tk.tempPw).join("[temporary password]") : m.text })),
      fb: g.fb, lines: g.lines, hints: tk.hintsUsed, solution: tk.solutionShown,
    };
  }

  // ---------- Chat with the caller ----------
  function renderChat(el, tk) {
    const ch = tk.chat;
    el.innerHTML = `
<div class="chat">
  <div class="chat-head"><span><span class="dot"></span>${esc(tk.text.requester.name)} · ${esc(tk.text.requester.title)}</span><span class="small muted" data-mode></span></div>
  <div class="chat-log" id="clog" aria-live="polite"></div>
  <div class="typing" id="typing" hidden>${esc(tk.text.requester.first)} is typing…</div>
  <div class="chat-input">
    <div class="quick">${HTC.callerQuick.concat(tk.verifyCode ? ["Can you read me the code I texted you?"] : []).map((q) => `<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join("")}</div>
    <form id="cform" autocomplete="off"><input type="text" id="cmsg" aria-label="Message to the caller" placeholder="Type a message to ${esc(tk.text.requester.first)}…"><button class="btn primary" type="submit">Send</button></form>
  </div>
</div>
<p class="small muted">Prefer typing to talking on the phone? Every ticket is worked by chat here. Verification codes and temporary passwords are sent from the Directory tab.</p>`;
    HTC.caller.mode().then((m) => { const x = $("[data-mode]", el); if (x) x.textContent = m === "ai" ? "AI caller: ask anything" : "Scripted caller (turn on AI in Settings for free-form chat)"; });
    const log = $("#clog", el);
    const paint = () => {
      log.innerHTML = ch.msgs.map((m) => m.from === "sys" ? `<div class="msg sys">${esc(m.text)}</div>` : `<div class="msg ${m.from}"><span class="from">${m.from === "me" ? "You" : esc(tk.text.requester.first)}</span>${esc(m.text)}</div>`).join("");
      log.scrollTop = log.scrollHeight;
    };
    paint();
    const input = $("#cmsg", el);
    let sending = false;
    async function send(text) {
      text = text.trim();
      if (!text || sending) return;
      sending = true;
      input.value = "";
      const p = HTC.caller.send(tk, text);
      paint();
      $("#typing", el).hidden = false;
      await Promise.all([p, new Promise((r) => setTimeout(r, 500))]);
      const t = $("#typing", el);
      if (t) t.hidden = true;
      sending = false;
      paint();
      changed();
      input.focus();
    }
    $("#cform", el).addEventListener("submit", (e) => { e.preventDefault(); send(input.value); });
    $$("[data-q]", el).forEach((b) => b.addEventListener("click", () => send(b.dataset.q)));
  }
  const P_TEXT = { P1: "P1 (critical): fix now, page on-call", P2: "P2 (high): work it right away", P3: "P3 (normal): today", P4: "P4 (low): when time allows" };
  /** One line explaining the priority the two answers add up to. */
  function priWhy(res) {
    if (!res.impact || !res.urgency) return `<span class="muted">Answer the two questions above and the priority is filled in for you.</span>`;
    const p = HTC.priorityFor(res.impact, res.urgency);
    const who = { Low: "One person", Medium: "A team", High: "Many people" }[res.impact];
    const how = { High: "can't work", Medium: "is slowed down", Low: "can still work" }[res.urgency];
    const note = res.priority && res.priority !== p ? ` <span class="bad-t">You changed it to ${esc(res.priority)}.</span>` : "";
    return `${esc(who)} who ${esc(how)} = <strong>${esc(P_TEXT[p])}</strong>.${note}`;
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
    $$("[data-u]", el).forEach((b) => b.addEventListener("click", () => { ui.dirSel = b.dataset.u; ui.verifyOpen = false; ui.resetOpen = false; renderDirectory(el, tk); changed(); }));
    if (u) wireUser(el, u, tk);
  }

  function userCard(u, tk) {
    const ui = tk.ui;
    const verified = tk.world.log.filter((a) => a.t === "verify" && a.u === u.username).pop();
    const status = !u.enabled ? `<span class="bad-t">Disabled</span>` : u.locked ? `<span class="bad-t">Locked out</span>` : `<span class="ok-t">Active</span>`;
    const isCaller = u.username === tk.text.requester.username;
    const said = tk.claim && isCaller ? tk.claim : isCaller ? { empId: tk.text.requester.empId, manager: tk.text.requester.manager } : null;
    const L = (tk.chat && tk.chat.learned) || {};
    const callerLine = !isCaller ? `<p class="small">This person isn't the one you're talking to. Verify the caller instead.</p>`
      : `<table><thead><tr><th></th><th>Caller told you</th><th>Directory record</th></tr></thead><tbody>
<tr><td>Employee ID</td><td>${L.empId ? esc(said.empId) : `<span class="muted">Not asked yet</span>`}</td><td>${esc(u.empId)}</td></tr>
<tr><td>Manager</td><td>${L.manager ? esc(said.manager) : `<span class="muted">Not asked yet</span>`}</td><td>${esc(u.manager)}</td></tr>
<tr><td>One-time code</td><td>${!tk.verifyCode ? `<span class="muted">Not sent</span>` : L.code ? esc(L.code) : `<span class="muted">Waiting for the caller</span>`}</td><td>${tk.verifyCode ? esc(tk.verifyCode.code) + ` <span class="small muted">texted to •••-•••-${esc(tk.verifyCode.mobile)}</span>` : `<button class="btn small" data-a="sendCode">Send code to •••-•••-${esc(u.mobile)}</button>`}</td></tr></tbody></table>
${L.empId && L.manager && L.code ? "" : `<p class="small">Ask the caller in <strong>Chat</strong> for anything marked "Not asked yet", and send the code: it goes to the phone on file, so only the real user can read it back.</p>`}`;
    return `<div class="panel">
  <h3 style="margin-top:0">${esc(u.name)}</h3>
  <dl class="kv">
    <dt>Username</dt><dd>${esc(u.username)}</dd><dt>Title</dt><dd>${esc(u.title)}</dd><dt>Department</dt><dd>${esc(u.dept)}</dd>
    <dt>Employee ID</dt><dd>${esc(u.empId)}</dd><dt>Manager</dt><dd>${esc(u.manager)}</dd>
    <dt>Mobile on file</dt><dd>•••-•••-${esc(u.mobile)}</dd><dt>Status</dt><dd>${status}</dd><dt>MFA</dt><dd>${esc(u.mfa)}</dd>
    <dt>Password</dt><dd>${u.mustChange ? "Temporary (must change at next sign-in)" : "Last changed " + u.pwdChangedDaysAgo + " days ago"}</dd>
    <dt>Groups</dt><dd>${u.groups.map(esc).join(", ")}</dd>
    <dt>Identity check</dt><dd>${verified ? (verified.ok ? `<span class="ok-t">Verified</span>` : `<span class="bad-t">Failed</span>`) : "Not done yet"}</dd>
  </dl>
  <div class="row">
    <button class="btn small" data-a="verify">Verify identity</button>
    <button class="btn small" data-a="unlock" ${u.locked ? "" : "disabled"}>Unlock</button>
    <button class="btn small" data-a="reset">Reset password</button>
    <button class="btn small" data-a="mfa">Reset MFA</button>
    <button class="btn small" data-a="${u.enabled ? "disable" : "enable"}">${u.enabled ? "Disable" : "Enable"}</button>
  </div>
  ${ui.verifyOpen ? `<div class="hint" style="margin-top:12px"><p style="margin-bottom:8px"><strong>Compare</strong> what the caller said with the record. All three must match exactly.</p>${callerLine}<div class="row" style="margin-top:10px"><button class="btn small primary" data-v="1">Identity verified</button><button class="btn small danger" data-v="0">Identity failed</button></div></div>` : ""}
  ${ui.resetOpen ? `<div class="hint" style="margin-top:12px"><p style="margin-bottom:6px">Temporary password, generated for you:</p><div class="row"><span class="pw" id="tmpPw">${esc(ui.tmpPw)}</span><button class="btn small" data-a="newPw">New one</button><button class="btn small" data-a="copyPw">Copy</button></div><label class="row small" style="margin:10px 0"><input type="checkbox" id="mustChange" ${ui.mustChange !== false ? "checked" : ""}> User must change password at next sign-in</label><div class="row"><button class="btn small primary" data-a="doReset">Set password</button><button class="btn small" data-a="cancelReset">Cancel</button></div></div>` : ""}
  ${tk.tempPw && tk.tempPwUser === u.username && !ui.resetOpen ? `<div class="hint" style="margin-top:12px"><p style="margin-bottom:8px">Temporary password set: <span class="pw" style="font-size:14px;padding:2px 8px">${esc(tk.tempPw)}</span></p>${tk.chat && tk.chat.pwSent ? `<p class="ok-t small" style="margin:0">Sent to ${esc(u.first)} through the secure chat.</p>` : `<div class="row"><button class="btn small primary" data-a="sendPw">Send to ${esc(u.first)} in chat</button><span class="small muted">Delivered securely; never put it in your notes.</span></div>`}</div>` : ""}
  <h3>Groups</h3>
  <div class="row"><select id="grp" style="max-width:240px">${HTC.data.GROUPS.filter((g) => !u.groups.includes(g)).map((g) => `<option>${esc(g)}</option>`).join("")}</select><button class="btn small" data-a="gadd">Add to group</button></div>
  <div class="row" style="margin-top:8px">${u.groups.filter((g) => g !== "All-Staff").map((g) => `<button class="btn small" data-grem="${esc(g)}">Remove ${esc(g)}</button>`).join("")}</div>
</div>`;
  }

  function wireUser(el, u, tk) {
    const w = tk.world, ui = tk.ui;
    const log = (a) => w.log.push(Object.assign({ u: u.username, at: Date.now() }, a));
    const again = () => { renderDirectory(el, tk); changed(); };
    $$("[data-a]", el).forEach((b) => b.addEventListener("click", () => {
      const a = b.dataset.a;
      if (a === "verify") { ui.verifyOpen = true; ui.resetOpen = false; return again(); }
      if (a === "unlock") { u.locked = false; log({ t: "unlock" }); HTC.toast("Account unlocked"); return again(); }
      if (a === "reset") { ui.resetOpen = true; ui.verifyOpen = false; ui.tmpPw = HTC.tempPassword(); return again(); }
      if (a === "newPw") { ui.tmpPw = HTC.tempPassword(); return again(); }
      if (a === "copyPw") { HTC.copy(ui.tmpPw); return; }
      if (a === "sendCode") { b.disabled = true; HTC.caller.sendCode(tk, u).then(() => { HTC.toast("Code texted. " + u.first + " replied in Chat."); again(); }); return; }
      if (a === "sendPw") { b.disabled = true; HTC.caller.sendPassword(tk).then(() => { HTC.toast("Temporary password sent to " + u.first); again(); }); return; }
      if (a === "cancelReset") { ui.resetOpen = false; return again(); }
      if (a === "doReset") {
        const must = $("#mustChange", el).checked;
        u.mustChange = must; u.locked = false; u.pwdChangedDaysAgo = 0;
        tk.tempPw = ui.tmpPw; tk.tempPwUser = u.username;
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
${ui.pendingPc ? `<div class="hint"><p>Connecting to <strong>${esc(ui.pendingPc)}</strong>. The user will see your session. ${tk.chat && tk.chat.learned.consent ? "You asked permission in Chat." : "Policy POL-03: ask the user first (in Chat)."}</p><div class="row"><button class="btn small primary" data-c="1">Connect with the user's permission</button><button class="btn small" data-c="0">Connect without asking</button></div></div>` : ""}`;
      $$("[data-pc]", el).forEach((b) => b.addEventListener("click", () => { ui.pendingPc = b.dataset.pc; renderRemote(el, tk); }));
      $$("[data-c]", el).forEach((b) => b.addEventListener("click", () => {
        const consent = b.dataset.c === "1";
        w.log.push({ t: "connect", host: ui.pendingPc, consent, at: Date.now() });
        w.remote = { host: ui.pendingPc, consent };
        ui.pc = ui.pendingPc; ui.pendingPc = null; ui.cmdLog = [];
        renderRemote(el, tk);
        changed();
      }));
      return;
    }
    const panes = [["system", "System"], ["network", "Network"], ["cmd", "Command Prompt"], ["printers", "Printers"], ["drives", "Drives"], ["display", "Display"], ["software", "Software Center"], ["storage", "Storage"]];
    el.innerHTML = `
<div class="desk">
  <div class="desk-bar"><span>Remote session: <strong>${esc(pc.host)}</strong></span><button class="btn small ghost" data-act="disc" style="min-height:30px;padding:2px 10px">Disconnect</button></div>
  <div class="desk-body">
    <nav class="desk-nav">${panes.map(([k, l]) => `<button aria-pressed="${ui.pane === k}" data-pane="${k}">${l}</button>`).join("")}</nav>
    <div class="desk-pane" id="pane"></div>
  </div>
</div>`;
    $("[data-act=disc]", el).addEventListener("click", () => { w.remote = { host: null, consent: null }; ui.pc = null; renderRemote(el, tk); });
    $$("[data-pane]", el).forEach((b) => b.addEventListener("click", () => { ui.pane = b.dataset.pane; renderRemote(el, tk); }));
    renderPane($("#pane", el), pc, tk, () => { renderRemote(el, tk); changed(); });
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
        el.innerHTML = `<div id="wterm"></div><p class="small muted">Try <code>ipconfig</code>, <code>ipconfig /all</code>, <code>ping 8.8.8.8</code>, <code>nslookup intranet.corp.local</code>, <code>help</code>. Tab completes commands; ↑ repeats them.</p>`;
        const win = HTC.sim.windows;
        const term = HTC.term($("#wterm", el), {
          title: "Command Prompt · " + pc.host,
          prompt: () => win.prompt(pc),
          banner: win.banner,
          complete: (line) => win.complete(line),
          onCommand: (line) => {
            const r = win.run(line, pc, tk);
            ui.cmdLog.push(win.prompt(pc) + line);
            if (r && r.clear) ui.cmdLog = [];
            else if (r) ui.cmdLog.push(typeof r === "object" ? "\x1b[31m" + r.err + "\x1b[0m" : r);
            changed();
            return r;
          },
        });
        ui.cmdLog.forEach((l) => term.write(l));
        term.focus();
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
        el.innerHTML = `<p>Local disk (C:) · ${d.free} GB free of ${d.total} GB</p><div class="meter"><i style="width:${usedPct}%;background:${usedPct > 95 ? "var(--bad)" : "var(--accent)"}"></i></div>
<p class="small muted">Temporary files, Windows Update cleanup and Recycle Bin: ${d.cleaned ? 0 : d.cleanable} GB can be cleaned.</p>
<div><button class="btn small primary" data-x="clean">Run Disk Cleanup</button></div>`;
        $("[data-x=clean]", el).addEventListener("click", () => { if (!d.cleaned) { d.free += d.cleanable; d.cleaned = true; } w.log.push({ t: "cleanup", host: pc.host }); HTC.toast("Disk Cleanup finished"); again(); });
        break;
      }
    }
  }


  // ---------- Knowledge base (policies + how-to articles) + hints ----------
  function renderKb(el, tk) {
    const ui = tk.ui;
    const items = kbOrder(tk);
    const pol = HTC.policyById(ui.kb);
    const art = pol ? null : HTC.kbById(ui.kb);
    el.innerHTML = `<div class="grid2"><div>
<p class="small muted" style="margin:0 0 6px">Policies</p>
<div class="userlist" style="max-height:none">${HTC.data.policies.map((p) => `<button aria-pressed="${ui.kb === p.id}" data-kb="${p.id}"><span>${esc(p.title)}</span><span class="muted small">${esc(p.id)}</span></button>`).join("")}</div>
<p class="small muted" style="margin:14px 0 6px">How-to articles (related ones first)</p>
<div class="userlist" style="max-height:none">${items.map((a) => `<button aria-pressed="${ui.kb === a.id}" data-kb="${a.id}"><span>${esc(a.title)}</span><span class="muted small">${esc(a.area)}</span></button>`).join("")}</div>
</div><div>${pol ? `<article class="panel"><p class="sop-code">${esc(pol.id)}</p><h3 style="margin-top:0">${esc(pol.title)}</h3>${pol.body}</article>` : art ? `<article class="panel"><h3 style="margin-top:0">${esc(art.title)}</h3>${art.body}</article>` : `<p class="muted">Pick a policy or an article. The step-by-step procedure for this ticket type is shown after you close it (or under Hints, for a cost).</p>`}</div></div>`;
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
<ol class="hintlist">${t.hints.slice(0, ui.showHints).map((h) => `<li class="hint">${esc(h)}</li>`).join("")}</ol>
<div class="row">${ui.showHints < t.hints.length ? `<button class="btn small" data-h="hint">Show hint ${ui.showHints + 1} of ${t.hints.length}</button>` : ""}
${tk.solutionShown ? "" : `<button class="btn small" data-h="sol">Show the solution</button>`}</div>
${tk.solutionShown ? `<div class="hint"><strong>Solution:</strong> ${esc(t.solution)}</div><div class="panel" style="margin-top:10px">${HTC.sopHtml(HTC.sopFor(t.id))}</div>` : ""}
<p class="small muted" style="margin-top:12px">Exam objectives: ${t.obj.map(esc).join(" · ")}</p>
<div id="ai"></div>`;
    const b = $("[data-h=hint]", el);
    if (b) b.addEventListener("click", () => { ui.showHints++; tk.hintsUsed = ui.showHints; renderHints(el, tk); });
    const s = $("[data-h=sol]", el);
    if (s) s.addEventListener("click", () => { tk.solutionShown = true; renderHints(el, tk); });
    HTC.aiBox($("#ai", el), () => {
      const acts = tk.world.log.map((a) => a.t + (a.cmd ? " " + a.cmd : "") + (a.u ? " " + a.u : "")).join("; ") || "nothing yet";
      return "Ticket: " + tk.text.title + "\nUser's message: " + tk.text.body + "\nActions the trainee has taken so far: " + acts +
        "\nThe trainee talks to the user in a Chat tab (they must ask for employee ID and manager to verify identity)." +
        "\nTools available: Directory (verify identity, unlock, reset password, reset MFA, enable, groups), Remote Desktop (system time zone, network adapter, command prompt, printers, drives, display, Software Center, storage), escalation teams: " + HTC.data.TEAMS.join(", ") + ".";
    });
  }

  // ---------- result ----------
  function renderResult(main) {
    const { tk, g } = S.result;
    const sop = HTC.sopFor(tk.tpl.id);
    main.innerHTML = `
<div class="result ${g.passed ? "pass" : "fail"}">
  <div class="row spread" style="align-items:flex-start">
    <div><p class="muted" style="margin:0">${esc(tk.id)} · ${esc(tk.text.title)}</p><h1 style="margin-top:6px">${tk.training ? "Training ticket done" : g.passed ? "Ticket closed" : "Ticket reopened by your lead"}</h1></div>
    <div class="score" aria-label="Score">${g.total}<span class="muted" style="font-size:20px">/100</span></div>
  </div>
  <div class="grid2" style="margin-top:12px">
    <div><table><tbody>${g.lines.map((l) => `<tr><td>${esc(l[0])}</td><td class="num">${l[2] ? l[1] + " / " + l[2] : l[1]}</td></tr>`).join("")}</tbody></table></div>
    <ul class="fb">${g.fb.map(([k, t]) => `<li class="${k}">${k === "ok" ? "✓" : "✗"} ${esc(t)}</li>`).join("")}</ul>
  </div>
</div>
${tk.training ? `<div class="callout good"><p style="margin:0"><strong>That's the whole job, start to finish.</strong> Real tickets won't have a checklist. If you get stuck, use the Knowledge base tab, then Hints. Every ticket is saved in Ticket records.</p></div>` : ""}
<h2>How it's supposed to be done</h2>
<div class="panel">${HTC.sopHtml(sop)}</div>
<p class="small muted">Exam objectives: ${tk.tpl.obj.map(esc).join(" · ")}</p>
<div class="row" style="margin-top:24px"><button class="btn primary" data-act="next">Next ticket</button><a class="btn" href="#records">Open ticket records</a><button class="btn" data-act="queue">Back to queue</button></div>`;
    $("[data-act=next]", main).addEventListener("click", () => {
      fillQueue();
      openTicket(S.queue.shift());
      render(main); main.focus();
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
${Q.picked == null ? "" : `<div class="hint" style="margin:12px 0"><strong>${Q.picked === q.c ? "Correct." : "Not quite."}</strong> ${esc(q.why)} <span class="muted small">(${esc(q.obj)})</span></div><button class="btn primary" data-act="next">${Q.i + 1 === Q.qs.length ? "See my score" : "Next question"}</button>`}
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
