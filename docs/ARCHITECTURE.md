# How HelpDesk to Cloud is built

This guide explains how the simulator works, for anyone who wants to understand it or contribute. You only need to know basic HTML, CSS and JavaScript.

## The big idea

There is no server and no build step. `index.html` loads a stylesheet and a list of plain JavaScript files in order. Everything runs in the learner's browser.

All the code shares one global object, `window.HTC`:

| Part | What lives there |
| --- | --- |
| `HTC.data` | Content: career stages, ticket templates, policies, procedures, courses |
| `HTC.sim` | Simulators: terminal, Linux, Cisco IOS, Windows command prompt, Python |
| `HTC.views` | One function per page; each draws its page into `<main>` |
| `HTC.state` | The learner's saved progress |
| `HTC.settings` | Appearance and hint settings (kept in this browser only, never synced) |

Why a global instead of modules? So the app opens from a double-clicked file (`file://`), from GitHub Pages, and as a Claude artifact, with nothing to install.

## Folders

```
index.html            page frame, grouped menu, and the script list (order matters)
css/styles.css        dark theme; the comment at the top explains the design choices
js/
  util.js             HTC.esc (escape HTML), $, toast, copy, HTC.tempPassword
  state.js            load/save progress, XP rules and titles; optional sync to a Claude account
  certificate.js      draws every certificate (SVG border, seal, print layout)
  contribute.js       the contributor guide page (contribute.html)
  data/
    career.js         the six stages and their certifications; course descriptions
    kb.js             how-to articles
    policies.js       IT policies (POL-xx) and one procedure per ticket type (SOP-xxx-xx)
    tickets.js        the fake company generator, the first 24 tickets, and grading
    tickets-2.js      21 more tickets, each with its caller's answers and a `sop` name
    quiz.js           Help Desk knowledge check
    subnet.js         IPv4 math, subnetting question generator, worked solutions
    course-linux.js   Linux course, units 1-2
    course-linux-2.js Linux course, units 3-10 (practicals in unit 9, capstone in unit 10)
    course-python.js  Python course, units 1-2
    course-python-3.js Python unit 9 capstone (weekly service desk report)
    course-python-4.js Python depth: types, logic, loops, list methods, functions, regex, sets, classes
    course-basics.js   One-command-per-lesson first units for Mac, Windows, Git, Docker and Networking
    glossary.js        Word-by-word command explanations (HTC.explain) shown in lessons and the Recall panel
    quiz-bank.js       A+ Core 1, A+ Core 2 and ITIL 4 knowledge-check questions
    course-git.js, course-macos.js, course-windows.js, course-docker.js, course-kubernetes.js
    course-python-2.js Python course, units 3-8
    course-ccna.js    Cisco CCNA course
  sim/
    terminal.js       the shared terminal window used by every simulator
    linux.js          An Ubuntu server: files with owners, users and sudo, services, apt, network, ufw, scripts, tar, cron.
                      Other simulators add commands to it with HTC.sim.linux.register(name, { run, profiles, man })
    macos.js          The "mac" profile: a MacBook with zsh, Homebrew, open, pbcopy, defaults, softwareupdate
    git.js            git and gh: commits, branches, merges and conflicts, remotes, a small GitHub with pull requests
    docker.js         docker and docker compose: images, Dockerfile builds, ports, volumes, networks, registries
    kube.js           kubectl and az: two clusters (lab and AKS), Deployments, Services, rollouts, failure states
    yaml.js           A small YAML reader for compose.yaml and Kubernetes manifests
    powershell.js     PowerShell 7 on a Windows laptop: an object pipeline, services, users, event logs, scripts
    ios.js            Cisco IOS router: modes, interfaces, subinterfaces, static routes, SSH
    switch.js         Cisco Catalyst switch: VLANs, access ports, trunks, MAC table
    netlab.js         CCNA network labs: diagram, consoles, PCs, Layer 2/3 forwarding
    windows.js        Windows command prompt for help desk Remote Desktop
    python.js         real Python through Pyodide (loaded on first use)
    caller.js         the person on the other end of a ticket chat
  views/
    start.js          Start here, tour, "How it's built"
    career.js         career map
    helpdesk.js       the workstation: tool bar, tools, ticket panel, result, knowledge check
    records.js        ticket records
    learn.js          courses: journey map, lesson screen, drills, recaps, XP and streak
    procedures.js     policies and procedures
    profile.js, options.js
  app.js              router: #start, #helpdesk, #linux ... picks a view
```

## How a ticket works

