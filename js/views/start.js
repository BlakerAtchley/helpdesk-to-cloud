// Start here: what this is, a guided first ticket, a short tour, where everything lives,
// and a plain-English explanation of how the simulator is built.
(function (HTC) {
  "use strict";
  const { esc, $ } = HTC;

  const TOUR = [
    ["Welcome to HelpDesk to Cloud", "A free practice job. You start at the IT help desk and work toward cloud security, one stage at a time. Nothing here is real, so you can't break anything."],
    ["Work tickets like the real job", "Open a ticket from the Help Desk queue. Chat with the user (no phone calls), verify who they are, then fix it with the Directory and Remote Desktop tools, or escalate it."],
    ["Learn from every ticket", "When you close a ticket you get a score and the official procedure for it. Ticket records keeps your chat, actions and notes so you can review them later."],
    ["Learn Linux, Python and Cisco from zero", "Each lesson is Learn first, then Practice right after in a realistic terminal. Every few lessons, a project puts it all together."],
    ["Your progress saves itself", "It's kept in this browser (and your Claude account, if you opened this inside Claude). Settings has backup, your name and optional AI."],
  ];

  function showTour(i) {
    i = i || 0;
    let el = document.getElementById("tour");
    if (!el) { el = document.createElement("div"); el.id = "tour"; el.className = "tour"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); document.body.appendChild(el); }
    const [title, text] = TOUR[i];
    el.innerHTML = `<div class="tour-card" aria-labelledby="tourTitle">
<p class="small muted" style="margin:0">Tour · ${i + 1} of ${TOUR.length}</p>
<h2 id="tourTitle" style="margin:6px 0 10px">${esc(title)}</h2><p>${esc(text)}</p>
<div class="tour-dots" aria-hidden="true">${TOUR.map((_, j) => `<i class="${j === i ? "on" : ""}"></i>`).join("")}</div>
<div class="row spread"><button class="btn ghost" data-t="skip">Skip tour</button><div class="row">${i ? `<button class="btn" data-t="back">Back</button>` : ""}<button class="btn primary" data-t="next">${i === TOUR.length - 1 ? "Start the training ticket" : "Next"}</button></div></div></div>`;
    // After the tour, a new learner sets their level so the career map and study plan fit them.
    const close = () => { el.remove(); HTC.state.tourSeen = true; HTC.save(); if (!HTC.state.placement && !navigator.webdriver) location.hash = "#placement"; };
    el.querySelector("[data-t=skip]").addEventListener("click", close);
    const b = el.querySelector("[data-t=back]");
    if (b) b.addEventListener("click", () => showTour(i - 1));
    el.querySelector("[data-t=next]").addEventListener("click", () => {
      if (i < TOUR.length - 1) return showTour(i + 1);
      close();
      HTC.startTraining();
    });
    el.onkeydown = (e) => { if (e.key === "Escape") close(); };
    el.querySelector("[data-t=next]").focus();
  }
  HTC.showTour = showTour;

  HTC.views.start = (main) => {
    const st = HTC.hdStats();
    const trained = HTC.state.helpdesk.trainingDone;
    main.innerHTML = `
<h1>Start here</h1>
<p class="lead">HelpDesk to Cloud is a free practice job. You start at the IT help desk, work real-feeling tickets, and climb toward cloud security. Linux, Python and Cisco courses teach the skills from zero along the way.</p>
<div class="row" style="margin:18px 0 8px">
  <button class="btn primary" data-act="train">${trained ? "Redo the guided training ticket" : "Start the guided training ticket"}</button>
  <button class="btn" data-act="tour">Take the 1-minute tour</button>
  ${trained ? `<a class="btn" href="#helpdesk">Open the Help Desk queue</a>` : ""}
</div>
<p class="small muted">${trained ? "Training done. " + st.passed + " tickets passed so far." : "New here? The training ticket walks you through a whole ticket with a checklist that ticks itself off."}</p>

<h2>How a ticket works</h2>
<div class="steps-diagram">
  <div class="sd"><strong>Pick a ticket</strong><span class="small muted">From the Help Desk queue. Each one is a different user and problem.</span></div>
  <div class="sd"><strong>Chat with the user</strong><span class="small muted">Ask what's wrong and verify who they are: employee ID and manager.</span></div>
  <div class="sd"><strong>Fix it or escalate it</strong><span class="small muted">Directory for accounts, Remote Desktop for their PC. Some tickets belong to another team.</span></div>
  <div class="sd"><strong>Classify, note, close</strong><span class="small muted">Type, priority and work notes. You get a score and the official procedure.</span></div>
</div>

<h2>Where everything is</h2>
<div class="scroll"><table>
<thead><tr><th>Menu</th><th>Page</th><th>Use it to</th></tr></thead><tbody>
<tr><td>Get started</td><td><a href="#start">Start here</a></td><td>This page: training, tour, how it all works</td></tr>
<tr><td></td><td><a href="#career">Career map</a></td><td>See the six stages from help desk to cloud security, and the certifications for each</td></tr>
<tr><td>Work</td><td><a href="#helpdesk">Help Desk</a></td><td>Your workstation: ticket queue, chat, and every tool you need to fix things</td></tr>
<tr><td></td><td><a href="#records">Ticket records</a></td><td>Review past tickets next to the procedure they should follow</td></tr>
<tr><td>Learn</td><td><a href="#learn">All courses</a>: <a href="#linux">Linux</a> · <a href="#windows">Windows PowerShell</a> · <a href="#macos">Mac Terminal</a> · <a href="#ccna">Networking</a> · <a href="#python">Python</a> · <a href="#git">Git and GitHub</a> · <a href="#docker">Docker</a> · <a href="#kubernetes">Kubernetes</a></td><td>Courses from zero on a journey map: lessons one step at a time, a recap quiz and a project per unit, and a capstone per course</td></tr>
<tr><td>Reference</td><td><a href="#procedures">Policies and procedures</a></td><td>The organization's rules, a procedure for every ticket type, how scoring works</td></tr>
<tr><td>You</td><td><a href="#profile">Profile</a> · <a href="#options">Settings</a></td><td>Progress and certificates · name, AI, backup, reset</td></tr>
</tbody></table></div>

<h2>How the courses work</h2>
<div class="grid3">
  <div class="panel"><h3 style="margin-top:0">1. Lesson</h3><p class="small" style="margin:0">A short explanation in plain language, with examples of exactly what you'll type and see.</p></div>
  <div class="panel"><h3 style="margin-top:0">2. Challenge</h3><p class="small" style="margin:0">Right after, do it yourself in a realistic terminal, network lab or code editor. Each step ticks off when you get it right. Want help? Turn on step-by-step hints.</p></div>
  <div class="panel"><h3 style="margin-top:0">3. Recap and project</h3><p class="small" style="margin:0">Each unit ends with a short recap quiz and a work scenario (a security alert, a branch office, a network to subnet) that uses everything so far. Earn XP and keep a daily streak.</p></div>
</div>

<h2>How it's built</h2>
<p>If you're curious how the simulator works (or want to help build it), here's the whole thing in plain English.</p>
<div class="grid2">
  <div>
    <ul>
      <li><strong>No server, no account.</strong> Everything runs in your web browser. The "company", its users and computers are made up fresh for each ticket by code.</li>
      <li><strong>Simulators</strong> pretend to be real systems: a Linux shell, a Cisco router, a Windows command prompt and a help desk directory. They keep track of what you change, and the grader checks it.</li>
      <li><strong>Python is real.</strong> It runs in your browser using Pyodide (downloaded the first time you run code).</li>
      <li><strong>Content is separate from code.</strong> Tickets, procedures and lessons are plain data files, so adding a lesson doesn't mean touching the engine.</li>
      <li><strong>Your progress</strong> is saved in your browser. Opened inside Claude, it also syncs to your account.</li>
      <li><strong>AI is optional.</strong> Without it, the caller chat uses scripted replies and everything still works.</li>
    </ul>
    <p class="small muted">Free and open source for learners. Full technical guide: <code>docs/ARCHITECTURE.md</code> in the GitHub repository.</p>
  </div>
  <div class="example" style="margin:0;white-space:pre;overflow-x:auto">index.html            <span class="d">the page and menu</span>
css/styles.css        <span class="d">dark theme and layout</span>
js/
  util, state, ai     <span class="d">helpers, saving progress, optional AI</span>
  data/               <span class="d">content: tickets, policies, courses</span>
  sim/                <span class="d">simulators: terminal, linux (+ macos,</span>
                      <span class="d">git, docker, kube), powershell, ios,</span>
                      <span class="d">switch, netlab, windows, python, caller</span>
  views/              <span class="d">one file per page you see</span>
  app.js              <span class="d">menu and page switching</span>
docs/                 <span class="d">roadmap, architecture, devlog</span></div>
</div>`;
    $("[data-act=train]", main).addEventListener("click", HTC.startTraining);
    $("[data-act=tour]", main).addEventListener("click", () => showTour(0));
  };
})(window.HTC);
