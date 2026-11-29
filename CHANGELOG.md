# Changelog

All notable changes to this project are recorded here. Each entry links to a development log with the details.
This project uses [Semantic Versioning](https://semver.org/) once it reaches 1.0.0; drafts are numbered 0.x.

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
- Licenses: PolyForm Noncommercial 1.0.0 for code and CC BY-NC-SA 4.0 for content. Code of conduct, contributing guide, security policy, issue and pull request templates.

Details: [docs/devlog/2026-11-29-draft-1.md](docs/devlog/2026-11-29-draft-1.md)
