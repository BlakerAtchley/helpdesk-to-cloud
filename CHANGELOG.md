# Changelog

All notable changes to this project are recorded here. Each entry links to a development log with the details.
Versions are numbered **1.<update>.<fix>**: the middle number goes up with each major update (the next one is 1.13.0), and the last number goes up for small changes and fixes within an update (1.10.1). Releases before 1.10.1 used 0.x numbers (Draft 10 was 0.10.0).

## Version history

| Version | Date | Summary | Dev log |
| --- | --- | --- | --- |
| [1.12.0](#1120---2026-12-04-commandpath) | 2026-12-04 | CommandPath: the courses as their own Learn-only app, sharing the same simulators | [1.12.0](docs/devlog/2026-12-04-1.12.0.md) |
| [1.11.0](#1110---2026-12-04-major-update) | 2026-12-04 | Major update: 21 new help desk tickets and no repeats, top-tier certificates, learning ranks and progression chart, AI removed, contributor guide and ponytail code rules | [1.11.0](docs/devlog/2026-12-04-1.11.0.md) |
| [1.10.5](#1105---2026-12-01-progress-survives-updates) | 2026-12-01 | Progress survives updates: automatic pre-update backup, restore button, account adopts earlier progress | [draft 10](docs/devlog/2026-11-30-draft-10.md#1105-progress-survives-updates) |
| [1.10.4](#1104---2026-12-01-linux-hands-on-practicals) | 2026-12-01 | Linux: eight hands-on practicals that mix skills from the whole course | [draft 10](docs/devlog/2026-11-30-draft-10.md#1104-linux-hands-on-practicals) |
| [1.10.3](#1103---2026-11-30-remote-desktop-file-explorer) | 2026-11-30 | Remote Desktop: readable colors, realistic File Explorer with Map Network Drive, icons for every app | [draft 10](docs/devlog/2026-11-30-draft-10.md#1103-remote-desktop-file-explorer) |
| [1.10.2](#1102---2026-11-30-accomplishments-and-xp) | 2026-11-30 | Header follows where you are, Accomplishments page, searchable policies with drop-downs, XP for everything with balanced titles | [draft 10](docs/devlog/2026-11-30-draft-10.md#1102-accomplishments-and-xp) |
| [1.10.1](#1101---2026-11-30-sign-in-fix) | 2026-11-30 | Sign-in fix: works when the browser blocks storage; Claude account sign-in saves each user's history in the artifact | [draft 10](docs/devlog/2026-11-30-draft-10.md#1101-sign-in-fix) |
| [0.10.0](#0100---2026-11-30-draft-10) | 2026-11-30 | Draft 10: owner account with full access, letters-and-numbers-only names, Claude pairing replaces API keys, admin page removed, themes and layout options | [draft 10](docs/devlog/2026-11-30-draft-10.md) |
| [0.9.0](#090---2026-11-30-draft-9) | 2026-11-30 | Draft 9: adaptive placement, all stages reachable by level, study sessions (30 min to 8 h), courses by stage, free resources, sign-in, admin, security hardening | [draft 9](docs/devlog/2026-11-30-draft-9.md) |
| [0.8.0](#080---2026-11-30-draft-8) | 2026-11-30 | Draft 8: mastery practice, word-by-word command explanations, beginner units for five courses, deeper Python, realistic caller answers, A+/ITIL question bank, placement and study plans | [draft 8](docs/devlog/2026-11-30-draft-8.md) |
| [0.7.0](#070---2026-11-30-draft-7) | 2026-11-30 | Draft 7: Windows-style remote desktop, Entra-style directory, searchable docs, click-to-reveal hints, rewards and analytics, Linux and Networking capstones | [draft 7](docs/devlog/2026-11-30-draft-7.md) |
| [0.6.0](#060---2026-11-29-draft-6) | 2026-11-29 | Draft 6: Git, Mac Terminal, Windows PowerShell, Docker and Kubernetes courses with capstones, a Python job-automation capstone, backups and per-category reset | [draft 6](docs/devlog/2026-11-29-draft-6.md) |
| [0.5.0](#050---2026-11-29-draft-5) | 2026-11-29 | Draft 5: Linux and Python grow to 8 units each, one step at a time, a full Ubuntu practice server | [draft 5](docs/devlog/2026-11-29-draft-5.md) |
| [0.4.1](#041---2026-11-29-repository-cleanup) | 2026-11-29 | Repository cleanup: Drafts 3 and 4 moved into the folders the app loads | [cleanup](docs/devlog/2026-11-29-v0.4.1-cleanup.md) |
| [0.4.0](#040---2026-11-29-draft-4) | 2026-11-29 | Draft 4: help desk workstation, CCNA network labs, subnetting drills | [draft 4](docs/devlog/2026-11-29-draft-4.md) |
| [0.3.0](#030---2026-11-29-draft-3) | 2026-11-29 | Draft 3: one-time verification codes, temporary passwords in chat, priority helper | [draft 3](docs/devlog/2026-11-29-draft-3.md) |
| [0.2.0](#020---2026-11-29-draft-2) | 2026-11-29 | Draft 2: caller chat, ticket records, policies and procedures, beginner courses | [draft 2](docs/devlog/2026-11-29-draft-2.md) |
| [0.1.0](#010---2026-11-29-draft-1) | 2026-11-29 | Draft 1: career map, Help Desk stage, first practice tracks | [draft 1](docs/devlog/2026-11-29-draft-1.md) |

## [1.12.0] - 2026-12-04: CommandPath

### Added
- **CommandPath** (`commandpath/`): the Learn portion as its own app, for studying.
  - **Courses:** all 8 courses and 297 lessons, projects and practicals, in the same accurate simulators.
  - **Rewards:** the learning path and rank ladder, course and rank certificates, and learning badges.
  - **Study tools:** study sessions, the level check and study plan, free resources, and settings.
  - **Navigation:** its own name and menu (Courses, Study, You). The home page is the courses, and the header shows your learning rank.
- `HTC.LEARN_ONLY`: shared code leaves out Help Desk parts on CommandPath. That covers ticket badges, stats, certificates, recognition, the knowledge check and ticket blocks in study sessions, and the Help Desk reset in Settings.

### Changed
- Both apps share one copy of every course, simulator and page, so there's no duplicated code. HelpDesk to Cloud is unchanged.

## [1.11.0] - 2026-12-04: Major update

### Added
- **21 new help desk tickets** (45 in all):
  - new-hire access, department transfers and offboarding
  - lockouts from an old password on a phone, and a lost MFA phone
  - a hacked mailbox with a hidden forwarding rule, a request to release a phishing email, a stolen laptop, and a USB drive found in the parking lot
  - the intranet server down, DHCP down, a laptop left on a home network's settings, and stale DNS after a server move
  - printing to PDF by mistake, a projector that needs mirroring, a cracked screen, and updates failing on a full disk
  - a time zone after a relocation, a missing H: drive, an inbox rule that hides new mail, and approved software for a client

  Each ticket carries its own caller answers and gets a written procedure built from its solution.
- **No repeats.** The queue never deals a ticket type that's already open or one of your last eight closed.
- **Top-tier certificates.** One renderer for every certificate: a guilloché security border, a metal seal and ribbon in the tier's color (bronze, silver, gold, platinum), serif typography, the date and a certificate number, and a print or save-as-PDF layout. It's used for help desk, stage, course and learning-rank certificates.
- **Learning rewards:**
  - **Learn ranks** from Novice to Master (by lessons and projects finished), each a badge, with certificates from Apprentice up
  - **Course certificates** for every finished course (platinum when every exercise is mastered)
  - new badges for whole units, mastered exercises and the Linux practicals
- **Learning progression chart** at the top of Courses: your rank, what the next one unlocks, the rank ladder, and finished-versus-mastered bars for every course.
- **Contributor guide** (`contribute.html`): a searchable map of every file, walkthroughs for common changes, live content counts, and a ticket builder that writes a working ticket.
- **`AGENTS.md`:** the code rules, based on [ponytail](https://github.com/DietrichGebert/ponytail): write the least code that works, reuse what exists, never cut safety or accessibility.

### Removed
- **The AI model.** Callers now always answer from each ticket's own facts, so answers fit the question instead of going generic. Removed: `js/ai.js`, the AI hint coach, the "Pair your Claude" settings, the chat-mode setting, and the AI caller prompt. Saved AI settings are cleaned up on load.
- Dead code found in a ponytail audit: 12 unused style rules and 10 unused functions and constants.

### Changed
- The engine (pages, simulators, styles) went from 10,322 lines to 10,226, even with the new rewards built in. The certificate renderer and contributor page add 330 more.
- Accomplishments shows your learn rank and has a certificate column for courses.

## [1.10.5] - 2026-12-01: Progress survives updates

### Fixed
- **Progress could look lost after an update.** Since 1.10.1, signing in with a Claude account saved progress under a separate key, so progress saved before then wasn't picked up. Now, the first time an account (Claude or owner) loads with nothing saved, it adopts the progress this browser saved earlier. Local profiles don't, so on a shared computer nobody inherits someone else's progress.

### Added
- **Automatic backup on every update.** The first time a new version runs, it saves a copy of your progress exactly as the last version left it, and shows "Updated to v1.10.5. Your progress carried over."
- **Restore it** in Settings → Backup puts that automatic backup back if an update ever goes wrong.
- `HTC.VERSION` records the app version in your progress (`appVersion`).

### Process
- New versions now always republish the same app link instead of creating a new one, so browser storage and the account database carry over. CONTRIBUTING.md now lists the rules that keep progress safe: never rename or remove a course item or badge ID, and bump `HTC.VERSION` with every release.

## [1.10.4] - 2026-12-01: Linux hands-on practicals

### Added
- **Linux Unit 9: Hands-on practicals.** Eight realistic tickets that mix skills from across the course. Each task says *what* to achieve, not which command to type. The checks look at the result, so any correct method passes. There's no command list on the brief; hints and the solution are there if you get stuck.

  | Practical | Skills |
  | --- | --- |
  | Clean up a messy Downloads folder | mkdir, mv with wildcards, rm, cp, ls |
  | Failed-login report for Security | grep -c, pipes, awk, sort, uniq, redirection, chmod |
  | A new hire and a leaver | groupadd, useradd -m, usermod -aG, userdel -r |
  | The server is crawling | top/ps, kill/pkill, systemctl status |
  | Down after a reboot | systemctl status/start/enable, curl |
  | Firewall for a web server | ufw allow (SSH first), enable, status |
  | Disk space alert | df, du, tar -czf, rm with wildcards |
  | Automate the disk check | a shell script, chmod +x, crontab |

- The simulator now supports `sort -u`.

### Changed
- The Linux capstone is now Unit 10. The course has 10 units and 58 items.

## [1.10.3] - 2026-11-30: Remote Desktop File Explorer

### Fixed
- **Black text on a black background in Remote Desktop.** Drive letters, paths, buttons and collapsible sections inside the Windows window picked up the site's dark theme while the text stayed black. Everything inside the remote window now keeps Windows colors, whatever theme you pick.
- Folder dates showed "Invalid Date", and at phone width the header badge ran into Sign in.

### Added
- **A realistic File Explorer**:
  - back, forward, up and refresh buttons, a clickable address bar and a search box
  - a command bar with **Map network drive** and **Disconnect network drive**
  - a navigation pane (Home, Desktop, Documents, Downloads, Pictures, This PC, each drive, Network)
  - This PC grouped into Folders, Devices and drives (with a usage bar) and Network locations
  - folder views with Name, Date modified, Type and Size
- **Map Network Drive dialog** like Windows: drive letter, folder, "Reconnect at sign-in", and a clear error for a path that isn't `\\server\share`.
- **Drives behave like the real network.** A wrong server name or share shows "Location is not available", and a drive on a server that's down (for example during the file-server outage ticket) shows as disconnected.
- **Icons for every app and place:** File Explorer, Settings, Command Prompt, Software Center, Recycle Bin and Start; each Settings page; the Explorer places; local and network drives; and Word, Excel, PowerPoint, PDF, text, image, zip, installer and shortcut files (`js/sim/winui.js`).

## [1.10.2] - 2026-11-30: Accomplishments and XP

### Added
- **Accomplishments** (You → Accomplishments): your career title and progress to the next one, help desk rank and certificates, finished and mastered courses, capstones, badges earned (with dates) and to earn, and recognition.
- **Search and drop-downs on Policies and procedures.** A search box filters every policy, procedure and how-to article by title and text. Each group is a drop-down, and only the open document's group starts open.
- **Career titles by XP**, from Trainee (0) to Cloud Security Engineer (15,000), with a 15,000 XP badge.

### Changed
- **The header follows where you are.** It shows your help desk rank on the desk, your unit in a course, how many items you've finished on the Courses page, and your level everywhere else. It links to Accomplishments. Your title shows until you set a name.
- **Everything earns XP, and correct work earns more:**

  | Activity | XP |
  | --- | --- |
  | Finish a lesson / project / capstone | 15 / 40 / 100, +5 with no help |
  | Practice run | 10 clean, 3 with help |
  | Answer (recaps, drills, knowledge check, placement) | 5 right, 1 wrong |
  | Ticket | 5 failed, 30 passed, 45 at 95+, +10 with no hints or solution |
  | Other | 20 training ticket, 15 placement, 1 per focus minute, 2 per new policy or SOP read |

  All values live in one table (`HTC.XP` in `state.js`).
- "Progress and rewards" is now **Progress and analytics**. Rewards and recognition moved to Accomplishments.

## [1.10.1] - 2026-11-30: Sign-in fix

### Fixed
- **Sign-in did nothing in some browsers.** When a browser blocks site storage (Safari by default, or Chrome with third-party cookies blocked, as happens for the embedded Claude artifact), the sign-in script crashed on load. Storage access now falls back to memory, and the page explains what's happening instead of failing silently.
- **Saved history could be skipped.** A brand-new local start was stamped as newer than the history saved to the account, so the account copy never loaded. A blank start now always yields to saved history.

### Added
- **Continue with your Claude account.** In the Claude artifact, people sign in with the Claude account they're already using, and their progress and history are saved to it, so the history follows them to any device. The artifact's owner gets full access automatically.

## [0.10.0] - 2026-11-30: Draft 10

### Added
- **Owner account.** The project owner signs in on `signin.html` with a name and password and gets full access: every career stage and every course lesson is open. Only a salted PBKDF2-SHA256 hash (600,000 iterations) is in the code; the password is not stored anywhere in the repo.
- **Pair your Claude.** Settings → AI explains how to sign in to Claude in another tab and open the simulator there, the same way you'd stay signed in to email. AI hints and AI callers then run on your own Claude account.
- **Appearance.** Settings → Appearance: five themes (dark, light, midnight, forest, high contrast), five backgrounds (plain, grid, dots, glow, circuit), page width (standard, wide, full), density (comfortable, compact) and text size (small, medium, large). Choices apply to every page, including sign-in, and are saved with your settings.

### Changed
- **Names allow only letters, numbers and spaces.** Special characters are removed as you type on both the sign-in and create-profile forms and are rejected by `auth.js`. Wrong-name and wrong-password errors give the same message.
- Sign-in wording says "password" instead of "passphrase".

### Removed
- **Admin page** (`#admin`) and its menu link. Owner access replaces it.
- **API key section.** The Anthropic API key and model fields are gone, any saved key is deleted on load, and the content security policy no longer allows `api.anthropic.com`.
- The on-device owner passphrase setup from Draft 9.

## [0.9.0] - 2026-11-30: Draft 9

### Added

- **Adaptive placement check** (`js/data/placement-bank.js`): 38 questions written to certification objectives at six levels: A+/ITIL, Network+/Linux, CCNA, Security+, AZ-104, AZ-500/SC-200.
  - Two correct answers at a level move up; two misses end the climb (stepping down to confirm a skipped level).
  - Experience, certifications held and the check together set the stage. Every stage up to it unlocks.
- **Daily study time** from 30 minutes to 8 hours (30 min, then 1, 1.5, 2, 3, 4, 5, 6, 7 and 8 hours).
- **Study sessions** (`#session`): extra practice on top of the courses, not a replacement.
  - Sessions are split into 25-minute focus blocks with 5-minute breaks, plus a 15-minute break after every fourth block.
  - Blocks rotate through practice rounds on unmastered lessons, knowledge-check drills, help desk tickets and free resources for the learner's stage.
  - The timer runs in the background; completed minutes are logged.
- **Courses by career stage** (`js/data/stage-content.js`): the Learn page groups each course under the stage where it's used most, with the other stages that use it. Each stage on the career map lists its courses and free resources. All courses stay open to everyone.
- **Free study resources** (`#resources`): 18 free sources grouped by stage, with search. Includes Professor Messer, Microsoft Learn (training paths, study guides, practice assessments), CompTIA objectives, Jeremy's IT Lab, Cisco Networking Academy, Linux Journey, OverTheWire Bandit, TryHackMe, Automate the Boring Stuff, Pro Git, GitHub Skills, Docker and Kubernetes docs, Killercoda and roadmap.sh.
- **Sign-in page** (`signin.html`, `js/auth.js`, `js/signin.js`):
  - Azure Static Web Apps sign-in (GitHub, Microsoft) with server-provided roles.
  - Local profiles protected by a passphrase hashed with PBKDF2-SHA-256 (210,000 iterations, random salt), locked out after 5 wrong tries.
  - A human check on profile creation (word sum, honeypot field, minimum time).
  - Guest mode. Each profile's progress is stored separately.
- **Admin page** (`#admin`), available with the Azure `admin` role or an owner passphrase on the device:
  - Preview every stage, override placement.
  - Inventory of courses, question banks and the placement check.
  - Stage overview; manage local profiles.
- **Azure Static Web Apps configuration** (`staticwebapp.config.json`): Content-Security-Policy, `frame-ancestors 'none'`, X-Frame-Options, nosniff, HSTS, Referrer-Policy and Permissions-Policy. Unused login providers are blocked, and 401/403 responses redirect to sign-in.

### Changed

- Imported progress backups are size-limited, stripped of prototype-pollution keys and shape-checked.
- The single-file build is marked so it never redirects to a sign-in page it doesn't include.
- `SECURITY.md` documents the sign-in model, hardening and recommended repository settings.

Details: [docs/devlog/2026-11-30-draft-9.md](docs/devlog/2026-11-30-draft-9.md)

## [0.8.0] - 2026-11-30: Draft 8

### Added

- **Mastery practice.** Every lesson and project can be practiced again from memory in a fresh lab. A run is *clean* when no hint, solution, "type it for me" or "fill the editor" help is used. Lessons need two clean runs and projects one to be mastered (★ on the journey map). Each course map lists what still needs practice.
- **Command explanations.** Each lesson lists every command its challenge uses, broken down word by word (command, options, arguments, values). During the challenge, a *Recall* panel names the commands and what they do without giving the answer. Covers Linux, macOS, Git, Docker, Kubernetes, Azure CLI, PowerShell and Cisco IOS (`js/data/glossary.js`).
- **Beginner units, one command per lesson** (`js/data/course-basics.js`):
  - Mac Terminal: 11 lessons (`pwd`, `ls` and its options, `cd`, `cat`, `clear`/`history`, `mkdir`, `touch`, `cp`/`mv`, `rm`, `man`), plus a recap and a project.
  - Windows PowerShell: 10 lessons (`Get-Location`, `Get-ChildItem`, `Set-Location`, `Get-Content`, `Clear-Host`, `Get-Help`, `Get-Command`, `New-Item`, `Copy-Item`/`Move-Item`, `Remove-Item` with `-WhatIf`), plus a recap and a project.
  - Git: 5 lessons on the shell commands used around Git (`pwd`, `ls`, `mkdir`, `cd`, `echo`, `cat`, `nano`), plus a recap.
  - Docker: 13 single-command lessons from `docker --version` to `docker exec`, plus a recap and a project.
  - Networking: 9 lessons on everyday commands (`ipconfig`, `ping`, `enable`/`disable`, `show version`, `show ip interface brief`, `show running-config`, `?`, configuration modes, `hostname`), plus a recap.
- **Python in more depth** (`js/data/course-python-4.js`):
  - 8 new lessons in Units 1 and 2: types, type conversion, comparisons and logic, `elif`/`else`, `range()`, `while`/`break`/`continue`, list methods, and parameters and return values.
  - A new unit on regular expressions, tuples and sets, and classes, ending with a brute-force triage project.
- **Question bank:** 115 new knowledge-check questions written for CompTIA A+ Core 1 (220-1201), A+ Core 2 (220-1202) and ITIL 4 Foundation objectives (135 in total).
  - Choose a bank and a length before you start; answers are shuffled each time.
  - Missed questions are saved until you get them right.
- **Placement and study plan** (`#placement`): experience level, certifications held and in progress, goal, weekly study time and a six-question skills check.
  - The career map unlocks every stage up to your level.
  - A study plan lists the courses, capstones and question banks for that stage and your target certifications.
  - New learners are taken there after the welcome tour.

### Changed

- **Caller conversations answer the question asked.**
  - Callers now know their physical setup: Wi-Fi or wired, lights, power and charger, location, browser and VPN.
  - They follow instructions such as restarting or reseating a cable, and report the result for their specific problem.
  - Questions are recognised without a question mark. Unknown questions get an on-topic reply ("I'm not sure if it's the docking station or the laptop port. Where would I look?") instead of an unrelated acknowledgement.
  - Three new quick-question buttons.
- **Resizable lesson panel:** drag the bar between the lesson and the lab (or use the arrow keys on it) to widen or narrow it. The width is remembered, and text wraps by whole words.
- Existing units in Mac, Windows, Git, Docker, Networking and Python are renumbered after the new units.

Details: [docs/devlog/2026-11-30-draft-8.md](docs/devlog/2026-11-30-draft-8.md)

## [0.7.0] - 2026-11-30: Draft 7

### Added

- **Remote Desktop is now a Windows 11-style desktop**: desktop icons, a Start menu with search, a taskbar, and app windows you can minimize, maximize and close. File Explorer, Settings (System, Display, Network & internet, Bluetooth & devices, Storage), Command Prompt and Software Center hold the same tools as before.
- **Progress and rewards page** (You → Progress and rewards): XP and levels, 27 badges, certificates at 5 to 500 passed tickets, thank-you notes and team-lead shout-outs, a score trend chart, an 8-week activity grid, results by category, your most common mistakes, and course progress. New badges pop up as you earn them.
- **XP for help desk tickets**: 5 for a closed ticket, 25 for a pass, 40 for 95 or more.
- **Capstones** for Linux (build and hand over a new web server) and Networking (bring a new branch online from factory settings). Every course now ends with a capstone.

### Changed

- **Directory** looks and works like the Microsoft Entra admin center: 40 people (was 16) in 5 departments, a user table with search, department and status filters, and a profile page for each person.
- **Documentation**: a keyword search that highlights matches; articles, policies and the sections inside them open as drop-downs, so there's far less scrolling.
- **Hints**: every nudge and every step of the procedure is hidden until you click it, one at a time.
- **Callers sound more human**: each person has a personality (friendly, chatty, stressed or brief), varies their wording, answers small talk and "give me a minute", and takes a moment to type.
- **"Cisco CCNA" is now "Networking"** in menus and course titles. The career map still lists the CCNA certification.

Details: [docs/devlog/2026-11-30-draft-7.md](docs/devlog/2026-11-30-draft-7.md)

## [0.6.0] - 2026-11-29: Draft 6

### Added

- **Five new courses**, each with units of short lessons (one step at a time), a recap quiz and a project per unit, and a big **capstone** at the end:
  - **Git and GitHub** (5 units, 24 items): commits, history, undo, `.gitignore`, branches, merge conflicts, remotes, pull requests and GitHub push protection for leaked secrets. Capstone: publish a home lab repo the right way.
  - **Mac Terminal** (4 units, 17 items): zsh, Finder versus Terminal, the clipboard, Homebrew and casks, `.zshrc`, and Mac troubleshooting. Capstone: a new-Mac onboarding script.
  - **Windows PowerShell** (4 units, 21 items): Verb-Noun, the object pipeline, CSV reports, Run as administrator, network tests, local users, event logs, execution policy and `.ps1` scripts. Capstone: a PC health-check script.
  - **Docker** (4 units, 16 items): containers, ports, logs, images and tags, Dockerfiles, environment variables, volumes, networks, Compose, and pushing to Azure Container Registry. Capstone: containerize and ship the ticket tracker.
  - **Kubernetes** (4 units, 16 items): pods, Deployments and self-healing, Services, YAML manifests, namespaces, rolling updates and rollbacks, troubleshooting broken pods, ConfigMaps, Secrets and resource requests. Capstone: run the ticket tracker on Azure Kubernetes Service.
- **Python Unit 9: Automate part of your job.** A 7-part capstone that turns a week of ticket exports into the Friday service desk report: counts, resolution times, SLA breaches, repeat callers and laptops (ITIL problem candidates), a Markdown report and a ready-to-send email.
- **New simulators:** Git with a small GitHub (`gh`, pull requests, push protection), a macOS zsh profile with Homebrew, Docker (images, builds, registries, volumes, networks, Compose), Kubernetes (two clusters, including AKS through `az aks get-credentials`), and PowerShell with a real object pipeline.
- **All courses page** (Learn → All courses): every course grouped by area, with progress and a Continue button.
- **Your data in Settings:** download a backup file, restore from a file (copy and paste still works), and **reset one category** (Help Desk, any single course, XP and streak, or settings) without touching the rest.
- A **saved indicator** in the top bar shows when your progress was last saved.
- **Single-file website:** `tools/build-single.py` builds `dist/helpdesk-to-cloud.html`, the whole simulator in one HTML file that saves progress in the browser.

### Changed

- Capstones are worth 50 XP and show a star on the journey map.
- The shell simulator now understands globs (`*.pdf`), aliases, `source`, `export`, quotes inside words (`alias ll='ls -lah'`) and moving many files at once.
- Linux and Python course descriptions updated to match their eight and nine units.

Details: [docs/devlog/2026-11-29-draft-6.md](docs/devlog/2026-11-29-draft-6.md)

## [0.5.0] - 2026-11-29: Draft 5

### Added

- **Linux Units 3 to 8 (36 new items, 49 in total):** users, groups and sudo; processes and services; installing software; networking and the ufw firewall; shell scripting; files, disks, backups and cron. Each unit has four lessons, a recap quiz and a project built around a ticket or incident (onboard and offboard staff, fix a website that's down, build the intranet server, lock down web01, write a morning health check, set up nightly backups).
- **A much bigger practice server.** The Linux terminal now behaves like an Ubuntu 24.04 server: file owners and groups, real sudo rules, `useradd`/`usermod -aG`/`passwd`/`userdel`, `ps`/`top`/`kill`, `systemctl` and `journalctl`, `apt`, `ip`/`ping`/`dig`/`ss`/`curl`, `ufw`, `find`, `du`/`df`, `tar`, `crontab`, and bash scripts with variables, `$1`, `$(command)`, `if` and `for`.
- **A nano editor** that opens over the terminal for `nano FILE` and `crontab -e`.
- **Python Units 3 to 8 (33 new items, 46 in total):** strings and text; files and CSV; errors and debugging; modules (math, datetime, ipaddress, pathlib); working with data (lists of dictionaries, sorting, comprehensions, JSON); and two capstones, a password policy checker and a user onboarding script that writes a Linux `useradd` script.
- **Multi-part Python lessons:** most lessons are now two to four small parts done in the same file, each with its own tests.
- **Lesson files for Python:** lessons can ship files such as `auth.log`, `servers.csv` or `inventory.json`. They show as read-only tabs next to `main.py`, and `ls` and `cat` work in the lesson terminal.

### Changed

- **One step at a time.** Linux, CCNA and Python challenges show the steps you've finished and the current one only, with "N more steps after this one". The current step can carry a short "why this matters" note.
- Every Python run starts from a clean folder, so files left by an earlier lesson can't make a test pass.
- Linux units 1 and 2 are unchanged; you join the sudo group from Unit 3 on.

Details: [docs/devlog/2026-11-29-draft-5.md](docs/devlog/2026-11-29-draft-5.md)

## [0.4.1] - 2026-11-29: Repository cleanup

No new features. This release makes the repository match what the app actually runs.

### Fixed

- Drafts 3 and 4 had been uploaded flat into the repository root, but `index.html` loads scripts from `js/`, `js/data/`, `js/sim/` and `js/views/`. The app kept running Draft 2 code. Every file is now in the folder `index.html` loads it from, and the root copies are gone.
- `ROADMAP.md`, `ARCHITECTURE.md` and the Draft 3 and 4 dev logs are back under `docs/`.
- Draft 4's `js/data/career.js` (CCNA course description) restored from the saved Draft 4 build. A flat upload can hold only one file per name, so it had been left out.
- `docs/ARCHITECTURE.md` now says 24 ticket templates, not 20.

### Added

- Bug report and content request issue templates, a link to the security policy for private reports, and the pull request template that `CONTRIBUTING.md` refers to. The pull request checklist includes keeping files in their folders.

### Removed

- `js/data/lessons.js`, `js/views/help.js` and `js/views/tracks.js`. Draft 2 replaced them and `index.html` no longer loaded them.

Details: [docs/devlog/2026-11-29-v0.4.1-cleanup.md](docs/devlog/2026-11-29-v0.4.1-cleanup.md)

## [0.4.0] - 2026-11-29: Draft 4

### Added

- **Help Desk workstation** modeled on how service desk simulators are organized: a tool bar (Ticket Queue, Company Chat, Directory, Remote Desktop, Server Room, PC Shelf, Asset Management, Mail Admin, Mail Security, Documentation), the selected tool in the middle, and the ticket you're working on with classify-and-close on the right.
  - Hold up to 4 tickets at once and switch between them with "Working on". Tickets in a shift share one company, so the same people, PCs and servers show up across tickets.
  - Company Chat lists every open conversation with unread badges. Users you leave waiting send "any update?" nudges.
  - Shift bar: shift clock, new/mine/closed counts, rank and average.
- **New tools and tickets:** Server Room (restart a stopped Print Spooler; see fs01 down), PC Shelf (ship a loaner), Asset Management (warranty lookup and claims), Mail Admin (mailbox size, online archive, inbox rules), Mail Security (quarantine release with a look-alike phishing domain). Four new ticket types and SOPs: printing stuck for a floor, dead laptop under warranty, full mailbox, quarantined vendor invoice. 24 ticket types in total.
- **CCNA network labs:** a clickable network diagram (switches, routers, PCs) with a console per device. Link colors show VLANs, trunks are dashed, and pings only work when the configuration is right.
  - New Cisco switch simulator: VLANs, access ports, interface ranges, trunks, `show vlan brief`, `show interfaces trunk`/`status`, `show mac address-table`.
  - Router simulator: subinterfaces with `encapsulation dot1Q` (router on a stick), static and default routes, a real `show ip route` with C/L/S/S* codes.
  - Lab routing engine: Layer 2 forwarding by VLAN and trunk, Layer 3 forwarding through gateways and static routes, including return paths.
  - PCs: `ipconfig ADDRESS MASK GATEWAY` to set an address (rejects network/broadcast addresses and off-subnet gateways), `ipconfig`, `ping`.
- **CCNA expanded to 5 units (27 items):** Unit 3 Switching and VLANs, Unit 4 IPv4 addressing and subnetting (three drills, a recap and an addressing project), Unit 5 Routing between networks (router on a stick, static and default routes, and a "Connect Dallas to HQ" project).
- **Subnetting drills:** endless generated questions (masks, prefixes, network, broadcast, host ranges, host counts, sizing, splitting), a worked solution after every answer, and a binary helper that highlights network and host bits.
- **CCNA v2.0 exam map** on the CCNA journey page: the five domains and weights, which units cover each, and what's coming next.
- **Coddy-style courses:** a journey map of hexagon lessons on a winding path (done, current, locked) per unit, a lesson screen with Lesson and Challenge tabs beside the terminal, lab or editor, a progress bar, XP and a day streak.
  - Python: separate **Run** and **Check** buttons, and numbered test results (Test #1, #2…).
  - A recap quiz at the end of every unit.
- **Step-by-step hints are opt-in:** hint and solution buttons only appear after you turn on "Step-by-step hints" (remembered in this browser). In drills they reveal the worked solution one step at a time.

### Changed

- The left sidebar is now a top bar with drop-down menus (Get started, Work, Learn, Reference, You); on phones it's a single Menu button.
- Linux (13 items) and Python (13 items) now include a recap quiz per unit.
- Global commands typed inside an interface or VLAN sub-mode now run, as on real IOS.
- CCNA lesson objectives reference the v2.0 exam domains.

Details: [docs/devlog/2026-11-29-draft-4.md](docs/devlog/2026-11-29-draft-4.md)

## [0.3.0] - 2026-11-29: Draft 3

### Added

- One-time verification code: from Directory → Verify identity, text a 6-digit code to the user's mobile number on file; the caller reads it back in chat. Impostors can't produce it.
- Send a temporary password to the user straight from the Directory ("Send in chat"). It's delivered securely and never appears in the chat log.
- Priority helper: answer "How many people are affected?" and "Can they still work?" and the priority fills itself in, with a one-line reason. Short definitions of incident and service request sit under the ticket type.

### Changed

- Identity verification now needs employee ID, manager and the one-time code. Marking a caller verified without a matching code is a security finding.
- POL-01, POL-02, the identity how-to, the access SOPs and the training checklist describe the new steps.

Details: [docs/devlog/2026-11-29-draft-3.md](docs/devlog/2026-11-29-draft-3.md)

## [0.2.0] - 2026-11-29: Draft 2

### Added

- Start here page: a first-visit tour, a guided training ticket with a self-checking checklist, a map of every page, and a plain-English "How it's built" section.
- Chat with the caller on every ticket (instead of a phone call). AI-played callers when AI is on; scripted callers with suggested questions when it isn't. Callers only give their employee ID and manager when asked.
- Automatic temporary passwords on reset, given to the user in chat.
- Ticket records: every closed ticket with the chat log, actions, notes, score and feedback, next to the standard operating procedure for that ticket type.
- Policies and procedures page: 8 IT policies and 20 standard operating procedures, plus how-to articles and how scoring works.
- A shared realistic terminal for every simulator: window chrome, block cursor, history, Tab completion, Ctrl+C, Ctrl+L and colors.
- Linux shell: pipes, `>`/`>>` on any command, `sort`, `uniq`, `awk '{print $N}'`, `chmod`, `man`, `date`, `grep -v`, colored `ls`.
- Cisco console: boot banner and "Press RETURN", `banner motd`, `ip domain-name`, `crypto key generate rsa`, `username ... secret`, `login local`, `transport input ssh`, `ip ssh version 2`, `show ip ssh`, `show clock`, Tab completion.
- Python: an editor with line numbers and auto-indent, a terminal that runs `python3 main.py`, and an interactive `python3` prompt.
- Courses rebuilt from absolute basics, each lesson as Learn then Practice, with projects: Linux (9 lessons, 2 projects), Python (9 lessons, 2 projects), Cisco CCNA (8 lessons, 2 projects).
- `docs/ARCHITECTURE.md`.

### Changed

- Dark theme only, with a charcoal background and copper accent. No blue anywhere.
- Menu grouped into Get started, Work, Learn, Reference and You. Help moved into Start here and Policies and procedures.
- Ticket text no longer prints the caller's verification details; you ask for them in chat. Marking identity verified without asking now counts as a security finding, as does writing the temporary password in your notes.
- Python course no longer lists a specific school's course as a supported credential.

### Removed

- The separate Help page and the old 3-lesson practice tracks (replaced by the courses).

Details: [docs/devlog/2026-11-29-draft-2.md](docs/devlog/2026-11-29-draft-2.md)

## [0.1.0] - 2026-11-29: Draft 1

### Added

- Career map: six stages shown as a server rack that powers on as you master each stage, with the certifications for each stage.
- Help Desk stage:
  - 20 randomized ticket types across Access, Network, Hardware, Software and Security.
  - Tools: Directory, Remote Desktop with a Windows command prompt, and a knowledge base with 18 articles.
  - Grading for classification, the fix or the escalation, security and documentation.
  - A 20-question knowledge check and mastery rules.
- Practice tracks:
  - Linux: 3 lessons in a simulated Bash shell.
  - Python: 3 lessons running real Python through Pyodide.
  - Cisco CCNA: 3 lessons in a simulated IOS command line.
- Profile with stats by category, track progress and practice certificates.
- Help page, hints, full solutions, and an optional AI coach (bring your own key, or Claude when run as a Claude artifact).
- Progress saved in the browser, with backup and restore.
- Licenses: PolyForm Noncommercial 1.0.0 for code and CC BY-NC-SA 4.0 for content. Code of conduct, contributing guide and security policy. (Issue and pull request templates were part of the Draft 1 files, but the hidden `.github` folder was not uploaded; they were added in 0.4.1.)

Details: [docs/devlog/2026-11-29-draft-1.md](docs/devlog/2026-11-29-draft-1.md)

[0.5.0]: https://github.com/BlakerAtchley/helpdesk-to-cloud/compare/v0.4.1...v0.5.0
[0.4.1]: https://github.com/BlakerAtchley/helpdesk-to-cloud/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/BlakerAtchley/helpdesk-to-cloud/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/BlakerAtchley/helpdesk-to-cloud/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/BlakerAtchley/helpdesk-to-cloud/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/BlakerAtchley/helpdesk-to-cloud/releases/tag/v0.1.0
