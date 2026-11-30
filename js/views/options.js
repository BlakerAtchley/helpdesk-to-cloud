// Settings: name, AI coach, backup/restore, reset.
(function (HTC) {
  "use strict";
  const { esc, $ } = HTC;

  HTC.views.options = (main) => {
    main.innerHTML = `
<h1>Settings</h1>
<section class="panel" style="max-width:720px">
  <h2 style="margin-top:0">Your name</h2>
  <label class="field">Shown on your profile and practice certificates<input type="text" id="nm" value="${esc(HTC.state.name)}" maxlength="60"></label>
  <div class="row" style="margin-top:10px"><button class="btn primary" id="saveName">Save name</button></div>
</section>
<section class="panel" style="max-width:720px;margin-top:16px">
  <h2 style="margin-top:0">AI coach and AI caller</h2>
  <p class="small">AI is optional. It powers the hint coach and lets you chat with ticket callers in your own words. Without it, callers use scripted replies.</p>
  <p id="aiState" class="small muted">Checking…</p>
  <label class="field">Anthropic API key (optional)<input type="password" id="key" value="${esc(HTC.settings.aiKey)}" autocomplete="off" placeholder="sk-ant-…"></label>
  <label class="field" style="margin-top:10px">Model<input type="text" id="model" value="${esc(HTC.settings.aiModel)}"></label>
  <p class="small muted">Your key is stored only in this browser and sent only to api.anthropic.com. Each hint costs a fraction of a cent on your own account. Leave it blank to use the simulator without AI.</p>
  <label class="field" style="margin-top:10px">Ticket chat
    <select id="chatMode"><option value="auto" ${HTC.settings.chatMode !== "scripted" ? "selected" : ""}>Use AI for callers when available</option><option value="scripted" ${HTC.settings.chatMode === "scripted" ? "selected" : ""}>Always use scripted callers (no AI)</option></select></label>
  <div class="row" style="margin-top:10px"><button class="btn primary" id="saveKey">Save AI settings</button><button class="btn" id="clearKey">Remove key</button></div>
</section>
<section class="panel" style="max-width:720px;margin-top:16px">
  <h2 style="margin-top:0">Course hints</h2>
  <label class="row"><input type="checkbox" id="stepHints" ${HTC.settings.stepHints ? "checked" : ""}> Show step-by-step hints and solutions in Linux, Python and CCNA lessons</label>
  <p class="small muted">Off by default, so you try first. You can also switch this inside any challenge.</p>
</section>
<section class="panel" style="max-width:720px;margin-top:16px">
  <h2 style="margin-top:0">Back up or move your progress</h2>
  <p class="small muted">Progress is saved ${HTC.syncStatus === "account" ? "to your Claude account and this browser" : "in this browser"}. To move it to another browser, copy it here and paste it there.</p>
  <textarea id="bk" style="min-height:120px" spellcheck="false" placeholder="Paste a backup here to restore it"></textarea>
  <div class="row" style="margin-top:10px"><button class="btn" id="exp">Show my backup</button><button class="btn" id="copy">Copy backup</button><button class="btn" id="imp">Restore from pasted backup</button></div>
  <p class="small" id="bkMsg" role="alert"></p>
</section>
<section class="panel" style="max-width:720px;margin-top:16px">
  <h2 style="margin-top:0">Start over</h2>
  <p class="small muted">Erases every ticket, ticket record, quiz score and lesson. This can't be undone unless you copied a backup first.</p>
  <div class="row"><button class="btn danger" id="reset">Erase my progress</button></div>
  <div id="confirm"></div>
</section>`;

    HTC.ai.provider().then((p) => {
      $("#aiState", main).textContent = p === "claude" ? "Running inside Claude: the coach works without a key." : p === "key" ? "The coach uses your API key." : "The coach is off.";
    });
    $("#stepHints", main).addEventListener("change", (e) => { HTC.settings.stepHints = e.target.checked; HTC.saveSettings(); HTC.toast("Step-by-step hints " + (e.target.checked ? "on" : "off")); });
    $("#saveName", main).addEventListener("click", () => { HTC.state.name = $("#nm", main).value.trim(); HTC.save(); HTC.renderWho(); HTC.toast("Name saved"); });
    $("#saveKey", main).addEventListener("click", () => { HTC.settings.aiKey = $("#key", main).value.trim(); HTC.settings.aiModel = $("#model", main).value.trim() || "claude-haiku-5-5"; HTC.settings.chatMode = $("#chatMode", main).value; HTC.saveSettings(); HTC.toast("AI settings saved"); HTC.views.options(main); });
    $("#clearKey", main).addEventListener("click", () => { HTC.settings.aiKey = ""; HTC.saveSettings(); HTC.toast("Key removed"); HTC.views.options(main); });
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
