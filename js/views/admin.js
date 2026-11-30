// #admin: owner tools. Access: the "admin" role from Azure Static Web Apps sign-in (assigned by
// invitation in the Azure portal), or owner mode on this device (a separate passphrase).
// Everything here works on public course content and this browser's own data; there's no
// private server data to protect, so the page is about convenience, not secrecy.
(function (HTC) {
  "use strict";
  const { esc, $, $$ } = HTC;
  const A = () => HTC.auth;

  function gate(main) {
    const set = A().ownerSet();
    main.innerHTML = `<h1>Admin</h1>
<p class="lead muted">Owner tools: preview every stage, override placement, and see what content exists.</p>
<div class="grid2">
<section class="panel"><h2>On the hosted site (Azure)</h2><p class="small">Sign in with GitHub or Microsoft. The site owner gives your account the <code>admin</code> role in the Azure portal (Static Web App → Role management → Invite). The role comes from Azure's server, so it can't be faked by editing the page.</p><a class="btn" href="signin.html?next=%23admin">Go to sign in</a></section>
<section class="panel"><h2>Owner mode on this device</h2>
${set ? `<form id="own"><label class="field">Owner passphrase<input type="password" id="op" autocomplete="current-password" required></label><button class="btn primary" type="submit">Unlock admin</button></form>`
      : `<p class="small">No owner passphrase is set on this device yet. The first person to set one becomes the owner here. Use 12+ characters you don't use anywhere else.</p><form id="own"><label class="field">New owner passphrase<input type="password" id="op" minlength="12" autocomplete="new-password" required></label><label class="field">Again<input type="password" id="op2" minlength="12" autocomplete="new-password" required></label><button class="btn primary" type="submit">Set and unlock</button></form>`}
<p class="small muted" id="omsg" role="status"></p></section></div>`;
    $("#own", main).addEventListener("submit", async (e) => {
      e.preventDefault();
      const m = $("#omsg", main);
      try {
        if (set) await A().ownerUnlock($("#op", main).value);
        else { if ($("#op", main).value !== $("#op2", main).value) throw new Error("They don't match."); await A().ownerSetup($("#op", main).value); }
        HTC.views.admin(main);
      } catch (err) { m.textContent = err.message; }
    });
  }

  HTC.views.admin = (main) => {
    if (!HTC.isAdmin()) return gate(main);
    const st = HTC.data.stages;
    const courses = Object.entries(HTC.data.courses);
    const banks = {};
    HTC.data.quiz.forEach((q) => { const k = (q.obj || "Other").split(":")[0]; banks[k] = (banks[k] || 0) + 1; });
    const levels = (HTC.data.placementLevels || []).map((l, i) => [l, (HTC.data.placementBank || []).filter((q) => q.level === i).length]);
    const p = HTC.state.placement;
    const sess = A().session();
    main.innerHTML = `<h1>Admin</h1>
<p class="small muted">Signed in as ${esc(sess ? sess.name + " (" + sess.method + ")" : "owner on this device")}${A().ownerUnlocked() ? " · owner mode on" : ""}.</p>
<section class="panel"><h2 style="margin-top:0">Preview</h2>
<label class="chip"><input type="checkbox" id="unlockAll" ${HTC.settings.adminUnlockAll ? "checked" : ""}><span>Unlock every career stage on this device, whatever the placement</span></label>
<div class="row" style="margin-top:10px"><label class="field">Set my placement to<select id="ovr">${st.map((s, i) => `<option value="${i}" ${p && p.stage === i ? "selected" : ""}>${esc(s.title)}</option>`).join("")}</select></label><button class="btn" data-act="ovr">Apply</button><a class="btn ghost" href="#career">Open the career map</a></div></section>

<section class="panel" style="margin-top:14px"><h2 style="margin-top:0">Stages</h2>
<div class="scroll"><table><thead><tr><th>Stage</th><th>Job simulator</th><th>Courses</th><th>Free resources</th><th>Certifications</th></tr></thead><tbody>
${st.map((s) => `<tr><td><strong>${esc(s.title)}</strong></td><td>${s.status === "live" ? '<span class="ok-t">Live</span>' : "Planned"}</td><td>${(HTC.data.stageCourses[s.id] || []).length}</td><td>${(HTC.data.resources || []).filter((r) => r.stages.includes(s.id)).length}</td><td class="small">${esc(s.certs.map((c) => c.name).join(", "))}</td></tr>`).join("")}</tbody></table></div>
<p class="small muted">Help Desk has the full job simulator. Later stages have their courses, placement questions and resources; their simulators are on the roadmap.</p></section>

<div class="grid2" style="margin-top:14px">
<section class="panel"><h2 style="margin-top:0">Courses</h2><table><tbody>${courses.map(([k, c]) => `<tr><td><a href="#${k}">${esc(c.title)}</a></td><td class="num">${c.units.length} units</td><td class="num">${c.units.flatMap((u) => u.items).length} items</td></tr>`).join("")}</tbody></table></section>
<section class="panel"><h2 style="margin-top:0">Question banks</h2><table><tbody>${Object.entries(banks).map(([k, n]) => `<tr><td>${esc(k)}</td><td class="num">${n}</td></tr>`).join("")}</tbody></table>
<h3>Placement check</h3><table><tbody>${levels.map(([l, n]) => `<tr><td>${esc(l)}</td><td class="num">${n}</td></tr>`).join("")}</tbody></table></section></div>

<section class="panel" style="margin-top:14px"><h2 style="margin-top:0">Profiles on this device</h2>
${A().profiles().length ? `<table><tbody>${A().profiles().map((x) => `<tr><td>${esc(x.name)}</td><td class="small muted">created ${esc(String(x.created).slice(0, 10))}</td><td><button class="btn small ghost" data-del="${esc(x.id)}">Delete profile and its progress</button></td></tr>`).join("")}</tbody></table>` : `<p class="small muted">None. People are using guest mode.</p>`}
<div class="row" style="margin-top:10px"><button class="btn ghost" data-act="lock">Leave admin (lock owner mode)</button></div></section>`;
    $("#unlockAll", main).addEventListener("change", (e) => { HTC.settings.adminUnlockAll = e.target.checked; HTC.saveSettings(); HTC.toast && HTC.toast(e.target.checked ? "Every stage unlocked on this device" : "Stages follow placement again"); });
    $("[data-act=ovr]", main).addEventListener("click", () => { HTC.state.placement = Object.assign(HTC.state.placement || { level: "admin", certs: [], studying: [], goal: "", hours: "60", score: 0 }, { stage: Number($("#ovr", main).value), date: new Date().toISOString() }); HTC.save(); HTC.toast && HTC.toast("Placement set"); });
    let confirmId = null;
    $$("[data-del]", main).forEach((b) => b.addEventListener("click", () => { if (confirmId !== b.dataset.del) { confirmId = b.dataset.del; b.textContent = "Click again to delete"; return; } A().deleteProfile(b.dataset.del); HTC.views.admin(main); }));
    $("[data-act=lock]", main).addEventListener("click", () => { sessionStorage.removeItem("htc.owner.unlocked"); HTC.views.admin(main); });
  };
})(window.HTC);
