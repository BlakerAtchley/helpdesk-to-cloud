# HelpDesk to Cloud

A free, hands-on IT career simulator. Start on the help desk working realistic tickets, master each stage, and climb toward cloud security, with Linux, Python and Cisco CCNA practice along the way.

Built by a career changer, for anyone breaking into tech who wants practice that feels like the job, not just flashcards.

> **Status:** Draft 3. The Help Desk stage and full beginner courses in Linux, Python and Cisco CCNA are playable. Later stages are planned (see the [roadmap](docs/ROADMAP.md)).

## What you can do

- **Start with a guided training ticket.** A short tour and a first ticket with a checklist that ticks itself off as you work.
- **Work Help Desk tickets by chat.** 20 ticket types with randomized people and computers, so you can repeat them. You talk to the user in a chat window instead of on the phone: ask what's wrong, verify who they are, and confirm the fix.
  - With AI turned on, the caller is role-played by AI and you can ask anything.
  - Without AI, the caller recognizes common questions and answers in character.
- **Use real-feeling tools.**
  - A **Directory** with identity checks (employee ID, manager, and a one-time code texted to the phone on file), unlocks, MFA resets, groups, and password resets that generate a temporary password and send it to the user for you.
  - A **Remote Desktop** with system, network, printers, drives, display, Software Center and storage panels, plus a realistic Windows command prompt.
  - A **Knowledge base** of policies and how-to articles.
- **Classify tickets without memorizing a matrix**: answer two plain questions (how many people? can they work?) and the priority fills in.
- **Get graded like a lead would grade you**: classification, the fix or the right escalation, security (verification, consent, least privilege, no passwords in notes) and documentation.
- **Review every ticket in Ticket records**: your chat, actions and notes side by side with the standard operating procedure for that ticket type.
- **Read the Policies and procedures**: 8 IT policies and 20 standard operating procedures.
- **Learn Linux, Python and Cisco CCNA from zero.** Each lesson is *Learn* (a short explanation with examples) followed right away by *Practice* in a realistic terminal or code editor, checked live. Every few lessons, a *Project* scenario ties it together.
  - **Linux** (9 lessons, 2 projects): from "what is a terminal?" to investigating a brute-force alert with pipes and permissions.
  - **Python** (9 lessons, 2 projects): from `print()` to a disk-space alert script. Real Python in the browser through Pyodide, with an interactive `python3` prompt.
  - **Cisco CCNA** (8 lessons, 2 projects): from what a router does to a branch router secured and reachable over SSH.
- **Master the stage**: 20 passed tickets, an 85 average, every category covered, and 80% on a knowledge check.

## Career pathway

| Stage | Job | Certifications mapped |
| --- | --- | --- |
| 1 | Help Desk Technician (live) | CompTIA A+ Core 1 and Core 2, ITIL 4 Foundation |
| 2 | Systems Administrator | CompTIA Network+, LPI Linux Essentials |
| 3 | Network Technician | Cisco CCNA |
| 4 | Security Analyst | CompTIA Security+ |
| 5 | Cloud Administrator (Azure) | Microsoft AZ-900, AZ-104 |
| 6 | Cloud Security Engineer | Microsoft SC-500, SC-200 |

Certification details in the app are a study map, not official objectives. Always check the vendor's current objectives before booking an exam.

## Run it

No install and no build step.

- **Locally:** download or clone the repo and open `index.html` in a browser.
- **Online:** enable GitHub Pages for this repo (Settings → Pages → deploy from the `main` branch).

Progress is saved in your browser's local storage. Use **Settings → Back up or move your progress** to copy it to another browser.

### Optional AI

The simulator works fully without AI. To turn on AI hints and AI-played callers, add your own Anthropic API key in **Settings**. The key is stored only in your browser and sent only to `api.anthropic.com`. When the app runs as a Claude artifact, AI uses Claude directly with no key needed.

## How it's built

No server, no database, no build step: plain HTML, CSS and JavaScript that run in the browser, so beginners can read it and contribute. Content (tickets, policies, lessons) lives in data files separate from the simulators and screens.

```
index.html            the page and menu
css/styles.css        dark theme and layout
js/util.js            helpers (escaping, toast, temporary passwords)
js/state.js           progress storage (localStorage, optional Claude account sync)
js/ai.js              optional AI (hint coach and AI caller)
js/data/              content: career stages, tickets + grading, policies + procedures,
                      how-to articles, quiz, and the three courses
js/sim/               simulators: shared terminal, Linux shell, Cisco IOS,
                      Windows command prompt, Python (Pyodide), caller chat
js/views/             one file per screen
js/app.js             menu and page switching
docs/                 architecture, roadmap, development log
```

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how the pieces fit together and how to add a ticket or a lesson. A React + Vite edition is planned (see the roadmap).

## Contributing

New tickets, lessons and fixes are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

Free for learning and any other noncommercial use. **No one may sell it or use it commercially.**

- Code: [PolyForm Noncommercial License 1.0.0](LICENSE.md)
- Lessons, tickets, policies, procedures, quiz questions and knowledge base articles: [CC BY-NC-SA 4.0](LICENSE-CONTENT.md)

Because it forbids commercial use, this is *source-available* rather than open source under the OSI definition.

CompTIA, A+, Network+ and Security+ are trademarks of CompTIA. Cisco and CCNA are trademarks of Cisco Systems. Microsoft and Azure are trademarks of Microsoft. ITIL is a trademark of PeopleCert. LPI is a trademark of the Linux Professional Institute. This project is not affiliated with or endorsed by any of them.
