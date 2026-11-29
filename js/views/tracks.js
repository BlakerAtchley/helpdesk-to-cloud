// Practice tracks: Linux terminal, Python and Cisco IOS lessons, open at every stage.
(function (HTC) {
  "use strict";
  const { esc, $, $$ } = HTC;
  const S = (HTC.trackSession = HTC.trackSession || { lesson: null });

  const done = (track, id) => !!(HTC.state.tracks[track] || {})[id];

  function renderList(main) {
    main.innerHTML = `
<h1>Practice tracks</h1>
<p class="muted">Short, hands-on lessons you can do any time. Each one is checked live as you type, with hints when you're stuck.</p>
<div class="tracks">${Object.entries(HTC.data.lessons).map(([k, ls]) => {
      const info = HTC.data.trackInfo[k];
      const n = ls.filter((l) => done(k, l.id)).length;
      return `<section class="track"><h2 style="margin:0">${esc(info.title)}</h2><p class="small" style="margin:0">${esc(info.blurb)}</p>
<p class="small muted" style="margin:0">Supports: ${esc(info.cert)}</p>
<div class="meter good"><i style="width:${Math.round((n / ls.length) * 100)}%"></i></div><p class="small muted" style="margin:0">${n} of ${ls.length} lessons done</p>
<ul class="lessons">${ls.map((l) => `<li><button data-l="${k}:${l.id}"><span>${esc(l.title)}</span><span class="small ${done(k, l.id) ? "status-ok" : "muted"}">${done(k, l.id) ? "Done" : l.minutes + " min"}</span></button></li>`).join("")}</ul></section>`;
    }).join("")}</div>
<p class="small muted" style="margin-top:20px">More lessons arrive with each draft. Next up: Linux permissions, Python files and CSVs, and CCNA VLANs and subnetting.</p>`;
    $$("[data-l]", main).forEach((b) => b.addEventListener("click", () => {
      const [track, id] = b.dataset.l.split(":");
      open(track, id);
      render(main);
      main.focus();
    }));
  }

  function open(track, id) {
    const lesson = HTC.data.lessons[track].find((l) => l.id === id);
    S.lesson = { track, lesson, step: 0, out: [], hints: {}, answers: {}, code: lesson.starter || "", pyOut: "", pyMsg: "" };
    if (track === "linux") S.lesson.sim = HTC.sim.linux.create();
    if (track === "ccna") S.lesson.sim = HTC.sim.ios.create();
  }

  function complete(L) {
    HTC.state.tracks[L.track][L.lesson.id] = { date: new Date().toISOString() };
    HTC.save();
  }

  // ---------- terminal lessons (Linux, CCNA) ----------
  function renderTerminalLesson(main) {
    const L = S.lesson, les = L.lesson, sim = L.sim;
    const simApi = L.track === "linux" ? HTC.sim.linux : HTC.sim.ios;
    const finished = L.step >= les.steps.length;
    main.innerHTML = `
<div class="row" style="justify-content:space-between"><button class="btn small" data-act="back">All tracks</button><span class="small muted">${esc(HTC.data.trackInfo[L.track].title)} · ${esc(les.obj)}</span></div>
<div class="lesson" style="margin-top:14px">
  <section>
    <h1 style="font-size:30px">${esc(les.title)}</h1>
    ${les.intro}
    <ol class="steps">${les.steps.map((s, i) => `<li class="${i < L.step ? "done" : i === L.step ? "current" : ""}">${s.text}
      ${i === L.step ? `<div class="row" style="margin-top:8px">${L.hints[i] ? "" : `<button class="btn small" data-hint="${i}">Hint</button>`}${L.answers[i] ? "" : `<button class="btn small" data-ans="${i}">Show answer</button>`}</div>
      ${L.hints[i] ? `<div class="hint">${esc(s.hint)}</div>` : ""}${L.answers[i] ? `<div class="hint"><code>${esc(s.answer)}</code></div>` : ""}` : ""}</li>`).join("")}</ol>
    ${finished ? `<div class="result pass"><h2 style="margin-top:0">Lesson complete</h2><p>Nice work. Keep the terminal open to experiment, or move on.</p><div class="row"><button class="btn primary" data-act="next">Next lesson</button><button class="btn" data-act="back">All tracks</button></div></div>` : ""}
    <div id="ai"></div>
  </section>
  <section>
    <div class="term" id="term" aria-label="Terminal"><div class="out" id="tout"></div>
      <form id="tform" autocomplete="off"><span id="prompt">${esc(simApi.prompt(sim))}</span><input id="tin" aria-label="Command" spellcheck="false" autocapitalize="off"></form></div>
    <p class="small muted">${L.track === "linux" ? "Type <code>help</code> for the command list. Use ↑ for previous commands." : "Type <code>?</code> for the commands this mode allows. Abbreviations like <code>conf t</code> work. Use ↑ for previous commands."}</p>
  </section>
</div>`;
    const out = $("#tout", main);
    const paint = () => { out.innerHTML = L.out.map((l) => `<div class="${l.c || ""}">${esc(l.t)}</div>`).join(""); $("#term", main).scrollTop = 1e9; };
    paint();
    const inp = $("#tin", main);
    let hIdx = null;
    $("#tform", main).addEventListener("submit", (e) => {
      e.preventDefault();
      const cmd = inp.value;
      inp.value = "";
      hIdx = null;
      L.out.push({ t: simApi.prompt(sim) + " " + cmd, c: "dim" });
      const r = simApi.run(sim, cmd);
      if (r && r.clear) L.out = [];
      else if (r && r.err) L.out.push({ t: r.err, c: "err" });
      else if (r) L.out.push({ t: r });
      // check the current step (and any later ones the learner already satisfied)
      let advanced = false;
      while (L.step < les.steps.length && les.steps[L.step].check(sim, { cmd })) { L.step++; advanced = true; }
      if (advanced && L.step >= les.steps.length) { complete(L); L.out.push({ t: "✓ All steps complete.", c: "ok" }); }
      if (advanced) { renderTerminalLesson(main); $("#tin", main).focus(); return; }
      $("#prompt", main).textContent = simApi.prompt(sim);
      paint();
    });
    inp.addEventListener("keydown", (e) => {
      const hist = sim.history;
      if (e.key === "ArrowUp" && hist.length) { e.preventDefault(); hIdx = hIdx == null ? hist.length - 1 : Math.max(0, hIdx - 1); inp.value = hist[hIdx]; }
      if (e.key === "ArrowDown" && hIdx != null) { e.preventDefault(); hIdx = Math.min(hist.length, hIdx + 1); inp.value = hist[hIdx] || ""; if (hIdx === hist.length) hIdx = null; }
    });
    $("#term", main).addEventListener("click", () => inp.focus());
    wireCommon(main, L);
    HTC.aiBox($("#ai", main), () => {
      const s = les.steps[Math.min(L.step, les.steps.length - 1)];
      return "Lesson: " + les.title + " (" + HTC.data.trackInfo[L.track].title + " simulator)\nCurrent step: " + s.text.replace(/<[^>]+>/g, "") +
        "\nLast commands the trainee typed: " + sim.history.slice(-6).join(" | ") + "\nPrompt now: " + simApi.prompt(sim);
    });
  }

  // ---------- Python lessons ----------
  function renderPythonLesson(main) {
    const L = S.lesson, les = L.lesson;
    const ok = done("python", les.id) && L.passed;
    main.innerHTML = `
<div class="row" style="justify-content:space-between"><button class="btn small" data-act="back">All tracks</button><span class="small muted">Python · ${esc(les.obj)}</span></div>
<div class="lesson" style="margin-top:14px">
  <section>
    <h1 style="font-size:30px">${esc(les.title)}</h1>
    ${les.intro}
    <h3>Your task</h3><p>${les.task}</p>
    <div class="row">${les.hints.map((h, i) => L.hints[i] ? "" : `<button class="btn small" data-hint="${i}">Hint ${i + 1}</button>`).join("")}${L.answers[0] ? "" : `<button class="btn small" data-ans="0">Show answer</button>`}</div>
    ${les.hints.map((h, i) => (L.hints[i] ? `<div class="hint">${esc(h)}</div>` : "")).join("")}
    ${L.answers[0] ? `<pre class="code" style="min-height:0">${esc(les.answer)}</pre>` : ""}
    ${ok ? `<div class="result pass" style="margin-top:16px"><h2 style="margin-top:0">All checks passed</h2><div class="row"><button class="btn primary" data-act="next">Next lesson</button><button class="btn" data-act="back">All tracks</button></div></div>` : ""}
    <div id="ai"></div>
  </section>
  <section>
    <label class="field">Code<textarea class="code" id="code" spellcheck="false">${esc(L.code)}</textarea></label>
    <div class="row" style="margin:10px 0"><button class="btn primary" data-act="run">Run and check</button><span class="small muted" id="pyState">${esc(L.pyMsg || "")}</span></div>
    <div class="term" style="min-height:140px" aria-live="polite"><div class="out">${esc(L.pyOut || "Output appears here.")}</div></div>
  </section>
</div>`;
    const code = $("#code", main);
    code.addEventListener("input", () => (L.code = code.value));
    code.addEventListener("keydown", (e) => {
      if (e.key === "Tab") { e.preventDefault(); const p = code.selectionStart; code.value = code.value.slice(0, p) + "    " + code.value.slice(code.selectionEnd); code.selectionStart = code.selectionEnd = p + 4; L.code = code.value; }
    });
    $("[data-act=run]", main).addEventListener("click", async (e) => {
      e.currentTarget.disabled = true;
      $("#pyState", main).textContent = "Starting Python (the first run downloads it)…";
      try {
        const r = await HTC.sim.python.run(L.code, les.tests);
        L.pyOut = (r.out || "") + (r.error ? (r.out ? "\n" : "") + r.error : "");
        if (r.passed) { L.passed = true; L.pyMsg = "✓ All checks passed"; complete(L); }
        else { L.passed = false; L.pyMsg = r.error ? "Your code raised an error." : "✗ " + (r.fail || "A check failed."); }
      } catch (err) {
        L.pyMsg = err.message || "Python couldn't start here.";
      }
      renderPythonLesson(main);
    });
    wireCommon(main, L);
    HTC.aiBox($("#ai", main), () => "Python lesson: " + les.title + "\nTask: " + les.task.replace(/<[^>]+>/g, "") + "\nTrainee's code:\n" + L.code + "\nLast output or error: " + (L.pyOut || "none") + "\nCheck result: " + (L.pyMsg || "not run yet"));
  }

  function wireCommon(main, L) {
    $$("[data-act=back]", main).forEach((b) => b.addEventListener("click", () => { S.lesson = null; render(main); }));
    $$("[data-hint]", main).forEach((b) => b.addEventListener("click", () => { L.hints[b.dataset.hint] = true; render(main); }));
    $$("[data-ans]", main).forEach((b) => b.addEventListener("click", () => { L.answers[b.dataset.ans] = true; render(main); }));
    const n = $("[data-act=next]", main);
    if (n) n.addEventListener("click", () => {
      const ls = HTC.data.lessons[L.track];
      const i = ls.findIndex((x) => x.id === L.lesson.id);
      if (i + 1 < ls.length) open(L.track, ls[i + 1].id);
      else S.lesson = null;
      render(main);
    });
  }

  function render(main) {
    if (!S.lesson) return renderList(main);
    if (S.lesson.track === "python") return renderPythonLesson(main);
    return renderTerminalLesson(main);
  }

  HTC.views.tracks = render;
})(window.HTC);
