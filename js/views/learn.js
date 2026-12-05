// Courses (routes #linux, #python, #ccna, #git, #macos, #windows, #docker, #kubernetes), laid out like a code-practice app:
//  - Journey: each unit is a winding path of hexagon lessons (done, current, locked),
//    with XP and a day streak at the top.
//  - Lesson: instructions on the left (Lesson tab, then Challenge tab), the practice
//    environment on the right: a terminal (Linux), a network lab (CCNA) or an editor
//    with Run, Check and numbered tests (Python).
//  - Recap: a short quiz at the end of each unit. Project: a work scenario that uses the unit.
(function (HTC) {
  "use strict";
  const { esc, $, $$ } = HTC;
  const SESS = (HTC.learnSession = HTC.learnSession || {});
  // XP values live in state.js (HTC.XP). Recaps and drills earn XP per answer instead of on completion.
  const XP = { lesson: HTC.XP.lesson, project: HTC.XP.project, recap: 0, capstone: HTC.XP.capstone };
  const xpFor = (item) => (item.capstone ? XP.capstone : item.kind === "project" ? XP.project : item.kind === "recap" ? XP.recap * item.questions.length : XP.lesson);

  const allItems = (c) => c.units.flatMap((u, ui) => u.items.map((it) => Object.assign({ unit: u.title, unitIndex: ui }, it)));
  const isDone = (track, id) => !!(HTC.state.tracks[track] || {})[id];
  // Mastery: a lesson is mastered after 2 clean runs (no hints, solutions or "type it for me"); a project after 1.
  const NEED = (it) => (it.kind === "project" ? 1 : 2);
  const recOf = (track, id) => (HTC.state.tracks[track] || {})[id];
  const cleanRuns = (track, it) => { const r = recOf(track, it.id); return r ? r.clean || 0 : 0; };
  const practicable = (it) => it.kind === "lesson" || it.kind === "project";
  const isMastered = (track, it) => !practicable(it) || cleanRuns(track, it) >= NEED(it);
  HTC.learnMastery = { NEED, cleanRuns, isMastered, practicable };
  const frontier = (track, items) => { const i = items.findIndex((x) => !isDone(track, x.id)); return i < 0 ? items.length : i; };

  function open(track, id, phase) {
    SESS[track] = { view: "lesson", id, tab: phase === "practice" ? "challenge" : "learn" };
  }
  function markDone(track, item) {
    HTC.state.tracks[track] = HTC.state.tracks[track] || {};
    if (HTC.state.tracks[track][item.id]) return 0;
    HTC.state.tracks[track][item.id] = { date: new Date().toISOString() };
    const xp = xpFor(item);
    HTC.award(xp);
    return xp;
  }

  // Step-by-step hints are off unless the learner turns them on (remembered in Settings).
  const hintsOn = () => !!HTC.settings.stepHints;
  const hintToggle = () => `<div class="hint-toggle"><span class="small">Step-by-step hints: <strong>${hintsOn() ? "On" : "Off"}</strong></span><button class="btn small ghost" data-act="hinttoggle">${hintsOn() ? "Turn off" : "Turn on"}</button></div>`;
  function wireHintToggle(root, repaint) {
    const b = root.querySelector("[data-act=hinttoggle]");
    if (b) b.addEventListener("click", () => { HTC.settings.stepHints = !hintsOn(); HTC.saveSettings(); repaint(); });
  }

  const flame = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-7 1-10z" fill="currentColor"/></svg>';
  const bolt = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="currentColor"/></svg>';
  const statBar = () => `<div class="stats"><span class="stat streak" title="Day streak">${flame}<b>${HTC.state.streak.days}</b> day${HTC.state.streak.days === 1 ? "" : "s"}</span><span class="stat xp" title="Experience points">${bolt}<b>${HTC.state.xp}</b> XP</span></div>`;

  function render(main, track) {
    const S = SESS[track] || (SESS[track] = { view: "map" });
    const c = HTC.data.courses[track];
    const items = allItems(c);
    if (S.view === "lesson") {
      const item = items.find((i) => i.id === S.id);
      if (item) return renderLesson(main, track, c, items, item, S);
    }
    renderMap(main, track, c, items, S);
  }

  // ---------- journey map ----------
  function renderMap(main, track, c, items, S) {
    const info = HTC.data.trackInfo[track];
    const front = frontier(track, items);
    const allOpen = HTC.isAdmin && HTC.isAdmin(); // the owner account sees every lesson unlocked
    const doneN = items.filter((i) => isDone(track, i.id)).length;
    const glyph = (it, i) => it.capstone ? '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>' : it.kind === "project" ? '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M5 21V4h11l-2 4 2 4H7" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'
      : it.kind === "recap" ? "?" : String(items.filter((x, j) => j <= i && (x.kind === "lesson" || x.kind === "drill")).length);
    main.innerHTML = `
<div class="pagehead"><div><h1>${esc(c.title)}</h1><p class="lead">${esc(info.blurb)}</p><p class="small muted" style="margin:0">Supports: ${esc(info.cert)}</p></div>
<div>${statBar()}<p class="small muted" style="margin:8px 0 4px">${doneN} of ${items.length} done</p><div class="meter good" style="min-width:220px"><i style="width:${Math.round((doneN / items.length) * 100)}%"></i></div></div></div>
${(() => {
      const due = items.filter((x) => isDone(track, x.id) && !isMastered(track, x));
      const m = items.filter((x) => practicable(x) && isDone(track, x.id) && isMastered(track, x)).length;
      return due.length ? `<div class="callout practice-due"><p style="margin:0"><strong>Practice until it sticks.</strong> ${due.length} finished item${due.length === 1 ? "" : "s"} still need${due.length === 1 ? "s" : ""} a clean run from memory (no hints or solutions). ${m} mastered so far, marked ★ on the map.</p><button class="btn small primary" data-practice="${due[0].id}" style="margin-top:8px">Practice: ${esc(due[0].title)}</button></div>` : "";
    })()}
${c.examMap ? examMapHtml(c, track) : ""}
<div class="journey">${c.units.map((u, ui) => {
      const its = items.filter((x) => x.unitIndex === ui);
      const uDone = its.filter((x) => isDone(track, x.id)).length;
      const next = its.find((x) => !isDone(track, x.id));
      const nextIdx = next ? items.indexOf(next) : -1;
      const unlocked = allOpen || nextIdx === -1 || nextIdx <= front;
      const H = 124;
      const pts = its.map((x, k) => [210 + Math.sin(k * 1.2) * 115, 50 + k * H]);
      const d = pts.map(([x, y], k) => (k ? "S " + (pts[k - 1][0] + x) / 2 + " " + (y - H / 2) + " " + x + " " + y : "M " + x + " " + y)).join(" ");
      return `<section class="unit-card">
  <div class="unit-top"><div><p class="small muted" style="margin:0">${uDone} of ${its.length} done</p><h2 style="margin:2px 0 0">${esc(u.title)}</h2></div>
  ${next ? `<button class="btn ${unlocked ? "primary" : ""}" data-open="${next.id}" ${unlocked ? "" : "disabled"}>${uDone ? "Continue" : unlocked ? "Start" : "Locked"}</button>` : `<span class="pill good">Complete</span>`}</div>
  <div class="path" style="height:${50 + (its.length - 1) * H + 70}px">
    <svg class="path-line" viewBox="0 0 420 ${50 + (its.length - 1) * H + 70}" aria-hidden="true"><path d="${d}" fill="none" stroke="var(--line)" stroke-width="6" stroke-linecap="round" stroke-dasharray="2 14"/></svg>
    ${its.map((x, k) => {
      const gi = items.indexOf(x);
      const st = isDone(track, x.id) ? "done" : gi === front || allOpen ? "current" : gi < front ? "done" : "locked";
      const mcls = st === "done" && practicable(x) ? (isMastered(track, x) ? " mastered" : " needs-practice") : "";
      return `<button class="hex-node ${st}${mcls} k-${x.kind}${x.capstone ? " k-capstone" : ""}" style="left:${pts[k][0]}px;top:${pts[k][1]}px" data-open="${x.id}" ${st === "locked" ? "disabled" : ""} aria-label="${esc(x.title)}${st === "locked" ? " (locked)" : st === "done" ? " (done)" : ""}">
        <span class="hex">${st === "done" ? (isMastered(track, x) ? "★" : "✓") : glyph(x, gi)}</span><span class="hex-label">${esc(x.kind === "recap" ? "Recap quiz" : x.title.replace(/^(Project|Capstone): /, ""))}</span></button>`;
    }).join("")}
  </div></section>`;
    }).join("")}</div>
<p class="small muted">Finish a lesson to unlock the next one. Lessons earn ${XP.lesson} XP, recaps ${XP.recap} XP per question, projects ${XP.project} XP, capstones ${XP.capstone} XP. Finish something every day to grow your streak.</p>`;
    $$("[data-open]", main).forEach((b) => b.addEventListener("click", () => { open(track, b.dataset.open); render(main, track); main.focus(); window.scrollTo(0, 0); }));
    $$("[data-practice]", main).forEach((b) => b.addEventListener("click", () => { SESS[track] = { view: "lesson", id: b.dataset.practice, tab: "challenge", round: 2 }; render(main, track); window.scrollTo(0, 0); }));
  }

  /** Which exam domains the units cover (CCNA). */
  function examMapHtml(c, track) {
    const m = c.examMap;
    return `<details class="exam-map" ${SESS[track].examOpen ? "open" : ""}><summary><strong>${esc(m.title)}</strong> <span class="small muted">${esc(m.note)}</span></summary>
<div class="scroll"><table><thead><tr><th>Domain</th><th class="num">Weight</th><th>Covered here</th><th>Coming later</th></tr></thead><tbody>
${m.domains.map((d) => `<tr><td>${esc(d.name)}</td><td class="num">${d.weight}%</td><td>${d.units.length ? d.units.map((u) => `<span class="pill">${esc(u)}</span>`).join(" ") : `<span class="muted small">Not yet</span>`}</td><td class="small muted">${esc(d.next)}</td></tr>`).join("")}
</tbody></table></div><p class="small muted">${m.source}</p></details>`;
  }

  // ---------- lesson screen ----------
  function renderLesson(main, track, c, items, item, S) {
    const idx = items.indexOf(item);
    const next = items[idx + 1];
    const isProj = item.kind === "project";
    const steps = item.steps || [];
    const reward = xpFor(item);
    main.innerHTML = `
<div class="lessonbar">
  <button class="btn small ghost" data-act="map">← Journey</button>
  <div class="lb-title"><span class="small muted">${esc(item.unit)}</span><strong>${esc(item.title)}</strong></div>
  <div class="segbar" aria-label="Progress">${(steps.length ? steps : item.kind === "drill" ? Array(item.drill.need).fill(0) : item.kind === "recap" ? item.questions : item.parts ? item.parts : [0]).map((_, i) => `<i data-seg="${i}"></i>`).join("")}</div>
  <span class="pill accent">+${reward} XP</span>
  ${statBar()}
</div>
<div id="lessonBody"></div>`;
    const body = $("#lessonBody", main);
    const toMap = () => { SESS[track] = { view: "map" }; render(main, track); window.scrollTo(0, 0); };
    $("[data-act=map]", main).addEventListener("click", toMap);
    const goNext = () => { if (next) { open(track, next.id); render(main, track); window.scrollTo(0, 0); main.focus(); } else toMap(); };
    const paintSeg = (n) => $$("[data-seg]", main).forEach((s, i) => s.classList.toggle("on", i < n));
    const finish = (box) => {
      const xp = markDone(track, item);
      paintSeg(99);
      let mast = "";
      if (practicable(item)) {
        const r = recOf(track, item.id);
        if (!S.recorded) { r.runs = (r.runs || 0) + 1; if (S.clean) r.clean = (r.clean || 0) + 1; S.recorded = true; HTC.award(xp ? (S.clean ? HTC.XP.cleanFirst : 0) : S.clean ? HTC.XP.practiceClean : HTC.XP.practiceHelped); HTC.save(); }
        const n = Math.min(r.clean || 0, NEED(item));
        mast = `<div class="mastery ${n >= NEED(item) ? "got" : ""}"><p style="margin:0"><strong>${S.clean ? "Clean run ✓" : "You used help this time"}</strong> · ${S.clean ? "no hints, solutions or typing help." : "that's fine while learning. Now do it again from memory."}</p>
<p class="small" style="margin:4px 0 0">Mastery: ${"●".repeat(n)}${"○".repeat(NEED(item) - n)} ${n >= NEED(item) ? "<strong>Mastered</strong>" : (NEED(item) - n) + " more clean run" + (NEED(item) - n === 1 ? "" : "s") + " to master it"} · ${r.runs} run${r.runs === 1 ? "" : "s"} so far</p></div>`;
      }
      box.innerHTML = `<div class="done-card"><div class="done-xp">${xp ? "+" + xp + " XP" : "Done"}</div><h3>${item.kind === "project" ? "Project complete" : item.kind === "recap" ? "Recap complete" : "Lesson complete"}</h3><p class="small muted">${HTC.state.streak.days}-day streak · ${HTC.state.xp} XP total</p>${mast}
<div class="row" style="justify-content:center">${practicable(item) ? `<button class="btn ${isMastered(track, item) ? "" : "primary"}" data-act="again">Practice again from memory</button>` : ""}${next ? `<button class="btn ${practicable(item) && !isMastered(track, item) ? "" : "primary"}" data-act="next">Next: ${esc(next.title)}</button>` : `<button class="btn primary" data-act="next">Back to the journey</button>`}</div></div>`;
      $("[data-act=next]", box).addEventListener("click", goNext);
      const ag = $("[data-act=again]", box);
      if (ag) ag.addEventListener("click", () => { SESS[track] = { view: "lesson", id: item.id, tab: "challenge", round: (S.round || 1) + 1 }; render(main, track); window.scrollTo(0, 0); });
      $$(".stat.xp b", main).forEach((b) => (b.textContent = HTC.state.xp));
      $$(".stat.streak b", main).forEach((b) => (b.textContent = HTC.state.streak.days));
    };

    if (item.kind === "recap") return renderRecap(body, item, finish, paintSeg);
    if (item.kind === "drill") return renderDrill(body, item, S, finish, paintSeg);

    const tabs = isProj ? [["learn", "Brief"], ["challenge", "Build it"]] : [["learn", "Lesson"], ["challenge", "Challenge"]];
    body.innerHTML = `
<div class="lesson2" style="--lw:${HTC.settings.lessonWidth || 420}px">
  <section class="lpanel">
    <div class="ltabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" data-tab="${k}" aria-selected="${S.tab === k}">${l}</button>`).join("")}</div>
    <div class="lpane" id="lpane"></div>
  </section>
  <div class="splitter" role="separator" aria-orientation="vertical" aria-label="Drag to resize the lesson panel" tabindex="0" title="Drag to widen or narrow the lesson"></div>
  <section class="wpanel" id="work"></section>
</div>`;
    // Drag (or use the arrow keys on) the bar between the lesson and the lab to resize; remembered in Settings.
    {
      const grid = $(".lesson2", body), bar = $(".splitter", body);
      const setW = (w) => { w = Math.max(300, Math.min(w, Math.round(grid.clientWidth * 0.7))); grid.style.setProperty("--lw", w + "px"); HTC.settings.lessonWidth = w; };
      bar.addEventListener("pointerdown", (e) => {
        e.preventDefault(); bar.setPointerCapture(e.pointerId); const left = grid.getBoundingClientRect().left;
        const move = (ev) => setW(ev.clientX - left - 8);
        const up = () => { bar.removeEventListener("pointermove", move); bar.removeEventListener("pointerup", up); HTC.saveSettings ? HTC.saveSettings() : HTC.save(); };
        bar.addEventListener("pointermove", move); bar.addEventListener("pointerup", up);
      });
      bar.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); setW((HTC.settings.lessonWidth || 420) + (e.key === "ArrowRight" ? 40 : -40)); HTC.saveSettings ? HTC.saveSettings() : HTC.save(); } });
    }
    const ctx = { track, item, S, steps, body, finish, paintSeg, next, goNext, course: c };
    const pane = $("#lpane", body);
    const showTab = () => {
      $$("[data-tab]", body).forEach((t) => t.setAttribute("aria-selected", t.dataset.tab === S.tab));
      if (S.tab === "learn") {
        pane.innerHTML = `<article class="lesson-text">${isProj ? `<div class="brief">${item.brief}</div>` : item.learn}</article>
${item.practical ? `<p class="callout small">This is a practical: there's no command list. Work out each command from what you learned. Hints and the solution are there if you get stuck.</p>` : c.sim !== "python" && HTC.explain ? HTC.explain.lessonHtml(steps.map((st) => st.answer), c.sim) : ""}
<button class="btn primary" data-act="go" style="margin-top:12px">${isProj ? "Start building" : "Start the challenge"}</button>
<p class="small muted">You can try things on the right while you read.</p>`;
        $("[data-act=go]", pane).addEventListener("click", () => { S.tab = "challenge"; showTab(); if (ctx.focus) ctx.focus(); });
      } else ctx.paintChallenge();
    };
    ctx.showTab = showTab;
    $$("[data-tab]", body).forEach((t) => t.addEventListener("click", () => { S.tab = t.dataset.tab; showTab(); }));
    if (c.sim === "python") setupPython(ctx, pane);
    else setupShell(ctx, pane, c.sim);
    showTab();
  }

  // ---------- recap quiz ----------
  function renderRecap(body, item, finish, paintSeg) {
    const qs = item.questions.map((q) => { const order = HTC.shuffle(q.a.map((_, i) => i)); return { q: q.q, a: order.map((i) => q.a[i]), c: order.indexOf(q.c), why: q.why }; });
    const R = { i: 0, right: 0, picked: null };
    const paint = () => {
      paintSeg(R.i);
      if (R.i >= qs.length) {
        const pass = R.right >= Math.ceil(qs.length * 0.66);
        body.innerHTML = `<div class="recap"><h2>${R.right} of ${qs.length} correct</h2><div id="doneBox"></div></div>`;
        if (pass) finish($("#doneBox", body));
        else {
          $("#doneBox", body).innerHTML = `<p>Get ${Math.ceil(qs.length * 0.66)} right to pass. Review the unit's lessons and try again: the answers reshuffle.</p><button class="btn primary" data-act="again">Try again</button>`;
          $("[data-act=again]", body).addEventListener("click", () => renderRecap(body, item, finish, paintSeg));
        }
        return;
      }
      const q = qs[R.i];
      body.innerHTML = `<div class="recap"><p class="small muted">Question ${R.i + 1} of ${qs.length}</p><h2>${esc(q.q)}</h2>
${q.a.map((a, i) => `<button class="quiz-opt ${R.picked == null ? "" : i === q.c ? "right" : i === R.picked ? "wrong" : ""}" data-i="${i}" ${R.picked == null ? "" : "disabled"}>${esc(a)}</button>`).join("")}
${R.picked == null ? "" : `<div class="hint" style="margin:12px 0"><strong>${R.picked === q.c ? "Correct." : "Not quite."}</strong> ${esc(q.why)}</div><button class="btn primary" data-act="next">${R.i + 1 === qs.length ? "See my result" : "Next question"}</button>`}</div>`;
      $$("[data-i]", body).forEach((b) => b.addEventListener("click", () => { R.picked = Number(b.dataset.i); if (R.picked === q.c) R.right++; HTC.award(R.picked === q.c ? HTC.XP.answerRight : HTC.XP.answerWrong); paint(); }));
      const n = $("[data-act=next]", body);
      if (n) n.addEventListener("click", () => { R.i++; R.picked = null; paint(); });
    };
    paint();
  }

  // ---------- subnetting drill ----------
  /** A live binary breakdown of any address/prefix: the learner's scratchpad. */
  function helperHtml(ip, p) {
    const sn = HTC.subnet;
    const ok = /^(\d{1,3}\.){3}\d{1,3}$/.test(ip) && ip.split(".").every((o) => +o <= 255) && p >= 0 && p <= 32;
    if (!ok) return `<p class="small muted">Type an address and a prefix, like 192.168.10.77 and 26.</p>`;
    const i = sn.info(ip, p);
    const bits = ip.split(".").map((o) => sn.bin8(+o)).join("");
    const shown = bits.split("").map((b, k) => `<span class="${k < p ? "nb" : "hb"}">${b}</span>${k % 8 === 7 && k < 31 ? "<span class=\"dot\">.</span>" : ""}`).join("");
    return `<div class="bits mono">${shown}</div><p class="small" style="margin:6px 0"><span class="nb">network bits (${p})</span> · <span class="hb">host bits (${32 - p})</span></p>
<dl class="kv small"><dt>Mask</dt><dd class="mono">${i.mask}</dd><dt>Network</dt><dd class="mono">${i.network}</dd><dt>Broadcast</dt><dd class="mono">${i.broadcast}</dd><dt>Usable</dt><dd class="mono">${i.first} – ${i.last} (${i.hosts} hosts)</dd></dl>`;
  }
  function mountHelper(el, S) {
    S.helper = S.helper || { ip: "192.168.10.77", p: 26 };
    el.innerHTML = `<div class="panel"><h3 style="margin-top:0">Binary helper</h3>
<div class="row"><label class="field" style="flex:2">Address<input type="text" id="hip" value="${esc(S.helper.ip)}"></label><label class="field" style="flex:1">Prefix<input type="text" id="hp" value="${esc(S.helper.p)}"></label></div>
<div id="hout" style="margin-top:10px"></div></div>`;
    const paint = () => { S.helper = { ip: $("#hip", el).value.trim(), p: Number(String($("#hp", el).value).replace("/", "")) }; $("#hout", el).innerHTML = helperHtml(S.helper.ip, S.helper.p); };
    $("#hip", el).addEventListener("input", paint); $("#hp", el).addEventListener("input", paint);
    paint();
  }

  function renderDrill(body, item, S, finish, paintSeg) {
    const D = item.drill;
    S.drill = S.drill || { right: 0, q: HTC.subnetQuestion(D.types), shown: 0, result: null, done: false };
    const R = S.drill;
    body.innerHTML = `<div class="lesson2">
  <section class="lpanel"><div class="ltabs" role="tablist"><button role="tab" data-tab="learn" aria-selected="${S.tab === "learn"}">Lesson</button><button role="tab" data-tab="challenge" aria-selected="${S.tab === "challenge"}">Challenge</button></div><div class="lpane" id="lpane"></div></section>
  <section class="wpanel" id="work"></section></div>`;
    const pane = $("#lpane", body), work = $("#work", body);
    const paintWork = () => {
      paintSeg(R.right);
      if (S.tab === "learn") { mountHelper(work, S); return; }
      const q = R.q;
      work.innerHTML = `<div class="panel drill">
<p class="small muted" style="margin:0">${R.right} of ${D.need} correct</p>
<h3 style="margin:6px 0 12px">${esc(q.q)}</h3>
<form id="dform" autocomplete="off" class="grid2">${q.fields.map((f, i) => `<label class="field">${esc(f.label)}<input type="text" class="mono" data-f="${i}" placeholder="${esc(f.placeholder || "")}" ${R.result ? "disabled" : ""} value="${esc(R.result ? R.result.values[i] : "")}"></label>`).join("")}</form>
${R.result ? `<div class="callout ${R.result.ok ? "good" : "bad"}" style="margin-top:12px"><p style="margin:0">${R.result.ok ? "<strong>Correct.</strong>" : "<strong>Not quite.</strong> The answer is " + q.fields.map((f) => `<code>${esc(f.answer)}</code>`).join(" and ") + "."}</p></div>
<ol class="small worked">${q.steps.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>
${R.done ? "" : `<button class="btn primary" data-act="nextq">Next question</button>`}`
        : `<div class="row" style="margin-top:12px"><button class="btn primary" data-act="checkq">Check</button></div>
${hintsOn() ? `${R.shown ? `<ol class="small worked">${q.steps.slice(0, R.shown).map((x) => `<li>${esc(x)}</li>`).join("")}</ol>` : ""}${R.shown < q.steps.length ? `<button class="btn small" data-act="step">Show step ${R.shown + 1} of ${q.steps.length}</button>` : ""}` : ""}`}
<div id="doneBox"></div></div>
${hintsOn() ? `<div id="helper" style="margin-top:14px"></div>` : ""}`;
      const form = $("#dform", work);
      const check = () => {
        const values = $$("[data-f]", form).map((x) => x.value);
        const ok = q.fields.every((f, i) => HTC.subnetAnswerOk(f, values[i]));
        R.result = { ok, values };
        if (ok) R.right++;
        HTC.award(ok ? HTC.XP.answerRight : HTC.XP.answerWrong);
        if (R.right >= D.need) R.done = true;
        paintWork();
        if (R.done) finish($("#doneBox", work));
      };
      const c = $("[data-act=checkq]", work); if (c) c.addEventListener("click", check);
      form.addEventListener("submit", (e) => { e.preventDefault(); if (!R.result) check(); });
      $$("[data-f]", form).forEach((x) => x.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); if (!R.result) check(); } }));
      const n = $("[data-act=nextq]", work); if (n) n.addEventListener("click", () => { R.q = HTC.subnetQuestion(D.types); R.result = null; R.shown = 0; paintWork(); const f = $("[data-f]", work); if (f) f.focus(); });
      const st = $("[data-act=step]", work); if (st) st.addEventListener("click", () => { R.shown++; paintWork(); });
      if (R.done) finish($("#doneBox", work));
      const h = $("#helper", work); if (h) mountHelper(h, S);
      const f0 = $("[data-f]", work); if (f0 && !R.result) f0.focus({ preventScroll: true });
    };
    const paintPane = () => {
      $$("[data-tab]", body).forEach((t) => t.setAttribute("aria-selected", t.dataset.tab === S.tab));
      if (S.tab === "learn") {
        pane.innerHTML = `<article class="lesson-text">${item.learn}</article><button class="btn primary" data-act="go" style="margin-top:12px">Start the challenge</button><p class="small muted">Try addresses in the binary helper on the right while you read.</p>`;
        $("[data-act=go]", pane).addEventListener("click", () => { S.tab = "challenge"; paintPane(); paintWork(); });
      } else {
        pane.innerHTML = `<div class="brief"><strong>Challenge</strong><p style="margin:6px 0 0">Get ${D.need} questions right. Each one is new, so you can keep practicing.</p></div>
<p class="small muted">After each answer you'll see the worked solution.</p>${hintToggle()}<p class="small muted">With hints on, you can reveal the solution one step at a time and use the binary helper.</p>`;
        wireHintToggle(pane, () => { paintPane(); paintWork(); });
      }
    };
    $$("[data-tab]", body).forEach((t) => t.addEventListener("click", () => { S.tab = t.dataset.tab; paintPane(); paintWork(); }));
    paintPane(); paintWork();
  }

  // ---------- Linux terminal or CCNA network lab ----------
  function routerLab() {
    return {
      devices: [{ id: "R1", kind: "router", x: 380, y: 60 }, { id: "LAN", kind: "pc", x: 220, y: 210, console: false, label: "LAN PC" }, { id: "ISP", kind: "cloud", x: 560, y: 210, console: false, label: "Internet" }],
      links: [["R1", "GigabitEthernet0/0", "LAN", "eth0"], ["R1", "GigabitEthernet0/1", "ISP", "wan"]],
    };
  }

  function setupShell(ctx, pane, simName) {
    const { item, S, steps, finish, paintSeg } = ctx;
    const work = $("#work", ctx.body);
    const isLab = simName === "ios";
    if (!S.lab && !S.sim) {
      if (isLab) {
        S.lab = HTC.netlab.create(item.lab || routerLab());
        const main = S.lab.devices.find((d) => d.kind === "router" || d.kind === "switch");
        S.sim = main.state;
        if (item.setup) item.setup(S.sim, S.lab);
      } else {
        S.sim = (simName === "powershell" ? HTC.sim.ps : HTC.sim.linux).create(ctx.course && ctx.course.profile ? { profile: ctx.course.profile } : undefined);
        if (item.setup) item.setup(S.sim);
      }
      S.step = 0; S.hints = {}; S.answers = {}; S.clean = true; S.recorded = false;
    }
    const last = () => (isLab ? S.lab.last : S.sim.last);
    let api;
    const check = () => {
      const before = S.step;
      while (S.step < steps.length) {
        let ok = false;
        try { ok = steps[S.step].check(S.sim, last(), S.lab); } catch (e) { ok = false; }
        if (!ok) break;
        if (steps[S.step].after) { try { steps[S.step].after(S.sim, S.lab); } catch (e) { /* lesson hook failed: keep going */ } }
        S.step++;
      }
      if (S.step !== before) {
        paintSeg(S.step);
        if (S.step >= steps.length) S.tab = "challenge";
        if (S.tab === "challenge") ctx.showTab();
      }
    };
    if (isLab) {
      work.innerHTML = `<div id="lab"></div><p class="small muted" style="margin-top:8px">Click a device to open its console. <code>?</code> lists commands, <kbd>Tab</kbd> completes, short forms like <code>conf t</code> work.</p>`;
      api = HTC.netlab.mount($("#lab", work), S.lab, { onCommand: () => check() });
    } else {
      const L = simName === "powershell" ? HTC.sim.ps : HTC.sim.linux;
      const isPs = simName === "powershell";
      work.innerHTML = `<div id="term"></div><div id="nano"></div><p class="small muted" style="margin-top:8px"><kbd>Tab</kbd> completes names, <kbd>↑</kbd> repeats a command, <kbd>Ctrl</kbd>+<kbd>L</kbd> clears. <code>help</code> lists commands.</p>`;
      /** A small nano-style editor that opens over the terminal for nano / crontab -e. */
      const openNano = (ed) => {
        S.sim.edit = ed;
        const box = $("#nano", work);
        const label = ed.path === "crontab" ? "crontab -e (your schedule)" : ed.path;
        box.innerHTML = `<div class="nano${isPs ? " notepad" : ""}"><div class="nano-bar"><span>${isPs ? "Notepad" : "GNU nano 7.2"}</span><span class="mono">${esc(label)}</span><span></span></div>
<textarea id="nanoText" spellcheck="false" aria-label="Editing ${esc(label)}">${esc(ed.content)}</textarea>
<div class="nano-keys"><button class="btn small primary" data-nano="save">${isPs ? "Save and close (Ctrl+S)" : "Save and exit (Ctrl+O, Ctrl+X)"}</button><button class="btn small ghost" data-nano="cancel">Exit without saving</button><span class="small muted" id="nanoMsg" role="status"></span></div></div>`;
        $("#term", work).hidden = true;
        const ta = $("#nanoText", box);
        ta.focus();
        const close = (msg, isErr) => { box.innerHTML = ""; $("#term", work).hidden = false; if (msg) api.write(isErr ? "\x1b[31m" + msg + "\x1b[0m" : msg); S.sim.last = { cmd: "nano-save", out: msg || "" }; check(); api.focus(); };
        const save = () => { const r = L.saveEdit(S.sim, ed.path, ta.value); if (r.err) { $("#nanoMsg", box).textContent = r.err; return; } close(r.ok); };
        ta.addEventListener("keydown", (e) => {
          if (e.ctrlKey && (e.key === "o" || e.key === "s" || e.key === "x")) { e.preventDefault(); save(); }
          if (e.key === "Tab") { e.preventDefault(); ta.setRangeText("  ", ta.selectionStart, ta.selectionEnd, "end"); }
        });
        $("[data-nano=save]", box).addEventListener("click", save);
        $("[data-nano=cancel]", box).addEventListener("click", () => { S.sim.edit = null; close(""); });
      };
      ctx.openNano = openNano;
      api = HTC.term($("#term", work), {
        title: () => L.title(S.sim), prompt: () => L.prompt(S.sim), banner: typeof L.banner === "function" ? L.banner(S.sim) : L.banner, size: "tall",
        complete: (line) => L.complete(S.sim, line),
        onCommand: (line) => {
          const r = L.run(S.sim, line);
          if (r && r.edit) { setTimeout(() => openNano(r.edit), 0); return ""; }
          check();
          return r;
        },
      });
    }
    ctx.focus = () => api.focus();
    paintSeg(S.step);
    ctx.paintChallenge = () => {
      const finished = S.step >= steps.length;
      pane.innerHTML = `${item.kind === "project" ? `<details class="brief" style="margin-bottom:12px"><summary>Project brief</summary>${item.brief}</details>` : ""}
<p class="small muted" style="margin:0 0 8px">Step ${Math.min(S.step + 1, steps.length)} of ${steps.length}${finished ? " · all done" : ""}</p>
<ol class="task-list">${steps.map((st, i) => {
        if (i > S.step) return "";
        const cls = i < S.step ? "done" : i === S.step ? "current" : "";
        let extra = "";
        if (i === S.step) {
          const single = !/\s{3}|\(press|\.\.\.|\(and /.test(st.answer);
          extra = !hintsOn() ? "" : `<div class="row" style="margin-top:8px">${S.hints[i] ? "" : `<button class="btn small" data-hint="${i}">Get a hint</button>`}${S.answers[i] ? "" : `<button class="btn small ghost" data-ans="${i}">Show solution</button>`}</div>
${S.hints[i] ? `<p class="small" style="margin:8px 0 0">${esc(st.hint)}</p>` : ""}
${S.answers[i] ? `<div class="example" style="margin-bottom:0">${esc(st.answer)}</div>${single ? `<button class="btn small" data-type="${i}" style="margin-top:6px">Type it for me</button>` : ""}` : ""}`;
        }
        return `<li class="${cls}">${st.text}${i === S.step && st.why ? `<div class="why">${st.why}</div>` : ""}${i === S.step && st.file && hintsOn() ? `<button class="btn small" data-fill="${i}" style="margin-top:6px">Put this in the editor for me</button>` : ""}${extra}</li>`;
      }).join("")}</ol>
${!finished && S.step < steps.length - 1 ? `<p class="small muted">${steps.length - S.step - 1} more step${steps.length - S.step - 1 === 1 ? "" : "s"} after this one.</p>` : ""}
<div id="doneBox"></div>
${!finished && HTC.explain ? HTC.explain.recallHtml(steps.map((st) => st.answer), simName) : ""}
${S.round > 1 ? `<p class="small muted">Practice round ${S.round}. Try it from memory: a clean run counts toward mastery.</p>` : ""}
${hintToggle()}
<div class="row" style="margin-top:12px"><button class="btn small ghost" data-act="reset">Reset the lab</button></div>`;
      $$("[data-hint]", pane).forEach((b) => b.addEventListener("click", () => { S.hints[b.dataset.hint] = true; S.clean = false; ctx.paintChallenge(); }));
      $$("[data-ans]", pane).forEach((b) => b.addEventListener("click", () => { S.answers[b.dataset.ans] = true; S.clean = false; ctx.paintChallenge(); }));
      $$("[data-type]", pane).forEach((b) => b.addEventListener("click", () => { S.clean = false; api.type(steps[b.dataset.type].answer); }));
      $$("[data-fill]", pane).forEach((b) => b.addEventListener("click", () => { S.clean = false; const f = steps[b.dataset.fill].file; ctx.openNano({ path: f.path === "crontab" ? "crontab" : (simName === "powershell" ? HTC.sim.ps : HTC.sim.linux).norm(S.sim, f.path), content: f.content, root: !!f.root }); }));
      $("[data-act=reset]", pane).addEventListener("click", () => { S.sim = null; S.lab = null; setupShell(ctx, pane, simName); ctx.paintChallenge(); });
      if (HTC.explain) HTC.explain.wire(pane);
      wireHintToggle(pane, ctx.paintChallenge);
      if (finished) finish($("#doneBox", pane));
    };
  }

  // ---------- Python editor, Run, Check and tests ----------
  // A lesson is one task, or several `parts` done one at a time in the same main.py.
  const partsOf = (item) => item.parts || [{ task: item.task, tests: item.tests, hints: item.hints, answer: item.answer }];
  function setupPython(ctx, pane) {
    const { item, S, finish, paintSeg } = ctx;
    const parts = partsOf(item);
    if (S.code == null) { S.code = item.starter; S.part = 0; S.hintN = 0; S.answer = false; S.results = null; S.passed = false; S.clean = true; S.recorded = false; }
    const part = () => parts[Math.min(S.part, parts.length - 1)];
    const files = item.files || {};
    const work = $("#work", ctx.body);
    work.innerHTML = `
<div class="editor"><div class="editor-tab"><span class="ftabs"><button data-file="main.py" aria-pressed="true">main.py</button>${Object.keys(files).map((f) => `<button data-file="${esc(f)}" aria-pressed="false">${esc(f)}</button>`).join("")}</span><span class="small" style="float:right">Python 3</span></div><div class="gutter" id="gut" aria-hidden="true"></div><textarea id="code" spellcheck="false" autocapitalize="off" aria-label="Code editor for main.py">${esc(S.code)}</textarea></div>
<div class="row" style="margin:10px 0"><button class="btn" data-act="run">Run</button><button class="btn primary" data-act="check">Check</button><span class="small muted"><kbd>Ctrl</kbd>+<kbd>Enter</kbd> checks</span></div>
<div class="tests" id="tests"></div>
<div id="term"></div>`;
    const ta = $("#code", work), gut = $("#gut", work);
    let viewing = "main.py";
    const paintGutter = () => { gut.textContent = ta.value.split("\n").map((_, i) => i + 1).join("\n"); gut.scrollTop = ta.scrollTop; };
    paintGutter();
    // file tabs: main.py is yours; the others are the lesson's starting files (read-only)
    $$("[data-file]", work).forEach((b) => b.addEventListener("click", () => {
      viewing = b.dataset.file;
      $$("[data-file]", work).forEach((x) => x.setAttribute("aria-pressed", x === b));
      ta.value = viewing === "main.py" ? S.code : files[viewing];
      ta.readOnly = viewing !== "main.py";
      ta.classList.toggle("ro", ta.readOnly);
      paintGutter();
    }));
    ta.addEventListener("input", () => { if (viewing === "main.py") S.code = ta.value; paintGutter(); });
    ta.addEventListener("scroll", () => (gut.scrollTop = ta.scrollTop));
    ta.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); doCheck(); return; }
      if (ta.readOnly) return;
      if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); ta.setRangeText("    ", ta.selectionStart, ta.selectionEnd, "end"); S.code = ta.value; paintGutter(); }
      else if (e.key === "Enter") {
        const a = ta.selectionStart, ls = ta.value.lastIndexOf("\n", a - 1) + 1, cur = ta.value.slice(ls, a);
        let ind = (cur.match(/^\s*/) || [""])[0];
        if (/:\s*$/.test(cur)) ind += "    ";
        e.preventDefault(); ta.setRangeText("\n" + ind, a, ta.selectionEnd, "end"); S.code = ta.value; paintGutter();
      }
    });
    const showMain = () => { if (viewing !== "main.py") $("[data-file='main.py']", work).click(); };
    const paintTests = () => {
      const r = S.results;
      $("#tests", work).innerHTML = !r ? "" : r.error ? `<div class="test bad"><b>Error</b> ${esc(r.error)}</div>`
        : r.results.map((t) => `<div class="test ${t.ok ? "ok" : "bad"}"><b>${t.ok ? "✓" : "✗"} Test #${t.n}</b> ${t.ok ? "Passed" : esc(t.msg)}</div>`).join("");
      paintSeg(S.passed ? 99 : S.part);
    };
    let repl = false;
    const loadNote = async () => { if (!HTC.sim.python.ready()) term.write("\x1b[2mStarting Python (first time only, about 10 MB)…\x1b[0m"); await HTC.sim.python.load(); };
    async function runOnly() {
      await loadNote();
      const r = await HTC.sim.python.run(S.code, null, files);
      return (r.out ? r.out.replace(/\n$/, "") : "") + (r.error ? (r.out ? "\n" : "") + "\x1b[31mTraceback (most recent call last):\n  File \"main.py\"\n" + r.error + "\x1b[0m" : "");
    }
    async function doCheck() {
      showMain();
      term.write("\x1b[1;32mstudent@lab\x1b[0m:\x1b[1;34m~/python\x1b[0m$ python3 -m check main.py" + (parts.length > 1 ? "   # part " + (S.part + 1) + " of " + parts.length : ""));
      await loadNote();
      const r = await HTC.sim.python.runTests(S.code, part().tests, files);
      S.results = r;
      const passed = !r.error && r.results.length && r.results.every((t) => t.ok);
      if (r.out) term.write(r.out.replace(/\n$/, ""));
      term.write(r.error ? "\x1b[31m" + r.error + "\x1b[0m" : passed ? "\x1b[32m✓ " + (r.results.length === 1 ? "The test passed" : "All " + r.results.length + " tests passed") + "\x1b[0m" : "\x1b[33m" + r.results.filter((t) => t.ok).length + " of " + r.results.length + " tests passed\x1b[0m");
      if (passed && !S.passed) {
        if (S.part < parts.length - 1) { S.part++; S.hintN = 0; S.answer = false; term.write("\x1b[32mPart " + S.part + " done. On to part " + (S.part + 1) + ".\x1b[0m"); S.results = null; paintTests(); S.tab = "challenge"; ctx.showTab(); return; }
        else S.passed = true;
        S.tab = "challenge"; ctx.showTab();
      }
      paintTests();
    }
    const term = HTC.term($("#term", work), {
      title: () => (repl ? "python3" : "student@lab: ~/python"),
      prompt: () => (repl ? ">>> " : "\x1b[1;32mstudent@lab\x1b[0m:\x1b[1;34m~/python\x1b[0m$ "),
      size: "short",
      banner: "Run shows your output. Check runs the tests. Type \x1b[1mpython3\x1b[0m to try lines one at a time." + (Object.keys(files).length ? "\nFiles for this lesson: " + Object.keys(files).join(", ") : ""),
      complete: (line) => (repl ? [] : ["python3", "ls", "cat", "clear", "main.py"].concat(Object.keys(files)).filter((x) => x.startsWith(line.split(/\s+/).pop()))),
      ctrlC: () => (repl ? "KeyboardInterrupt" : ""),
      onCommand: async (line) => {
        const t = line.trim();
        if (repl) {
          if (t === "exit()" || t === "quit()") { repl = false; return ""; }
          if (!t) return "";
          const r = await HTC.sim.python.repl(line);
          return (r.out ? r.out.replace(/\n$/, "") : "") + (r.error ? (r.out ? "\n" : "") + "\x1b[31m" + r.error + "\x1b[0m" : "");
        }
        if (!t) return "";
        if (/^python3?\s+main\.py$/.test(t)) return runOnly();
        if (/^python3?$/.test(t)) { await loadNote(); repl = true; HTC.sim.python.resetRepl(); return "Python 3.12 (in your browser)\nType exit() to go back."; }
        if (t === "ls") { const l = HTC.sim.python.listFiles(); const names = l ? await l : []; return Array.from(new Set(["main.py"].concat(Object.keys(files), names))).join("  "); }
        const c = t.match(/^cat\s+(\S+)$/);
        if (c) {
          if (c[1] === "main.py") return S.code;
          const live = HTC.sim.python.ready() ? await HTC.sim.python.readFile(c[1]) : null;
          if (live != null) return live.replace(/\n$/, "");
          if (files[c[1]] != null) return files[c[1]].replace(/\n$/, "");
          return { err: "cat: " + c[1] + ": No such file or directory (files your code writes appear after you Run it)" };
        }
        if (t === "clear") return { clear: true };
        if (t === "help") return "python3 main.py   run your code\npython3           try Python one line at a time\nls, cat FILE, clear";
        return { err: t.split(" ")[0] + ": command not found (try: python3 main.py)" };
      },
    });
    $("[data-act=run]", work).addEventListener("click", () => { showMain(); term.run("python3 main.py"); });
    $("[data-act=check]", work).addEventListener("click", doCheck);
    ctx.focus = () => ta.focus();
    paintTests();
    ctx.paintChallenge = () => {
      const p = part();
      const hints = p.hints || [];
      const hs = hints.slice(0, S.hintN);
      const done = parts.slice(0, S.part);
      pane.innerHTML = `${item.kind === "project" ? `<details class="brief" ${S.part ? "" : "open"} style="margin-bottom:12px"><summary>Project brief</summary>${item.brief}</details>` : ""}
${parts.length > 1 ? `<p class="small muted" style="margin:0 0 8px">Part ${Math.min(S.part + 1, parts.length)} of ${parts.length}${S.passed ? " · all done" : ""}</p>
<ol class="task-list">${done.map((d) => `<li class="done">${d.task}</li>`).join("")}${S.passed ? "" : `<li class="current">${p.task}</li>`}</ol>
${!S.passed && S.part < parts.length - 1 ? `<p class="small muted">${parts.length - S.part - 1} more part${parts.length - S.part - 1 === 1 ? "" : "s"} after this one. Keep your code: each part builds on the last.</p>` : ""}`
        : item.kind === "project" ? "" : `<div class="brief"><strong>Challenge</strong><p style="margin:6px 0 0">${p.task}</p></div>`}
${parts.length === 1 && item.kind === "project" ? `<div class="brief"><p style="margin:0">${p.task || ""}</p></div>` : ""}
<p class="small muted">Write your code in <code>main.py</code>, press <strong>Run</strong> to see the output, then <strong>Check</strong> to run the tests.</p>
${hintsOn() ? hs.map((h) => `<div class="callout" style="margin:8px 0"><p style="margin:0">${esc(h)}</p></div>`).join("") : ""}
${hintToggle()}
<div class="row">${hintsOn() && S.hintN < hints.length ? `<button class="btn small" data-act="hint">Next hint (${S.hintN + 1} of ${hints.length})</button>` : ""}${!hintsOn() || S.answer ? "" : `<button class="btn small ghost" data-act="answer">Show a solution</button>`}<button class="btn small ghost" data-act="reset">Start over</button></div>
${hintsOn() && S.answer ? `<div class="example">${esc(p.answer)}</div><button class="btn small" data-act="use">Put it in the editor</button>` : ""}
<div id="doneBox"></div>`;
      const h = $("[data-act=hint]", pane); if (h) h.addEventListener("click", () => { S.hintN++; S.clean = false; ctx.paintChallenge(); });
      const a = $("[data-act=answer]", pane); if (a) a.addEventListener("click", () => { S.answer = true; S.clean = false; ctx.paintChallenge(); });
      const u = $("[data-act=use]", pane); if (u) u.addEventListener("click", () => { showMain(); ta.value = S.code = p.answer; paintGutter(); });
      $("[data-act=reset]", pane).addEventListener("click", () => { showMain(); ta.value = S.code = item.starter; S.part = 0; S.passed = false; S.results = null; paintGutter(); paintTests(); ctx.paintChallenge(); });
      wireHintToggle(pane, ctx.paintChallenge);
      if (S.passed) finish($("#doneBox", pane));
    };
  }

  HTC.tracks = ["linux", "python", "ccna", "git", "macos", "windows", "docker", "kubernetes"];
  const GROUPS = [
    ["Operating systems and the command line", ["linux", "windows", "macos"]],
    ["Networking", ["ccna"]],
    ["Automation and DevOps", ["python", "git", "docker", "kubernetes"]],
  ];
  /** #learn: every course on one page, with progress and where to pick up. */
  HTC.views.learn = (main) => {
    const card = (t) => {
      const c = HTC.data.courses[t], info = HTC.data.trackInfo[t];
      if (!c) return "";
      const items = allItems(c);
      const doneN = items.filter((x) => isDone(t, x.id)).length;
      const next = items.find((x) => !isDone(t, x.id));
      const caps = items.filter((x) => x.capstone).length;
      return `<article class="course-card">
  <div class="row spread"><h3 style="margin:0"><a href="#${t}">${esc(c.title)}</a></h3><span class="small muted">${c.units.length} units · ${items.length} items${caps ? " · capstone" : ""}</span></div>
  <p class="small" style="margin:8px 0">${esc(info.blurb)}</p>
  <div class="meter good"><i style="width:${Math.round((doneN / items.length) * 100)}%"></i></div>
  <div class="row spread" style="margin-top:10px"><span class="small muted">${doneN} of ${items.length} done${next ? " · next: " + esc(next.title.replace(/^(Project|Capstone): /, "")) : " · complete"}</span>
  <span class="row">${!next ? `<button class="btn small" data-ccert="${t}">Certificate</button>` : ""}<button class="btn small ${doneN ? "" : "primary"}" data-go="${t}" ${next ? `data-id="${next.id}"` : ""}>${!next ? "Review" : doneN ? "Continue" : "Start"}</button></span></div>
</article>`;
    };
    const L = HTC.learnStats && HTC.learnStats();
    main.innerHTML = `
<div class="pagehead"><div><h1>Courses</h1><p class="lead">Hands-on practice for every skill on the path, each in its own simulated environment. Lessons are short and one step at a time; every unit ends with a recap and a project, and every course ends with a big capstone.</p></div><div>${statBar()}</div></div>
<div class="callout" style="margin-bottom:18px"><p style="margin:0"><strong>Help when you want it.</strong> Every challenge has step-by-step hints (off until you turn them on) and a button that can type the command or fill the editor for you.</p></div>
${L ? learnPath(L) : ""}
${HTC.stageOfCourse ? HTC.data.stages.map((s) => {
      const mine = HTC.tracks.filter((t) => HTC.stageOfCourse(t) === s.id);
      const also = (HTC.data.stageCourses[s.id] || []).filter(([t]) => !mine.includes(t));
      return `<section class="stage-courses"><h2>${esc(s.title)}</h2><p class="small muted" style="margin-top:-6px">${esc(s.jobs)}</p>
${mine.length ? `<div class="course-grid">${mine.map(card).join("")}</div>` : ""}
${also.length ? `<p class="small" style="margin:8px 0 0"><strong>Also used at this stage:</strong> ${also.map(([t, why]) => `<a href="#${t}">${esc(why)}</a>`).join(" · ")}</p>` : ""}</section>`;
    }).join("") : GROUPS.map(([g, ts]) => `<h2>${esc(g)}</h2><div class="course-grid">${ts.map(card).join("")}</div>`).join("")}`;
    $$("[data-ccert]", main).forEach((b) => b.addEventListener("click", () => HTC.learnCertificate("course", b.dataset.ccert)));
    $$("[data-rcert]", main).forEach((b) => b.addEventListener("click", () => HTC.learnCertificate("rank", b.dataset.rcert)));
    $$("[data-go]", main).forEach((b) => b.addEventListener("click", () => { const t = b.dataset.go; if (b.dataset.id) open(t, b.dataset.id); else SESS[t] = { view: "map" }; location.hash = "#" + t; }));
  };
  /** The learning path: rank, next reward, the rank ladder and progress by course. */
  function learnPath(L) {
    const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
    const reward = (tier) => (tier ? "Badge + " + tier + " certificate" : "Starting rank");
    return `<section class="panel learn-path">
  <div class="lp-head">
    <div><p class="small muted" style="margin:0">Your learning rank</p><h2 style="margin:2px 0">${esc(L.rank.name)}</h2>
      <p class="small" style="margin:0">${L.done} of ${L.total} lessons and projects · ${L.mastered} exercises mastered · ${L.units} units complete</p></div>
    <div class="lp-next">${L.next ? `<p class="small" style="margin:0 0 6px"><strong>${L.next.min - L.done}</strong> more to <strong>${esc(L.next.name)}</strong> (${esc(reward(L.next.tier))})</p><div class="meter good"><i style="width:${pct(L.done - L.rank.min, L.next.min - L.rank.min)}%"></i></div>` : `<p class="small" style="margin:0">Top rank reached.</p>`}</div>
  </div>
  <ol class="lp-ladder">${L.ranks.map(([min, name, tier], i) => `<li class="${i < L.rank.i ? "got" : i === L.rank.i ? "now" : ""}"><strong>${esc(name)}</strong><span class="small muted">${min} done</span><span class="small">${esc(reward(tier))}</span>${tier && i <= L.rank.i ? `<button class="btn small" data-rcert="${esc(name)}">Certificate</button>` : ""}</li>`).join("")}</ol>
  <details class="lp-chart"><summary>Progress by course</summary>
    <div class="lp-bars" role="list">${L.courses.filter((c) => c.n).map((c) => `<div class="lp-bar" role="listitem"><a href="#${c.t}">${esc(c.title)}</a>
      <div class="lp-track" title="${c.d} of ${c.n} finished, ${c.m} of ${c.p} mastered"><i class="d" style="width:${pct(c.d, c.n)}%"></i><i class="m" style="width:${Math.round((pct(c.m, c.p) * pct(c.d, c.n)) / 100)}%"></i></div>
      <span class="small muted">${c.d}/${c.n}</span></div>`).join("")}</div>
    <p class="small muted" style="margin:8px 0 0"><span class="key d"></span> finished <span class="key m"></span> mastered (done again cleanly without hints)</p>
  </details>
</section>`;
  }
  HTC.tracks.forEach((t) => (HTC.views[t] = (main) => render(main, t)));
  HTC.courseOpen = (track, id, phase) => open(track, id, phase);
})(window.HTC);
