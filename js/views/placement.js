// #placement: a short questionnaire (experience, certifications held and being studied, goal, time)
// plus a 6-question skills check. It places the learner at a career stage: every stage up to it
// stays unlocked, and the study plan below lists the courses and question banks for that stage.
(function (HTC) {
  "use strict";
  const { esc, $, $$ } = HTC;

  const LEVELS = [
    ["new", "Brand new to IT", 0],
    ["some", "Some IT at home or school", 0],
    ["helpdesk", "Help desk or IT support, under 2 years", 1],
    ["admin", "Sysadmin or network admin experience", 2],
    ["security", "Security operations experience", 3],
    ["cloud", "Cloud administration experience", 4],
  ];
  // Certification -> the stage it shows you're ready to work at (index in HTC.data.stages).
  const CERTS = [
    ["aplus", "CompTIA A+", 1], ["itil", "ITIL 4 Foundation", 1], ["netplus", "CompTIA Network+", 2], ["linux", "Linux Essentials / Linux+", 1],
    ["ccna", "Cisco CCNA", 2], ["secplus", "CompTIA Security+", 3], ["az900", "Microsoft AZ-900", 1], ["az104", "Microsoft AZ-104", 4],
    ["sc200", "Microsoft SC-200", 4], ["az500", "Microsoft AZ-500", 5],
  ];
  const GOALS = [["helpdesk", "Land a help desk job"], ["sysadmin", "Systems administrator"], ["network", "Network engineer"], ["security", "Security analyst"], ["cloudadmin", "Cloud administrator"], ["cloudsec", "Cloud security engineer"]];
  const HOURS = [["light", "2 to 4 hours a week"], ["steady", "5 to 9 hours a week"], ["heavy", "10 or more hours a week"]];
  const CHECK = [
    { q: "A PC has the address 169.254.10.4. What's the most likely cause?", a: ["It didn't get an address from DHCP", "DNS is down", "It has a static address", "The firewall is on"], c: 0, stage: 0 },
    { q: "Which port does HTTPS use?", a: ["443", "80", "22", "3389"], c: 0, stage: 0 },
    { q: "Which Linux command shows the permissions of files?", a: ["ls -l", "pwd", "cat", "whoami"], c: 0, stage: 1 },
    { q: "How many usable hosts are in a /26 subnet?", a: ["62", "64", "30", "126"], c: 0, stage: 2 },
    { q: "Many failed logins for 'admin' from one outside IP in a minute suggests…", a: ["A brute-force attack", "A DHCP problem", "A full disk", "A normal login"], c: 0, stage: 3 },
    { q: "In Azure, what do you use to give a user only the permissions their job needs on a resource group?", a: ["Role-based access control (RBAC)", "A public IP", "A storage account key", "A VPN gateway"], c: 0, stage: 4 },
  ];

  /** Courses and banks that fit each stage. Course ids map to #routes. */
  const PLAN = {
    helpdesk: { courses: [["windows", "Windows PowerShell, units 1 to 2"], ["macos", "Mac Terminal, units 1 to 2"], ["ccna", "Networking, unit 1 (everyday commands)"], ["linux", "Linux, units 1 to 3"]], practice: ["Help Desk tickets until the stage is mastered", "Knowledge check: A+ Core 1, A+ Core 2 and ITIL 4"] },
    sysadmin: { courses: [["linux", "Linux, every unit"], ["windows", "Windows PowerShell, every unit"], ["git", "Git and GitHub"], ["python", "Python, units 1 to 6"]], practice: ["Linux capstone: build and hand over a web server", "PowerShell capstone: PC health-check script"] },
    network: { courses: [["ccna", "Networking, every unit"], ["linux", "Linux networking units"], ["python", "Python: IP addresses with ipaddress"]], practice: ["Networking capstone: bring a branch online", "Subnetting drills until they're automatic"] },
    security: { courses: [["python", "Python: files, logs, regex and the brute-force triage project"], ["linux", "Linux: users, sudo, firewall and logs"], ["git", "Git: keeping secrets out of repositories"]], practice: ["Social-engineering and phishing tickets", "Knowledge check: A+ Core 2 security"] },
    cloudadmin: { courses: [["docker", "Docker, every unit"], ["kubernetes", "Kubernetes, every unit"], ["windows", "Windows PowerShell scripting"], ["git", "Git and GitHub"]], practice: ["Docker capstone: ship to Azure Container Registry", "Kubernetes capstone: run on AKS"] },
    cloudsec: { courses: [["kubernetes", "Kubernetes: Secrets, RBAC-style access, troubleshooting"], ["docker", "Docker: images and registries"], ["python", "Python: automation capstones"], ["git", "Git: push protection and pull requests"]], practice: ["Every capstone, from memory, until mastered", "Practice rounds until every lesson shows ★"] },
  };

  const stageIds = () => HTC.data.stages.map((s) => s.id);
  /** Stage index the learner is placed at (0 = Help Desk). */
  HTC.placementStage = () => { const p = HTC.state.placement; return p && typeof p.stage === "number" ? p.stage : 0; };
  HTC.studyPlanHtml = () => {
    const p = HTC.state.placement;
    if (!p) return `<div class="callout"><p style="margin:0"><strong>Set your starting level.</strong> Answer a few questions about your experience, certifications and goals, and the career stages and study plan will match where you are.</p><a class="btn small primary" href="#placement" style="margin-top:8px">Set my level</a></div>`;
    const stage = HTC.data.stages[p.stage];
    const plan = PLAN[stage.id];
    const studying = CERTS.filter(([k]) => (p.studying || []).includes(k)).map(([, n]) => n);
    const extra = [];
    if ((p.studying || []).some((k) => ["netplus", "ccna"].includes(k))) extra.push(["ccna", "Networking (you're studying " + studying.filter((n) => /Network|CCNA/.test(n)).join(" and ") + ")"]);
    if ((p.studying || []).some((k) => ["az104", "az900", "az500"].includes(k))) extra.push(["kubernetes", "Docker and Kubernetes on Azure (AKS, ACR)"]);
    if ((p.studying || []).includes("linux")) extra.push(["linux", "Linux, every unit"]);
    if ((p.studying || []).includes("aplus") || (p.studying || []).includes("itil")) extra.push(["helpdesk", "Help Desk knowledge check, A+ and ITIL banks"]);
    const items = plan.courses.concat(extra.filter(([k]) => !plan.courses.some(([c]) => c === k)));
    const goal = (GOALS.find(([k]) => k === p.goal) || [, ""])[1];
    return `<div class="panel plan"><p class="small muted" style="margin:0">Your study plan · placed at <strong>${esc(stage.title)}</strong>${goal ? " · goal: " + esc(goal) : ""}</p>
<ol>${items.map(([k, t]) => `<li><a href="#${k}">${esc(t)}</a></li>`).join("")}${plan.practice.map((t) => `<li>${esc(t)}</li>`).join("")}</ol>
<p class="small muted" style="margin:0">${p.hours === "heavy" ? "At 10+ hours a week, aim for a unit every few days and a practice round on everything you finish." : p.hours === "steady" ? "At 5 to 9 hours a week, aim for a unit a week, with practice rounds until each lesson shows ★." : "At 2 to 4 hours a week, do one lesson per session and a practice round of the one before it."} <a href="#placement">Change my answers</a></p></div>`;
  };

  HTC.views.placement = (main) => {
    const p = HTC.state.placement || {};
    const F = { level: p.level || "", certs: (p.certs || []).slice(), studying: (p.studying || []).slice(), goal: p.goal || "", hours: p.hours || "", answers: {} };
    const checks = (name, list, sel) => `<div class="chips" role="group">${list.map(([k, l]) => `<label class="chip"><input type="checkbox" name="${name}" value="${k}" ${sel.includes(k) ? "checked" : ""}><span>${esc(l)}</span></label>`).join("")}</div>`;
    const radios = (name, list, sel) => `<div class="chips" role="radiogroup">${list.map(([k, l]) => `<label class="chip"><input type="radio" name="${name}" value="${k}" ${sel === k ? "checked" : ""}><span>${esc(l)}</span></label>`).join("")}</div>`;
    main.innerHTML = `
<h1>Set your starting level</h1>
<p class="lead muted">Six quick questions and a short skills check. Every career stage up to your level stays unlocked, and you get a study plan for that stage. You can change this any time.</p>
<form id="pl" class="placement">
  <fieldset><legend>1. Your IT experience</legend>${radios("level", LEVELS.map(([k, l]) => [k, l]), F.level)}</fieldset>
  <fieldset><legend>2. Certifications you already hold</legend>${checks("certs", CERTS, F.certs)}</fieldset>
  <fieldset><legend>3. Certifications you're studying for now</legend>${checks("studying", CERTS, F.studying)}</fieldset>
  <fieldset><legend>4. Where you want to end up</legend>${radios("goal", GOALS, F.goal)}</fieldset>
  <fieldset><legend>5. Time you can study</legend>${radios("hours", HOURS, F.hours)}</fieldset>
  <fieldset><legend>6. Quick skills check <span class="small muted">(skip any you don't know; guessing doesn't help)</span></legend>
  ${CHECK.map((q, i) => `<div class="pq"><p style="margin:8px 0 4px"><strong>${esc(q.q)}</strong></p><div class="chips">${q.a.map((a, j) => [a, j]).sort((x, y) => (x[0] < y[0] ? -1 : 1)).map(([a, j]) => `<label class="chip"><input type="radio" name="q${i}" value="${j}"><span>${esc(a)}</span></label>`).join("")}<label class="chip"><input type="radio" name="q${i}" value="skip" checked><span>I don't know</span></label></div></div>`).join("")}</fieldset>
  <div class="row"><button class="btn primary" type="submit">Place me</button>${HTC.state.placement ? `<a class="btn ghost" href="#career">Cancel</a>` : `<button class="btn ghost" type="button" data-act="skip">Start from the beginning</button>`}</div>
</form>
<div id="plResult"></div>`;
    const form = $("#pl", main);
    const sk = $("[data-act=skip]", main);
    if (sk) sk.addEventListener("click", () => { HTC.state.placement = { level: "new", certs: [], studying: [], goal: "", hours: "", score: 0, stage: 0, date: new Date().toISOString() }; HTC.save(); location.hash = "#career"; });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const level = fd.get("level") || "new";
      const certs = fd.getAll("certs"), studying = fd.getAll("studying");
      let right = 0, skillStage = 0;
      CHECK.forEach((q, i) => { const v = fd.get("q" + i); if (v !== "skip" && Number(v) === q.c) { right++; skillStage = Math.max(skillStage, q.stage); } });
      const fromLevel = (LEVELS.find(([k]) => k === level) || [, , 0])[2];
      const fromCerts = Math.max(0, ...CERTS.filter(([k]) => certs.includes(k)).map(([, , s]) => s));
      // Experience and certifications place you; the skills check can confirm a stage but can't
      // push you past what you've done (a lucky guess shouldn't skip Help Desk).
      let stage = Math.max(fromLevel, fromCerts);
      if (right >= 5) stage = Math.max(stage, Math.min(skillStage, fromLevel + 1));
      stage = Math.min(stage, HTC.data.stages.length - 1);
      HTC.state.placement = { level, certs, studying, goal: fd.get("goal") || "", hours: fd.get("hours") || "", score: right, stage, date: new Date().toISOString() };
      HTC.save();
      const st = HTC.data.stages[stage];
      $("#plResult", main).innerHTML = `<div class="callout good" style="margin-top:16px"><h2 style="margin-top:0">You're placed at: ${esc(st.title)}</h2><p>${right} of ${CHECK.length} on the skills check. ${stage ? "Every stage up to and including " + esc(st.title) + " is unlocked on the career map." : "You start at Help Desk, the foundation everything else builds on."}</p>${HTC.studyPlanHtml()}<a class="btn primary" href="#career">See my career map</a></div>`;
      $("#plResult", main).scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };
  HTC.placementStageIds = stageIds;
})(window.HTC);
