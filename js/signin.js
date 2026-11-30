// The sign-in page. Human check for creating a profile: a word sum, a hidden field that people
// never fill in but bots do, and a minimum time on the page. Signing in to an existing profile is
// slowed by PBKDF2 and locked after repeated wrong passwords (see auth.js).
(function (HTC) {
  "use strict";
  const A = HTC.auth;
  const $ = (s) => document.querySelector(s);
  const params = new URLSearchParams(location.search);
  const next = () => "index.html" + (/^#[\w-]+$/.test(params.get("next") || "") ? params.get("next") : "");
  const say = (t, bad) => { const m = $("#msg"); m.textContent = t; m.classList.toggle("bad", !!bad); };
  const opened = Date.now();

  if (params.get("out")) { A.signOut(); say("You're signed out."); }

  // Word sum: "seven plus four". Written as words so simple bots can't just evaluate it.
  const W = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  const a = 2 + (crypto.getRandomValues(new Uint8Array(1))[0] % 8), b = 1 + (crypto.getRandomValues(new Uint8Array(1))[0] % 8);
  $("#hq").textContent = "What is " + W[a] + " plus " + W[b] + "? (Type the number.)";

  // Names: letters, numbers and spaces only. Anything else is removed as it's typed.
  document.querySelectorAll(".name-only").forEach((i) => i.addEventListener("input", () => { const v = i.value.replace(/[^A-Za-z0-9 ]/g, "").replace(/ {2,}/g, " "); if (v !== i.value) { i.value = v; say("Names can use letters, numbers and spaces only.", true); } }));
  if (!A.profiles().length) $("#createBox").open = true;

  $("#inForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    say("Checking…");
    if (!A.nameOk($("#inName").value)) return say("Names can use letters, numbers and spaces only.", true);
    try { await A.signIn($("#inName").value, $("#inPass").value); location.replace(next()); }
    catch (err) { $("#inPass").value = ""; say(err.message, true); }
  });

  $("#newForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if ($("#website").value) return say("Something went wrong. Please try again.", true); // honeypot filled: a bot
    if (Date.now() - opened < 2500) return say("That was very fast. Take a second and try again.", true);
    if (Number($("#ha").value) !== a + b) return say("The check answer isn't right. Try again.", true);
    if ($("#newPass").value !== $("#newPass2").value) return say("The two passwords don't match.", true);
    say("Creating your profile…");
    try { await A.create($("#newName").value, $("#newPass").value); location.replace(next()); }
    catch (err) { say(err.message, true); }
  });

  // Claude artifact: sign in with the Claude account the viewer is already using.
  if (A.inArtifact()) {
    $("#claude").hidden = false;
    $("#claudeGo").addEventListener("click", async () => {
      say("Connecting to your Claude account…");
      try { await A.claudeSignIn(); location.replace(next()); } catch (err) { say(err.message, true); }
    });
  }
  if (!HTC.store.persistent) say("This browser is blocking storage on this page, so a profile on this device can't be kept here." + (A.inArtifact() ? " Use Continue with Claude instead: your progress is saved to your Claude account." : " Progress will last for this visit only."), true);

  $("#guest").addEventListener("click", () => { A.guest(); location.replace(next()); });

  // On Azure Static Web Apps, offer GitHub/Microsoft sign-in, and if already signed in there,
  // start a session with the server-provided roles.
  A.swaMe().then((me) => {
    if (me === null && !/^https?:$/.test(location.protocol)) return;
    fetch("/.auth/me").then((r) => { if (r.ok) $("#swa").hidden = false; }).catch(() => {});
    if (me && me.userId) {
      HTC.store.session.setItem("htc.session.v1", JSON.stringify({ method: "swa", id: String(me.userId).slice(0, 40), name: me.userDetails || "Signed in", roles: me.userRoles || [], provider: me.identityProvider, at: Date.now() }));
      say("Signed in as " + (me.userDetails || "your account") + ".");
      if (!params.get("out")) location.replace(next());
    }
  });
  $("#swaGithub").href = "/.auth/login/github?post_login_redirect_uri=" + encodeURIComponent("/signin.html");
  $("#swaAad").href = "/.auth/login/aad?post_login_redirect_uri=" + encodeURIComponent("/signin.html");
})(window.HTC);
