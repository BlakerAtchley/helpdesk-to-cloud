// Career map: the rack. Each stage is a rack unit that powers on when mastered.
(function (HTC) {
  "use strict";
  const { esc, $, $$ } = HTC;
  let selected = null;

  function stageState() {
    const hd = HTC.hdStats();
    const out = {};
    let prevMastered = true;
    HTC.data.stages.forEach((s) => {
      let state;
      const placed = HTC.settings.adminUnlockAll && HTC.isAdmin && HTC.isAdmin() ? HTC.data.stages.length - 1 : HTC.placementStage ? HTC.placementStage() : 0;
      const idx = HTC.data.stages.indexOf(s);
      if (s.id === "helpdesk") state = hd.mastered ? "mastered" : placed > 0 ? "placed" : "active";
      else if (idx <= placed) state = idx === placed ? "active" : "placed";
      else if (prevMastered && s.status === "live") state = "active";
      else if (prevMastered) state = "next";
      else state = "locked";
      out[s.id] = state;
      prevMastered = state === "mastered" || state === "placed";
    });
    return out;
  }

  HTC.views.career = (main) => {
    const st = stageState();
    const hd = HTC.hdStats();
    const stages = HTC.data.stages;
    const label = { mastered: "Mastered", active: "In progress", placed: "Unlocked (your level)", next: "Coming later", locked: "Locked" };
    const current = stages.slice().reverse().find((s) => st[s.id] === "active") || stages[0];
    if (!selected) selected = current.id;

    main.innerHTML = `
<div class="career-head">
  <section>
    <h1>From the help desk to cloud security</h1>
    <p>Six stages, each a job you could hold. Work real-feeling tickets and labs until you master a stage, and the next one powers on. Every stage maps to the certifications in a cloud and network engineering degree.</p>
    <div class="panel" style="margin:18px 0">
      <p class="muted small" style="margin:0">You're working on</p>
      <h2 style="margin:4px 0 6px">${esc(current.title)}</h2>
      <p class="small" style="margin-bottom:10px">${esc(hd.rank)} · ${hd.passed} tickets passed · ${hd.checks.filter((c) => c.ok).length} of ${hd.checks.length} mastery goals met</p>
      <div class="meter good"><i style="width:${Math.round((hd.checks.filter((c) => c.ok).length / hd.checks.length) * 100)}%"></i></div>
      <div class="row" style="margin-top:14px"><a class="btn primary" href="#helpdesk">Open the Help Desk queue</a><a class="btn" href="#learn">Browse the courses</a></div>
    </div>
    ${HTC.studyPlanHtml ? HTC.studyPlanHtml() : ""}
    <p class="small muted">All the courses stay open the whole way: use them whenever you like.</p>
  </section>
  <div class="rack" role="group" aria-label="Career stages, top is the goal">
    ${stages.slice().reverse().map((s) => `
      <button class="unit ${st[s.id] === "mastered" ? "on" : st[s.id] === "active" || st[s.id] === "placed" ? "live" : ""}" data-stage="${s.id}" aria-pressed="${selected === s.id}">
        <span class="leds"><span class="led"></span><span class="led"></span><span class="led"></span></span>
        <span><span class="u-title">${esc(s.title)}</span><br><span class="u-sub">${esc(s.certs.map((c) => c.name.replace(/\s*\(.*\)/, "").replace(/^(CompTIA|Microsoft|Cisco|LPI)\s/, "")).join(" · "))}</span></span>
        <span class="u-state">${label[st[s.id]]}</span>
      </button>`).join("")}
  </div>
</div>
<section class="stage-detail" id="detail"></section>`;

    const paintDetail = () => {
      const s = stages.find((x) => x.id === selected);
      const st = stageState();
      $("#detail", main).innerHTML = `
<h2>${esc(s.title)}</h2>
<p class="muted">${esc(s.jobs)}</p>
<p>${esc(s.summary)}</p>
<div class="grid2">
  <div><h3>The work you'll practice</h3><ul>${s.work.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>
  ${s.status === "live" ? `<a class="btn primary" href="#helpdesk">Start working tickets</a>` : `<p class="small muted">This stage's job simulator is planned. Its courses, question practice and free resources are ready now.</p>`}
  <h3>Courses for this stage</h3>${(HTC.data.stageCourses[s.id] || []).length ? `<ul>${HTC.data.stageCourses[s.id].map(([t, why]) => `<li><a href="#${t}">${esc(why)}</a></li>`).join("")}</ul>` : `<p class="small muted">Coming soon.</p>`}
  <h3>Free resources</h3><ul>${(HTC.data.resources || []).filter((r) => r.stages.includes(s.id)).slice(0, 5).map((r) => `<li><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.name)}</a></li>`).join("")}</ul><a class="small" href="#resources">All free resources</a>
  <p class="small muted">${st[s.id] === "locked" || st[s.id] === "next" ? "Not unlocked at your level yet, but every course above is open to everyone." : ""}</p></div>
  <div><h3>Certifications for this stage</h3><div class="certs">${s.certs.map((c) => `
    <div class="cert"><strong><a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.name)}</a></strong>
    <ul>${c.domains.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>${c.note ? `<p class="small muted" style="margin:8px 0 0">${esc(c.note)}</p>` : ""}</div>`).join("")}</div>
  <p class="small muted">Check each vendor's current objectives before booking an exam: versions change.</p></div>
</div>`;
    };
    paintDetail();
    $$("[data-stage]", main).forEach((b) => b.addEventListener("click", () => {
      selected = b.dataset.stage;
      $$("[data-stage]", main).forEach((x) => x.setAttribute("aria-pressed", x.dataset.stage === selected));
      paintDetail();
      $("#detail", main).scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    }));
  };
})(window.HTC);
