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
  // Daily study time, 30 minutes to 8 hours. This sets the length of the extra Study session
  // (practice on top of the courses), not the courses themselves.
  const HOURS = [30, 60, 90, 120, 180, 240, 300, 360, 420, 480].map((m) => [String(m), m < 60 ? "30 min" : (m / 60) + (m === 60 ? " hour" : " hours")]);
  HTC.studyMinutes = () => { const p = HTC.state.placement; const m = p && Number(p.hours); return m >= 30 && m <= 480 ? m : 60; };

  /** Courses and banks that fit each stage. Course ids map to #routes. */
  const PLAN = {
    helpdesk: { courses: [["windows", "Windows PowerShell, units 1 to 2"], ["macos", "Mac Terminal, units 1 to 2"], ["ccna", "Networking, unit 1 (everyday commands)"], ["linux", "Linux, units 1 to 3"]], practice: ["Help Desk tickets until the stage is mastered", "Knowledge check: A+ Core 1, A+ Core 2 and ITIL 4"] },
    sysadmin: { courses: [["linux", "Linux, every unit"], ["windows", "Windows PowerShell, every unit"], ["git", "Git and GitHub"], ["python", "Python, units 1 to 6"]], practice: ["Linux capstone: build and hand over a web server", "PowerShell capstone: PC health-check script"] },
    network: { courses: [["ccna", "Networking, every unit"], ["linux", "Linux networking units"], ["python", "Python: IP addresses with ipaddress"]], practice: ["Networking capstone: bring a branch online", "Subnetting drills until they're automatic"] },
    security: { courses: [["python", "Python: files, logs, regex and the brute-force triage project"], ["linux", "Linux: users, sudo, firewall and logs"], ["git", "Git: keeping secrets out of repositories"]], practice: ["Social-engineering and phishing tickets", "Knowledge check: A+ Core 2 security"] },
    cloudadmin: { courses: [["docker", "Docker, every unit"], ["kubernetes", "Kubernetes, every unit"], ["windows", "Windows PowerShell scripting"], ["git", "Git and GitHub"]], practice: ["Docker capstone: ship to Azure Container Registry", "Kubernetes capstone: run on AKS"] },
    cloudsec: { courses: [["kubernetes", "Kubernetes: Secrets, RBAC-style access, troubleshooting"], ["docker", "Docker: images and registries"], ["python", "Python: automation capstones"], ["git", "Git: push protection and pull requests"]], practice: ["Every capstone, from memory, until mastered", "Practice rounds until every lesson shows ★"] },
  };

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
    if (!HTC.LEARN_ONLY && ((p.studying || []).includes("aplus") || (p.studying || []).includes("itil"))) extra.push(["helpdesk", "Help Desk knowledge check, A+ and ITIL banks"]);
    const items = plan.courses.concat(extra.filter(([k]) => !plan.courses.some(([c]) => c === k)));
    const goal = (GOALS.find(([k]) => k === p.goal) || [, ""])[1];
    return `<div class="panel plan"><p class="small muted" style="margin:0">Your study plan · placed at <strong>${esc(stage.title)}</strong>${goal ? " · goal: " + esc(goal) : ""}</p>
<ol>${items.map(([k, t]) => `<li><a href="#${k}">${esc(t)}</a></li>`).join("")}${plan.practice.map((t) => `<li>${esc(t)}</li>`).join("")}</ol>
<p class="small muted" style="margin:0">Daily study time: ${esc((HOURS.find(([k]) => Number(k) === HTC.studyMinutes()) || [, "1 hour"])[1])}. <a href="#session">Start a study session</a> for extra practice on top of the courses. <a href="#placement">Change my answers</a></p></div>`;
  };

  HTC.views.placement = (main) => {
    const p = HTC.state.placement || {};
    const F = { level: p.level || "", certs: (p.certs || []).slice(), studying: (p.studying || []).slice(), goal: p.goal || "", hours: String(p.hours || ""), answers: {} };
    const checks = (name, list, sel) => `<div class="chips" role="group">${list.map(([k, l]) => `<label class="chip"><input type="checkbox" name="${name}" value="${k}" ${sel.includes(k) ? "checked" : ""}><span>${esc(l)}</span></label>`).join("")}</div>`;
    const radios = (name, list, sel) => `<div class="chips" role="radiogroup">${list.map(([k, l]) => `<label class="chip"><input type="radio" name="${name}" value="${k}" ${sel === k ? "checked" : ""}><span>${esc(l)}</span></label>`).join("")}</div>`;
    main.innerHTML = `
<h1>Set your starting level</h1>
<p class="lead muted">Five quick questions, then a skills check that starts easy and gets harder (A+ up to AZ-500 level) until it finds your level. Every career stage up to your level unlocks, and you get a study plan for it. You can retake this any time.</p>
<form id="pl" class="placement">
  <fieldset><legend>1. Your IT experience</legend>${radios("level", LEVELS.map(([k, l]) => [k, l]), F.level)}</fieldset>
  <fieldset><legend>2. Certifications you already hold</legend>${checks("certs", CERTS, F.certs)}</fieldset>
  <fieldset><legend>3. Certifications you're studying for now</legend>${checks("studying", CERTS, F.studying)}</fieldset>
  <fieldset><legend>4. Where you want to end up</legend>${radios("goal", GOALS, F.goal)}</fieldset>
  <fieldset><legend>5. Time you can study each day, on top of the courses</legend>${radios("hours", HOURS, F.hours)}</fieldset>
  <div class="row"><button class="btn primary" type="submit">Next: the skills check</button>${HTC.state.placement ? `<a class="btn ghost" href="#career">Cancel</a>` : `<button class="btn ghost" type="button" data-act="skip">Start from the beginning</button>`}</div>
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
      const base = { level, certs, studying, goal: fd.get("goal") || "", hours: fd.get("hours") || "60" };
      const fromLevel = (LEVELS.find(([k]) => k === level) || [, , 0])[2];
      const fromCerts = Math.max(0, ...CERTS.filter(([k]) => certs.includes(k)).map(([, , s]) => s));
      form.hidden = true;
      runCheck(main, (res) => {
        // Experience, certifications and the skills check each suggest a stage; take the highest.
        // Passing a level's questions shows you know that stage's material, so you're ready for the next.
        const fromCheck = res.passed < 0 ? 0 : Math.min(res.passed + 1, HTC.data.stages.length - 1);
        const stage = Math.min(Math.max(fromLevel, fromCerts, fromCheck), HTC.data.stages.length - 1);
        HTC.state.placement = Object.assign(base, { score: res.right, asked: res.asked, checkLevel: res.passed, stage, date: new Date().toISOString() });
        HTC.award(HTC.XP.placementDone);
        HTC.save();
        const st = HTC.data.stages[stage];
        $("#plResult", main).innerHTML = `<div class="callout good" style="margin-top:16px"><h2 style="margin-top:0">You're placed at: ${esc(st.title)}</h2>
<p>Skills check: ${res.right} of ${res.asked} right. ${res.passed >= 0 ? "You cleared the <strong>" + esc(HTC.data.placementLevels[res.passed]) + "</strong> questions." : "You're starting with the foundations."} ${stage ? "Every stage up to and including " + esc(st.title) + " is unlocked." : "You start at Help Desk, the foundation everything else builds on."} All courses stay open whatever your level.</p>
${HTC.studyPlanHtml()}<div class="row">${HTC.LEARN_ONLY ? `<a class="btn primary" href="#learn">Go to my courses</a>` : `<a class="btn primary" href="#career">See my career map</a>`}<a class="btn" href="#session">Start a study session</a></div></div>`;
        $("#plResult", main).scrollIntoView({ behavior: "smooth", block: "start" });
      }, Math.min(fromLevel, 2));
    });
  };

  /** Adaptive check: two right at a level moves you up; two wrong at a level ends the climb. */
  function runCheck(main, done, startLevel) {
    const bank = HTC.data.placementBank || [];
    const used = new Set(), right = {}, wrong = {};
    let level = startLevel || 0, asked = 0, total = 0, passed = startLevel ? startLevel - 1 : -1;
    const box = $("#plResult", main);
    const next = () => {
      const pool = bank.filter((q) => q.level === level && !used.has(q.q));
      if (asked >= 16 || !pool.length) return done({ passed, right: total, asked });
      const q = HTC.shuffle(pool)[0];
      used.add(q.q);
      const order = HTC.shuffle(q.a.map((_, i) => i));
      box.innerHTML = `<div class="panel pcheck"><p class="small muted" style="margin:0">Skills check · question ${asked + 1} · level: ${esc(HTC.data.placementLevels[level])} · ${esc(q.cert)}</p>
<h3 style="margin:8px 0 12px">${esc(q.q)}</h3>${order.map((i) => `<button class="quiz-opt" data-o="${i}">${esc(q.a[i])}</button>`).join("")}
<button class="quiz-opt idk" data-o="skip">I don't know</button>
<div class="meter" style="margin-top:12px" title="Level ${level + 1} of 6"><i style="width:${((level + 1) / 6) * 100}%"></i></div></div>`;
      $$("[data-o]", box).forEach((b) => b.addEventListener("click", () => {
        asked++;
        HTC.award(b.dataset.o === "0" ? HTC.XP.answerRight : HTC.XP.answerWrong);
        if (b.dataset.o === "0") {
          total++; right[level] = (right[level] || 0) + 1;
          if (right[level] >= 2) { passed = Math.max(passed, level); if (level < 5) level++; else return done({ passed, right: total, asked }); }
        } else {
          wrong[level] = (wrong[level] || 0) + 1;
          if (wrong[level] >= 2) {
            // Not sure of a lower level we skipped? Step down to confirm it, otherwise stop.
            if (level > 0 && passed < level - 1 && !wrong[level - 1]) level--;
            else return done({ passed, right: total, asked });
          }
        }
        next();
      }));
    };
    next();
  }
})(window.HTC);
