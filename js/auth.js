// Sign-in, sessions and roles. Loaded before state.js on every page.
//
// Two ways to sign in:
// 1. Hosted on Azure Static Web Apps: GitHub or Microsoft sign-in through /.auth/login/*. The
//    server checks the account and provides roles (an "admin" role is assigned by invitation in
//    the Azure portal). This is real, server-side authentication.
// 2. Anywhere else (a file, GitHub Pages): a local profile on this device, protected by a
//    password hashed with PBKDF2-SHA-256 (WebCrypto, random salt, 210,000 iterations). It keeps
//    each person's progress separate on a shared computer. It is not server security: anyone
//    with the device and its browser storage can still read local data.
(function (HTC) {
  "use strict";
  // Browser storage can be blocked (Safari, or third-party storage blocked when the page is embedded,
  // as in a Claude artifact). Touching it then throws, so fall back to memory instead of crashing.
  function safeStore(name) {
    try { const st = window[name], k = "__htc_test"; st.setItem(k, "1"); st.removeItem(k); return st; }
    catch (e) { const m = new Map(); return { memory: true, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; }
  }
  const LS = safeStore("localStorage"), SS = safeStore("sessionStorage");
  HTC.store = { local: LS, session: SS, persistent: !LS.memory };
  const AUTH_KEY = "htc.auth.v1", SESSION_KEY = "htc.session.v1";
  const read = (store, k) => { try { return JSON.parse(store.getItem(k) || "null"); } catch (e) { return null; } };
  const write = (store, k, v) => { try { store.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } };
  const enc = new TextEncoder();
  const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  const fromHex = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));
  const ITER = 210000;
  // The project owner's account: only a salted PBKDF2 hash of "name + newline + password" is stored
  // (600,000 iterations). Neither the name nor the password appears anywhere in the code.
  const OWNER = { salt: "2fb80e7bb2f8e92f21d6cd38b12e5a4c", iter: 600000, hash: "58a987186f7eb91e4e4340be3fdfdcb499e97db74d975c76de347cad3ae5a56f" };
  /** Names may only use letters, numbers and single spaces. */
  const NAME_OK = /^[A-Za-z0-9]+( [A-Za-z0-9]+)*$/;
  const normName = (n) => String(n || "").trim().replace(/\s+/g, " ");

  async function derive(secret, saltHex, iter) {
    const key = await crypto.subtle.importKey("raw", enc.encode(secret), "PBKDF2", false, ["deriveBits"]);
    return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: fromHex(saltHex), iterations: iter }, key, 256));
  }
  /** Constant-time-ish comparison of two hex strings. */
  const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
  const newSalt = () => hex(crypto.getRandomValues(new Uint8Array(16)));
  const idOf = (name) => normName(name).toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40);

  const db = () => read(LS, AUTH_KEY) || { profiles: {} };
  const A = {
    profiles: () => Object.values(db().profiles).map((p) => ({ id: p.id, name: p.name, created: p.created })),
    required: () => Object.keys(db().profiles).length > 0 && !read(LS, "htc.auth.optional"),
    session: () => read(SS, SESSION_KEY),
    /** The LS key for this person's progress (guests keep the original key). */
    progressKey: (base) => { const s = A.session(); return s && (s.method === "local" || s.method === "owner") ? base + ":" + s.id : s && (s.method === "swa" || s.method === "claude") ? base + ":" + s.method + "-" + s.id : base; },
    /** True when this page runs as a Claude artifact (the viewer is signed in to Claude). */
    inArtifact: () => !!(window.claude && typeof window.claude.use === "function"),
    /** Sign in with the viewer's Claude account. The artifact's owner gets full access. */
    async claudeSignIn() {
      const user = A.inArtifact() ? await window.claude.use("user") : null;
      const id = user ? await user.id() : null;
      if (!id) throw new Error("Couldn't reach your Claude account. Make sure you're signed in to Claude, then reload.");
      let owner = false;
      try { owner = !!(await user.isOwner()); } catch (e) { /* not told: treat as a learner */ }
      const sess = { method: "claude", id: String(id).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 60), name: owner ? "Owner" : "Claude account", roles: owner ? ["owner", "admin"] : [], at: Date.now() };
      write(SS, SESSION_KEY, sess);
      return sess;
    },
    signOut: () => { SS.removeItem(SESSION_KEY); },
    nameOk: (n) => NAME_OK.test(normName(n)),
    guest: () => write(SS, SESSION_KEY, { method: "guest", name: "Guest", at: Date.now() }),
    async create(name, pass) {
      name = normName(name);
      if (name.length < 2 || name.length > 40 || !NAME_OK.test(name)) throw new Error("Names can use letters, numbers and spaces only (2 to 40 characters).");
      if (String(pass).length < 10) throw new Error("Use a password of at least 10 characters (a few words is easiest to remember).");
      const d = db(), id = idOf(name);
      if (d.profiles[id]) throw new Error("A profile with that name already exists on this device.");
      const salt = newSalt();
      d.profiles[id] = { id, name, salt, iter: ITER, hash: await derive(pass, salt, ITER), created: new Date().toISOString(), fails: 0, lockUntil: 0 };
      write(LS, AUTH_KEY, d);
      write(SS, SESSION_KEY, { method: "local", id, name, at: Date.now() });
    },
    async signIn(name, pass) {
      name = normName(name);
      if (!NAME_OK.test(name)) throw new Error("Names can use letters, numbers and spaces only.");
      const d = db(), id = idOf(name), now = Date.now();
      d.ownerFails = d.ownerFails || { n: 0, until: 0 };
      if (d.ownerFails.until > now) throw new Error("Too many wrong tries. Wait " + Math.ceil((d.ownerFails.until - now) / 1000) + " seconds.");
      // The owner account: full access to the whole project.
      if (same(await derive(name.toLowerCase() + "\n" + pass, OWNER.salt, OWNER.iter), OWNER.hash)) {
        d.ownerFails = { n: 0, until: 0 }; write(LS, AUTH_KEY, d);
        write(SS, SESSION_KEY, { method: "owner", id: "owner", name, roles: ["owner", "admin"], at: now });
        return;
      }
      const p = d.profiles[id];
      if (!p) {
        d.ownerFails.n++; if (d.ownerFails.n >= 5) d.ownerFails.until = now + Math.min(3600, 30 * 2 ** (d.ownerFails.n - 5)) * 1000;
        write(LS, AUTH_KEY, d);
        throw new Error("That name and password don't match a profile on this device.");
      }
      if (p.lockUntil > now) throw new Error("Too many wrong tries. Wait " + Math.ceil((p.lockUntil - now) / 1000) + " seconds.");
      const ok = same(await derive(pass, p.salt, p.iter), p.hash);
      if (!ok) {
        p.fails = (p.fails || 0) + 1;
        // After 5 misses, lock for 30 s, doubling each further miss (capped at 1 hour).
        if (p.fails >= 5) p.lockUntil = now + Math.min(3600, 30 * 2 ** (p.fails - 5)) * 1000;
        write(LS, AUTH_KEY, d);
        throw new Error("That name and password don't match a profile on this device." + (p.fails >= 5 ? " The profile is locked for a while." : ""));
      }
      p.fails = 0; p.lockUntil = 0;
      write(LS, AUTH_KEY, d);
      write(SS, SESSION_KEY, { method: "local", id, name: p.name, at: now });
    },
    deleteProfile(id) { const d = db(); delete d.profiles[id]; write(LS, AUTH_KEY, d); try { LS.removeItem("htc.progress.v1:" + id); } catch (e) { /* ignore */ } },
    /** Azure Static Web Apps: who the server says is signed in, and their roles. */
    async swaMe() {
      if (!/^https?:$/.test(location.protocol)) return null;
      try { const r = await fetch("/.auth/me", { credentials: "same-origin" }); if (!r.ok) return null; const j = await r.json(); return j && j.clientPrincipal ? j.clientPrincipal : null; } catch (e) { return null; }
    },
  };
  HTC.auth = A;

  // Appearance (theme, background, layout), applied before anything draws, on every page.
  HTC.APPEARANCE = {
    theme: [["dark", "Dark"], ["light", "Light"], ["midnight", "Midnight blue"], ["forest", "Forest"], ["contrast", "High contrast"]],
    bg: [["plain", "Plain"], ["grid", "Grid"], ["dots", "Dots"], ["glow", "Soft glow"], ["circuit", "Circuit lines"]],
    width: [["standard", "Standard width"], ["wide", "Wide"], ["full", "Full width"]],
    density: [["comfortable", "Comfortable"], ["compact", "Compact"]],
    text: [["s", "Small text"], ["m", "Medium text"], ["l", "Large text"]],
  };
  HTC.applyAppearance = (set) => {
    const s = set || read(LS, "htc.settings.v1") || {};
    const el = document.documentElement;
    Object.keys(HTC.APPEARANCE).forEach((k) => {
      const ok = HTC.APPEARANCE[k].map(([v]) => v);
      const v = ok.includes(s["ui_" + k]) ? s["ui_" + k] : ok[k === "text" ? 1 : 0];
      el.setAttribute(k === "theme" ? "data-theme" : "data-" + k, v);
    });
  };
  HTC.applyAppearance();
  /** Full access: the owner account, or the server-assigned "admin" role on Azure. */
  HTC.isAdmin = () => { const s = A.session(); return !!s && (s.method === "owner" || ((s.method === "swa" || s.method === "claude") && (s.roles || []).includes("admin"))); };

  // On the main app: send people to sign in when profiles exist on this device and nobody is signed in.
  if (document.documentElement.dataset.page === "app" && !document.documentElement.dataset.single) {
    const s = A.session();
    if (A.inArtifact()) {
      // In a Claude artifact the viewer is already signed in to Claude: use that account automatically.
      if (!s || s.method === "guest") A.claudeSignIn().then(() => HTC.emit && HTC.emit("state")).catch(() => {});
    } else if (!s && A.required()) location.replace("signin.html" + (location.hash ? "?next=" + encodeURIComponent(location.hash) : ""));
  }
})(window.HTC = window.HTC || {});
