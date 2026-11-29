// Policies and procedures: the organization's IT policies, one standard operating procedure
// per ticket type, how scoring works, and the how-to articles.
(function (HTC) {
  "use strict";
  const { esc, $, $$ } = HTC;
  let sel = "POL-01";

  HTC.views.procedures = (main) => {
    const cats = ["Access", "Security", "Network", "Software", "Hardware"];
    const tplCat = (id) => (HTC.data.ticketTemplates.find((t) => t.id === id) || {}).cat;
    const item = HTC.policyById(sel) || HTC.data.sops.find((s) => s.id === sel) || HTC.kbById(sel);
    main.innerHTML = `
<div class="pagehead"><div><h1>Policies and procedures</h1>
<p class="lead">How this organization's IT help desk works. <strong>Policies</strong> say what must always happen. <strong>Procedures</strong> (SOPs) walk through one kind of ticket step by step.</p></div></div>
<div class="course">
  <nav class="outline" aria-label="Policies and procedures">
    <p class="unit-name">Policies</p>
    ${HTC.data.policies.map((p) => btn(p.id, p.title, p.id)).join("")}
    ${cats.map((c) => `<p class="unit-name">Procedures: ${esc(c)}</p>${HTC.data.sops.filter((s) => tplCat(s.tpl) === c).map((s) => btn(s.id, s.title, s.priority.split(" ")[0])).join("")}`).join("")}
    <p class="unit-name">How-to articles</p>
    ${HTC.data.kb.map((a) => btn(a.id, a.title, a.area)).join("")}
    <p class="unit-name">The simulator</p>
    ${btn("scoring", "How tickets are scored", "")}
  </nav>
  <article class="card-learn doc" id="doc"></article>
</div>`;
    const doc = $("#doc", main);
    if (sel === "scoring") doc.innerHTML = scoringHtml();
    else if (item && item.steps) doc.innerHTML = HTC.sopHtml(item);
    else if (item && item.id.startsWith("POL")) doc.innerHTML = `<p class="sop-code">${esc(item.id)}</p><h2 style="margin-top:0">${esc(item.title)}</h2>${item.body}`;
    else if (item) doc.innerHTML = `<p class="sop-code">${esc(item.area)}</p><h2 style="margin-top:0">${esc(item.title)}</h2>${item.body}`;
    $$("[data-doc]", main).forEach((b) => b.addEventListener("click", () => { sel = b.dataset.doc; HTC.views.procedures(main); $("#doc", main).scrollIntoView({ block: "nearest" }); }));

    function btn(id, title, tag) {
      return `<button data-doc="${esc(id)}" aria-current="${sel === id}"><span class="st"></span><span>${esc(title)}</span><span class="small muted">${esc(tag)}</span></button>`;
    }
  };

  function scoringHtml() {
    return `<h2 style="margin-top:0">How tickets are scored</h2>
<table><tbody>
<tr><td>Classification</td><td>Incident or service request, and the right priority</td><td class="num">20</td></tr>
<tr><td>Fix</td><td>The problem is actually solved, or escalated to the right team</td><td class="num">50</td></tr>
<tr><td>Security</td><td>Identity checked by asking the caller before account changes, permission asked before remote sessions, least privilege, no passwords in notes</td><td class="num">15</td></tr>
<tr><td>Documentation</td><td>Notes say what you found, did and confirmed</td><td class="num">15</td></tr>
</tbody></table>
<p>70 or more passes. Each hint costs 3 points and the full solution costs 20.</p>
<h3>Mastering the Help Desk stage</h3>
<p>20 passed tickets, an average of 85 over your last 20, at least 2 passes in every category, and 80% on the knowledge check. Then the next stage powers on in the career map.</p>`;
  }
})(window.HTC);
