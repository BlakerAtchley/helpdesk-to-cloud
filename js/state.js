// Progress storage.
// - Everywhere: the browser's localStorage (one person, one browser), or memory if it's blocked.
// - When opened as a Claude artifact: also the artifact's private per-person
//   database, keyed to the viewer's Claude account, so history follows each person across devices.
// Settings (including any AI key) stay in localStorage only and never sync.
(function (HTC) {
  "use strict";

  // Each signed-in profile keeps its own progress; guests use the original key.
  const KEY = HTC.auth ? HTC.auth.progressKey("htc.progress.v1") : "htc.progress.v1";
  const SETTINGS_KEY = "htc.settings.v1";
  // Storage that won't throw when the browser blocks it (see auth.js); null only without auth.js.
  const LSX = HTC.store ? HTC.store.local : (() => { try { return window.localStorage; } catch (e) { return null; } })();

  const fresh = () => ({
    v: 1,
    name: "",
    createdAt: new Date().toISOString(),
    updatedAt: "", // empty until the first save, so saved history from the account always wins over a blank start
    tourSeen: false,
    xp: 0,
    streak: { days: 0, last: "" },
    helpdesk: { history: [], quizBest: 0, quizHistory: [], trainingDone: false },
    tracks: { linux: {}, python: {}, ccna: {}, git: {}, macos: {}, windows: {}, docker: {}, kubernetes: {} },
    activity: {}, // "YYYY-MM-DD": XP earned that day (for the activity chart)
    badges: {}, // badge id: date earned
  });

  function readLocal(key) {
    try {
      const raw = LSX.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }
  function writeLocal(key, val) {
    try {
      LSX.setItem(key, JSON.stringify(val));
    } catch (e) {
      /* storage unavailable: progress lasts for this visit only */
    }
  }

  /** Fill in any fields a stored copy is missing (older versions, partial imports). */
  function normalize(s) {
    const base = fresh();
    if (!s || typeof s !== "object") return base;
    const out = Object.assign(base, s);
    out.helpdesk = Object.assign(fresh().helpdesk, s.helpdesk || {});
    out.tracks = Object.assign(fresh().tracks, s.tracks || {});
    if (!Array.isArray(out.helpdesk.history)) out.helpdesk.history = [];
    if (!out.streak || typeof out.streak !== "object") out.streak = { days: 0, last: "" };
    if (typeof out.xp !== "number") out.xp = 0;
    if (!out.activity || typeof out.activity !== "object") out.activity = {};
    if (!out.badges || typeof out.badges !== "object") out.badges = {};
    return out;
  }

  // ---- Keep progress through updates ----
  // The app version. Bump it with every release (see CONTRIBUTING.md); a change triggers the backup below.
  HTC.VERSION = "1.10.5";
  const BACKUP_KEY = KEY + ":backup";
  let loaded = readLocal(KEY);
  // A signed-in Claude or owner account with nothing saved yet adopts the progress this browser saved
  // before sign-in existed (same person, same browser), instead of starting from zero.
  if (!loaded && KEY !== "htc.progress.v1" && HTC.auth) {
    const ses = HTC.auth.session();
    if (ses && (ses.method === "claude" || ses.method === "owner")) loaded = readLocal("htc.progress.v1");
  }
  // First run of a new version: keep a copy of the progress exactly as the last version left it.
  if (loaded && loaded.appVersion !== HTC.VERSION) {
    writeLocal(BACKUP_KEY, { from: loaded.appVersion || "an earlier version", at: new Date().toISOString(), state: loaded });
    if ((loaded.xp || 0) > 0) HTC.updatedFrom = loaded.appVersion || "an earlier version";
  }
  HTC.state = normalize(loaded);
  if (loaded && loaded.appVersion !== HTC.VERSION) { HTC.state.appVersion = HTC.VERSION; writeLocal(KEY, HTC.state); } // record the update once
  HTC.state.appVersion = HTC.VERSION;
  /** The automatic pre-update backup, if there is one: { from, at, state }. */
  HTC.updateBackup = () => readLocal(BACKUP_KEY);
  /** Put the pre-update backup back. */
  HTC.restoreUpdateBackup = () => {
    const b = readLocal(BACKUP_KEY);
    if (!b || !b.state) throw new Error("There's no automatic backup on this browser.");
    HTC.state = normalize(b.state);
    HTC.state.appVersion = HTC.VERSION;
    HTC.state.updatedAt = new Date().toISOString(); // newer than the account copy, so the restore wins the sync
    HTC.save();
  };
  if (HTC.updatedFrom) setTimeout(() => HTC.toast && HTC.toast("Updated to v" + HTC.VERSION + ". Your progress carried over."), 900);
  HTC.settings = Object.assign({ chatMode: "auto" }, readLocal(SETTINGS_KEY) || {});
  // API keys are no longer supported (AI pairs with the learner's Claude account): drop any saved one.
  if ("aiKey" in HTC.settings || "aiModel" in HTC.settings) { delete HTC.settings.aiKey; delete HTC.settings.aiModel; writeLocal(SETTINGS_KEY, HTC.settings); }

  // ---- optional cloud copy (Claude artifact only) ----
  let remote = null; // { ref } once connected
  let pushTimer = null;

  HTC.syncStatus = "local"; // "local" | "account"

  async function connectRemote() {
    if (!window.claude || typeof window.claude.use !== "function") return;
    try {
      const [db, user] = await Promise.all([window.claude.use("db"), window.claude.use("user")]);
      if (!db || !user) return;
      const id = await user.id();
      if (!id) return;
      const ref = db.collection("data/users/" + id).doc("progress");
      const snap = await ref.get();
      const theirs = snap && (typeof snap.data === "function" ? snap.data() : snap.data || snap);
      if (theirs && theirs.updatedAt && (!HTC.state.updatedAt || theirs.updatedAt > HTC.state.updatedAt)) {
        HTC.state = normalize(theirs);
        writeLocal(KEY, HTC.state);
        HTC.emit && HTC.emit("state");
      }
      remote = { ref };
      HTC.syncStatus = "account";
      HTC.emit && HTC.emit("sync");
      schedulePush();
    } catch (e) {
      remote = null;
      HTC.syncStatus = "local";
    }
  }

  function schedulePush() {
    if (!remote) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(async () => {
      try {
        await remote.ref.set(JSON.parse(JSON.stringify(HTC.state)));
      } catch (e) {
        /* keep the local copy; try again on the next save */
      }
    }, 1200);
  }

  HTC.lastSaved = null;
  HTC.save = () => {
    HTC.state.updatedAt = new Date().toISOString();
    writeLocal(KEY, HTC.state);
    schedulePush();
    HTC.lastSaved = new Date();
    HTC.emit && HTC.emit("saved");
  };
  HTC.saveSettings = () => writeLocal(SETTINGS_KEY, HTC.settings);

  // ---- XP: everything you do earns some; correct, unaided work earns the most ----
  HTC.XP = {
    lesson: 15, project: 40, capstone: 100,           // first time you finish a course item
    cleanFirst: 5,                                    // bonus when that first run needed no help
    practiceClean: 10, practiceHelped: 3,             // each later practice run (mastery)
    answerRight: 5, answerWrong: 1,                   // recap, drill, knowledge-check and placement answers
    ticketFail: 5, ticketPass: 30, ticketTop: 45,     // a closed ticket: failed, passed, 95+
    ticketNoHelp: 10, training: 20,                   // passed with no hints or solution; the training ticket
    placementDone: 15, studyMinute: 1, readDoc: 2,     // finishing placement, focus minutes, first read of a policy or SOP
  };
  // Career titles by total XP. A full run of the courses plus a busy help desk lands near the top.
  HTC.TITLES = [
    [0, "Trainee"], [250, "Help Desk Technician I"], [750, "Help Desk Technician II"],
    [1500, "Desktop Support Technician"], [2500, "Junior Systems Administrator"], [4000, "Systems Administrator"],
    [6000, "Network Engineer"], [8500, "Cloud Administrator"], [11500, "Cloud Engineer"], [15000, "Cloud Security Engineer"],
  ];
  HTC.LEVEL = 500; // XP per level
  /** The title for an XP total, plus the next one and how far along you are. */
  HTC.titleFor = (xp) => {
    const i = HTC.TITLES.filter(([min]) => xp >= min).length - 1;
    const [min, name] = HTC.TITLES[i], next = HTC.TITLES[i + 1] || null;
    return { name, min, index: i, next: next ? { name: next[1], min: next[0] } : null, pct: next ? Math.round(((xp - min) / (next[0] - min)) * 100) : 100 };
  };

  /** Award XP and keep the day streak: a day with any finished lesson extends it. */
  HTC.award = (xp) => {
    xp = Math.max(0, Math.round(xp || 0));
    if (!xp) return;
    HTC.state.xp += xp;
    const key = new Date().toISOString().slice(0, 10);
    HTC.state.activity[key] = (HTC.state.activity[key] || 0) + xp;
    const day = (d) => new Date(d).toISOString().slice(0, 10);
    const today = day(Date.now()), yesterday = day(Date.now() - 864e5);
    const st = HTC.state.streak;
    if (st.last !== today) { st.days = st.last === yesterday ? st.days + 1 : 1; st.last = today; }
    HTC.save();
  };

  HTC.resetAll = () => {
    HTC.state = fresh();
    HTC.save();
  };

  /** Reset one part of your progress: "helpdesk", "xp", "settings", or a course id. */
  HTC.resetCategory = (cat) => {
    const f = fresh();
    if (cat === "helpdesk") HTC.state.helpdesk = f.helpdesk;
    else if (cat === "xp") { HTC.state.xp = 0; HTC.state.streak = f.streak; HTC.state.activity = {}; HTC.state.badges = {}; }
    else if (cat === "settings") { HTC.settings = { chatMode: "auto" }; HTC.saveSettings(); if (HTC.applyAppearance) HTC.applyAppearance(HTC.settings); return; }
    else HTC.state.tracks[cat] = {};
    HTC.save();
  };

  /** A backup file name like helpdesk-to-cloud-progress-2026-11-29.json */
  HTC.backupName = () => "helpdesk-to-cloud-progress-" + new Date().toISOString().slice(0, 10) + ".json";

  HTC.exportProgress = () => JSON.stringify(HTC.state, null, 2);
  HTC.importProgress = (text) => {
    if (String(text).length > 5e6) throw new Error("That file is too big to be a progress backup.");
    // Drop keys that could tamper with object prototypes, then check the basic shape.
    const parsed = JSON.parse(text, (k, v) => (k === "__proto__" || k === "constructor" || k === "prototype" ? undefined : v));
    if (parsed && (typeof parsed.name !== "undefined" && typeof parsed.name !== "string")) throw new Error("This backup has an invalid name field.");
    if (parsed && typeof parsed.name === "string") parsed.name = parsed.name.slice(0, 60);
    if (!parsed || parsed.v !== 1) throw new Error("This doesn't look like a HelpDesk to Cloud progress file.");
    HTC.state = normalize(parsed);
    HTC.save();
  };

  // tiny event bus so views can re-render when sync replaces state
  const listeners = {};
  HTC.on = (ev, fn) => (listeners[ev] = listeners[ev] || []).push(fn);
  HTC.emit = (ev) => (listeners[ev] || []).forEach((fn) => fn());

  HTC.connectRemote = connectRemote;
})(window.HTC);
