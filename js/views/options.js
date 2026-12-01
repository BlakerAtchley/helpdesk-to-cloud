// Settings: name, AI coach, backup/restore, reset.
(function (HTC) {
  "use strict";
  const { esc, $, $$ } = HTC;

  HTC.views.options = (main) => {
    main.innerHTML = `
<h1>Settings</h1>
<section class="panel" style="max-width:720px">
  <h2 style="margin-top:0">Your name</h2>
  <label class="field">Shown on your profile and practice certificates<input type="text" id="nm" value="${esc(HTC.state.name)}" maxlength="60"></label>
  <div class="row" style="margin-top:10px"><button class="btn primary" id="saveName">Save name</button></div>
</section>
<section class="panel" style="max-width:720px;margin-top:16px">
  <h2 style="margin-top:0">Appearance</h2>
  <p class="small muted" style="margin-top:0">Theme, background and layout. Saved in this browser and applied right away.</p>
  <div class="appearance">${Object.entries(HTC.APPEARANCE).map(([k, opts]) => `<label class="field">${{ theme: "Theme", bg: "Background", width: "Page width", density: "Spacing", text: "Text size" }[k]}<select data-ui="${k}">${opts.map(([v, l]) => `<option value="${v}" ${(document.documentElement.getAttribute(k === "theme" ? "data-theme" : "data-" + k) === v) ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`).join("")}</div>
  <div class="row" style="margin-top:10px"><button class="btn small ghost" data-act="uireset">Back to the defaults</button></div>
</section>
<section class="panel" style="max-width:720px;margin-top:16px">
  <h2 style="margin-top:0">Pair your Claude</h2>
  <p class="small">AI is optional. It powers the hint coach and lets you chat with ticket callers in your own words. It uses <strong>your own Claude account</strong>: no API key, nothing to copy. Without it, callers use scripted replies.</p>
  <p id="aiState" class="small muted">Checking…</p>
  <ol class="small pair-steps"><li>In another tab, <a href="https://claude.ai/login" target="_blank" rel="noopener noreferrer">sign in to Claude</a>, the same way you'd sign in to your email.</li><li><a href="${esc(HTC.CLAUDE_URL)}" target="_blank" rel="noopener noreferrer">Open HelpDesk to Cloud in Claude</a>. Bookmark it.</li><li>Use the simulator from that tab. Your progress there is saved with your Claude account.</li></ol>
  <label class="field" style="margin-top:10px">Ticket chat
    <select id="chatMode"><option value="auto" ${HTC.settings.chatMode !== "scripted" ? "selected" : ""}>Use AI for callers when available</option><option value="scripted" ${HTC.settings.chatMode === "scripted" ? "selected" : ""}>Always use scripted callers (no AI)</option></select></label>
  <div class="row" style="margin-top:10px"><button class="btn primary" id="saveKey">Save</button></div>
</section>
<section class="panel" style="max-width:720px;margin-top:16px">
  <h2 style="margin-top:0">Course hints</h2>
  <label class="row"><input type="checkbox" id="stepHints" ${HTC.settings.stepHints ? "checked" : ""}> Show step-by-step hints and solutions in every course</label>
  <p class="small muted">Off by default, so you try first. You can also switch this inside any challenge.</p>
</section>
<section class="panel" style="max-width:720px;margin-top:16px" id="data">
  <h2 style="margin-top:0">Your progress and data</h2>
  <p class="small">Everything saves automatically as you go: tickets and ticket records, quiz scores, every lesson, XP and your streak. It's stored ${HTC.syncStatus === "account" ? "<strong>in your Claude account</strong> (and this browser), so it follows you to other devices" : "<strong>in this browser</strong> on this device"}. Clearing your browser's site data erases it, so keep a backup file.</p>
  <div class="row"><button class="btn primary" id="dl">Download a backup file</button><label class="btn" for="upl">Restore from a backup file</label><input type="file" id="upl" accept=".json,application/json" hidden></div>
  <details style="margin-top:12px"><summary class="small">Or copy and paste instead</summary>
    <textarea id="bk" style="min-height:120px;margin-top:8px" spellcheck="false" placeholder="Paste a backup here to restore it"></textarea>
    <div class="row" style="margin-top:10px"><button class="btn" id="exp">Show my backup</button><button class="btn" id="copy">Copy backup</button><button class="btn" id="imp">Restore from pasted backup</button></div>
  </details>
  ${(() => { const b = HTC.updateBackup && HTC.updateBackup(); return b ? `<p class="small muted">Automatic backup from before the last update (${esc(String(b.from))}, ${esc(new Date(b.at).toLocaleString())}): <button class="btn small" id="undoUpd">Restore it</button></p>` : ""; })()}
  <p class="small" id="bkMsg" role="alert"></p>
</section>
<section class="panel" style="max-width:720px;margin-top:16px">
  <h2 style="margin-top:0">Reset one category</h2>
  <p class="small muted">Start a single area over without touching the rest. Each reset asks you to confirm first.</p>
  <div class="reset-list" id="resets"></div>
</section>
<section class="panel" style="max-width:720px;margin-top:16px">
  <h2 style="margin-top:0">Start over completely</h2>
  <p class="small muted">Erases every ticket, ticket record, quiz score, lesson, XP and streak. This can't be undone unless you downloaded a backup first.</p>
  <div class="row"><button class="btn danger" id="reset">Erase all my progress</button></div>
  <div id="confirm"></div>
</section>`;

    HTC.ai.provider().then((p) => {
      { const el = $("#aiState", main); el.textContent = p === "claude" ? "✓ Paired: you're in Claude, so the coach and callers use your Claude account." : "Not paired here. Follow the steps below to use your Claude."; el.className = "small " + (p === "claude" ? "ok-t" : "muted"); }
    });
    $("#stepHints", main).addEventListener("change", (e) => { HTC.settings.stepHints = e.target.checked; HTC.saveSettings(); HTC.toast("Step-by-step hints " + (e.target.checked ? "on" : "off")); });
    $("#saveName", main).addEventListener("click", () => { HTC.state.name = $("#nm", main).value.trim(); HTC.save(); HTC.renderWho(); HTC.toast("Name saved"); });
    $$("[data-ui]", main).forEach((sel) => sel.addEventListener("change", () => { HTC.settings["ui_" + sel.dataset.ui] = sel.value; HTC.saveSettings(); HTC.applyAppearance(HTC.settings); }));
    $("[data-act=uireset]", main).addEventListener("click", () => { Object.keys(HTC.APPEARANCE).forEach((k) => delete HTC.settings["ui_" + k]); HTC.saveSettings(); HTC.applyAppearance(HTC.settings); HTC.views.options(main); });
    $("#saveKey", main).addEventListener("click", () => { HTC.settings.chatMode = $("#chatMode", main).value; HTC.saveSettings(); HTC.toast("Saved"); HTC.views.options(main); });
    // ---- backup files ----
    const undo = $("#undoUpd", main);
    if (undo) undo.addEventListener("click", () => { try { HTC.restoreUpdateBackup(); HTC.renderWho(); $("#bkMsg", main).textContent = "Progress restored from the automatic backup."; } catch (err) { $("#bkMsg", main).textContent = err.message; } });
    $("#dl", main).addEventListener("click", () => {
      try {
        const blob = new Blob([HTC.exportProgress()], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = HTC.backupName();
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        $("#bkMsg", main).textContent = "Backup downloaded as " + HTC.backupName() + ". If nothing downloaded, use copy and paste below.";
      } catch (e) { $("#bkMsg", main).textContent = "This browser blocked the download. Use copy and paste below instead."; }
    });
    $("#upl", main).addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => { try { HTC.importProgress(String(r.result)); HTC.renderWho(); $("#bkMsg", main).textContent = "Progress restored from " + f.name + "."; } catch (err) { $("#bkMsg", main).textContent = "Couldn't restore: " + err.message; } };
      r.readAsText(f);
    });
    // ---- one-category resets ----
    const tr = HTC.state.tracks;
    const cats = [{ id: "helpdesk", name: "Help Desk", what: HTC.state.helpdesk.history.length + " tickets, their records, quiz scores and the training ticket" }]
      .concat((HTC.tracks || []).filter((t) => HTC.data.courses[t]).map((t) => { const items = HTC.data.courses[t].units.flatMap((u) => u.items); return { id: t, name: HTC.data.courses[t].title + " course", what: items.filter((x) => tr[t] && tr[t][x.id]).length + " of " + items.length + " lessons and projects done (XP you earned stays)" }; }))
      .concat([{ id: "xp", name: "XP, streak and badges", what: HTC.state.xp + " XP, " + HTC.state.streak.days + "-day streak, " + Object.keys(HTC.state.badges || {}).length + " badges" }, { id: "settings", name: "Settings", what: "Hint setting, chat mode, theme and layout" }]);
    $("#resets", main).innerHTML = cats.map((c) => `<div class="reset-row"><div><strong>${esc(c.name)}</strong><p class="small muted">${esc(c.what)}</p></div><button class="btn small" data-reset="${c.id}">Reset</button></div>`).join("");
    main.querySelectorAll("[data-reset]").forEach((b) => b.addEventListener("click", () => {
      if (b.dataset.armed) {
        HTC.resetCategory(b.dataset.reset);
        if (b.dataset.reset === "helpdesk") Object.assign(HTC.hdSession, { world: null, queue: [], mine: [], activeId: null, tool: "queue", result: null });
        if (HTC.learnSession && HTC.learnSession[b.dataset.reset]) HTC.learnSession[b.dataset.reset] = { view: "map" };
        HTC.renderWho(); HTC.toast(cats.find((c) => c.id === b.dataset.reset).name + " reset");
        HTC.views.options(main);
        return;
      }
      b.dataset.armed = "1"; b.textContent = "Click again to confirm"; b.classList.add("danger");
      setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = "Reset"; b.classList.remove("danger"); } }, 4000);
    }));
    $("#exp", main).addEventListener("click", () => { $("#bk", main).value = HTC.exportProgress(); });
    $("#copy", main).addEventListener("click", () => HTC.copy(HTC.exportProgress()));
    $("#imp", main).addEventListener("click", () => {
      try { HTC.importProgress($("#bk", main).value); HTC.renderWho(); $("#bkMsg", main).textContent = "Progress restored."; }
      catch (e) { $("#bkMsg", main).textContent = "Couldn't restore: " + e.message; }
    });
    $("#reset", main).addEventListener("click", () => {
      $("#confirm", main).innerHTML = `<div class="hint"><p>Erase all progress? This can't be undone.</p><div class="row"><button class="btn danger" id="yes">Yes, erase it</button><button class="btn" id="no">Keep my progress</button></div></div>`;
      $("#yes", main).addEventListener("click", () => { HTC.resetAll(); Object.assign(HTC.hdSession, { world: null, queue: [], mine: [], activeId: null, tool: "queue", result: null }); HTC.renderWho(); HTC.toast("Progress erased"); HTC.views.options(main); });
      $("#no", main).addEventListener("click", () => ($("#confirm", main).innerHTML = ""));
    });
  };
})(window.HTC);
