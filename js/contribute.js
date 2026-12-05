// contribute.html: a guide for new contributors. A map of every file (what it does, where it
// sits), "where do I start?" walkthroughs, and a form that writes a new Help Desk ticket for you.
// When you add or move a file, add a line to MAP below so the map stays true.
(function (HTC) {
  "use strict";
  const { esc, $, $$ } = HTC;

  // [area, path, what it does]. Areas run in the order a request flows through the app.
  const MAP = [
    ["The frame", "index.html", "HelpDesk to Cloud's page: menu, top bar, and the list of scripts in load order."],
    ["The frame", "commandpath/index.html", "CommandPath, the Learn-only app: same shared files, no Help Desk (HTC.LEARN_ONLY)."],
    ["The frame", "js/app.js", "Router: #hash → a view. Draws the top bar (name, rank badge, save time)."],
    ["The frame", "js/util.js", "Shared helpers on the global HTC: $, esc, pick, toast, copy."],
    ["The frame", "css/styles.css", "Every style. Themes are [data-theme] blocks at the end."],
    ["Saving and sign-in", "js/state.js", "Progress: load, save, backup, XP rules (HTC.XP) and titles."],
    ["Saving and sign-in", "js/auth.js", "Sign-in, sessions, the owner account, appearance settings."],
    ["Saving and sign-in", "signin.html", "The sign-in page (script: js/signin.js)."],
    ["Saving and sign-in", "staticwebapp.config.json", "Azure Static Web Apps: routes and security headers."],
    ["Pages", "js/views/start.js", "Start here: the tour, the guided first ticket, where things live."],
    ["Pages", "js/views/helpdesk.js", "The Help Desk workstation: queue, chat, directory, remote desktop, grading screen."],
    ["Pages", "js/views/learn.js", "Courses: the course map, lessons, challenges and the learning path."],
    ["Pages", "js/views/progress.js", "Progress, Accomplishments, badges, learn ranks and certificates."],
    ["Pages", "js/views/procedures.js", "Policies and procedures, with search."],
    ["Pages", "js/views/career.js", "Career map (the six stages)."],
    ["Pages", "js/views/placement.js", "Level check and study plan."],
    ["Pages", "js/views/session.js", "Timed study sessions."],
    ["Pages", "js/views/profile.js", "Profile and stage certificate."],
    ["Pages", "js/views/records.js", "Closed ticket records."],
    ["Pages", "js/views/resources.js", "Free outside study links."],
    ["Pages", "js/views/options.js", "Settings: name, appearance, hints, backup."],
    ["Pages", "js/certificate.js", "Draws every certificate (SVG border, seal, print layout)."],
    ["Help Desk content", "js/data/tickets.js", "The office world (people, PCs, servers) and the first 24 tickets."],
    ["Help Desk content", "js/data/tickets-2.js", "More tickets, each with its caller's answers. Start here to add one."],
    ["Help Desk content", "js/data/policies.js", "Policies and written procedures (SOPs)."],
    ["Help Desk content", "js/data/kb.js", "Help articles a technician looks up mid-ticket."],
    ["Help Desk content", "js/data/quiz.js", "Knowledge check rules (questions in quiz-bank.js)."],
    ["Help Desk content", "js/sim/caller.js", "How callers answer chat questions, from each ticket's facts."],
    ["Simulators", "js/sim/terminal.js", "The terminal window every shell uses."],
    ["Simulators", "js/sim/linux.js", "Ubuntu server web01: files, users, services, firewall, cron."],
    ["Simulators", "js/sim/macos.js", "macOS zsh profile on top of the Linux shell."],
    ["Simulators", "js/sim/powershell.js", "Windows PowerShell 7."],
    ["Simulators", "js/sim/git.js", "git and gh commands."],
    ["Simulators", "js/sim/docker.js", "docker and docker compose."],
    ["Simulators", "js/sim/kube.js", "kubectl (and a tiny az for AKS)."],
    ["Simulators", "js/sim/ios.js", "Cisco router IOS."],
    ["Simulators", "js/sim/switch.js", "Cisco switch IOS."],
    ["Simulators", "js/sim/netlab.js", "Clickable network lab diagram."],
    ["Simulators", "js/sim/python.js", "Real Python through Pyodide."],
    ["Simulators", "js/sim/windows.js", "Command Prompt on a help desk user's PC."],
    ["Simulators", "js/sim/winui.js", "Remote Desktop look: File Explorer and the icon set."],
    ["Simulators", "js/sim/yaml.js", "Small YAML reader for Compose and Kubernetes labs."],
    ["Course content", "js/data/course-linux.js", "Linux units 1-2 (course-linux-2.js has units 3-10)."],
    ["Course content", "js/data/course-python.js", "Python units 1-2 (more in course-python-2/3/4.js)."],
    ["Course content", "js/data/course-ccna.js", "Networking (CCNA)."],
    ["Course content", "js/data/course-git.js", "Git and GitHub."],
    ["Course content", "js/data/course-macos.js", "Mac Terminal."],
    ["Course content", "js/data/course-windows.js", "Windows PowerShell."],
    ["Course content", "js/data/course-docker.js", "Docker."],
    ["Course content", "js/data/course-kubernetes.js", "Kubernetes."],
    ["Course content", "js/data/course-basics.js", "\"Start from zero\" units added to several courses."],
    ["Course content", "js/data/glossary.js", "Command explanations shown word by word."],
    ["Career and placement", "js/data/career.js", "The six career stages and their certifications."],
    ["Career and placement", "js/data/stage-content.js", "Which courses belong to which stage."],
    ["Career and placement", "js/data/placement-bank.js", "Level-check questions."],
    ["Tools and docs", "tools/build-single.py", "Builds dist/helpdesk-to-cloud.html, the one-file version."],
    ["Tools and docs", "docs/ARCHITECTURE.md", "How the pieces fit, in depth."],
    ["Tools and docs", "AGENTS.md", "The code rules (ponytail): write the least code that works."],
    ["Tools and docs", "CONTRIBUTING.md", "How to contribute, and the rules that keep learners' progress safe."],
  ];

  // Walkthroughs for the most common first contributions.
  const TASKS = [
    { id: "ticket", title: "Add a Help Desk ticket", files: ["js/data/tickets-2.js"],
      steps: ["Use the ticket builder below: fill it in and copy the code.", "Paste it into js/data/tickets-2.js after the last add({ ... }) block. Its procedure is built for you.", "Open index.html, go to Help Desk and play it (tickets you haven't done come up first).", "Check that solving it scores 100 and that skipping the fix doesn't."] },
    { id: "lesson", title: "Add a lesson to a course", files: ["js/data/course-linux.js", "js/data/course-linux-2.js"],
      steps: ["Open the course file and find a lesson like the one you want.", "Copy it and give it a new id (ids are permanent: never rename or reuse one).", "Write the learn text, then the steps: text, the check that passes, a hint and the answer.", "Open the course in the app and do the lesson with the answer, then with a different correct command."],
      code: `{
  id: "lx-99", kind: "lesson", title: "Your lesson title", minutes: 5,
  learn: \`<p>Explain the idea in plain words. Show an example.</p>\`,
  steps: [
    { text: "Show the files in your home folder.", check: (s, l) => ran(l, /^ls\\b/), answer: "ls", hint: "ls lists files." },
  ],
},` },
    { id: "command", title: "Teach a simulator a new command", files: ["js/sim/linux.js"],
      steps: ["Find the switch of commands (search for case \"wc\").", "Add a case that reads the arguments and returns the output text.", "Keep it to what lessons need: real options, real output format.", "Try it in any Linux lesson's terminal."],
      code: `case "whoami":
  return s.user;` },
    { id: "badge", title: "Add a badge", files: ["js/views/progress.js"],
      steps: ["Open badgeList() in js/views/progress.js.", "Add a line: [id, name, what it takes, test].", "The id is permanent: saved progress remembers it.", "Earn it in the app: a toast announces it."],
      code: `["printers-5", "Printer whisperer", "Pass 5 printer tickets", passed.filter((x) => /print/.test(x.tpl)).length >= 5],` },
    { id: "style", title: "Change colors or a theme", files: ["css/styles.css"],
      steps: ["Colors are variables at the top of css/styles.css (--bg, --text, --accent...).", "Each theme overrides them in a [data-theme=...] block near the end.", "Change a variable, not individual rules, so every page stays consistent.", "Check light and dark themes in Settings → Appearance."] },
  ];

  // Fix options for the ticket builder: how the ticket is set up broken, and how it's checked.
  const FIXES = {
    unlock: { label: "Unlock the account", setup: "u.locked = true;", check: "const u = userOf(w, this.target);\n      return rows([[!u.locked, \"Account unlocked\", \"Still locked\"]]);", tool: "Directory → Unlock" },
    reset: { label: "Reset the password (must change)", setup: "", check: "const ok = w.log.some((a) => a.t === \"reset\" && a.u === this.target && a.must);\n      return rows([[ok, \"Password reset, must change at sign-in\", \"Password not reset\"]]);", tool: "Directory → Reset password", verify: true },
    group: { label: "Add a group", setup: "", check: "const u = userOf(w, this.target);\n      return rows([[u.groups.includes(\"VPN-Users\"), \"Added to VPN-Users\", \"Not in VPN-Users\"]]);", tool: "Directory → Add group" },
    tz: { label: "Set the time zone", setup: "pcOf(w, u.username).tz = \"Pacific Standard Time\";", check: "const tz = pcOf(w, this.target).tz;\n      return rows([[tz === \"Central Standard Time\", \"Time zone is Central\", \"Time zone is \" + tz]]);", tool: "Remote Desktop → System" },
    service: { label: "Start a stopped server service", setup: "w.servers.find((x) => x.name === \"print01\").services[0].status = \"Stopped\";", check: "const ok = w.servers.find((x) => x.name === \"print01\").services[0].status === \"Running\";\n      return rows([[ok, \"Print Spooler running\", \"Print Spooler still stopped\"]]);", tool: "Server Room → print01" },
    disable: { label: "Disable the account", setup: "", check: "const u = userOf(w, this.target);\n      return rows([[!u.enabled, \"Account disabled\", \"Account still enabled\"]]);", tool: "Directory → Disable" },
    escalate: { label: "Escalate to another team", setup: "", check: "return { score: 0, notes: [], escalationShare: 1 };", tool: "Resolve screen → Escalate" },
  };

  const q = (s) => JSON.stringify(String(s));
  function ticketCode(f) {
    const fx = FIXES[f.fix];
    return `  add({
    id: ${q(f.id)}, sop: ${q(f.title)}, cat: ${q(f.cat)}, type: ${q(f.type)}, impact: ${q(f.impact)}, urgency: ${q(f.urgency)}, verify: ${!!fx.verify},${f.fix === "escalate" ? ` escalate: ${q(f.team)},` : ""}
    kb: ["kb-type"], obj: ["A+ 220-1202"], kw: [${f.kw.split(",").map((k) => q(k.trim())).filter((k) => k !== '""').join(", ")}],
    setup(w) {
      const u = pick(staffOnly(w));
      ${fx.setup}${fx.setup ? "\n      " : ""}this.target = u.username;
      return { title: ${q(f.title)}, requester: u, channel: ${q(f.channel)},
        body: ${q(f.body)}${fx.verify ? ' + "\\n\\n" + callerSays(u)' : ""} };
    },
    check(w) {
      ${fx.check}
    },
    hints: [${[f.h1, f.h2, f.h3].filter(Boolean).map(q).join(", ")}],
    solution: ${q(f.solution || fx.tool + " → classify → Resolve.")},
    facts: { when: ${q(f.when)}, error: ${q(f.error)}, tried: ${q(f.tried)}, fixed: ${q(f.fixed)} },
  });`;
  }

  function render(main) {
    const courses = Object.values(HTC.data.courses || {});
    const lessons = courses.reduce((n, c) => n + c.units.reduce((m, u) => m + u.items.length, 0), 0);
    const areas = [...new Set(MAP.map((r) => r[0]))];
    main.innerHTML = `
<section class="contrib-hero">
  <h1>Help build HelpDesk to Cloud</h1>
  <p class="lead">Plain HTML, CSS and JavaScript. No build step, no framework, no install: open <code>index.html</code> in a browser and you're running it.</p>
  <div class="stat-row">
    <div class="stat"><span class="small muted">Help Desk tickets</span><strong>${HTC.data.ticketTemplates.length}</strong></div>
    <div class="stat"><span class="small muted">Courses</span><strong>${courses.length}</strong></div>
    <div class="stat"><span class="small muted">Lessons and projects</span><strong>${lessons}</strong></div>
    <div class="stat"><span class="small muted">Procedures</span><strong>${HTC.data.sops.length}</strong></div>
  </div>
</section>

<section class="contrib-sec"><h2>Where do I start?</h2>
  <div class="task-grid">${TASKS.map((t) => `<button class="task" data-task="${t.id}">${esc(t.title)}</button>`).join("")}</div>
  <div id="taskOut"></div>
</section>

<section class="contrib-sec"><h2>Code map</h2>
  <p class="muted small">Every file and what it does, in the order a click flows through the app. Type to filter.</p>
  <input id="mapQ" type="search" placeholder="Filter: ticket, theme, kubectl, save..." aria-label="Filter the code map">
  <div class="map-grid">${areas.map((a) => `<div class="map-area" data-area><h3>${esc(a)}</h3><ul>${MAP.filter((r) => r[0] === a).map(([, p, d]) => `<li data-t="${esc((p + " " + d).toLowerCase())}"><code>${esc(p)}</code><span>${esc(d)}</span></li>`).join("")}</ul></div>`).join("")}</div>
</section>

<section class="contrib-sec" id="builder"><h2>Ticket builder</h2>
  <p class="muted small">Fill this in and it writes the code for a new Help Desk ticket. Paste the result into <code>js/data/tickets-2.js</code>.</p>
  <form id="tb" class="tb-form">
    <label>Ticket id <input name="id" value="vpn-group" pattern="[a-z0-9-]+" required><small>lowercase-with-dashes, never reused</small></label>
    <label>Category <select name="cat">${["Access", "Security", "Network", "Hardware", "Software"].map((c) => `<option>${c}</option>`).join("")}</select></label>
    <label>Type <select name="type"><option value="incident">Incident (something broke)</option><option value="request">Service request (a routine ask)</option></select></label>
    <label>Impact <select name="impact"><option>Low</option><option>Medium</option><option>High</option></select></label>
    <label>Urgency <select name="urgency"><option>Low</option><option selected>Medium</option><option>High</option></select></label>
    <label>Channel <select name="channel"><option>Phone</option><option>Email</option><option>Chat</option><option>Portal</option><option>Walk-up</option></select></label>
    <label class="wide">Ticket title <input name="title" value="Need VPN access for travel"></label>
    <label class="wide">What the user writes <textarea name="body" rows="3">I'm traveling to a client next week and need to connect to the VPN. My manager approved it.</textarea></label>
    <label class="wide">The fix <select name="fix">${Object.entries(FIXES).map(([k, f]) => `<option value="${k}" ${k === "group" ? "selected" : ""}>${esc(f.label)}</option>`).join("")}</select></label>
    <label class="wide" data-team hidden>Escalate to <input name="team" value="Network Operations"></label>
    <label>Hint 1 <input name="h1" value="Who needs the access?"></label>
    <label>Hint 2 <input name="h2" value="VPN access is a group."></label>
    <label>Hint 3 <input name="h3" value="Directory → Add group → VPN-Users."></label>
    <label>Note keywords <input name="kw" value="vpn, group"><small>comma-separated</small></label>
    <label class="wide">Solution <input name="solution" value="Directory → user → Add group VPN-Users → Service request, P4 → Resolve."></label>
    <fieldset class="wide"><legend>What the caller says when asked</legend>
      <label>When did it start? <input name="when" value="I fly out Monday."></label>
      <label>What error? <input name="error" value="The VPN app says I'm not authorized."></label>
      <label>What did you try? <input name="tried" value="I signed out and back in."></label>
      <label>Once it's fixed <input name="fixed" value="The VPN connects now. Thanks!"></label>
    </fieldset>
  </form>
  <div class="row"><button class="btn primary" id="tbCopy">Copy the code</button><span id="tbMsg" class="small muted" role="status"></span></div>
  <pre class="code-out" id="tbOut"></pre>
</section>
<p class="small muted">Read <code>AGENTS.md</code> for the code rules and <code>CONTRIBUTING.md</code> for how to open a pull request.</p>`;

    // Walkthroughs
    $$("[data-task]", main).forEach((b) => b.addEventListener("click", () => {
      const t = TASKS.find((x) => x.id === b.dataset.task);
      $$("[data-task]", main).forEach((x) => x.setAttribute("aria-pressed", x === b));
      $("#taskOut", main).innerHTML = `<div class="panel task-out"><h3 style="margin-top:0">${esc(t.title)}</h3><p class="small">Open: ${t.files.map((f) => `<code>${esc(f)}</code>`).join(", ")}</p>
<ol>${t.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>${t.code ? `<pre class="code-out">${esc(t.code)}</pre>` : ""}${t.id === "ticket" ? `<a class="btn small" href="#builder">Go to the ticket builder</a>` : ""}</div>`;
    }));

    // Code map filter
    $("#mapQ", main).addEventListener("input", (e) => {
      const words = e.target.value.toLowerCase().split(/\s+/).filter(Boolean);
      $$("[data-area]", main).forEach((a) => { let n = 0; $$("li", a).forEach((li) => { const ok = words.every((w) => li.dataset.t.includes(w)); li.hidden = !ok; if (ok) n++; }); a.hidden = !n; });
    });

    // Ticket builder
    const form = $("#tb", main), out = $("#tbOut", main);
    const update = () => {
      const f = Object.fromEntries(new FormData(form));
      $("[data-team]", main).hidden = f.fix !== "escalate";
      const taken = HTC.data.ticketTemplates.some((t) => t.id === f.id);
      $("#tbMsg", main).textContent = taken ? "That id is already used: pick another." : !/^[a-z0-9-]+$/.test(f.id) ? "Use lowercase letters, numbers and dashes in the id." : "";
      out.textContent = ticketCode(f);
    };
    form.addEventListener("input", update);
    $("#tbCopy", main).addEventListener("click", () => { HTC.copy(out.textContent); $("#tbMsg", main).textContent = "Copied. Paste it into js/data/tickets-2.js."; });
    update();
  }

  // Use the theme the learner picked in the app, if any.
  try { const s = JSON.parse(localStorage.getItem("htc.settings.v1") || "{}"); if (s.ui_theme) document.documentElement.dataset.theme = s.ui_theme; } catch (e) { /* storage blocked: keep the default */ }
  render($("#contrib"));
})(window.HTC);
