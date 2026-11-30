// Shared terminal window used by every simulator (Linux shell, Cisco console, Windows
// command prompt, Python). It looks and behaves like a real terminal: block cursor,
// command history (Up/Down), Tab completion, Ctrl+C, Ctrl+L, Home/End, and colors.
//
//   const t = HTC.term(el, {
//     title: "student@web01: ~",          // window title (string or function)
//     prompt: () => "student@web01:~$ ",   // shown before the cursor (may use colors)
//     onCommand: (line) => output,         // string | {err} | {clear} | Promise of those
//     complete: (line) => ["candidates"], // optional Tab completion
//     banner: "text printed at start",
//   });
//
// Colors use ANSI escape codes, the same way real terminals do:
//   "\x1b[32mgreen\x1b[0m". 31 red, 32 green, 33 amber, 34/36 copper, 1 bold, 2 dim.
(function (HTC) {
  "use strict";
  const { esc } = HTC;

  const CLASS = { 1: "b", 2: "d", 31: "r", 32: "g", 33: "a", 34: "c", 35: "a", 36: "c", 90: "d" };

  /** Turn text with ANSI color codes into safe HTML. */
  function ansi(text) {
    const parts = String(text).split(/\x1b\[([\d;]*)m/);
    let html = "";
    let open = [];
    for (let i = 0; i < parts.length; i++) {
      if (i % 2 === 0) {
        if (parts[i]) html += open.length ? `<span class="${open.join(" ")}">${esc(parts[i])}</span>` : esc(parts[i]);
      } else {
        const codes = parts[i].split(";").filter(Boolean).map(Number);
        if (!codes.length || codes.includes(0)) open = [];
        codes.forEach((c) => { if (CLASS[c] && !open.includes(CLASS[c])) open.push(CLASS[c]); });
      }
    }
    return html;
  }
  HTC.ansi = ansi;
  HTC.stripAnsi = (t) => String(t).replace(/\x1b\[[\d;]*m/g, "");

  /** Longest common start of several strings, for Tab completion. */
  function commonPrefix(list) {
    if (!list.length) return "";
    let p = list[0];
    list.forEach((s) => { while (!s.startsWith(p)) p = p.slice(0, -1); });
    return p;
  }

  HTC.term = (container, opts) => {
    const o = Object.assign({ prompt: () => "$ ", onCommand: () => "", size: "" }, opts);
    const titleOf = () => (typeof o.title === "function" ? o.title() : o.title || "Terminal");
    container.innerHTML = `
<div class="tw">
  <div class="tw-bar"><i></i><i></i><i></i><span data-title>${esc(titleOf())}</span></div>
  <div class="tw-screen ${o.size}" role="log" aria-live="polite" aria-label="Terminal output"><div data-lines></div><div class="tw-line" data-live></div></div>
  <input class="tw-input" type="text" aria-label="Type a command and press Enter" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">
</div>`;
    const tw = container.querySelector(".tw");
    const screen = container.querySelector(".tw-screen");
    const linesEl = container.querySelector("[data-lines]");
    const live = container.querySelector("[data-live]");
    const input = container.querySelector(".tw-input");
    const hist = [];
    let hIdx = -1;
    let busy = false;
    let draft = "";

    const scroll = () => { screen.scrollTop = screen.scrollHeight; };
    function write(text, cls) {
      if (text == null || text === "") return;
      const div = document.createElement("div");
      div.className = "tw-line" + (cls ? " " + cls : "");
      div.innerHTML = ansi(text);
      linesEl.appendChild(div);
      scroll();
    }
    function paint() {
      if (busy) { live.innerHTML = ""; return; }
      const v = input.value;
      const at = input.selectionStart == null ? v.length : input.selectionStart;
      const under = v[at] || " ";
      live.innerHTML = ansi(o.prompt()) + esc(v.slice(0, at)) + `<span class="tw-cur">${esc(under)}</span>` + esc(v.slice(at + 1));
      container.querySelector("[data-title]").textContent = titleOf();
      scroll();
    }
    function show(r) {
      if (r == null) return;
      if (typeof r === "object" && r.clear) { linesEl.innerHTML = ""; return; }
      if (typeof r === "object" && r.err) return write(r.err, "r");
      if (typeof r === "object" && r.text != null) return write(r.text);
      write(r);
    }
    async function submit() {
      const line = input.value;
      write(o.prompt() + line);
      input.value = "";
      if (line.trim()) { hist.push(line); }
      hIdx = -1;
      draft = "";
      let r;
      try {
        r = o.onCommand(line);
        if (r && typeof r.then === "function") {
          busy = true; paint();
          r = await r;
        }
      } catch (e) {
        r = { err: String(e && e.message ? e.message : e) };
      }
      busy = false;
      show(r);
      paint();
    }
    function complete() {
      if (!o.complete) return;
      const v = input.value.slice(0, input.selectionStart);
      const rest = input.value.slice(input.selectionStart);
      const word = v.split(/\s+/).pop();
      const cands = o.complete(v) || [];
      if (!cands.length) return;
      if (cands.length === 1) {
        const add = cands[0].slice(word.length);
        input.value = v + add + (cands[0].endsWith("/") ? "" : " ") + rest;
      } else {
        const p = commonPrefix(cands);
        if (p.length > word.length) input.value = v + p.slice(word.length) + rest;
        else { write(o.prompt() + input.value); write(cands.join("  ")); }
      }
      const pos = input.value.length - rest.length;
      input.setSelectionRange(pos, pos);
    }

    input.addEventListener("keydown", (e) => {
      if (busy) { e.preventDefault(); return; }
      if (e.key === "Enter") { e.preventDefault(); submit(); return; }
      if (e.key === "Tab") { e.preventDefault(); complete(); paint(); return; }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        if (!hist.length) return;
        if (hIdx === -1) { draft = input.value; hIdx = hist.length; }
        hIdx = Math.max(0, hIdx - 1);
        input.value = hist[hIdx];
        input.setSelectionRange(input.value.length, input.value.length);
        paint(); return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (hIdx === -1) return;
        hIdx++;
        if (hIdx >= hist.length) { hIdx = -1; input.value = draft; } else input.value = hist[hIdx];
        input.setSelectionRange(input.value.length, input.value.length);
        paint(); return;
      }
      if (e.ctrlKey && (e.key === "c" || e.key === "C") && !window.getSelection().toString()) {
        e.preventDefault();
        write(o.prompt() + input.value + "^C");
        input.value = "";
        if (o.ctrlC) show(o.ctrlC());
        paint(); return;
      }
      if (e.ctrlKey && (e.key === "l" || e.key === "L")) { e.preventDefault(); linesEl.innerHTML = ""; paint(); return; }
      requestAnimationFrame(paint);
    });
    ["input", "keyup", "select", "click"].forEach((ev) => input.addEventListener(ev, paint));
    input.addEventListener("focus", () => { tw.classList.add("focus"); paint(); });
    input.addEventListener("blur", () => tw.classList.remove("focus"));
    screen.addEventListener("click", () => { if (!window.getSelection().toString()) input.focus({ preventScroll: true }); });

    if (o.banner) write(o.banner);
    paint();

    return {
      el: tw,
      write: (t) => { write(t); paint(); },
      focus: () => input.focus({ preventScroll: true }),
      refresh: paint,
      clear: () => { linesEl.innerHTML = ""; paint(); },
      /** Type a command for the learner (used by "Show me" buttons). */
      type: (line) => { input.value = line; paint(); input.focus({ preventScroll: true }); },
      run: (line) => { input.value = line; return submit(); },
    };
  };
})(window.HTC);
