// Profile: rank, stats by category, track progress, stage certificates.
(function (HTC) {
  "use strict";
  const { esc } = HTC;

  HTC.views.profile = (main) => {
    const st = HTC.hdStats();
    const name = HTC.state.name || "Technician";
    const tr = HTC.state.tracks;
    const courses = HTC.data.courses;
    const cats = Object.entries(st.byCat);
    main.innerHTML = `
<h1>${esc(name)}</h1>
<p class="muted">${esc(st.rank)} · started ${esc(HTC.fmtDate(HTC.state.createdAt))} · progress saved ${HTC.syncStatus === "account" ? "to your Claude account" : "in this browser"}</p>
<div class="grid2" style="margin-top:16px">
  <section class="panel"><h2 style="margin-top:0">Help Desk</h2>
    <table><tbody>
      <tr><td>Tickets worked</td><td class="num">${st.total}</td></tr>
      <tr><td>Tickets passed</td><td class="num">${st.passed}</td></tr>
      <tr><td>Average, last 20</td><td class="num">${st.avg || "—"}</td></tr>
      <tr><td>Best knowledge check</td><td class="num">${HTC.state.helpdesk.quizBest}%</td></tr>
    </tbody></table>
    <h3>By category</h3>
    ${cats.map(([c, v]) => `<div style="margin:10px 0"><div class="row" style="justify-content:space-between"><span>${esc(c)}</span><span class="small muted">${v.passed} passed · avg ${v.avg || "—"}</span></div><div class="meter ${v.avg >= 85 ? "good" : ""}"><i style="width:${v.avg}%"></i></div></div>`).join("")}
  </section>
  <section class="panel"><h2 style="margin-top:0">Courses</h2>
    ${Object.entries(courses).map(([k, c]) => {
      const ls = c.units.flatMap((u) => u.items);
      const n = ls.filter((l) => tr[k] && tr[k][l.id]).length;
      return `<div style="margin:12px 0"><div class="row spread"><a href="#${k}">${esc(c.title)}</a><span class="small muted">${n} of ${ls.length} (${ls.filter((l) => l.kind === "project" && tr[k] && tr[k][l.id]).length} projects)</span></div><div class="meter good"><i style="width:${Math.round((n / ls.length) * 100)}%"></i></div></div>`;
    }).join("")}
    <h2>Stage certificates</h2>
    ${st.mastered
      ? `<div class="cert-card"><p class="muted small" style="margin:0">HelpDesk to Cloud · practice certificate</p><h3 style="margin:8px 0">Help Desk Technician: stage mastered</h3><p style="margin:0">${esc(name)}</p><p class="small muted" style="margin:8px 0 0">${st.passed} tickets passed · average ${st.avg} · knowledge check ${HTC.state.helpdesk.quizBest}%</p><button class="btn small" style="margin-top:10px" id="stageCert">View certificate</button></div><p class="small muted">A practice milestone from this free simulator, not an industry certification.</p>`
      : `<p class="muted">Master a stage to earn its practice certificate here.</p>`}
  </section>
</div>`;
    const sc = main.querySelector("#stageCert");
    if (sc) sc.addEventListener("click", () => HTC.certificate({ title: "Help Desk Technician", kind: "Stage certificate", tier: "gold",
      detail: "for mastering the Help Desk stage: " + st.passed + " tickets passed with an average score of " + st.avg + ", and " + HTC.state.helpdesk.quizBest + "% on the knowledge check." }));
  };
})(window.HTC);
