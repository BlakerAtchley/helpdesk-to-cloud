// Shared helpers. Everything hangs off one global, HTC, so the app runs from
// a plain file:// open as well as from GitHub Pages (no modules, no build step).
window.HTC = window.HTC || { data: {}, sim: {}, views: {} };
// CommandPath (commandpath/index.html) is the Learn-only app. It sets data-app on <html>; shared code
// checks HTC.LEARN_ONLY to leave out the Help Desk parts.
window.HTC.LEARN_ONLY = document.documentElement.dataset.app === "commandpath";

(function (HTC) {
  "use strict";

  const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  /** Escape any value before it goes into an HTML string. */
  HTC.esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ESC[c]);

  HTC.$ = (sel, root) => (root || document).querySelector(sel);
  HTC.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  HTC.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  HTC.shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  HTC.randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));

  HTC.fmtDate = (iso) => {
    try {
      return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
    } catch (e) {
      return iso;
    }
  };

  const WORDS = ["Amber", "Basil", "Cedar", "Comet", "Delta", "Ember", "Falcon", "Harbor", "Juniper", "Lantern", "Maple", "Meadow", "Nimbus", "Orbit", "Pepper", "Quartz", "Raven", "Sierra", "Summit", "Timber", "Velvet", "Willow"];
  /** A temporary password that meets policy: 14+ characters, upper, lower, number and symbol. */
  HTC.tempPassword = () => {
    const r = new Uint32Array(4);
    (window.crypto || window.msCrypto).getRandomValues(r);
    const w1 = WORDS[r[0] % WORDS.length], w2 = WORDS[r[1] % WORDS.length];
    return w1 + "-" + w2 + "-" + String(r[2] % 90 + 10) + "!#$%?"[r[3] % 5];
  };

  let toastTimer = null;
  HTC.toast = (msg) => {
    const t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
  };

  /** Copy text, falling back to selecting a textarea when the clipboard is refused. */
  HTC.copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      HTC.toast("Copied");
      return true;
    } catch (e) {
      HTC.toast("Copy was blocked here. Select the text and copy it by hand.");
      return false;
    }
  };
})(window.HTC);
