// Help Desk workstation, set up like a real service desk: a tool bar (Ticket Queue, Company Chat,
// Directory, Remote Desktop, Server Room, PC Shelf, Asset Management, Mail Admin, Mail Security,
// Documentation), the tool you're using, and the ticket you're working on with classify-and-close.
// Several tickets can be open at once; they share one company "world" for the shift.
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

  // ---------- the shift (not saved: tickets in flight) ----------
  // One shared "company" world per shift, so several tickets can be open at once.
  const S = (HTC.hdSession = HTC.hdSession || { world: null, queue: [], mine: [], activeId: null, tool: "queue", result: null, quiz: null, shiftStart: Date.now(), closed: 0 });
  const MAX_MINE = 4;

  function ensureShift() {
    if (!S.world) { S.world = HTC.makeWorld(); S.shiftStart = Date.now(); S.closed = 0; }
    while (S.queue.length < 3) S.queue.push(HTC.newTicket(null, S.world));
  }
  const active = () => S.mine.find((t) => t.id === S.activeId) || null;

  /** Accept a ticket: it moves to My tickets and becomes the one the tools work on. */
  function accept(tk) {
    tk.res = tk.res || { type: "", priority: "", action: "resolve", team: "", notes: "" };
    tk.ui = tk.ui || { dirQ: "", dirSel: null, pc: null, pane: "system", cmdLog: [], showHints: 0 };
    HTC.caller.start(tk);
    tk.chat.unread = 0;
    tk.chat.lastAt = Date.now();
    if (!S.mine.includes(tk)) S.mine.push(tk);
    S.activeId = tk.id;
  }
  HTC.startTraining = () => {
    const tk = HTC.newTrainingTicket();
    accept(tk);
    S.tool = "chat";
    if (location.hash !== "#helpdesk") location.hash = "#helpdesk";
    else HTC.views.helpdesk(document.getElementById("main"));
  };

  /** The guided training ticket's checklist. Each step checks the live ticket. */
  const GUIDE = [
    ["Read the ticket on the right, then open Company Chat and say hello.", (tk) => tk.chat.msgs.some((m) => m.from === "me")],
    ["Ask the caller for their employee ID and their manager (tap the suggested questions or type your own).", (tk) => tk.chat.learned.empId && tk.chat.learned.manager],
    ["Open Directory in the tool bar and select the caller's account.", (tk) => tk.ui.dirSel === tk.tpl.target],
    ["Click Verify identity, then Send code: a 6-digit code goes by text to the phone on file, and the caller reads it back in chat.", (tk) => tk.verifyCode && tk.chat.learned.code === tk.verifyCode.code],
    ["Everything matches (ID, manager and code)? Choose Identity verified.", (tk) => tk.world.log.some((a) => a.t === "verify" && a.ok)],
    ["The status says Locked out and they know their password, so click Unlock (no reset needed).", (tk) => { const u = tk.world.users.find((x) => x.username === tk.tpl.target); return u && !u.locked; }],
    ["Back in Company Chat, ask them to try signing in again.", (tk) => tk.chat.confirmed],
    ["Classify it: something is broken, so Incident. Then answer the two priority questions: one person, and they can't work. That makes P3.", (tk) => tk.res.type === "incident" && tk.res.priority === "P3"],
    ["Write work notes: what was wrong, how you verified, what you did, how you confirmed.", (tk) => (tk.res.notes || "").trim().length >= 40],
    ["Click Resolve ticket.", () => false],
  ];

  // ---------- tool bar ----------
  const IC = {
    queue: '<path d="M4 6h16M4 12h16M4 18h10" />',
    chat: '<path d="M4 5h16v11H9l-5 4z" />',
    directory: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 5-7 8-7s7 2 8 7"/>',
    remote: '<rect x="3" y="4" width="18" height="12" rx="1"/><path d="M8 20h8M12 16v4"/>',
    servers: '<rect x="4" y="3" width="16" height="7" rx="1"/><rect x="4" y="14" width="16" height="7" rx="1"/><path d="M8 6.5h.01M8 17.5h.01"/>',
    shelf: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
    assets: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8" r="1.2"/>',
    mailadmin: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 7l9 6 9-6"/>',
    mailsec: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    docs: '<path d="M5 4h10l4 4v12H5z"/><path d="M15 4v4h4M8 13h8M8 17h6"/>',
    hints: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 1-1 1.7M12 17h.01"/>',
  };
  const TOOLS = [
    ["queue", "Ticket Queue"], ["chat", "Company Chat"], ["directory", "Directory"], ["remote", "Remote Desktop"],
    ["servers", "Server Room"], ["shelf", "PC Shelf"], ["assets", "Asset Management"], ["mailadmin", "Mail Admin"],
    ["mailsec", "Mail Security"], ["docs", "Documentation"],
  ];
  const icon = (k) => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
  const fmtClock = (ms) => { const m = Math.floor(ms / 60000); return Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0"); };

  // ---------- the workstation ----------
  let nudgeTimer = null;
  function render(main) {
    ensureShift();
    const tk = active();
    if (S.tool === "result" && !S.result) S.tool = "queue";
    const unread = S.mine.reduce((n, t) => n + (t.chat ? t.chat.unread || 0 : 0), 0);
    const st = HTC.hdStats();
    main.innerHTML = `
<div class="deskbar">
  <div class="row" style="gap:18px">
    <strong style="font-size:18px">Help Desk</strong>
    <span class="chip">Shift <b id="shiftClock">${fmtClock(Date.now() - S.shiftStart)}</b></span>
    <span class="chip">${S.queue.length} new</span>
    <span class="chip">${S.mine.length} mine</span>
    <span class="chip">${S.closed} closed this shift</span>
    <span class="chip">${esc(st.rank)} · avg ${st.avg || "—"}</span>
  </div>
  <label class="row small" style="gap:8px">Working on
    <select id="workOn" style="min-width:240px;min-height:38px">${S.mine.length ? S.mine.map((t) => `<option value="${esc(t.id)}" ${t.id === S.activeId ? "selected" : ""}>${esc(t.id)} · ${esc(t.text.title)}</option>`).join("") : `<option>No ticket accepted yet</option>`}</select>
  </label>
</div>
<div class="station ${tk && S.tool !== "result" && S.tool !== "quiz" ? "" : "noside"}">
  <nav class="tools" aria-label="Help desk tools">
    ${TOOLS.map(([k, l]) => `<button data-tool="${k}" aria-current="${S.tool === k}">${icon(k)}<span>${l}</span>${k === "queue" && S.queue.length ? `<span class="badge">${S.queue.length}</span>` : ""}${k === "chat" && unread ? `<span class="badge hot">${unread}</span>` : ""}</button>`).join("")}
  </nav>
  <section class="tool-area" id="toolArea" aria-live="polite"></section>
  ${tk && S.tool !== "result" && S.tool !== "quiz" ? `<aside class="ticket-side" id="side"></aside>` : ""}
</div>`;
    $("#workOn", main).addEventListener("change", (e) => { S.activeId = e.target.value; render(main); });
    $$("[data-tool]", main).forEach((b) => b.addEventListener("click", () => { S.tool = b.dataset.tool; render(main); }));
    renderTool(main);
    if (tk && $("#side", main)) renderSide(main, tk);
    // live shift clock + "any update?" nudges from users you've left waiting
    clearInterval(nudgeTimer);
    nudgeTimer = setInterval(() => {
      const clock = document.getElementById("shiftClock");
      if (!clock) { clearInterval(nudgeTimer); return; }
      clock.textContent = fmtClock(Date.now() - S.shiftStart);
      let poked = false;
      S.mine.forEach((t) => {
        if (t.training || !t.chat || t.id === S.activeId && S.tool === "chat") return;
        if (Date.now() - (t.chat.lastAt || 0) > 150000 && (t.chat.nudges || 0) < 2) {
          t.chat.msgs.push({ from: "them", text: (t.chat.nudges ? "Hello? " : "Hi, ") + "any update on this?" });
          t.chat.nudges = (t.chat.nudges || 0) + 1; t.chat.unread = (t.chat.unread || 0) + 1; t.chat.lastAt = Date.now();
          poked = true;
        }
      });
      if (poked) {
        const b = document.querySelector("[data-tool=chat]");
        const n = S.mine.reduce((x, t) => x + (t.chat ? t.chat.unread || 0 : 0), 0);
        if (b) { let bd = b.querySelector(".badge"); if (!bd) { bd = document.createElement("span"); bd.className = "badge hot"; b.appendChild(bd); } bd.textContent = n; }
        HTC.toast("New chat message");
      }
    }, 15000);
  }

  function needTicket(el, main) {
    el.innerHTML = `<div class="empty"><h2>No ticket selected</h2><p class="muted">Accept a ticket in the Ticket Queue first. The tools work on the ticket you're working on.</p><button class="btn primary" data-go="queue">Open the Ticket Queue</button></div>`;
    $("[data-go]", el).addEventListener("click", () => { S.tool = "queue"; render(main); });
  }

  function renderTool(main) {
    const el = $("#toolArea", main);
    const tk = active();
    const t = S.tool;
    if (t === "queue") return renderQueue(el, main);
    if (t === "result") return renderResult(el, main);
    if (t === "quiz") return renderQuiz(el, main);
    if (t === "docs") return renderDocs(el, tk);
    if (t === "chat") return renderChatHub(el, main);
    if (!tk) return needTicket(el, main);
    if (t === "directory") return renderDirectory(el, tk);
    if (t === "remote") return renderRemote(el, tk);
    if (t === "servers") return renderServers(el, tk);
    if (t === "shelf") return renderShelf(el, tk);
    if (t === "assets") return renderAssets(el, tk);
    if (t === "mailadmin") return renderMailAdmin(el, tk);
    if (t === "mailsec") return renderMailSec(el, tk);
    if (t === "hints") return renderHints(el, tk);
  }

  // ---------- Ticket Queue ----------
  function renderQueue(el, main) {
    const hist = HTC.state.helpdesk.history.slice(-6).reverse();
    const st = HTC.hdStats();
    const row = (t, mine) => `<tr class="${t.id === S.activeId ? "on" : ""}">
<td><span class="mono small">${esc(t.id)}</span></td>
<td><strong>${esc(t.text.title)}</strong><br><span class="small muted">${esc(t.text.requester.name)} · ${esc(t.text.requester.dept)}</span></td>
<td><span class="pill">${esc(t.text.channel)}</span></td>
<td>${mine ? (t.res.priority ? `<span class="pill pri-${t.res.priority}">${t.res.priority}</span>` : `<span class="small muted">Not set</span>`) : `<span class="small muted">New</span>`}</td>
<td class="num">${mine ? `<button class="btn small" data-work="${esc(t.id)}">${t.id === S.activeId ? "Working" : "Work on it"}</button>` : `<button class="btn small primary" data-accept="${esc(t.id)}" ${S.mine.length >= MAX_MINE ? "disabled" : ""}>Accept</button>`}</td></tr>`;
    el.innerHTML = `
<div class="tool-head"><h2>Ticket Queue <span class="pill accent">${S.queue.length} open</span></h2>
<div class="row"><button class="btn small" data-act="quiz">Knowledge check</button>${HTC.state.helpdesk.trainingDone ? `<button class="btn small ghost" data-act="train">Redo training</button>` : ""}</div></div>
${HTC.state.helpdesk.trainingDone ? "" : `<button class="qitem training" data-act="train"><span class="pill accent">Start here</span><span><span class="t">Guided training ticket</span><br><span class="m">A locked-out user. A checklist walks you through every step and checks it as you go.</span></span><span class="pill">5 min</span></button>`}
<h3>My tickets</h3>
${S.mine.length ? `<div class="scroll"><table class="qtable"><tbody>${S.mine.map((t) => row(t, true)).join("")}</tbody></table></div>` : `<p class="muted small">Nothing yet. Accept a ticket below. You can hold up to ${MAX_MINE} at once and switch between them.</p>`}
<h3>New tickets</h3>
<div class="scroll"><table class="qtable"><thead><tr><th>ID</th><th>Ticket</th><th>Channel</th><th>Priority</th><th></th></tr></thead><tbody>${S.queue.map((t) => row(t, false)).join("")}</tbody></table></div>
${S.mine.length >= MAX_MINE ? `<p class="small muted">You're holding ${MAX_MINE} tickets. Close one before accepting more.</p>` : ""}
<div class="grid2" style="margin-top:18px">
  <div><h3>Recently closed</h3>${hist.length ? `<table><tbody>${hist.map((h) => `<tr><td><a href="#records" data-rec="${esc(h.id || "")}">${esc(h.title)}</a></td><td class="num">${h.score}</td></tr>`).join("")}</tbody></table>` : `<p class="small muted">Closed tickets are saved in Ticket records with the official procedure next to what you did.</p>`}</div>
  <div class="panel"><h3 style="margin-top:0">Mastery for this stage</h3>
    <ul class="mastery">${st.checks.map((c) => `<li class="${c.ok ? "ok" : ""}">${esc(c.text)}</li>`).join("")}</ul>
    ${st.mastered ? `<p class="ok-t">Stage mastered. Systems Administrator is next on your career map.</p>` : `<p class="small muted" style="margin:0">Master this stage to unlock Systems Administrator.</p>`}</div>
</div>`;
    $$("[data-accept]", el).forEach((b) => b.addEventListener("click", () => {
      const i = S.queue.findIndex((t) => t.id === b.dataset.accept);
      const t = S.queue.splice(i, 1)[0];
      accept(t);
      S.tool = "chat";
      render(main);
    }));
    $$("[data-work]", el).forEach((b) => b.addEventListener("click", () => { S.activeId = b.dataset.work; S.tool = "chat"; render(main); }));
    $$("[data-act=train]", el).forEach((b) => b.addEventListener("click", HTC.startTraining));
    $("[data-act=quiz]", el).addEventListener("click", () => { S.tool = "quiz"; S.quiz = null; render(main); });
    $$("[data-rec]", el).forEach((a) => a.addEventListener("click", () => { HTC.recordsOpen = a.dataset.rec; }));
  }

  // ---------- Company Chat: every open conversation in one place ----------
  function renderChatHub(el, main) {
    if (!S.mine.length) return needTicket(el, main);
    const tk = active() || S.mine[0];
    S.activeId = tk.id;
    tk.chat.unread = 0;
    el.innerHTML = `<div class="tool-head"><h2>Company Chat</h2><span class="small muted">${S.mine.length} conversation${S.mine.length > 1 ? "s" : ""}</span></div>
<div class="chathub">
  <div class="convos">${S.mine.map((t) => { const last = t.chat.msgs.filter((m) => m.from !== "sys").slice(-1)[0]; return `<button data-convo="${esc(t.id)}" aria-current="${t.id === tk.id}"><span class="row spread"><strong>${esc(t.text.requester.name)}</strong>${t.chat.unread ? `<span class="badge hot">${t.chat.unread}</span>` : ""}</span><span class="small muted">${esc(t.text.title)}</span><span class="small clip">${last ? esc((last.from === "me" ? "You: " : "") + last.text) : ""}</span></button>`; }).join("")}</div>
  <div id="convo"></div>
</div>`;
    $$("[data-convo]", el).forEach((b) => b.addEventListener("click", () => { S.activeId = b.dataset.convo; render(main); }));
    renderChat($("#convo", el), tk);
  }

  // ---------- the ticket panel (right side): details, checklist, classify and close ----------
  function renderSide(main, tk) {
    const side = $("#side", main);
    const res = tk.res, r = tk.text.requester;
    side.innerHTML = `
<article class="panel tcard">
  <div class="row spread"><span class="mono small muted">${esc(tk.id)}</span>${tk.training ? `<span class="pill accent">Training</span>` : `<span class="pill">${esc(tk.text.channel)}</span>`}</div>
  <h3 style="margin:6px 0 4px">${esc(tk.text.title)}</h3>
  <p class="small muted" style="margin:0 0 8px">${esc(r.name)} (${esc(r.username)}) · ${esc(r.title)}, ${esc(r.dept)}</p>
  <p class="small" style="white-space:pre-wrap;margin:0">${esc(tk.text.body)}</p>
  <div class="row" style="margin-top:10px"><button class="btn small ghost" data-act="hints">Hints</button>${tk.training ? `<button class="btn small ghost" data-act="leave">Leave training</button>` : `<button class="btn small ghost" data-act="putback">Put back in queue</button>`}</div>
</article>
${tk.training ? `<div class="panel" id="guide"></div>` : ""}
<div class="panel resolve" style="display:grid;gap:14px">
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
</div>`;

    const refreshGuide = () => {
      const g = $("#guide", side);
      if (!g) return;
      let current = -1;
      const items = GUIDE.map(([text, ok], i) => {
        const done = current === -1 && ok(tk);
        if (!done && current === -1) current = i;
        return `<li class="${done ? "ok" : i === current ? "now" : ""}">${esc(text)}</li>`;
      });
      g.innerHTML = `<h3 style="margin-top:0">Your checklist</h3><p class="small muted" style="margin:0">Steps tick themselves off as you do them.</p><ol class="checklist">${items.join("")}</ol>`;
    };
    S.changed = () => { refreshGuide(); const b = $(".qtable [data-work='" + tk.id + "']"); if (b) b.textContent = "Working"; };
    refreshGuide();

    $$(".resolve input[type=radio]", side).forEach((inp) => inp.addEventListener("change", () => {
      res[inp.name] = inp.value;
      if ((inp.name === "impact" || inp.name === "urgency") && res.impact && res.urgency) {
        res.priority = HTC.priorityFor(res.impact, res.urgency);
        const pr = $("input[name=priority][value=" + res.priority + "]", side);
        if (pr) pr.checked = true;
      }
      $("#priWhy", side).innerHTML = priWhy(res);
      if (inp.name === "action") {
        $("#teamWrap", side).hidden = inp.value !== "escalate";
        $("[data-act=submit]", side).textContent = inp.value === "escalate" ? "Escalate ticket" : "Resolve ticket";
      }
      refreshGuide();
    }));
    $("#team", side).addEventListener("change", (e) => (res.team = e.target.value));
    $("#notes", side).addEventListener("input", (e) => { res.notes = e.target.value; refreshGuide(); });
    $("[data-act=hints]", side).addEventListener("click", () => { S.tool = "hints"; render(main); });
    const pb = $("[data-act=putback]", side);
    if (pb) pb.addEventListener("click", () => {
      S.mine = S.mine.filter((t) => t !== tk); S.queue.unshift(tk); S.activeId = S.mine[0] ? S.mine[0].id : null; S.tool = "queue"; render(main);
    });
    const lv = $("[data-act=leave]", side);
    if (lv) lv.addEventListener("click", () => { S.mine = S.mine.filter((t) => t !== tk); S.activeId = S.mine[0] ? S.mine[0].id : null; S.tool = "queue"; render(main); });
    $("[data-act=submit]", side).addEventListener("click", () => {
      const msg = $("#formMsg", side);
      if (!res.type || !res.priority) { msg.textContent = "Pick a ticket type and a priority first."; return; }
      if (res.action === "escalate" && !res.team) { msg.textContent = "Choose the team to escalate to."; return; }
      if (!res.notes.trim()) { msg.textContent = "Add work notes before closing: the next technician depends on them."; return; }
      const g = HTC.gradeTicket(tk, res);
      HTC.state.helpdesk.history.push(makeRecord(tk, res, g));
      if (HTC.state.helpdesk.history.length > 200) HTC.state.helpdesk.history.splice(0, HTC.state.helpdesk.history.length - 200);
      if (tk.training) HTC.state.helpdesk.trainingDone = true;
      // Rewards: XP for every closed ticket, more for a pass, a near-perfect score, and no hints or solution.
      const rec = HTC.state.helpdesk.history[HTC.state.helpdesk.history.length - 1];
      g.xp = tk.training ? HTC.XP.training : !g.passed ? HTC.XP.ticketFail : (g.total >= 95 ? HTC.XP.ticketTop : HTC.XP.ticketPass) + (rec && !rec.hints && !rec.solution ? HTC.XP.ticketNoHelp : 0);
      HTC.award(g.xp);
      HTC.renderWho();
      if (!tk.training) { HTC.releaseTicket(tk); S.closed++; }
      S.mine = S.mine.filter((t) => t !== tk);
      S.activeId = S.mine[0] ? S.mine[0].id : null;
      S.result = { tk, g };
      S.tool = "result";
      render(main);
      main.focus();
    });
  }
  const changed = () => S.changed && S.changed();

  // ---------- one conversation ----------
  function renderChat(el, tk) {
    const ch = tk.chat;
    el.innerHTML = `
<div class="chat">
  <div class="chat-head"><span><span class="dot"></span>${esc(tk.text.requester.name)} · ${esc(tk.text.requester.title)}</span><span class="small muted" data-mode></span></div>
  <div class="chat-log" id="clog" aria-live="polite"></div>
  <div class="typing" id="typing" hidden>${esc(tk.text.requester.first)} is typing…</div>
  <div class="chat-input">
    <div class="quick">${HTC.callerQuick.concat(tk.verifyCode ? ["Can you read me the code I texted you?"] : []).map((q) => `<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join("")}</div>
    <form id="cform" autocomplete="off"><input type="text" id="cmsg" aria-label="Message to ${esc(tk.text.requester.first)}" placeholder="Type a message to ${esc(tk.text.requester.first)}…"><button class="btn primary" type="submit">Send</button></form>
  </div>
</div>
<p class="small muted">Verification codes and temporary passwords are sent from the Directory.</p>`;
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
      ch.lastAt = Date.now(); ch.nudges = 0;
      const p = HTC.caller.send(tk, text);
      paint();
      $("#typing", el).hidden = false;
      await Promise.all([p, new Promise((r) => setTimeout(r, 500))]);
      const t = $("#typing", el);
      if (t) t.hidden = true;
      sending = false;
      ch.lastAt = Date.now();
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
  const head = (title, sub) => `<div class="tool-head"><h2>${esc(title)}</h2>${sub ? `<span class="small muted">${sub}</span>` : ""}</div>`;
  const nameOf = (w, username) => (w.users.find((u) => u.username === username) || { name: username }).name;
  const today = () => new Date().toISOString().slice(0, 10);

  // ---------- Server Room ----------
  function renderServers(el, tk) {
    const w = tk.world, ui = tk.ui;
    const sel = w.servers.find((s) => s.name === ui.server);
    const light = (s) => (s.status === "Online" ? (s.services.some((x) => x.status === "Stopped") ? "warn" : "good") : "bad");
    el.innerHTML = head("Server Room", "Tier 1 may restart the Print Spooler. Anything else goes to the Server Team.") + `
<div class="srv-grid">${w.servers.map((s) => `<button class="srv ${light(s)}" data-srv="${esc(s.name)}" aria-pressed="${ui.server === s.name}">
  <span class="row spread"><strong class="mono">${esc(s.name)}</strong><span class="srv-led" aria-hidden="true"></span></span>
  <span class="small muted">${esc(s.role)}</span>
  <span class="small">${esc(s.status)} · CPU ${s.cpu}%${s.services.some((x) => x.status === "Stopped") ? " · <span class=\"bad-t\">service stopped</span>" : ""}</span></button>`).join("")}</div>
${sel ? `<div class="panel" style="margin-top:14px"><h3 style="margin-top:0" class="mono">${esc(sel.name)}</h3>
  <table><thead><tr><th>Service</th><th>Status</th><th></th></tr></thead><tbody>${sel.services.map((x, i) => `<tr><td>${esc(x.name)}</td><td class="${x.status === "Running" ? "ok-t" : "bad-t"}">${esc(x.status)}</td><td class="num">${sel.status === "Online" ? `<button class="btn small" data-svc="${i}">${x.status === "Running" ? "Restart" : "Start"}</button>` : ""}</td></tr>`).join("")}</tbody></table>
  ${sel.status !== "Online" ? `<p class="callout bad small">Can't reach ${esc(sel.name)}. A server that's not responding is the Server Team's job.</p>` : ""}
  ${sel.queue ? `<p class="small">Print queue: ${sel.queue} jobs waiting.</p>` : ""}
  <h3>Recent events</h3><ul class="small mono">${sel.events.map((e) => `<li>${esc(e)}</li>`).join("")}</ul></div>` : `<p class="muted" style="margin-top:12px">Pick a server to see its services and events.</p>`}`;
    $$("[data-srv]", el).forEach((b) => b.addEventListener("click", () => { ui.server = b.dataset.srv; renderServers(el, tk); }));
    $$("[data-svc]", el).forEach((b) => b.addEventListener("click", () => {
      const x = sel.services[Number(b.dataset.svc)];
      x.status = "Running";
      if (sel.name === "print01" && x.name === "Print Spooler") { sel.queue = 0; sel.events.unshift("Info: Print Spooler started by help desk; queue cleared"); }
      else sel.events.unshift("Info: " + x.name + " restarted by help desk");
      w.log.push({ tk: tk.id, t: "svcRestart", server: sel.name, svc: x.name });
      HTC.toast(x.name + " is running");
      renderServers(el, tk); changed();
    }));
  }

  // ---------- PC Shelf ----------
  function renderShelf(el, tk) {
    const w = tk.world;
    el.innerHTML = head("PC Shelf", "Imaged, ready-to-go loaner laptops.") + `
<div class="scroll"><table><thead><tr><th>Tag</th><th>Model</th><th>Status</th><th>Ship to</th></tr></thead><tbody>${w.shelf.map((l, i) => `<tr><td class="mono">${esc(l.tag)}</td><td>${esc(l.model)}</td><td>${l.user ? `<span class="pill good">Shipped to ${esc(nameOf(w, l.user))}</span>` : `<span class="pill">Ready</span>`}</td>
<td>${l.user ? "" : `<div class="row"><select data-to="${i}" style="max-width:200px;min-height:36px">${w.users.map((u) => `<option value="${esc(u.username)}" ${u.username === tk.text.requester.username ? "selected" : ""}>${esc(u.name)}</option>`).join("")}</select><button class="btn small" data-ship="${i}">Ship</button></div>`}</td></tr>`).join("")}</tbody></table></div>`;
    $$("[data-ship]", el).forEach((b) => b.addEventListener("click", () => {
      const l = w.shelf[Number(b.dataset.ship)];
      l.user = $("[data-to='" + b.dataset.ship + "']", el).value; l.status = "Shipped";
      w.log.push({ tk: tk.id, t: "ship", tag: l.tag, u: l.user });
      HTC.toast(l.tag + " shipped to " + nameOf(w, l.user));
      renderShelf(el, tk); changed();
    }));
  }

  // ---------- Asset Management ----------
  function renderAssets(el, tk) {
    const w = tk.world, ui = tk.ui;
    const q = (ui.assetQ || "").toLowerCase();
    const list = w.assets.filter((a) => !q || (a.tag + " " + a.host + " " + nameOf(w, a.user) + " " + a.model).toLowerCase().includes(q));
    const sel = w.assets.find((a) => a.tag === ui.asset);
    const active = (a) => a.warrantyEnd >= today();
    el.innerHTML = head("Asset Management", w.assets.length + " devices") + `
<label class="field">Search by person, tag, computer or model<input type="text" id="aq" value="${esc(ui.assetQ || "")}" placeholder="e.g. a last name or AST-"></label>
<div class="scroll" style="margin-top:10px;max-height:320px"><table><thead><tr><th>Tag</th><th>Type</th><th>Assigned to</th><th>Model</th><th>Warranty</th></tr></thead><tbody>${list.map((a) => `<tr class="click ${a.tag === ui.asset ? "on" : ""}" data-asset="${esc(a.tag)}" tabindex="0"><td class="mono">${esc(a.tag)}</td><td>${esc(a.kind)}</td><td>${esc(nameOf(w, a.user))}</td><td>${esc(a.model)}</td><td><span class="pill ${active(a) ? "good" : "bad"}">${active(a) ? "Until " : "Expired "}${esc(a.warrantyEnd)}</span></td></tr>`).join("")}</tbody></table></div>
${sel ? `<div class="panel" style="margin-top:14px"><h3 style="margin-top:0" class="mono">${esc(sel.tag)}</h3>
<dl class="kv"><dt>Computer</dt><dd>${esc(sel.host)}</dd><dt>Assigned to</dt><dd>${esc(nameOf(w, sel.user))}</dd><dt>Model</dt><dd>${esc(sel.model)} (${esc(sel.kind)})</dd><dt>Purchased</dt><dd>${esc(sel.purchased)}</dd><dt>Warranty</dt><dd>${active(sel) ? `<span class="ok-t">Active until ${esc(sel.warrantyEnd)}</span>` : `<span class="bad-t">Expired ${esc(sel.warrantyEnd)}</span>`}</dd><dt>Repair claim</dt><dd>${sel.claim ? esc(sel.claim) : "None"}</dd></dl>
${sel.claim ? "" : active(sel) ? `<button class="btn small primary" data-claim>Open warranty claim</button>` : `<p class="small muted">Out of warranty: replacements go through Desktop Engineering.</p>`}</div>` : ""}`;
    const aq = $("#aq", el);
    aq.addEventListener("input", () => { ui.assetQ = aq.value; const p = aq.selectionStart; renderAssets(el, tk); const n = $("#aq", el); n.focus(); n.setSelectionRange(p, p); });
    $$("[data-asset]", el).forEach((r) => { const go = () => { ui.asset = r.dataset.asset; renderAssets(el, tk); }; r.addEventListener("click", go); r.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); }); });
    const c = $("[data-claim]", el);
    if (c) c.addEventListener("click", () => {
      sel.claim = "WC-" + HTC.randInt(100000, 999999) + " opened " + today(); sel.status = "Out for repair";
      w.log.push({ tk: tk.id, t: "claim", tag: sel.tag });
      HTC.toast("Warranty claim opened for " + sel.tag);
      renderAssets(el, tk); changed();
    });
  }

  // ---------- Mail Admin ----------
  function renderMailAdmin(el, tk) {
    const w = tk.world, ui = tk.ui;
    const q = (ui.mailQ || "").toLowerCase();
    const users = w.users.filter((u) => !q || (u.name + " " + u.email).toLowerCase().includes(q));
    const sel = w.users.find((u) => u.username === ui.mailbox);
    const mb = sel && w.mailboxes[sel.username];
    el.innerHTML = head("Mail Admin", "Mailboxes, quotas, archives and inbox rules") + `
<div class="grid2"><div>
  <label class="field">Find a mailbox<input type="text" id="mq" value="${esc(ui.mailQ || "")}" placeholder="Name or email"></label>
  <div class="userlist" style="margin-top:10px">${users.map((u) => { const m = w.mailboxes[u.username]; return `<button data-mb="${esc(u.username)}" aria-pressed="${u.username === ui.mailbox}"><span>${esc(u.name)}</span><span class="small ${m.used / m.quota > 0.95 ? "bad-t" : "muted"}">${m.used} / ${m.quota} GB</span></button>`; }).join("")}</div>
</div><div>${mb ? `<div class="panel"><h3 style="margin-top:0">${esc(sel.email)}</h3>
  <p class="small" style="margin-bottom:6px">${mb.used} GB of ${mb.quota} GB used</p>
  <div class="meter"><i style="width:${Math.min(100, (mb.used / mb.quota) * 100)}%;background:${mb.used / mb.quota > 0.95 ? "var(--bad)" : "var(--accent)"}"></i></div>
  <dl class="kv"><dt>Online archive</dt><dd>${mb.archive ? `<span class="ok-t">On</span> (mail older than 1 year moves to Archive)` : "Off"}</dd><dt>License</dt><dd>Microsoft 365 E3 (50 GB mailbox)</dd></dl>
  <div class="row">${mb.archive ? "" : `<button class="btn small primary" data-x="archive">Enable online archive</button>`}<button class="btn small" data-x="quota">Increase quota</button></div>
  <p class="small" id="mbMsg" role="status"></p>
  <h3>Inbox rules</h3>${mb.rules.length ? `<ul class="small">${mb.rules.map((r, i) => `<li><strong>${esc(r.name)}</strong>: ${esc(r.action)} <button class="btn small ghost" data-rule="${i}">Remove</button></li>`).join("")}</ul>` : `<p class="small muted">No rules.</p>`}
</div>` : `<p class="muted">Pick a mailbox.</p>`}</div></div>`;
    const mq = $("#mq", el);
    mq.addEventListener("input", () => { ui.mailQ = mq.value; const p = mq.selectionStart; renderMailAdmin(el, tk); const n = $("#mq", el); n.focus(); n.setSelectionRange(p, p); });
    $$("[data-mb]", el).forEach((b) => b.addEventListener("click", () => { ui.mailbox = b.dataset.mb; renderMailAdmin(el, tk); }));
    $$("[data-x]", el).forEach((b) => b.addEventListener("click", () => {
      if (b.dataset.x === "quota") { $("#mbMsg", el).textContent = "50 GB is the most this license allows. Use the online archive instead."; return; }
      mb.archive = true; mb.used = Math.round(mb.used * 0.52 * 10) / 10;
      w.log.push({ tk: tk.id, t: "archive", u: sel.username });
      HTC.toast("Online archive enabled");
      renderMailAdmin(el, tk); changed();
    }));
    $$("[data-rule]", el).forEach((b) => b.addEventListener("click", () => { mb.rules.splice(Number(b.dataset.rule), 1); w.log.push({ tk: tk.id, t: "ruleRemove", u: sel.username }); renderMailAdmin(el, tk); }));
  }

  // ---------- Mail Security ----------
  function renderMailSec(el, tk) {
    const w = tk.world;
    el.innerHTML = head("Mail Security", "Messages held by the mail filter") + `
<div class="scroll"><table><thead><tr><th>From</th><th>To</th><th>Subject</th><th>Reason</th><th class="num">Score</th><th></th></tr></thead><tbody>${w.quarantine.map((m, i) => `<tr><td class="mono small">${esc(m.from)}</td><td class="small">${esc(m.to)}</td><td>${esc(m.subject)}</td><td><span class="pill ${m.reason === "Phishing" ? "bad" : ""}">${esc(m.reason)}</span></td><td class="num">${m.score}</td><td class="num">${m.released ? `<span class="pill good">Released</span>` : `<button class="btn small" data-rel="${i}">Release</button>`}</td></tr>`).join("")}</tbody></table></div>
<p class="small muted">Release only messages you're sure are real. Compare sender domains letter by letter.</p>`;
    $$("[data-rel]", el).forEach((b) => b.addEventListener("click", () => {
      const m = w.quarantine[Number(b.dataset.rel)];
      m.released = true;
      w.log.push({ tk: tk.id, t: "release", id: m.id, from: m.from });
      HTC.toast("Released to " + m.to);
      renderMailSec(el, tk); changed();
    }));
  }

  // ---------- Documentation (policies + how-to articles) ----------
  function renderDocs(el, tk) {
    const ui = tk ? tk.ui : (S.docsUi = S.docsUi || {});
    const rel = tk ? tk.tpl.kb || [] : [];
    const items = rel.map(HTC.kbById).filter(Boolean).concat(HTC.data.kb.filter((a) => !rel.includes(a.id)));
    // Keyword search over titles and text; every article and every section inside it is a drop-down,
    // closed by default, so the page stays short.
    const q = (ui.docQ || "").toLowerCase().trim();
    const words = q.split(/\s+/).filter(Boolean);
    const plain = (h) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    const hits = (title, body) => !words.length || words.every((w) => (title + " " + plain(body)).toLowerCase().includes(w));
    const mark = (text) => { let t = esc(text); words.forEach((w) => { t = t.replace(new RegExp("(" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>"); }); return t; };
    // Split a body at its h3/h4 headings: the part before the first heading is the summary.
    const sections = (body) => {
      const parts = body.split(/(?=<h[34][^>]*>)/);
      const intro = parts[0].startsWith("<h") ? "" : parts.shift();
      return { intro, secs: parts.map((p) => { const m = p.match(/^<h[34][^>]*>([\s\S]*?)<\/h[34]>/); return { title: m ? plain(m[1]).trim() : "More", html: m ? p.slice(m[0].length) : p }; }) };
    };
    const firstSentence = (html) => { const t = plain(html).trim(); const m = t.match(/^.{20,160}?[.!?](\s|$)/); return m ? m[0].trim() : t.slice(0, 140) + (t.length > 140 ? "…" : ""); };
    const doc = (id, title, tag, body, related) => {
      const { intro, secs } = sections(body);
      const openAll = words.length > 0;
      return `<details class="doc" ${openAll || ui.kb === id ? "open" : ""} data-doc="${id}"><summary><span class="doc-t">${mark(title)}</span><span class="small muted">${esc(tag)}${related ? ' · <span class="ok-t">related</span>' : ""}</span></summary>
<div class="doc-body">${secs.length ? `<p class="small">${esc(firstSentence(intro || secs[0].html))}</p>${intro && plain(intro).length > firstSentence(intro).length + 5 ? `<details class="sec"><summary>Overview</summary>${intro}</details>` : ""}${secs.map((s) => `<details class="sec" ${openAll && words.some((w) => (s.title + plain(s.html)).toLowerCase().includes(w)) ? "open" : ""}><summary>${mark(s.title)}</summary>${s.html}</details>`).join("")}` : body}</div></details>`;
    };
    const pols = HTC.data.policies.filter((p) => hits(p.title + " " + p.id, p.body));
    const arts = items.filter((a) => hits(a.title + " " + a.area, a.body));
    el.innerHTML = head("Documentation", "Search policies and how-to articles. Each ticket's full procedure appears after you close it.") + `
<label class="entra-search" style="margin-bottom:10px"><svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2"/></svg><input type="search" id="docQ" value="${esc(ui.docQ || "")}" placeholder="Search by keyword: password, printer, VPN, escalate…" aria-label="Search documentation"></label>
${words.length ? `<p class="small muted" style="margin:0 0 8px">${pols.length + arts.length} results for "${esc(ui.docQ.trim())}"</p>` : ""}
<details class="doc-group" ${words.length || tk ? "open" : ""}><summary>How-to articles <span class="small muted">${arts.length}</span></summary>${arts.map((a) => doc(a.id, a.title, a.area, a.body, rel.includes(a.id))).join("") || `<p class="small muted">No articles match.</p>`}</details>
<details class="doc-group" ${words.length ? "open" : ""}><summary>Policies <span class="small muted">${pols.length}</span></summary>${pols.map((p) => doc(p.id, p.title, p.id, p.body, false)).join("") || `<p class="small muted">No policies match.</p>`}</details>`;
    const qi = $("#docQ", el);
    qi.addEventListener("input", () => { ui.docQ = qi.value; const pos = qi.selectionStart; renderDocs(el, tk); const n = $("#docQ", el); n.focus(); n.setSelectionRange(pos, pos); });
    $$("details.doc", el).forEach((d) => d.addEventListener("toggle", () => { if (d.open) ui.kb = d.dataset.doc; }));
  }

  /** What gets saved for Ticket records: enough to replay what happened. */
  function makeRecord(tk, res, g) {
    const sum = (a) => {
      const T = { verify: a.ok ? "Identity verified" : "Identity check failed", reset: "Password reset" + (a.must ? " (must change at next sign-in)" : ""), unlock: "Account unlocked", mfa: "MFA registration reset", enable: "Account enabled", disable: "Account disabled", groupAdd: "Added to group " + a.g, groupRemove: "Removed from group " + a.g, connect: "Remote session to " + a.host + (a.consent ? " (with permission)" : " (without asking)"), cmd: "Ran: " + a.cmd, tz: "Time zone set to " + a.v, net: "Network adapter set to " + (a.dhcp ? "automatic (DHCP)" : "static"), addprinter: "Printer added", defprinter: "Default printer changed", map: "Drive mapped", display: "Display mode changed", install: "Installed " + a.app, cleanup: "Ran Disk Cleanup", svcRestart: "Started " + a.svc + " on " + a.server, ship: "Shipped loaner " + a.tag, claim: "Warranty claim opened for " + a.tag, archive: "Enabled online archive", ruleRemove: "Removed an inbox rule", release: "Released quarantined mail from " + a.from };
      return (T[a.t] || a.t) + (a.u ? " · " + a.u : "");
    };
    const view = HTC.ticketView(tk);
    return {
      id: tk.id, tpl: tk.tpl.id, cat: tk.tpl.cat, title: tk.text.title, training: !!tk.training,
      requester: tk.text.requester.name + " (" + tk.text.requester.dept + ")", channel: tk.text.channel, body: tk.text.body,
      score: g.total, passed: g.passed, date: new Date().toISOString(),
      yours: { type: res.type, priority: res.priority, impact: res.impact, urgency: res.urgency, action: res.action, team: res.team, notes: res.notes },
      expected: { type: tk.expected.type, priorities: tk.expected.priorities, escalate: tk.expected.escalate },
      actions: view.log.filter((a) => a.t !== "cmd" || a.cmd).map(sum).slice(0, 60),
      chat: (tk.chat ? tk.chat.msgs : []).slice(0, 60).map((m) => ({ from: m.from, text: tk.tempPw ? m.text.split(tk.tempPw).join("[temporary password]") : m.text })),
      fb: g.fb, lines: g.lines, hints: tk.hintsUsed, solution: tk.solutionShown,
    };
  }
  // ---------- Directory ----------
  function renderDirectory(el, tk) {
    const w = tk.world, ui = tk.ui;
    // Modeled on the Microsoft Entra admin center: Users list with search and filters, then a user's profile.
    const q = (ui.dirQ || "").toLowerCase().trim();
    const dept = ui.dirDept || "", stat = ui.dirStat || "";
    const statusOf = (x) => (!x.enabled ? "Disabled" : x.locked ? "Locked out" : "Enabled");
    const list = w.users.filter((x) => (!q || [x.name, x.username, x.email, x.dept, x.title, x.office].join(" ").toLowerCase().includes(q))
      && (!dept || x.dept === dept) && (!stat || statusOf(x) === stat));
    const u = w.users.find((x) => x.username === ui.dirSel);
    const initials = (x) => x.name.split(" ").map((p) => p[0]).join("").slice(0, 2);
    const depts = [...new Set(w.users.map((x) => x.dept))].sort();
    if (u) {
      el.innerHTML = head("Directory", "") + `
<nav class="entra-crumb small"><button class="linkish" data-act="dirBack">Users</button> › ${esc(u.name)}</nav>
<div class="entra-hero"><span class="avatar lg">${esc(initials(u))}</span><div><h3 style="margin:0">${esc(u.name)}</h3><p class="small muted" style="margin:2px 0 0">${esc(u.email)} · ${esc(u.title)} · ${esc(u.dept)} · ${esc(u.office)}</p><p class="small muted" style="margin:2px 0 0">Last sign-in ${u.lastSignIn < 24 ? u.lastSignIn + " hours" : Math.round(u.lastSignIn / 24) + " days"} ago</p></div></div>
${userCard(u, tk)}`;
      $("[data-act=dirBack]", el).addEventListener("click", () => { ui.dirSel = null; renderDirectory(el, tk); });
      wireUser(el, u, tk);
      return;
    }
    el.innerHTML = head("Directory", "Users · " + w.users.length + " people in corp.example") + `
<div class="entra-tools">
  <label class="entra-search"><svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2"/></svg><input type="search" id="dirQ" value="${esc(ui.dirQ)}" placeholder="Search by name, username, email, department or title" aria-label="Search people"></label>
  <select id="dirDept" aria-label="Department"><option value="">All departments</option>${depts.map((d) => `<option ${d === dept ? "selected" : ""}>${esc(d)}</option>`).join("")}</select>
  <select id="dirStat" aria-label="Account status"><option value="">Any status</option>${["Enabled", "Locked out", "Disabled"].map((d) => `<option ${d === stat ? "selected" : ""}>${d}</option>`).join("")}</select>
</div>
<p class="small muted" style="margin:6px 0">${list.length} of ${w.users.length} users</p>
<div class="scroll entra-table"><table><thead><tr><th>Display name</th><th>User principal name</th><th>Job title</th><th>Department</th><th>Account</th></tr></thead><tbody>
${list.map((x) => `<tr data-u="${esc(x.username)}" tabindex="0"><td><span class="avatar">${esc(initials(x))}</span>${esc(x.name)}</td><td class="small">${esc(x.email)}</td><td class="small">${esc(x.title)}</td><td class="small">${esc(x.dept)}</td><td class="small ${statusOf(x) === "Enabled" ? "ok-t" : "bad-t"}">${statusOf(x)}</td></tr>`).join("") || `<tr><td colspan="5" class="muted">No users match. Try part of a name or a department.</td></tr>`}
</tbody></table></div>`;
    const qi = $("#dirQ", el);
    qi.addEventListener("input", () => { ui.dirQ = qi.value; const pos = qi.selectionStart; renderDirectory(el, tk); const n = $("#dirQ", el); n.focus(); n.setSelectionRange(pos, pos); });
    $("#dirDept", el).addEventListener("change", (e) => { ui.dirDept = e.target.value; renderDirectory(el, tk); });
    $("#dirStat", el).addEventListener("change", (e) => { ui.dirStat = e.target.value; renderDirectory(el, tk); });
    const open = (r) => { ui.dirSel = r.dataset.u; ui.verifyOpen = false; ui.resetOpen = false; renderDirectory(el, tk); changed(); };
    $$("[data-u]", el).forEach((r) => { r.addEventListener("click", () => open(r)); r.addEventListener("keydown", (e) => { if (e.key === "Enter") open(r); }); });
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
    const log = (a) => w.log.push(Object.assign({ u: u.username, at: Date.now(), tk: tk.id }, a));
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
      el.innerHTML = head("Remote Desktop", "Ask the user's permission before you connect") + `
<p class="muted">Pick the computer to connect to. The ticket usually names it, or ask the user.</p>
<label class="entra-search" style="margin-bottom:8px"><input type="search" id="pcQ" value="${esc(ui.pcQ || "")}" placeholder="Search by computer name or person" aria-label="Search computers"></label>
<div class="scroll" style="max-height:360px"><table><thead><tr><th>Computer</th><th>Assigned to</th><th></th></tr></thead><tbody>
${w.pcs.filter((p) => { const o = w.users.find((u) => u.username === p.owner); return !ui.pcQ || (p.host + " " + o.name).toLowerCase().includes(ui.pcQ.toLowerCase()); }).map((p) => { const o = w.users.find((u) => u.username === p.owner); return `<tr><td>${esc(p.host)}</td><td>${esc(o.name)}</td><td><button class="btn small" data-pc="${esc(p.host)}">Connect</button></td></tr>`; }).join("")}
</tbody></table></div>
${ui.pendingPc ? `<div class="hint"><p>Connecting to <strong>${esc(ui.pendingPc)}</strong>. The user will see your session. ${tk.chat && tk.chat.learned.consent ? "You asked permission in Chat." : "Policy POL-03: ask the user first (in Chat)."}</p><div class="row"><button class="btn small primary" data-c="1">Connect with the user's permission</button><button class="btn small" data-c="0">Connect without asking</button></div></div>` : ""}`;
      $$("[data-pc]", el).forEach((b) => b.addEventListener("click", () => { ui.pendingPc = b.dataset.pc; renderRemote(el, tk); }));
      const pq = $("#pcQ", el);
      pq.addEventListener("input", () => { ui.pcQ = pq.value; renderRemote(el, tk); const n = $("#pcQ", el); n.focus(); n.setSelectionRange(n.value.length, n.value.length); });
      $$("[data-c]", el).forEach((b) => b.addEventListener("click", () => {
        const consent = b.dataset.c === "1";
        w.log.push({ tk: tk.id, t: "connect", host: ui.pendingPc, consent, at: Date.now() });
        w.remote = { host: ui.pendingPc, consent };
        ui.pc = ui.pendingPc; ui.pendingPc = null; ui.cmdLog = [];
        renderRemote(el, tk);
        changed();
      }));
      return;
    }
    // A Windows 11 desktop: icons, a Start menu, a taskbar and one app window at a time.
    // Each app window holds the same tools as before (renderPane), so every ticket still works.
    const owner = w.users.find((u) => u.username === pc.owner);
    const SETTINGS = [["system", "System", "About this PC, time and language"], ["display", "Display", "Monitors and layout"], ["network", "Network & internet", "Ethernet, IP settings"], ["printers", "Bluetooth & devices", "Printers and scanners"], ["storage", "Storage", "Disk space and cleanup"]];
    const APPS = {
      explorer: { name: "File Explorer", pane: "drives", icon: '<path d="M3 6h7l2 2h9v11H3z" fill="#f4c542"/><path d="M3 9h18v10H3z" fill="#e8a91c"/>' },
      settings: { name: "Settings", pane: "system", icon: '<circle cx="12" cy="12" r="8" fill="#5b6b7e"/><circle cx="12" cy="12" r="3.2" fill="#dfe6ee"/>' },
      cmd: { name: "Command Prompt", pane: "cmd", icon: '<rect x="3" y="4" width="18" height="16" rx="2" fill="#1f1f1f" stroke="#888"/><path d="M7 9l3 3-3 3M12 15h5" stroke="#fff" stroke-width="1.6" fill="none"/>' },
      software: { name: "Software Center", pane: "software", icon: '<rect x="4" y="4" width="16" height="16" rx="3" fill="#2b7bd6"/><path d="M8 12h8M12 8v8" stroke="#fff" stroke-width="2"/>' },
    };
    const appOf = (pane) => (SETTINGS.some(([k]) => k === pane) ? "settings" : pane === "drives" ? "explorer" : pane === "cmd" ? "cmd" : pane === "software" ? "software" : null);
    const app = ui.appOpen ? appOf(ui.pane) : null;
    const ico = (k, s) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${APPS[k].icon}</svg>`;
    const now = new Date();
    const offset = { "Eastern Standard Time": 1, "Central Standard Time": 0, "Mountain Standard Time": -1, "Pacific Standard Time": -2 }[pc.tz];
    const clock = new Date(now.getTime() + (offset == null ? 0 : offset) * 36e5).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    const netOk = !pc.net.dhcp ? pc.net.gw && pc.net.ip.startsWith("10.40.") : !pc.net.ip.startsWith("169.254") && pc.net.ip !== "0.0.0.0";
    const sq = (ui.startQ || "").toLowerCase();
    const startItems = Object.keys(APPS).map((k) => ({ k, name: APPS[k].name, pane: APPS[k].pane })).concat(SETTINGS.map(([p, n]) => ({ k: "settings", name: n + " settings", pane: p })))
      .filter((a) => !sq || a.name.toLowerCase().includes(sq));
    el.innerHTML = head("Remote Desktop", "") + `
<div class="rdp">
  <div class="rdp-bar"><span>🔒 ${esc(pc.host)} · ${esc(owner.name)} · ${w.remote.consent ? "user was asked" : "user was not asked"}</span><button class="btn small ghost" data-act="disc">Disconnect</button></div>
  <div class="win11" role="application" aria-label="Remote desktop of ${esc(pc.host)}">
    <div class="win-icons">
      ${["explorer", "settings", "cmd", "software"].map((k) => `<button class="win-ico" data-pane="${APPS[k].pane}" data-open="1">${ico(k, 34)}<span>${k === "explorer" ? "This PC" : APPS[k].name}</span></button>`).join("")}
      <button class="win-ico" disabled><svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h10l-1 13H8z" fill="#9fb3c8"/><path d="M5 6h14M10 4h4" stroke="#9fb3c8" stroke-width="1.6"/></svg><span>Recycle Bin</span></button>
    </div>
    ${app ? `<section class="win-window ${ui.winMax ? "max" : ""}" aria-label="${esc(APPS[app].name)}">
      <header class="win-title">${ico(app, 16)}<span>${esc(APPS[app].name)}${app === "settings" ? " · " + esc((SETTINGS.find(([k]) => k === ui.pane) || [])[1] || "") : ""}</span>
        <span class="win-ctl"><button data-win="min" aria-label="Minimize">–</button><button data-win="max" aria-label="Maximize">▢</button><button data-win="close" aria-label="Close" class="x">✕</button></span></header>
      <div class="win-content ${app === "settings" ? "with-nav" : ""}">
        ${app === "settings" ? `<nav class="win-nav"><div class="win-user"><span class="avatar">${esc(owner.name.split(" ").map((p) => p[0]).join(""))}</span><div><strong class="small">${esc(owner.name)}</strong><div class="small muted">Local account · ${esc(pc.host)}</div></div></div>${SETTINGS.map(([k, l]) => `<button aria-pressed="${ui.pane === k}" data-pane="${k}">${l}</button>`).join("")}</nav>` : ""}
        <div class="win-pane">${app === "settings" ? `<h3 class="win-h">${esc((SETTINGS.find(([k]) => k === ui.pane) || [])[1])}</h3><p class="small muted" style="margin-top:-6px">${esc((SETTINGS.find(([k]) => k === ui.pane) || [])[2])}</p>` : app === "explorer" ? `<h3 class="win-h">This PC</h3><div class="drive-tile"><strong>Local Disk (C:)</strong><div class="meter"><i style="width:${Math.round(((pc.disk.total - pc.disk.free) / pc.disk.total) * 100)}%"></i></div><span class="small muted">${pc.disk.free} GB free of ${pc.disk.total} GB</span></div>` : ""}<div id="pane" class="desk-pane"></div></div>
      </div>
    </section>` : ""}
    ${ui.startOpen ? `<div class="win-start" role="dialog" aria-label="Start">
      <label class="entra-search"><input type="search" id="startQ" value="${esc(ui.startQ || "")}" placeholder="Search for apps and settings" aria-label="Search Start"></label>
      <p class="small muted" style="margin:10px 0 6px">${sq ? "Best matches" : "Pinned"}</p>
      <div class="win-start-grid">${startItems.map((a) => `<button data-pane="${a.pane}" data-open="1">${ico(a.k, 26)}<span>${esc(a.name)}</span></button>`).join("") || `<p class="small muted">No apps match.</p>`}</div>
      <div class="win-start-foot"><span class="avatar">${esc(owner.name.split(" ").map((p) => p[0]).join(""))}</span><span class="small">${esc(owner.name)}</span></div>
    </div>` : ""}
    <footer class="win-taskbar">
      <div class="win-tb-mid">
        <button class="win-tb ${ui.startOpen ? "on" : ""}" data-act="start" aria-label="Start"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h8.5v8.5H3zM12.5 3H21v8.5h-8.5zM3 12.5h8.5V21H3zM12.5 12.5H21V21h-8.5z" fill="#3aa0ff"/></svg></button>
        ${["explorer", "settings", "cmd", "software"].map((k) => `<button class="win-tb ${ui.appOpen && app === k ? "on" : ui.lastApp === k ? "run" : ""}" data-pane="${APPS[k].pane}" data-open="1" aria-label="${APPS[k].name}">${ico(k, 20)}</button>`).join("")}
      </div>
      <div class="win-tray small"><span title="${netOk ? "Connected" : "No internet"}">${netOk ? "🖧" : "⚠"} ${netOk ? "" : "No internet"}</span><span>${esc(clock)}</span></div>
    </footer>
  </div>
</div>`;
    const again = () => { renderRemote(el, tk); changed(); };
    $("[data-act=disc]", el).addEventListener("click", () => { w.remote = { host: null, consent: null }; ui.pc = null; ui.appOpen = false; ui.startOpen = false; renderRemote(el, tk); });
    $("[data-act=start]", el).addEventListener("click", () => { ui.startOpen = !ui.startOpen; ui.startQ = ""; renderRemote(el, tk); if (ui.startOpen) $("#startQ", el).focus(); });
    $$("[data-pane]", el).forEach((b) => b.addEventListener("click", () => {
      const a = appOf(b.dataset.pane);
      if (b.classList.contains("win-tb") && ui.appOpen && appOf(ui.pane) === a) { ui.appOpen = false; ui.lastApp = a; return renderRemote(el, tk); }
      ui.pane = ui.lastApp === a && b.classList.contains("win-tb") ? ui.pane : b.dataset.pane; ui.appOpen = true; ui.lastApp = a; ui.startOpen = false; renderRemote(el, tk);
    }));
    $$("[data-win]", el).forEach((b) => b.addEventListener("click", () => {
      const k = b.dataset.win;
      if (k === "close") { ui.appOpen = false; ui.lastApp = null; }
      else if (k === "min") ui.appOpen = false;
      else ui.winMax = !ui.winMax;
      renderRemote(el, tk);
    }));
    const sQ = $("#startQ", el);
    if (sQ) sQ.addEventListener("input", () => { ui.startQ = sQ.value; renderRemote(el, tk); const n = $("#startQ", el); n.focus(); n.setSelectionRange(n.value.length, n.value.length); });
    if (app) renderPane($("#pane", el), pc, tk, again);
  }

  function renderPane(el, pc, tk, again) {
    const ui = tk.ui, w = tk.world;
    const owner = w.users.find((u) => u.username === pc.owner);
    switch (ui.pane) {
      case "system":
        el.innerHTML = `<dl class="kv"><dt>Computer</dt><dd>${esc(pc.host)}</dd><dt>Signed in</dt><dd>${esc(owner.username)}</dd><dt>OS</dt><dd>${esc(pc.os)}</dd><dt>Time zone</dt><dd>${esc(pc.tz)}</dd></dl>
<label class="field">Time zone<select id="tz">${HTC.data.TIMEZONES.map((z) => `<option ${z === pc.tz ? "selected" : ""}>${esc(z)}</option>`).join("")}</select></label>
<div><button class="btn small primary" data-x="tz">Apply</button></div>`;
        $("[data-x=tz]", el).addEventListener("click", () => { pc.tz = $("#tz", el).value; w.log.push({ tk: tk.id, t: "tz", host: pc.host, v: pc.tz }); HTC.toast("Time zone set"); again(); });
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
          w.log.push({ tk: tk.id, t: "net", host: pc.host, dhcp });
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
        $$("[data-def]", el).forEach((b) => b.addEventListener("click", () => { pc.defaultPrinter = b.dataset.def; w.log.push({ tk: tk.id, t: "defprinter", host: pc.host }); again(); }));
        $("[data-x=addp]", el).addEventListener("click", () => { const p = $("#addp", el).value; if (!p) return; if (!pc.printers.includes(p)) pc.printers.push(p); w.log.push({ tk: tk.id, t: "addprinter", host: pc.host }); HTC.toast("Printer added"); again(); });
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
          w.log.push({ tk: tk.id, t: "map", host: pc.host });
          HTC.toast(letter + " mapped");
          again();
        });
        break;
      case "display":
        el.innerHTML = `<p>${pc.display.monitors} displays detected.</p><label class="field">Multiple displays<select id="dm">${["Duplicate", "Extend", "Second screen only", "PC screen only"].map((m) => `<option ${m === pc.display.mode ? "selected" : ""}>${m}</option>`).join("")}</select></label><div><button class="btn small primary" data-x="dm">Apply</button></div>`;
        $("[data-x=dm]", el).addEventListener("click", () => { pc.display.mode = $("#dm", el).value; w.log.push({ tk: tk.id, t: "display", host: pc.host }); HTC.toast("Display mode: " + pc.display.mode); again(); });
        break;
      case "software":
        el.innerHTML = `<p>Software Center: approved applications</p><div class="scroll"><table><tbody>${pc.catalog.map((a) => `<tr><td>${esc(a)}</td><td>${pc.apps.includes(a) ? '<span class="pill good">Installed</span>' : `<button class="btn small" data-inst="${esc(a)}">Install</button>`}</td></tr>`).join("")}</tbody></table></div><p class="small muted">Installed: ${pc.apps.map(esc).join(", ")}</p>`;
        $$("[data-inst]", el).forEach((b) => b.addEventListener("click", () => { pc.apps.push(b.dataset.inst); w.log.push({ tk: tk.id, t: "install", host: pc.host, app: b.dataset.inst }); HTC.toast("Installed " + b.dataset.inst); again(); }));
        break;
      case "storage": {
        const d = pc.disk;
        const usedPct = Math.round(((d.total - d.free) / d.total) * 100);
        el.innerHTML = `<p>Local disk (C:) · ${d.free} GB free of ${d.total} GB</p><div class="meter"><i style="width:${usedPct}%;background:${usedPct > 95 ? "var(--bad)" : "var(--accent)"}"></i></div>
<p class="small muted">Temporary files, Windows Update cleanup and Recycle Bin: ${d.cleaned ? 0 : d.cleanable} GB can be cleaned.</p>
<div><button class="btn small primary" data-x="clean">Run Disk Cleanup</button></div>`;
        $("[data-x=clean]", el).addEventListener("click", () => { if (!d.cleaned) { d.free += d.cleanable; d.cleaned = true; } w.log.push({ tk: tk.id, t: "cleanup", host: pc.host }); HTC.toast("Disk Cleanup finished"); again(); });
        break;
      }
    }
  }


  // ---------- hints ----------
  function renderHints(el, tk) {
    const ui = tk.ui, t = tk.tpl;
    // Step-by-step hints: every step of the procedure is hidden; click one at a time, in order.
    const sop = HTC.sopFor(t.id);
    const steps = sop ? sop.steps : t.hints;
    ui.stepsShown = ui.stepsShown || 0;
    ui.showHints = ui.showHints || 0;
    const used = () => { tk.hintsUsed = ui.showHints + ui.stepsShown; };
    el.innerHTML = head("Hints", "Each hint or step you reveal costs 3 points (15 at most); the full solution costs 20. Try Documentation first.") + `
<h3 style="margin-top:0">Nudges</h3>
<ol class="steps-reveal">${t.hints.map((h, i) => i < ui.showHints ? `<li class="open"><span class="n">${i + 1}</span>${esc(h)}</li>`
      : `<li><button class="reveal" data-h="hint" ${i === ui.showHints ? "" : "disabled"}><span class="n">${i + 1}</span>${i === ui.showHints ? "Click to reveal nudge " + (i + 1) : "Reveal nudge " + i + " first"}</button></li>`).join("")}</ol>
<h3>Step by step</h3>
<p class="small muted" style="margin-top:0">The whole procedure for this ticket, one step at a time.</p>
<ol class="steps-reveal">${steps.map((h, i) => i < ui.stepsShown ? `<li class="open"><span class="n">${i + 1}</span>${esc(h)}</li>`
      : `<li><button class="reveal" data-h="step" ${i === ui.stepsShown ? "" : "disabled"}><span class="n">${i + 1}</span>${i === ui.stepsShown ? "Click to reveal step " + (i + 1) : "Hidden · reveal step " + i + " first"}</button></li>`).join("")}</ol>
<div class="row" style="margin-top:10px">${tk.solutionShown ? "" : `<button class="btn small" data-h="sol">Show the solution</button>`}</div>
${tk.solutionShown ? `<div class="hint" style="margin-top:10px"><strong>Solution:</strong> ${esc(t.solution)}</div><div class="panel" style="margin-top:10px">${HTC.sopHtml(HTC.sopFor(t.id))}</div>` : ""}
<p class="small muted" style="margin-top:12px">Exam objectives: ${t.obj.map(esc).join(" · ")}</p>
<div id="ai"></div>`;
    const b = $("[data-h=hint]:not([disabled])", el);
    if (b) b.addEventListener("click", () => { ui.showHints++; used(); renderHints(el, tk); changed(); });
    const st = $("[data-h=step]:not([disabled])", el);
    if (st) st.addEventListener("click", () => { ui.stepsShown++; used(); renderHints(el, tk); changed(); });
    const s = $("[data-h=sol]", el);
    if (s) s.addEventListener("click", () => { tk.solutionShown = true; renderHints(el, tk); });
    HTC.aiBox($("#ai", el), () => {
      const acts = HTC.ticketView(tk).log.map((a) => a.t + (a.cmd ? " " + a.cmd : "") + (a.u ? " " + a.u : "")).join("; ") || "nothing yet";
      return "Ticket: " + tk.text.title + "\nUser's message: " + tk.text.body + "\nActions the trainee has taken so far: " + acts +
        "\nThe trainee talks to the user in Company Chat and verifies identity with employee ID, manager and a one-time code sent from Directory." +
        "\nTools: Ticket Queue, Company Chat, Directory, Remote Desktop (system, network, command prompt, printers, drives, display, Software Center, storage), Server Room (services on dc01, fs01, print01, web01), PC Shelf (loaner laptops), Asset Management (warranty claims), Mail Admin (mailbox size, online archive), Mail Security (quarantine), Documentation. Escalation teams: " + HTC.data.TEAMS.join(", ") + ".";
    });
  }

  // ---------- result ----------
  function renderResult(el, main) {
    const { tk, g } = S.result;
    const sop = HTC.sopFor(tk.tpl.id);
    el.innerHTML = `
<div class="result ${g.passed ? "pass" : "fail"}">
  <div class="row spread" style="align-items:flex-start">
    <div><p class="muted" style="margin:0">${esc(tk.id)} · ${esc(tk.text.title)}</p><h2 style="margin-top:6px;font-size:28px">${tk.training ? "Training ticket done" : g.passed ? "Ticket closed" : "Ticket reopened by your lead"}</h2></div>
    <div class="score" aria-label="Score">${g.total}<span class="muted" style="font-size:20px">/100</span>${g.xp ? `<div class="small" style="font-size:14px;text-align:right">+${g.xp} XP</div>` : ""}</div>
  </div>
  <div class="grid2" style="margin-top:12px">
    <div><table><tbody>${g.lines.map((l) => `<tr><td>${esc(l[0])}</td><td class="num">${l[2] ? l[1] + " / " + l[2] : l[1]}</td></tr>`).join("")}</tbody></table></div>
    <ul class="fb">${g.fb.map(([k, t]) => `<li class="${k}">${k === "ok" ? "✓" : "✗"} ${esc(t)}</li>`).join("")}</ul>
  </div>
</div>
${tk.training ? `<div class="callout good"><p style="margin:0"><strong>That's the whole job, start to finish.</strong> Real tickets won't have a checklist. If you get stuck, use Documentation, then Hints. Every ticket is saved in Ticket records.</p></div>` : ""}
<h3>How it's supposed to be done</h3>
<div class="panel">${HTC.sopHtml(sop)}</div>
<p class="small muted">Exam objectives: ${tk.tpl.obj.map(esc).join(" · ")}</p>
<div class="row" style="margin-top:20px"><button class="btn primary" data-act="queue">Back to the queue</button>${S.mine.length ? `<button class="btn" data-act="next">Continue ${esc(S.mine[0].id)}</button>` : ""}<a class="btn" href="#records">Ticket records</a></div>`;
    $("[data-act=queue]", el).addEventListener("click", () => { S.result = null; S.tool = "queue"; render(main); });
    const n = $("[data-act=next]", el);
    if (n) n.addEventListener("click", () => { S.result = null; S.activeId = S.mine[0].id; S.tool = "chat"; render(main); });
  }

  // ---------- knowledge check ----------
  function renderQuiz(el, main) {
    const hd0 = HTC.state.helpdesk;
    hd0.quizMissed = hd0.quizMissed || [];
    // Start screen: pick the bank and length, or drill the questions you've missed until they stick.
    if (!S.quiz) {
      const banks = HTC.data.quizBanks || [["all", "Everything"]];
      const count = (b) => HTC.data.quiz.filter((x) => b === "all" || (x.obj || "").startsWith(b)).length;
      const missed = HTC.data.quiz.filter((x) => hd0.quizMissed.includes(x.q));
      el.innerHTML = `<h2>Knowledge check</h2><p class="muted">Questions written for practice against CompTIA A+ Core 1 (220-1201), Core 2 (220-1202) and ITIL 4 Foundation objectives. Answer order shuffles every time. ${MASTERY.quiz}% or more counts toward Help Desk mastery.</p>
<div class="grid2"><label class="field">Question bank<select id="qBank">${banks.map(([k, l]) => `<option value="${k}" ${S.qBank === k ? "selected" : ""}>${esc(l)} (${count(k)})</option>`).join("")}</select></label>
<label class="field">How many<select id="qLen">${[10, 15, 30, 50].map((n) => `<option ${(S.qLen || 15) === n ? "selected" : ""}>${n}</option>`).join("")}</select></label></div>
<div class="row" style="margin-top:12px"><button class="btn primary" data-act="start">Start</button>${missed.length ? `<button class="btn" data-act="missed">Drill my ${missed.length} missed question${missed.length === 1 ? "" : "s"}</button>` : ""}<button class="btn ghost" data-act="queue">Back to the queue</button></div>
<p class="small muted">Missed questions are saved. Drill them until you get each one right; a right answer removes it from the list.</p>`;
      const begin = (pool, n) => {
        const qs = HTC.shuffle(pool).slice(0, n).map((x) => { const order = HTC.shuffle(x.a.map((_, i) => i)); return Object.assign({}, x, { a: order.map((i) => x.a[i]), c: order.indexOf(x.c) }); });
        S.quiz = { qs, i: 0, right: 0, picked: null };
        renderQuiz(el, main);
      };
      $("[data-act=start]", el).addEventListener("click", () => { S.qBank = $("#qBank", el).value; S.qLen = Number($("#qLen", el).value); begin(HTC.data.quiz.filter((x) => S.qBank === "all" || (x.obj || "").startsWith(S.qBank)), S.qLen); });
      const mb = $("[data-act=missed]", el); if (mb) mb.addEventListener("click", () => begin(missed, missed.length));
      $("[data-act=queue]", el).addEventListener("click", () => { S.tool = "queue"; render(main); });
      return;
    }
    const Q = S.quiz;
    const back = () => { S.quiz = null; S.tool = "queue"; render(main); };
    if (Q.i >= Q.qs.length) {
      const pct = Math.round((Q.right / Q.qs.length) * 100);
      const hd = HTC.state.helpdesk;
      hd.quizHistory.push({ pct, date: new Date().toISOString() });
      hd.quizBest = Math.max(hd.quizBest, pct);
      HTC.save();
      el.innerHTML = `<h2>Knowledge check: ${pct}%</h2><p>${Q.right} of ${Q.qs.length} correct. ${pct >= MASTERY.quiz ? "That meets the mastery bar." : "You need " + MASTERY.quiz + "% for mastery. Review Documentation and try again: the questions reshuffle."}</p><div class="row"><button class="btn primary" data-act="again">Try again</button><button class="btn" data-act="queue">Back to the queue</button></div>`;
      S.quiz = null;
      $("[data-act=again]", el).addEventListener("click", () => renderQuiz(el, main));
      $("[data-act=queue]", el).addEventListener("click", back);
      return;
    }
    const q = Q.qs[Q.i];
    el.innerHTML = `<p class="muted">Help Desk knowledge check · question ${Q.i + 1} of ${Q.qs.length}</p><h2 style="font-size:24px">${esc(q.q)}</h2>
<div>${q.a.map((a, i) => `<button class="quiz-opt ${Q.picked == null ? "" : i === q.c ? "right" : i === Q.picked ? "wrong" : ""}" data-i="${i}" ${Q.picked == null ? "" : "disabled"}>${esc(a)}</button>`).join("")}</div>
${Q.picked == null ? "" : `<div class="hint" style="margin:12px 0"><strong>${Q.picked === q.c ? "Correct." : "Not quite."}</strong> ${esc(q.why)} <span class="muted small">(${esc(q.obj)})</span></div><button class="btn primary" data-act="next">${Q.i + 1 === Q.qs.length ? "See my score" : "Next question"}</button>`}
<p style="margin-top:20px"><button class="btn small" data-act="quit">Quit the check</button></p>`;
    $$("[data-i]", el).forEach((b) => b.addEventListener("click", () => {
      Q.picked = Number(b.dataset.i);
      const ms = HTC.state.helpdesk.quizMissed;
      if (Q.picked === q.c) { Q.right++; const k = ms.indexOf(q.q); if (k >= 0) ms.splice(k, 1); } else if (!ms.includes(q.q)) ms.push(q.q);
      HTC.award(Q.picked === q.c ? HTC.XP.answerRight : HTC.XP.answerWrong);
      renderQuiz(el, main);
    }));
    const n = $("[data-act=next]", el);
    if (n) n.addEventListener("click", () => { Q.i++; Q.picked = null; renderQuiz(el, main); });
    $("[data-act=quit]", el).addEventListener("click", back);
  }

  HTC.views.helpdesk = render;
})(window.HTC);