1. When a shift starts, `HTC.makeWorld()` invents a company: 4 departments, 16 people and their PCs, 4 servers, asset records, loaner laptops, mailboxes and an email quarantine. The whole shift shares it.
2. `HTC.newTicket(id, world)` picks a template (favoring types you've done least) and a person who isn't already in another open ticket.
3. The template's `setup(world)` breaks something (locks an account, gives a PC a 169.254 address...) and writes the ticket text.
4. The caller's verification details are removed from the text and stored in `tk.claim`. The learner must ask for them in Chat.
5. Every tool action (verify, unlock, connect, run a command, restart a service, release an email) changes the world and is written to `world.log`, tagged with the ticket it was done for.
6. On submit, `HTC.gradeTicket()` looks at `HTC.ticketView(tk)` (the shared world, with only this ticket's actions in the log) and scores four parts: classification (20), fix or escalation (50, from the template's `check()`), security (15) and documentation (15).
7. A record of the whole ticket goes into `HTC.state.helpdesk.history`, shown on the Ticket records page next to the matching SOP from `policies.js`.

### The caller chat

`caller.js` answers as the user.

It matches the learner's message against patterns (employee ID, manager, computer name, cables and lights, "try again now"...) and replies from the ticket's facts (`FACTS`, `PHYS`), so every answer fits the ticket. (An optional AI caller was removed in 1.11.0: its replies were too generic to train on.)

It records what the learner asked for in `tk.chat.learned`, which the Directory uses during identity verification.

## How a lesson works

A course is a list of units; a unit is a list of items. Each item is a lesson or a project.

```js
{
  id: "lx-05", kind: "lesson", title: "Making files and folders", minutes: 8,
  obj: "exam objective it supports",
  learn: `<p>HTML shown in the Learn part</p>`,
  setup: (sim) => { /* optional: prepare the lab */ },
  steps: [
    { text: "Make a folder called <code>labs</code>.",
      check: (sim, last) => !!HTC.sim.linux.stat(sim, "/home/student/labs"),
      hint: "mkdir then the name.", answer: "mkdir labs" },
  ],
}
```

- `kind: "project"` items use `brief` instead of `learn`. `kind: "recap"` items have `questions`. `kind: "drill"` items have a `drill` (see below).
- Step-by-step hints and solutions only show when the learner turns on hints (`HTC.settings.stepHints`).
- After every command, `learn.js` runs the current step's `check(sim, last)`. `last` is `{ cmd, out }` for the command just entered. When it returns true, the step ticks off.
- The challenge shows finished steps and the current one only. A step can add `why` (a short note shown under the current step) and `file: { path, content, root }` for steps done in the nano editor; with hints on, a button fills the editor for you.
- Linux checks can read the server's state: `sim.users`, `sim.groupIds`, `sim.services`, `sim.procs`, `sim.pkgs`, `sim.fw`, `sim.crontab`, `sim.vars`, plus files through `HTC.sim.linux.stat()`. `setup` helpers in `course-linux-2.js` add you to sudo, install packages or start a rogue process.
- Python items use `starter` and either one task (`task`, `tests`, `hints`, `answer`) or `parts`: a list of those, done one at a time in the same `main.py`. Each part's `answer` is the whole program so far. `tests` is Python code run after the learner's code; it can read `__out__` (what was printed) and `__src__` (their code). Each top-level `assert` is one numbered test.
- A course sets `sim` to `"linux"` (optionally with `profile: "mac"`), `"powershell"`, `"ios"` or `"python"`. Git, Docker and Kubernetes courses use the Linux simulator with their commands registered on it.
- A step can have `after(sim)`, run once when the step completes (for example, a teammate pushing a commit). Projects with `capstone: true` are worth 50 XP and get a star on the map.
- Every shell course is checked by playing each step's own `answer` (and `file` content) and running its `check`; every Python part's `answer` is run against its tests.
- `files: { "auth.log": "..." }` are written to Python's working folder before every run (which starts empty), and appear as read-only tabs.

### Adding a lesson

1. Add an item to the right unit in `js/data/course-*.js`.
2. Write `check` functions that test the simulator's state, not exact typing, so equivalent commands also pass.
3. Run it yourself; then open a pull request (see CONTRIBUTING.md).

### Adding a ticket type

Use the ticket builder in `contribute.html`, or copy a block in `js/data/tickets-2.js`. One block holds everything: `setup`, `check`, `hints`, `solution`, `facts` (what the caller says) and `sop` (the procedure's name; its steps are built from `solution`). New tickets should use actions the tools already log (see the list in `tickets-2.js`), so no engine code changes.

## How a CCNA lab works

A lesson's `lab` lists devices (with x/y positions for the diagram) and links (`[deviceA, portA, deviceB, portB]`). `HTC.netlab.create(lab)` builds a router, switch or PC state for each device, and `mount()` draws the diagram and one console per device.

- **Layer 2** (`l2`): a frame leaves a port, enters a switch, and is assigned the access port's VLAN (or keeps its 802.1Q tag on a trunk). It can leave through any port in that VLAN or any trunk that allows it.
- **Layer 3** (`l3`): a PC sends to its own subnet directly; otherwise to its gateway (a router interface or subinterface reachable at Layer 2). The router delivers to a connected subnet or forwards to the next hop of its longest-matching static route. A ping only succeeds if the reply can make the same trip back.

Step checks get `(mainDevice, last, lab)`, where `last` is `{ dev, cmd }` for the most recent command on any device, and PCs remember `lastPing`.

## Mastery practice

`learn.js` records each run of a lesson or project in `state.tracks[course][id]` as `runs` and `clean`. A run is clean when no hint, solution, "type it for me" or editor fill was used. A lesson is mastered after 2 clean runs, a project after 1 (`HTC.learnMastery`). "Practice again from memory" opens a fresh lab in the same lesson. The journey map marks mastered items with ★ and lists what still needs practice.

## Sign-in, roles and owner access

`js/auth.js` loads before `state.js` on every page. Progress is stored under `htc.progress.v1` for guests, and under `htc.progress.v1:<profile>` for each signed-in profile.

- **Azure Static Web Apps:** `signin.html` reads `/.auth/me` and keeps the provider's roles in the session.
- **Elsewhere:** local profiles use PBKDF2 password hashes. Names may contain only letters, numbers and spaces (`NAME_OK`).
- **Claude artifact:** the viewer's Claude account (`user` capability) is the sign-in; progress syncs to `data/users/<id>/progress` in the artifact database. `HTC.store` wraps browser storage and falls back to memory when it's blocked.
- **Owner:** the owner account is checked against a salted PBKDF2 hash embedded in `auth.js`; repeated failures lock it out for a while. `HTC.isAdmin()` is true for the owner session or the SWA `admin` role, and it opens every stage (`career.js`) and every lesson (`learn.js`).
- **Appearance:** `HTC.applyAppearance()` sets `data-theme`, `data-bg`, `data-width`, `data-density` and `data-text` on `<html>` from the saved `ui_*` settings. `staticwebapp.config.json` sets the security headers on Azure.

## CommandPath (the Learn-only app)

`commandpath/index.html` loads the shared files from `../js` without the Help Desk ones (tickets, policies, caller, Remote Desktop, Help Desk view, Start page). It sets `data-app="commandpath"`; `util.js` turns that into `HTC.LEARN_ONLY`, which `app.js` (home is `#learn`, header shows the learn rank), `progress.js` (no ticket badges, stats or certificates), `session.js`, `placement.js` and `options.js` check. It has its own `signin.html` with paths one folder up.

## Remote Desktop look

`js/sim/winui.js` holds the Windows icon set (`HTC.winIcon`) and File Explorer (`HTC.renderExplorer`), which edits the same `pc.drives` and `w.log` the ticket checks read.

## XP and titles

`state.js` holds every XP value (`HTC.XP`), the career titles (`HTC.TITLES`, `HTC.titleFor()`) and the level size (`HTC.LEVEL`). Views call `HTC.award()` with a value from that table, never a number of their own. `app.js` `whereAmI()` picks the header badge for the current page.

## Placement

`views/placement.js` stores `state.placement` (`level`, `certs`, `studying`, `goal`, `hours`, `score`, `stage`). Experience and certifications set the stage; the skills check can confirm one stage beyond experience at most. `views/career.js` unlocks every stage up to `placement.stage`, and `HTC.studyPlanHtml()` renders the plan for that stage.

## Subnetting drills

Items with `kind: "drill"` name question types (`prefix2mask`, `network`, `range`, `fit`, `nth`...) and how many correct answers are needed. `js/data/subnet.js` generates each question with its answer and a worked, step-by-step solution.

## The terminal

`HTC.term(element, options)` in `terminal.js` draws a terminal window and handles typing, history, Tab completion and colors (ANSI codes such as `\x1b[32m` for green). Each simulator only needs to provide `prompt`, `onCommand`, and optionally `complete` and `banner`.

## Saving progress

`HTC.save()` writes `HTC.state` to `localStorage`. When the app runs as a Claude artifact, `state.js` also saves a copy to the learner's private storage in Claude; the newer copy wins. API keys and settings are never synced.

## Testing

Draft releases are checked with a Playwright script that:

- plays every ticket type perfectly (each must score 100) and badly (each must score well below 70);
- works the training ticket and seven more tickets through the real workstation UI, two of them at once;
- completes every lesson, drill, recap and project in all three courses;
- checks for console errors and horizontal scrolling at phone width.

Moving that script into the repository and running it in GitHub Actions is on the roadmap.
