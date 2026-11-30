// Policies and procedures: the organization's IT policies, one standard operating procedure
// per ticket type, how scoring works, and the how-to articles.
(function (HTC) {
  "use strict";
  const { esc, $, $$ } = HTC;
  let sel = "POL-01";

  let query = "";
  const strip = (h) => String(h || "").replace(/<[^>]+>/g, " ");

  HTC.views.procedures = (main) => {
    const cats = ["Access", "Security", "Network", "Software", "Hardware"];
    const tplCat = (id) => (HTC.data.ticketTemplates.find((t) => t.id === id) || {}).cat;
    const item = HTC.policyById(sel) || HTC.data.sops.find((s) => s.id === sel) || HTC.kbById(sel);
    // Groups for the outline. Each one is a drop-down; only the open document's group starts open.
    const groups = [
      { name: "Policies", items: HTC.data.policies.map((p) => [p.id, p.title, p.id, p]) },
      ...cats.map((c) => ({ name: "Procedures: " + c, items: HTC.data.sops.filter((s) => tplCat(s.tpl) === c).map((s) => [s.id, s.title, s.priority.split(" ")[0], s]) })),
      { name: "How-to articles", items: HTC.data.kb.map((a) => [a.id, a.title, a.area, a]) },
      { name: "The simulator", items: [["scoring", "How tickets are scored", "", { title: "How tickets are scored scoring points hints pass" }]] },
    ];
    const total = groups.reduce((n, g) => n + g.items.length, 0);
    main.innerHTML = `
<div class="pagehead"><div><h1>Policies and procedures</h1>
<p class="lead">How this organization's IT help desk works. <strong>Policies</strong> say what must always happen. <strong>Procedures</strong> (SOPs) walk through one kind of ticket step by step.</p></div></div>
<div class="course">
  <nav class="outline doc-outline" aria-label="Policies and procedures">
    <label class="field doc-search"><span class="sr-only">Search policies and procedures</span><input id="docQ" type="search" placeholder="Search: password, VPN, printer, phishing…" value="${esc(query)}" autocomplete="off"></label>
    <p class="small muted" id="docCount" aria-live="polite"></p>
    ${groups.map((g) => `<details class="doc-group" ${g.items.some(([id]) => id === sel) ? "open" : ""}><summary>${esc(g.name)} <span class="small muted" data-n>${g.items.length}</span></summary>
      ${g.items.map(([id, title, tag, obj]) => btn(id, title, tag, obj)).join("")}</details>`).join("")}
    <p class="small muted" id="docNone" hidden>No matches. Try a shorter word, like "reset" or "wifi".</p>
  </nav>
  <article class="card-learn doc" id="doc"></article>
</div>`;
    const doc = $("#doc", main);
    if (sel === "scoring") doc.innerHTML = scoringHtml();
    else if (item && item.steps) doc.innerHTML = HTC.sopHtml(item);
    else if (item && item.id.startsWith("POL")) doc.innerHTML = `<p class="sop-code">${esc(item.id)}</p><h2 style="margin-top:0">${esc(item.title)}</h2>${item.body}`;
    else if (item) doc.innerHTML = `<p class="sop-code">${esc(item.area)}</p><h2 style="margin-top:0">${esc(item.title)}</h2>${item.body}`;
    // Reading a policy or procedure for the first time earns a little XP.
    HTC.state.read = HTC.state.read || {};
    if (!HTC.state.read[sel]) { HTC.state.read[sel] = new Date().toISOString().slice(0, 10); HTC.award(HTC.XP.readDoc); }
    $$("[data-doc]", main).forEach((b) => b.addEventListener("click", () => { sel = b.dataset.doc; HTC.views.procedures(main); $("#doc", main).scrollIntoView({ block: "nearest" }); }));

    // Search filters the outline in place (every word must match the title or the text) and opens matching groups.
    const filter = () => {
      const words = query.toLowerCase().split(/\s+/).filter(Boolean);
      let shown = 0;
      $$(".doc-group", main).forEach((g) => {
        let n = 0;
        $$("[data-doc]", g).forEach((b) => { const ok = words.every((w) => b.dataset.text.includes(w)); b.hidden = !ok; if (ok) n++; });
        g.hidden = !n; $("[data-n]", g).textContent = n;
        if (words.length) g.open = n > 0;
        shown += n;
      });
      $("#docCount", main).textContent = words.length ? shown + " of " + total + " match" : total + " documents";
      $("#docNone", main).hidden = shown > 0;
    };
    const qi = $("#docQ", main);
    qi.addEventListener("input", () => { query = qi.value; filter(); });
    filter();

    function btn(id, title, tag, obj) {
      const text = (title + " " + tag + " " + strip(obj.body) + " " + strip(JSON.stringify(obj.steps || ""))).toLowerCase().replace(/\s+/g, " ").slice(0, 4000);
      return `<button data-doc="${esc(id)}" data-text="${esc(text)}" aria-current="${sel === id}"><span class="st"></span><span>${esc(title)}</span><span class="small muted">${esc(tag)}</span></button>`;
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
