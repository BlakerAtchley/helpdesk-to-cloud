// Sign-in, sessions and roles. Loaded before state.js on every page.
//
// Two ways to sign in:
// 1. Hosted on Azure Static Web Apps: GitHub or Microsoft sign-in through /.auth/login/*. The
//    server checks the account and provides roles (an "admin" role is assigned by invitation in
//    the Azure portal). This is real, server-side authentication.
// 2. Anywhere else (a file, GitHub Pages): a local profile on this device, protected by a
//    passphrase hashed with PBKDF2-SHA-256 (WebCrypto, random salt, 210,000 iterations). It keeps
//    each person's progress separate on a shared computer. It is not server security: anyone
//    with the device and its browser storage can still read local data.
(function (HTC) {
  "use strict";
  const AUTH_KEY = "htc.auth.v1", SESSION_KEY = "htc.session.v1", OWNER_KEY = "htc.owner.v1";
  const read = (store, k) => { try { return JSON.parse(store.getItem(k) || "null"); } catch (e) { return null; } };
  const write = (store, k, v) => { try { store.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } };
  const enc = new TextEncoder();
  const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  const fromHex = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));
  const ITER = 210000;

  async function derive(secret, saltHex, iter) {
    const key = await crypto.subtle.importKey("raw", enc.encode(secret), "PBKDF2", false, ["deriveBits"]);
    return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: fromHex(saltHex), iterations: iter }, key, 256));
  }
  /** Constant-time-ish comparison of two hex strings. */
  const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
  const newSalt = () => hex(crypto.getRandomValues(new Uint8Array(16)));
  const idOf = (name) => name.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "-").slice(0, 40);

  const db = () => read(localStorage, AUTH_KEY) || { profiles: {} };
  const A = {
    profiles: () => Object.values(db().profiles).map((p) => ({ id: p.id, name: p.name, created: p.created })),
    required: () => Object.keys(db().profiles).length > 0 && !read(localStorage, "htc.auth.optional"),
    session: () => read(sessionStorage, SESSION_KEY),
    /** The localStorage key for this person's progress (guests keep the original key). */
    progressKey: (base) => { const s = A.session(); return s && s.method === "local" ? base + ":" + s.id : s && s.method === "swa" ? base + ":swa-" + s.id : base; },
    signOut: () => { sessionStorage.removeItem(SESSION_KEY); sessionStorage.removeItem("htc.owner.unlocked"); },
    guest: () => write(sessionStorage, SESSION_KEY, { method: "guest", name: "Guest", at: Date.now() }),
    async create(name, pass) {
      name = String(name || "").trim();
      if (!/^[\w .'-]{2,40}$/.test(name)) throw new Error("Use 2 to 40 letters, numbers, spaces, dots or dashes for the name.");
      if (String(pass).length < 10) throw new Error("Use a passphrase of at least 10 characters (a few words is easiest to remember).");
      const d = db(), id = idOf(name);
      if (d.profiles[id]) throw new Error("A profile with that name already exists on this device.");
      const salt = newSalt();
      d.profiles[id] = { id, name, salt, iter: ITER, hash: await derive(pass, salt, ITER), created: new Date().toISOString(), fails: 0, lockUntil: 0 };
      write(localStorage, AUTH_KEY, d);
      write(sessionStorage, SESSION_KEY, { method: "local", id, name, at: Date.now() });
    },
    async signIn(id, pass) {
      const d = db(), p = d.profiles[id];
      if (!p) throw new Error("No profile with that name on this device.");
      const now = Date.now();
      if (p.lockUntil > now) throw new Error("Too many wrong tries. Wait " + Math.ceil((p.lockUntil - now) / 1000) + " seconds.");
      const ok = same(await derive(pass, p.salt, p.iter), p.hash);
      if (!ok) {
        p.fails = (p.fails || 0) + 1;
        // After 5 misses, lock for 30 s, doubling each further miss (capped at 1 hour).
        if (p.fails >= 5) p.lockUntil = now + Math.min(3600, 30 * 2 ** (p.fails - 5)) * 1000;
        write(localStorage, AUTH_KEY, d);
        throw new Error("That passphrase doesn't match." + (p.fails >= 5 ? " The profile is locked for a while." : ""));
      }
      p.fails = 0; p.lockUntil = 0;
      write(localStorage, AUTH_KEY, d);
      write(sessionStorage, SESSION_KEY, { method: "local", id, name: p.name, at: now });
    },
    deleteProfile(id) { const d = db(); delete d.profiles[id]; write(localStorage, AUTH_KEY, d); try { localStorage.removeItem("htc.progress.v1:" + id); } catch (e) { /* ignore */ } },
    /** Azure Static Web Apps: who the server says is signed in, and their roles. */
    async swaMe() {
      if (!/^https?:$/.test(location.protocol)) return null;
      try { const r = await fetch("/.auth/me", { credentials: "same-origin" }); if (!r.ok) return null; const j = await r.json(); return j && j.clientPrincipal ? j.clientPrincipal : null; } catch (e) { return null; }
    },
    // ---- Owner (admin) mode on this device: a separate passphrase, set once, unlocked per tab.
    ownerSet: () => !!read(localStorage, OWNER_KEY),
    ownerUnlocked: () => !!read(sessionStorage, "htc.owner.unlocked"),
    async ownerSetup(pass) { if (String(pass).length < 12) throw new Error("Use at least 12 characters."); if (A.ownerSet()) throw new Error("An owner passphrase is already set on this device."); const salt = newSalt(); write(localStorage, OWNER_KEY, { salt, iter: ITER, hash: await derive(pass, salt, ITER) }); write(sessionStorage, "htc.owner.unlocked", true); },
    async ownerUnlock(pass) { const o = read(localStorage, OWNER_KEY); if (!o) throw new Error("No owner passphrase set."); if (!same(await derive(pass, o.salt, o.iter), o.hash)) throw new Error("That isn't the owner passphrase."); write(sessionStorage, "htc.owner.unlocked", true); },
  };
  HTC.auth = A;
  /** Admin: the server-assigned "admin" role (Azure), or owner mode unlocked on this device. */
  HTC.isAdmin = () => { const s = A.session(); return (s && s.method === "swa" && (s.roles || []).includes("admin")) || A.ownerUnlocked(); };

  // On the main app: send people to sign in when profiles exist on this device and nobody is signed in.
  if (document.documentElement.dataset.page === "app" && !document.documentElement.dataset.single) {
    const s = A.session();
    if (!s && A.required()) location.replace("signin.html" + (location.hash ? "?next=" + encodeURIComponent(location.hash) : ""));
  }
})(window.HTC = window.HTC || {});
