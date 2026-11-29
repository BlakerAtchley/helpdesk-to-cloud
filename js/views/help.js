// Help: how the simulator works, how grading works, and the full knowledge base.
(function (HTC) {
  "use strict";
  const { esc, $, $$ } = HTC;
  let open = null;

  HTC.views.help = (main) => {
    main.innerHTML = `
<h1>Help</h1>
<p class="muted">Everything you need when you're stuck. Ticket-specific hints live in the Hints tab inside each ticket.</p>
<div class="grid2">
  <section>
    <h2>Getting started</h2>
    <ol>
      <li>Open the <a href="#helpdesk">Help Desk queue</a> and pick a ticket.</li>
      <li>Read it like a technician: who's affected, how badly, and what changed?</li>
      <li>Use the tools: <strong>Directory</strong> for accounts, <strong>Remote Desktop</strong> for the user's PC, and the <strong>Knowledge base</strong> for how-tos.</li>
      <li>Fix it, or escalate it if Tier 1 can't or shouldn't.</li>
      <li>Set the ticket type and priority, write notes, then resolve or escalate.</li>
    </ol>
    <h2>How tickets are scored</h2>
    <table><tbody>
      <tr><td>Classification</td><td>Incident or service request, and the right priority</td><td class="num">20</td></tr>
      <tr><td>Fix</td><td>The problem is actually solved, or escalated to the right team</td><td class="num">50</td></tr>
      <tr><td>Security</td><td>Identity checked before account changes, permission asked before remote sessions, least privilege</td><td class="num">15</td></tr>
      <tr><td>Documentation</td><td>Notes say what you found, did and confirmed</td><td class="num">15</td></tr>
    </tbody></table>
    <p class="small muted">70 or more passes. Hints cost 3 points each and the full solution costs 20.</p>
    <h2>Mastering a stage</h2>
    <p>Help Desk mastery needs 20 passed tickets, an average of 85 over your last 20, at least 2 passes in every category, and 80% on the knowledge check. Then the next stage powers on in the career map.</p>
    <h2>Practice tracks</h2>
    <p>Linux and Cisco lessons run in a simulated terminal: type commands and press Enter, and each step ticks off as you complete it. Python lessons run real Python in your browser; the first run downloads Python (about 10 MB).</p>
    <h2>AI coach (optional)</h2>
    <p>Inside Claude, the coach works without setup. Elsewhere, add your own Anthropic API key in Settings. The key stays in your browser and is sent only to Anthropic. The simulator works fully without AI.</p>
  </section>
  <section>
    <h2>Knowledge base</h2>
    <ul class="lessons">${HTC.data.kb.map((a) => `<li><button data-kb="${a.id}" aria-expanded="${open === a.id}"><span>${esc(a.title)}</span><span class="small muted">${esc(a.area)}</span></button>${open === a.id ? `<article class="panel" style="margin-top:6px">${a.body}</article>` : ""}</li>`).join("")}</ul>
  </section>
</div>`;
    $$("[data-kb]", main).forEach((b) => b.addEventListener("click", () => { open = open === b.dataset.kb ? null : b.dataset.kb; HTC.views.help(main); }));
  };
})(window.HTC);
