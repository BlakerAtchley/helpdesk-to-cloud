// Course screens for Linux, Python and Cisco CCNA (routes #linux, #python, #ccna).
// Every lesson has two parts, one right after the other:
//   1. Learn: a short explanation with examples.
//   2. Practice: do it yourself in a realistic terminal (or code editor); each step is checked live.
// After a few lessons, a Project gives a work scenario that uses everything so far.
(function (HTC) {
  "use strict";
  const { esc, $, $$ } = HTC;
  const SESS = (HTC.learnSession = HTC.learnSession || {});

  const allItems = (c) => c.units.flatMap((u) => u.items.map((it) => Object.assign({ unit: u.title }, it)));
  const isDone = (track, id) => !!(HTC.state.tracks[track] || {})[id];
  const stripTags = (h) => String(h).replace(/<[^>]+>/g, "");

  function sessionFor(track) {
    const c = HTC.data.courses[track];
    if (!SESS[track]) {
      const items = allItems(c);
      const first = items.find((i) => !isDone(track, i.id)) || items[0];
      SESS[track] = { id: first.id, phase: "learn" };
    }
    return SESS[track];
  }

  function open(track, id, phase) {
    SESS[track] = { id, phase: phase || "learn" };
  }

  function markDone(track, id) {
    HTC.state.tracks[track] = HTC.state.tracks[track] || {};
    if (!HTC.state.tracks[track][id]) {
      HTC.state.tracks[track][id] = { date: new Date().toISOString() };
      HTC.save();
    }
  }

  function render(main, track) {
    const c = HTC.data.courses[track];
    const info = HTC.data.trackInfo[track];
    const items = allItems(c);
    const S = sessionFor(track);
    const item = items.find((i) => i.id === S.id) || items[0];
    const idx = items.indexOf(item);
    const doneN = items.filter((i) => isDone(track, i.id)).length;
    const isProj = item.kind === "project";

    main.innerHTML = `
<div class="pagehead"><div><h1>${esc(c.title)}</h1><p class="lead">${esc(info.blurb)}</p><p class="small muted" style="margin:0">Supports: ${esc(info.cert)}</p></div>
<div style="min-width:220px"><p class="small muted" style="margin:0 0 6px" id="doneN">${doneN} of ${items.length} done</p><div class="meter good"><i id="doneBar" style="width:${Math.round((doneN / items.length) * 100)}%"></i></div></div></div>
<div class="course ${S.phase === "practice" ? "wide" : ""}">
  <nav class="outline" aria-label="${esc(c.title)} lessons" ${S.phase === "practice" && !S.showOutline ? "hidden" : ""}>
    ${c.units.map((u) => `<p class="unit-name">${esc(u.title)}</p>${u.items.map((it) => {
      const d = isDone(track, it.id);
      return `<button data-item="${it.id}" aria-current="${it.id === item.id}"><span class="st ${d ? "done" : ""}">${d ? "✓" : ""}</span><span>${esc(it.title.replace(/^Project: /, ""))}</span>${it.kind === "project" ? `<span class="proj">Project</span>` : `<span class="small muted">${it.minutes}m</span>`}</button>`;
    }).join("")}`).join("")}
  </nav>
  <section id="lessonArea">
    ${S.phase === "practice" ? `<button class="btn small ghost" data-act="outline" style="margin-bottom:10px">${S.showOutline ? "Hide" : "Show"} all lessons</button>` : ""}
    <p class="crumb">${esc(item.unit)} · ${isProj ? "Project" : "Lesson " + (items.filter((x) => x.kind !== "project").indexOf(item) + 1)} · ${esc(item.obj)}</p>
    <h2 style="margin:0 0 12px;font-size:28px">${esc(item.title)}</h2>
    <div class="phase">${isProj
      ? `<span class="${S.phase === "learn" ? "on" : "done"}">1 · Brief</span><span class="${S.phase === "practice" ? "on" : ""}">2 · Build it</span>`
      : `<span class="${S.phase === "learn" ? "on" : "done"}">1 · Learn</span><span class="${S.phase === "practice" ? "on" : ""}">2 · Practice</span>`}</div>
    <div id="phaseBody"></div>
  </section>
</div>`;

    $$("[data-item]", main).forEach((b) => b.addEventListener("click", () => {
      open(track, b.dataset.item);
      render(main, track);
      $("#lessonArea", main).scrollIntoView({ block: "start" });
    }));

    const ob = $("[data-act=outline]", main);
    if (ob) ob.addEventListener("click", () => { S.showOutline = !S.showOutline; $(".outline", main).hidden = !S.showOutline; $(".course", main).classList.toggle("wide", !S.showOutline); ob.textContent = (S.showOutline ? "Hide" : "Show") + " all lessons"; });
    if (S.phase === "practice" && S.showOutline) $(".course", main).classList.remove("wide");
    const body = $("#phaseBody", main);
    const next = items[idx + 1];
    if (S.phase === "learn") {
      body.innerHTML = `<article class="card-learn">${isProj ? `<div class="brief">${item.brief}</div>` : item.learn}</article>
<div class="row"><button class="btn primary" data-act="practice">${isProj ? "Start the project" : "Start practice"}</button>${isDone(track, item.id) ? `<span class="pill good">Done</span>` : ""}</div>`;
      $("[data-act=practice]", body).addEventListener("click", () => { S.phase = "practice"; render(main, track); $(".phase", main).scrollIntoView({ block: "start" }); });
      return;
    }
    const onComplete = () => {
      markDone(track, item.id);
      const n = items.filter((i) => isDone(track, i.id)).length;
      $("#doneN", main).textContent = n + " of " + items.length + " done";
      $("#doneBar", main).style.width = Math.round((n / items.length) * 100) + "%";
      $$("[data-item]", main).forEach((b) => { if (b.dataset.item === item.id) b.querySelector(".st").outerHTML = `<span class="st done">✓</span>`; });
    };
    const goNext = () => { if (next) { open(track, next.id); render(main, track); main.focus(); $("#lessonArea", main).scrollIntoView({ block: "start" }); } };
    if (c.sim === "python") renderPython(body, track, item, S, onComplete, next, goNext, () => { S.phase = "learn"; render(main, track); });
    else renderTerminal(body, track, item, S, onComplete, next, goNext, () => { S.phase = "learn"; render(main, track); });
  }

  // ---------- Linux and Cisco practice ----------
  function renderTerminal(body, track, item, S, onComplete, next, goNext, back) {
    const api = HTC.sim[HTC.data.courses[track].sim];
    if (!S.sim) {
      S.sim = api.create();
      if (item.setup) item.setup(S.sim);
      S.step = 0; S.hints = {}; S.answers = {};
    }
    const steps = item.steps;
    body.innerHTML = `
<div class="practice">
  <div>
    ${item.kind === "project" ? `<details class="brief" style="margin-bottom:12px"><summary>Project brief</summary>${item.brief}</details>` : ""}
    <ol class="task-list" id="tasks"></ol>
    <div id="doneBox"></div>
    <div class="row" style="margin-top:12px"><button class="btn small ghost" data-act="learn">${item.kind === "project" ? "Re-read the brief" : "Back to Learn"}</button><button class="btn small ghost" data-act="reset">Reset the lab</button></div>
    <div id="ai"></div>
  </div>
  <div><div id="term"></div><p class="small muted" style="margin-top:8px">${track === "linux" ? "Click the terminal and type. <kbd>Tab</kbd> completes names, <kbd>↑</kbd> repeats a command, <kbd>Ctrl</kbd>+<kbd>L</kbd> clears. <code>help</code> lists commands." : "Click the console and type. <code>?</code> lists commands for the mode you're in, <kbd>Tab</kbd> completes words, short forms like <code>conf t</code> work."}</p></div>
</div>`;

    const paintTasks = () => {
      $("#tasks", body).innerHTML = steps.map((st, i) => {
        const cls = i < S.step ? "done" : i === S.step ? "current" : "";
        let extra = "";
        if (i === S.step) {
          const single = !/\s{3}|\(press/.test(st.answer);
          extra = `<div class="row" style="margin-top:8px">${S.hints[i] ? "" : `<button class="btn small" data-hint="${i}">Hint</button>`}${S.answers[i] ? "" : `<button class="btn small" data-ans="${i}">Show answer</button>`}</div>
${S.hints[i] ? `<p class="small" style="margin:8px 0 0">${esc(st.hint)}</p>` : ""}
${S.answers[i] ? `<div class="example" style="margin-bottom:0">${esc(st.answer)}</div>${single ? `<button class="btn small" data-type="${i}" style="margin-top:6px">Type it for me</button>` : ""}` : ""}`;
        }
        return `<li class="${cls}">${st.text}${extra}</li>`;
      }).join("");
      $$("[data-hint]", body).forEach((b) => b.addEventListener("click", () => { S.hints[b.dataset.hint] = true; paintTasks(); }));
      $$("[data-ans]", body).forEach((b) => b.addEventListener("click", () => { S.answers[b.dataset.ans] = true; paintTasks(); }));
      $$("[data-type]", body).forEach((b) => b.addEventListener("click", () => term.type(steps[b.dataset.type].answer)));
      const finished = S.step >= steps.length;
      $("#doneBox", body).innerHTML = finished
        ? `<div class="result pass" style="margin-top:12px"><h3 style="margin-top:0">${item.kind === "project" ? "Project complete" : "Lesson complete"}</h3><p>${item.kind === "project" ? "That's a real task, done the way you'd do it on the job." : "Keep experimenting in the terminal, or move on."}</p>${next ? `<button class="btn primary" data-act="next">Next: ${esc(next.title)}</button>` : `<p class="ok-t" style="margin:0">You've finished this course.</p>`}</div>`
        : "";
      const nb = $("[data-act=next]", body);
      if (nb) nb.addEventListener("click", goNext);
    };

    const check = () => {
      const before = S.step;
      while (S.step < steps.length) {
        let ok = false;
        try { ok = steps[S.step].check(S.sim, S.sim.last); } catch (e) { ok = false; }
        if (!ok) break;
        S.step++;
      }
      if (S.step !== before) {
        paintTasks();
        if (S.step >= steps.length) onComplete();
      }
    };

    const term = HTC.term($("#term", body), {
      title: () => api.title(S.sim),
      prompt: () => api.prompt(S.sim),
      banner: api.banner,
      size: "tall",
      complete: (line) => api.complete(S.sim, line),
      onCommand: (line) => {
        const r = api.run(S.sim, line);
        check();
        return r;
      },
    });
    paintTasks();
    $("[data-act=learn]", body).addEventListener("click", back);
    $("[data-act=reset]", body).addEventListener("click", () => { S.sim = null; renderTerminal(body, track, item, S, onComplete, next, goNext, back); });
    HTC.aiBox($("#ai", body), () => "Course: " + track + ". Lesson: " + item.title + ". Current task: " + stripTags((steps[S.step] || { text: "all tasks done" }).text) +
      ". Recent commands: " + (S.sim.history || []).slice(-6).join(" ; ") + ". The learner is a complete beginner; this is a simulated " + (track === "linux" ? "Ubuntu Bash shell" : "Cisco IOS router console") + ".");
    term.focus();
  }

  // ---------- Python practice ----------
  function renderPython(body, track, item, S, onComplete, next, goNext, back) {
    if (S.code == null) { S.code = item.starter; S.hintN = 0; S.answer = false; S.passed = false; }
    body.innerHTML = `
<div class="practice">
  <div>
    ${item.kind === "project" ? `<div class="brief">${item.brief}</div>` : `<div class="brief"><strong>Your task</strong><p style="margin:6px 0 0">${item.task}</p></div>`}
    <div id="hints"></div>
    <div id="doneBox"></div>
    <div class="row" style="margin-top:12px"><button class="btn small ghost" data-act="learn">${item.kind === "project" ? "Back to the brief" : "Back to Learn"}</button><button class="btn small ghost" data-act="reset">Start over</button></div>
    <div id="ai"></div>
  </div>
  <div>
    <div class="editor"><div class="editor-tab"><b>main.py</b></div><div class="gutter" id="gut" aria-hidden="true"></div><textarea id="code" spellcheck="false" autocapitalize="off" aria-label="Code editor for main.py">${esc(S.code)}</textarea></div>
    <div class="row" style="margin:10px 0"><button class="btn primary" data-act="run">Run main.py</button><span class="small muted">Runs <code>python3 main.py</code> and checks your work. Or type <code>python3</code> in the terminal to try lines one at a time.</span></div>
    <div id="term"></div>
  </div>
</div>`;
    const ta = $("#code", body);
    const gut = $("#gut", body);
    const paintGutter = () => { gut.textContent = ta.value.split("\n").map((_, i) => i + 1).join("\n"); gut.scrollTop = ta.scrollTop; };
    paintGutter();
    ta.addEventListener("input", () => { S.code = ta.value; paintGutter(); });
    ta.addEventListener("scroll", () => (gut.scrollTop = ta.scrollTop));
    ta.addEventListener("keydown", (e) => {
      if (e.key === "Tab" && !e.shiftKey) {
        e.preventDefault();
        const a = ta.selectionStart;
        ta.setRangeText("    ", a, ta.selectionEnd, "end");
        S.code = ta.value; paintGutter();
      } else if (e.key === "Enter") {
        // keep the indentation of the current line, and indent after a colon
        const a = ta.selectionStart;
        const lineStart = ta.value.lastIndexOf("\n", a - 1) + 1;
        const cur = ta.value.slice(lineStart, a);
        let ind = (cur.match(/^\s*/) || [""])[0];
        if (/:\s*$/.test(cur)) ind += "    ";
        e.preventDefault();
        ta.setRangeText("\n" + ind, a, ta.selectionEnd, "end");
        S.code = ta.value; paintGutter();
      } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault(); runMain();
      }
    });

    const paintSide = () => {
      const hs = item.hints.slice(0, S.hintN);
      $("#hints", body).innerHTML = `${hs.map((h) => `<div class="callout" style="margin:8px 0"><p style="margin:0">${esc(h)}</p></div>`).join("")}
<div class="row">${S.hintN < item.hints.length ? `<button class="btn small" data-act="hint">Hint ${S.hintN + 1} of ${item.hints.length}</button>` : ""}${S.answer ? "" : `<button class="btn small" data-act="answer">Show a solution</button>`}</div>
${S.answer ? `<div class="example">${esc(item.answer)}</div><button class="btn small" data-act="use">Put it in the editor</button>` : ""}`;
      const h = $("[data-act=hint]", body); if (h) h.addEventListener("click", () => { S.hintN++; paintSide(); });
      const a = $("[data-act=answer]", body); if (a) a.addEventListener("click", () => { S.answer = true; paintSide(); });
      const u = $("[data-act=use]", body); if (u) u.addEventListener("click", () => { ta.value = S.code = item.answer; paintGutter(); });
      $("#doneBox", body).innerHTML = S.passed
        ? `<div class="result pass" style="margin-top:12px"><h3 style="margin-top:0">${item.kind === "project" ? "Project complete" : "Lesson complete"}</h3><p>All checks passed.</p>${next ? `<button class="btn primary" data-act="next">Next: ${esc(next.title)}</button>` : `<p class="ok-t" style="margin:0">You've finished this course.</p>`}</div>`
        : "";
      const nb = $("[data-act=next]", body); if (nb) nb.addEventListener("click", goNext);
    };
    paintSide();

    let repl = false;
    const loadNote = async () => { if (!HTC.sim.python.ready()) term.write("\x1b[2mStarting Python (first time only, about 10 MB)…\x1b[0m"); await HTC.sim.python.load(); };
    async function runFile() {
      await loadNote();
      const r = await HTC.sim.python.run(S.code, item.tests);
      const out = [];
      if (r.out) out.push(r.out.replace(/\n$/, ""));
      if (r.error) out.push("\x1b[31mTraceback (most recent call last):\n  File \"main.py\"\n" + r.error + "\x1b[0m");
      else if (r.passed) { out.push("\x1b[32m✓ All checks passed\x1b[0m"); S.passed = true; onComplete(); paintSide(); }
      else if (r.passed === false) out.push("\x1b[33m✗ Check: " + r.fail + "\x1b[0m");
      return out.join("\n");
    }
    const term = HTC.term($("#term", body), {
      title: () => (repl ? "python3" : "student@lab: ~/" + track),
      prompt: () => (repl ? ">>> " : "\x1b[1;32mstudent@lab\x1b[0m:\x1b[1;34m~/python\x1b[0m$ "),
      size: "short",
      banner: "Type \x1b[1mpython3 main.py\x1b[0m (or press Run) to run your code.",
      complete: (line) => (repl ? [] : ["python3", "ls", "cat", "clear", "main.py"].filter((c) => c.startsWith(line.split(/\s+/).pop()))),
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
        if (/^python3?\s+main\.py$/.test(t)) return runFile();
        if (/^python3?$/.test(t)) { await loadNote(); repl = true; HTC.sim.python.resetRepl(); return "Python 3.12 (in your browser)\nType exit() to go back."; }
        if (t === "ls") return "main.py";
        if (t === "cat main.py") return S.code;
        if (t === "clear") return { clear: true };
        if (t === "help") return "python3 main.py   run your code and check it\npython3           try Python one line at a time\nls, cat main.py, clear";
        return { err: t.split(" ")[0] + ": command not found (try: python3 main.py)" };
      },
    });
    function runMain() { term.run("python3 main.py"); }
    $("[data-act=run]", body).addEventListener("click", runMain);
    $("[data-act=learn]", body).addEventListener("click", back);
    $("[data-act=reset]", body).addEventListener("click", () => { S.code = item.starter; S.passed = false; renderPython(body, track, item, S, onComplete, next, goNext, back); });
    HTC.aiBox($("#ai", body), () => "Course: Python for IT beginners. Lesson: " + item.title + ". Task: " + stripTags(item.task || item.brief) + "\nLearner's code:\n" + S.code);
  }

  ["linux", "python", "ccna"].forEach((t) => (HTC.views[t] = (main) => render(main, t)));
  HTC.courseOpen = (track, id, phase) => open(track, id, phase);
})(window.HTC);
