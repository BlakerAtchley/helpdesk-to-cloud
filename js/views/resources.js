// #resources: free outside study material, grouped by career stage, with a search box.
(function (HTC) {
  "use strict";
  const { esc, $ } = HTC;
  HTC.views.resources = (main) => {
    const q = (HTC.resQ || "").toLowerCase().trim();
    const list = HTC.data.resources.filter((r) => !q || (r.name + " " + r.what + " " + r.kind).toLowerCase().includes(q));
    main.innerHTML = `<h1>Free study resources</h1>
<p class="lead muted">Free courses, books and labs from other sites, grouped by the career stage they help most. They're extra study alongside this simulator's courses. Links open on the provider's site in a new tab; check what's currently free there.</p>
<label class="entra-search" style="margin-bottom:12px"><input type="search" id="resQ" value="${esc(HTC.resQ || "")}" placeholder="Search: Messer, Azure, CCNA, Linux, Python…" aria-label="Search resources"></label>
${HTC.data.stages.map((s) => { const mine = list.filter((r) => r.stages[0] === s.id); return mine.length ? `<details class="doc-group" open><summary>${esc(s.title)} <span class="small muted">${mine.length}</span></summary>${mine.map((r) => `<div class="res"><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer"><strong>${esc(r.name)}</strong></a> <span class="pill">${esc(r.kind)}</span><p class="small" style="margin:4px 0 0">${esc(r.what)}. Also useful for: ${esc(r.stages.slice(1).map((id) => (HTC.data.stages.find((x) => x.id === id) || {}).title).filter(Boolean).join(", ") || "this stage")}.</p></div>`).join("")}</details>` : ""; }).join("") || `<p class="muted">Nothing matches. Try another word.</p>`}`;
    const i = $("#resQ", main);
    i.addEventListener("input", () => { HTC.resQ = i.value; const pos = i.selectionStart; HTC.views.resources(main); const n = $("#resQ", main); n.focus(); n.setSelectionRange(pos, pos); });
  };
})(window.HTC);
