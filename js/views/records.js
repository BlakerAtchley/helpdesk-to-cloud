// Ticket records: every ticket you've closed, with what you did next to how the
// organization's procedure says it should be done. Like a real ticketing system's history.
(function (HTC) {
  "use strict";
  const { esc, $, $$ } = HTC;
  let filter = { cat: "", result: "" };

  const typeName = (t) => (t === "incident" ? "Incident" : t === "request" ? "Service request" : "—");

  function recordHtml(h, open) {
    const sop = HTC.sopFor(h.tpl);
    const y = h.yours || {};
    const e = h.expected || {};
    const outcome = (a, team) => (a === "escalate" ? "Escalated to " + (team || "?") : "Resolved");
    const expOutcome = e.escalate ? "Escalated to " + e.escalate : "Resolved";
    const match = (ok) => (ok ? `<span class="ok-t">✓</span>` : `<span class="bad-t">✗</span>`);
    return `<details class="record" ${open ? "open" : ""} data-id="${esc(h.id || "")}">
<summary><span><strong>${esc(h.title)}</strong><br><span class="small muted">${esc(h.id || "")} · ${esc(h.cat)} · ${esc(h.requester || "")} · ${esc(HTC.fmtDate(h.date))}${h.training ? " · training" : ""}</span></span>
<span class="pill ${h.passed ? "good" : "bad"}">${h.score}/100</span></summary>
<div class="body">
  ${h.body ? `<p class="small muted" style="margin-bottom:4px">What the user reported</p><p style="white-space:pre-wrap">${esc(h.body)}</p>` : ""}
  ${h.yours ? `<div class="scroll"><table><thead><tr><th></th><th>What you did</th><th>Procedure</th><th></th></tr></thead><tbody>
    <tr><td>Type</td><td>${esc(typeName(y.type))}</td><td>${esc(typeName(e.type))}</td><td>${match(y.type === e.type)}</td></tr>
    <tr><td>Priority</td><td>${esc(y.priority || "—")}</td><td>${esc((e.priorities || []).join(" or "))}</td><td>${match((e.priorities || []).includes(y.priority))}</td></tr>
    <tr><td>Outcome</td><td>${esc(outcome(y.action, y.team))}</td><td>${esc(expOutcome)}</td><td>${match(outcome(y.action, y.team) === expOutcome)}</td></tr>
  </tbody></table></div>` : `<p class="small muted">This record is from an older version, before details were saved.</p>`}
  <div class="grid2" style="margin-top:14px">
    <div>
      <h3>Your actions, in order</h3>
      ${h.actions && h.actions.length ? `<ol class="small">${h.actions.map((a) => `<li>${esc(a)}</li>`).join("")}</ol>` : `<p class="small muted">No tool actions.</p>`}
      <h3>Your work notes</h3>
      <p class="small" style="white-space:pre-wrap">${esc(y.notes || "")}</p>
      ${h.chat && h.chat.length ? `<h3>Chat log</h3><div class="chat-log" style="max-height:260px;border:1px solid var(--line);border-radius:8px">${h.chat.map((m) => m.from === "sys" ? `<div class="msg sys">${esc(m.text)}</div>` : `<div class="msg ${m.from}">${esc(m.text)}</div>`).join("")}</div>` : ""}
    </div>
    <div>
      <h3>How it's supposed to be done</h3>
      <div class="panel">${sop ? HTC.sopHtml(sop) : `<p class="muted">No procedure on file.</p>`}</div>
      ${h.fb ? `<h3>Feedback</h3><ul class="fb small">${h.fb.map(([k, t]) => `<li class="${k}">${k === "ok" ? "✓" : "✗"} ${esc(t)}</li>`).join("")}</ul>` : ""}
      ${h.lines ? `<p class="small muted">${h.lines.map((l) => esc(l[0]) + " " + l[1] + (l[2] ? "/" + l[2] : "")).join(" · ")}</p>` : ""}
    </div>
  </div>
</div></details>`;
  }

  HTC.views.records = (main) => {
    const all = HTC.state.helpdesk.history.slice().reverse();
    const list = all.filter((h) => (!filter.cat || h.cat === filter.cat) && (!filter.result || (filter.result === "pass" ? h.passed : !h.passed)));
    const openId = HTC.recordsOpen;
    HTC.recordsOpen = null;
    main.innerHTML = `
<div class="pagehead"><div><h1>Ticket records</h1>
<p class="lead">Every ticket you've closed, with your chat, actions and notes next to the procedure it should follow. Use it to review mistakes and see how the work is supposed to be done.</p></div></div>
${all.length ? `<div class="row" style="margin-bottom:12px">
  <label class="field" style="min-width:180px">Category<select id="fc"><option value="">All</option>${["Access", "Network", "Hardware", "Software", "Security"].map((c) => `<option ${filter.cat === c ? "selected" : ""}>${c}</option>`).join("")}</select></label>
  <label class="field" style="min-width:180px">Result<select id="fr"><option value="">All</option><option value="pass" ${filter.result === "pass" ? "selected" : ""}>Passed</option><option value="fail" ${filter.result === "fail" ? "selected" : ""}>Needs review</option></select></label>
  <p class="small muted" style="align-self:flex-end;margin:0 0 10px">${list.length} of ${all.length} tickets</p>
</div>
${list.map((h, i) => recordHtml(h, openId ? h.id === openId : i === 0)).join("") || `<p class="muted">No tickets match these filters.</p>`}`
      : `<div class="callout"><p style="margin:0">No records yet. Close a ticket in the <a href="#helpdesk">Help Desk queue</a> and it appears here, next to the official procedure.</p></div>`}
<h2>All procedures</h2>
<p>Read the full policies and every standard operating procedure on the <a href="#procedures">Policies and procedures</a> page.</p>`;
    const fc = $("#fc", main), fr = $("#fr", main);
    if (fc) fc.addEventListener("change", () => { filter.cat = fc.value; HTC.views.records(main); });
    if (fr) fr.addEventListener("change", () => { filter.result = fr.value; HTC.views.records(main); });
    if (openId) { const d = $$(".record", main).find((x) => x.dataset.id === openId); if (d) d.scrollIntoView({ block: "start" }); }
  };
})(window.HTC);
