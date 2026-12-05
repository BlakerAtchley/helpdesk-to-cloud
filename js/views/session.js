// #session: a timed study session of EXTRA practice, on top of the courses (it never replaces them).
// Pick 30 minutes to 8 hours; the session is cut into 25-minute focus blocks with 5-minute breaks
// (a longer break every 2 hours). Blocks rotate through: practice rounds on lessons that aren't
// mastered yet, knowledge-check questions, help desk tickets, and free outside videos/labs for
// the learner's stage. Finishing blocks adds study minutes to the activity log.
(function (HTC) {
  "use strict";
  const { esc, $, $$ } = HTC;
  const LENGTHS = [30, 60, 90, 120, 180, 240, 300, 360, 420, 480];
  const label = (m) => (m < 60 ? m + " min" : m % 60 ? Math.floor(m / 60) + " h " + (m % 60) + " min" : m / 60 + (m === 60 ? " hour" : " hours"));
  let S = null; // the running session
  let tick = null;

  function practiceQueue() {
    const out = [];
    (HTC.tracks || []).forEach((t) => {
      const c = HTC.data.courses[t];
      if (!c) return;
      c.units.forEach((u) => u.items.forEach((it) => { if ((HTC.state.tracks[t] || {})[it.id] && HTC.learnMastery && !HTC.learnMastery.isMastered(t, it)) out.push({ t, it, course: c.title }); }));
    });
    return out;
  }
  function nextLesson() {
    const p = HTC.state.placement;
    const order = (p && HTC.stagePlanCourses ? HTC.stagePlanCourses(p.stage) : []).concat(HTC.tracks || []);
    for (const t of order) {
      const c = HTC.data.courses[t];
      if (!c) continue;
      const it = c.units.flatMap((u) => u.items).find((x) => !(HTC.state.tracks[t] || {})[x.id]);
      if (it) return { t, it, course: c.title };
    }
    return null;
  }

  function buildPlan(minutes) {
    const blocks = [];
    const practice = practiceQueue();
    const stageId = HTC.data.stages[HTC.placementStage ? HTC.placementStage() : 0].id;
    const resources = (HTC.data.resources || []).filter((r) => r.stages.includes(stageId));
    let t = 0, k = 0, focus = 0;
    while (t < minutes) {
      const len = Math.min(25, minutes - t);
      if (len < 10) break;
      const kind = (HTC.LEARN_ONLY ? ["practice", "practice", "resource"] : ["practice", "quiz", "tickets", "resource"])[k % (HTC.LEARN_ONLY ? 3 : 4)];
      let b;
      if (kind === "practice" && practice.length) { const p = practice.shift(); b = { kind, title: "Practice from memory: " + p.it.title, detail: p.course + ". Aim for a clean run: no hints or solutions.", go: () => { HTC.courseOpen(p.t, p.it.id, "practice"); location.hash = "#" + p.t; } }; }
      else if (kind === "practice") { const n = nextLesson(); b = n ? { kind, title: "New lesson: " + n.it.title, detail: n.course + ". Then do it once more from memory.", go: () => { HTC.courseOpen(n.t, n.it.id); location.hash = "#" + n.t; } } : { kind: "quiz", title: "Knowledge check", detail: "15 questions from the bank for your stage." }; }
      else if (kind === "quiz") b = { kind, title: (HTC.state.helpdesk.quizMissed || []).length ? "Drill your missed questions" : "Knowledge check", detail: "Help Desk → Knowledge check. Missed questions come back until you get them right.", go: () => { location.hash = "#helpdesk"; setTimeout(() => { if (HTC.hdSession) { HTC.hdSession.tool = "quiz"; HTC.views.helpdesk($("#main")); } }, 50); } };
      else if (kind === "tickets") b = { kind, title: "Work help desk tickets", detail: "Close two or three tickets without hints. Verify identity first, document everything.", go: () => { location.hash = "#helpdesk"; } };
      else { const r = resources.length ? resources[Math.floor(focus / 4) % resources.length] : null; b = r ? { kind, title: "Free resource: " + r.name, detail: r.what + " (outside site, free).", href: r.url } : { kind: "practice", title: "Free practice", detail: "Any course, any lesson you like." }; }
      b.minutes = len;
      blocks.push(b);
      t += len; k++; focus++;
      if (t >= minutes) break;
      const brk = focus % 4 === 0 ? 15 : 5;
      blocks.push({ kind: "break", title: brk === 15 ? "Longer break" : "Short break", detail: brk === 15 ? "Stand up, water, eyes off the screen." : "Look away from the screen for a minute.", minutes: Math.min(brk, minutes - t) });
      t += brk;
    }
    return blocks.filter((b) => b.minutes > 0);
  }

  HTC.views.session = (main) => {
    clearInterval(tick);
    const want = S ? S.minutes : (HTC.studyMinutes ? HTC.studyMinutes() : 60);
    if (!S || S.done) {
      main.innerHTML = `<h1>Study session</h1>
<p class="lead muted">Extra practice on top of your courses, not a replacement for them. Pick a length; the session is split into 25-minute focus blocks with short breaks, rotating through practice rounds${HTC.LEARN_ONLY ? "" : ", knowledge-check questions, help desk tickets"} and free outside resources for your stage.</p>
<div class="panel"><label class="field">Session length<select id="sLen">${LENGTHS.map((m) => `<option value="${m}" ${m === want ? "selected" : ""}>${label(m)}</option>`).join("")}</select></label>
<div id="sPreview" style="margin-top:12px"></div>
<div class="row" style="margin-top:12px"><button class="btn primary" data-act="begin">Start the session</button><a class="btn ghost" href="#placement">Change my daily time</a></div></div>
${S && S.done ? `<div class="callout good" style="margin-top:14px"><p style="margin:0"><strong>Last session:</strong> ${S.focusDone} focus minutes done. Nice work.</p></div>` : ""}`;
      const paint = () => { const plan = buildPlan(Number($("#sLen", main).value)); $("#sPreview", main).innerHTML = `<ol class="small session-plan">${plan.map((b) => `<li class="k-${b.kind}"><strong>${b.minutes} min</strong> · ${esc(b.title)}</li>`).join("")}</ol>`; };
      $("#sLen", main).addEventListener("change", paint);
      paint();
      $("[data-act=begin]", main).addEventListener("click", () => { const m = Number($("#sLen", main).value); S = { minutes: m, plan: buildPlan(m), i: 0, left: 0, focusDone: 0, running: true }; S.left = S.plan[0].minutes * 60; HTC.views.session(main); });
      return;
    }
    const b = S.plan[S.i];
    const mm = (sec) => Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
    main.innerHTML = `<h1>Study session · ${label(S.minutes)}</h1>
<div class="session-now panel ${b.kind === "break" ? "is-break" : ""}"><p class="small muted" style="margin:0">Block ${S.i + 1} of ${S.plan.length}</p>
<h2 style="margin:6px 0">${esc(b.title)}</h2><p>${esc(b.detail)}</p>
<div class="timer" id="sClock" aria-live="off">${mm(S.left)}</div>
<div class="row">${b.go ? `<button class="btn primary" data-act="go">Open it</button>` : b.href ? `<a class="btn primary" href="${esc(b.href)}" target="_blank" rel="noopener noreferrer">Open (new tab)</a>` : ""}<button class="btn" data-act="pause">${S.running ? "Pause" : "Resume"}</button><button class="btn" data-act="next">${S.i + 1 < S.plan.length ? "Done, next block" : "Finish the session"}</button><button class="btn ghost" data-act="stop">End session</button></div></div>
<ol class="small session-plan">${S.plan.map((x, i) => `<li class="k-${x.kind} ${i < S.i ? "done" : i === S.i ? "now" : ""}"><strong>${x.minutes} min</strong> · ${esc(x.title)}</li>`).join("")}</ol>`;
    const advance = () => {
      if (b.kind !== "break") { const used = b.minutes - Math.floor(S.left / 60); S.focusDone += Math.max(0, used); HTC.award(Math.max(0, used) * HTC.XP.studyMinute); const key = new Date().toISOString().slice(0, 10); HTC.state.studyMinutes = HTC.state.studyMinutes || {}; HTC.state.studyMinutes[key] = (HTC.state.studyMinutes[key] || 0) + Math.max(0, used); HTC.save(); }
      S.i++;
      if (S.i >= S.plan.length) { S.done = true; S.running = false; HTC.toast && HTC.toast("Session complete: " + S.focusDone + " focus minutes"); }
      else S.left = S.plan[S.i].minutes * 60;
      HTC.views.session(main);
    };
    $("[data-act=next]", main).addEventListener("click", advance);
    $("[data-act=pause]", main).addEventListener("click", () => { S.running = !S.running; HTC.views.session(main); });
    $("[data-act=stop]", main).addEventListener("click", () => { S.done = true; HTC.views.session(main); });
    const g = $("[data-act=go]", main); if (g) g.addEventListener("click", () => b.go());
    tick = setInterval(() => {
      if (!S || !S.running || S.done) return;
      S.left = Math.max(0, S.left - 1);
      const el = document.getElementById("sClock");
      if (el) el.textContent = mm(S.left);
      if (S.left === 0) { clearInterval(tick); HTC.toast && HTC.toast(b.kind === "break" ? "Break's over: next block" : "Time's up for this block"); if (location.hash === "#session") advance(); }
    }, 1000);
  };
  // Keep the clock running in the background while a block's page is open; show it in the title.
  setInterval(() => { if (S && S.running && !S.done && location.hash !== "#session") { S.left = Math.max(0, S.left - 1); } }, 1000);
})(window.HTC);
