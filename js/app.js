// Router and frame. Views are named by plain #hash so each can be bookmarked.
(function (HTC) {
  "use strict";
  const ROUTES = ["start", "career", "helpdesk", "records", "learn", "linux", "python", "ccna", "git", "macos", "windows", "docker", "kubernetes", "procedures", "progress", "accomplishments", "placement", "session", "resources", "profile", "options"];
  const main = document.getElementById("main");

  const saveText = () => (HTC.lastSaved ? "Saved " + HTC.lastSaved.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : HTC.syncStatus === "account" ? "Saving to your account" : "Saves in this browser");
  HTC.on("saved", () => { if (HTC.renderWho) HTC.renderWho(); const el = document.getElementById("saveState"); if (!el) return; el.textContent = saveText(); el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 1200); });
  /** The header badge follows the learner: help desk rank on the desk, course progress in a course,
   *  otherwise their career title. It links to Accomplishments. */
  const whereAmI = () => {
    const v = (location.hash || "").replace("#", "") || "start";
    const T = HTC.titleFor(HTC.state.xp);
    if ((v === "helpdesk" || v === "records") && HTC.hdStats) return { label: "Help desk: " + HTC.hdStats().rank, tip: "Your help desk rank" };
    const c = HTC.data.courses && HTC.data.courses[v];
    if (c) {
      const done = (id) => !!(HTC.state.tracks[v] || {})[id];
      const n = c.units.length, u = c.units.findIndex((x) => x.items.some((i) => !done(i.id)));
      const info = (HTC.data.trackInfo || {})[v] || {};
      return { label: (info.title || v) + (u < 0 ? ": complete" : ": unit " + (u + 1) + " of " + n), tip: "Where you are in this course" };
    }
    if (v === "learn") {
      const ts = HTC.tracks || [], all = ts.reduce((a, t) => a + (HTC.data.courses[t] ? HTC.data.courses[t].units.reduce((x, y) => x + y.items.length, 0) : 0), 0);
      const d = ts.reduce((a, t) => a + Object.keys(HTC.state.tracks[t] || {}).length, 0);
      return { label: "Courses: " + d + " of " + all + " done", tip: "Course items finished" };
    }
    if (HTC.LEARN_ONLY) { const L = HTC.learnStats(); return { label: L.rank.name + " · " + L.done + " of " + L.total + " done", tip: L.next ? L.next.min - L.done + " more to " + L.next.name : "Top rank" }; }
    return { label: (HTC.state.name ? T.name + " · " : "") + "Level " + (Math.floor(HTC.state.xp / HTC.LEVEL) + 1), tip: HTC.state.xp + " XP" + (T.next ? " · " + (T.next.min - HTC.state.xp) + " to " + T.next.name : "") };
  };
  HTC.renderWho = () => {
    const w = whereAmI(), T = HTC.titleFor(HTC.state.xp);
    document.getElementById("who").innerHTML =
      '<span class="name">' + HTC.esc(HTC.state.name || (HTC.LEARN_ONLY ? "Learner" : T.name)) + "</span>" +
      '<a class="rank" href="#accomplishments" title="' + HTC.esc(w.tip) + ' · see your accomplishments">' + HTC.esc(w.label) + "</a>" +
      '<span class="save-state" id="saveState" title="Your progress saves automatically">' + saveText() + "</span>" +
      (HTC.auth && HTC.auth.session() && HTC.auth.session().method !== "guest" ? '<a class="signin-link" href="signin.html?out=1" title="Signed in as ' + HTC.esc(HTC.auth.session().name) + '">Sign out</a>' : '<a class="signin-link" href="signin.html">Sign in</a>');
  };

  function route() {
    const name = (location.hash || "").replace("#", "");
    const home = HTC.LEARN_ONLY ? "learn" : "start";
    const view = ROUTES.includes(name) && HTC.views[name] ? name : home;
    document.querySelectorAll(".menubar a").forEach((a) => {
      if (a.dataset.view === view) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    document.querySelectorAll(".menu").forEach((m) => m.classList.toggle("active", !!m.querySelector("[aria-current]")));
    closeMenus();
    try {
      HTC.views[view](main);
      HTC.renderWho();
    } catch (e) {
      main.innerHTML = '<h1>Something broke on this screen</h1><p>' + HTC.esc(e.message) + '</p><p><a class="btn" href="#">Back to the start</a></p>';
      console.error(e);
    }
  }

  // ---- top menu: drop-downs, closed by Escape, an outside click or picking a page ----
  const bar = document.getElementById("menubar");
  const toggle = document.querySelector(".menu-toggle");
  function closeMenus(except) {
    document.querySelectorAll(".menu").forEach((m) => {
      if (m === except) return;
      m.querySelector(".menu-btn").setAttribute("aria-expanded", "false");
      m.querySelector(".menu-list").hidden = !matchMedia("(max-width: 860px)").matches;
    });
  }
  function closeAll() { closeMenus(); bar.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); }
  document.querySelectorAll(".menu").forEach((m) => {
    const btn = m.querySelector(".menu-btn"), list = m.querySelector(".menu-list");
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (matchMedia("(max-width: 860px)").matches) return;
      const open = btn.getAttribute("aria-expanded") !== "true";
      closeMenus(m);
      btn.setAttribute("aria-expanded", String(open));
      list.hidden = !open;
      if (open) list.querySelector("a").focus();
    });
  });
  toggle.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = !bar.classList.contains("open");
    bar.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    if (open) document.querySelectorAll(".menu-list").forEach((l) => (l.hidden = false));
  });
  document.addEventListener("click", (e) => { if (!e.target.closest(".menubar")) closeAll(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeAll(); });
  bar.addEventListener("click", (e) => { if (e.target.closest("a")) closeAll(); });

  window.addEventListener("hashchange", () => { route(); main.focus(); });
  HTC.on("state", () => { HTC.renderWho(); route(); });
  HTC.on("sync", () => HTC.renderWho());

  HTC.renderWho();
  route();
  HTC.connectRemote();
  // first visit: offer the short tour
  if (HTC.showTour && !HTC.state.tourSeen && !HTC.state.helpdesk.history.length && (location.hash || "#start") === "#start") HTC.showTour(0);
})(window.HTC);
