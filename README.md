# HelpDesk to Cloud

A free, hands-on IT career simulator. Start on the help desk working realistic tickets, master each stage, and climb toward cloud security, with Linux, Python and Cisco CCNA practice along the way.

Built by a career changer, for anyone breaking into tech who wants practice that feels like the job, not just flashcards.

> **Status:** Version 1.11.0 (see the [changelog](CHANGELOG.md)). The Help Desk stage and full beginner courses in Linux, Python, Networking, Windows PowerShell, Mac Terminal, Git, Docker and Kubernetes are playable. Later stages are planned (see the [roadmap](docs/ROADMAP.md)).

## What you can do

- **Start with a guided training ticket.** A short tour and a first ticket with a checklist that ticks itself off as you work.
- **Work a help desk shift.** A workstation with a tool bar (Ticket Queue, Company Chat, Directory, Remote Desktop, Server Room, PC Shelf, Asset Management, Mail Admin, Mail Security, Documentation) and the ticket you're working on beside it. Hold up to four tickets at once.
  - 45 ticket types with randomized people and computers: passwords, lockouts, MFA, new hires, transfers and leavers, networking, DHCP and DNS, printers, drives, Group Policy, displays and projectors, software, disk space, stopped servers, broken and stolen laptops, mailboxes and inbox rules, quarantined email, hacked mailboxes, phishing, found USB drives and outages. The queue never repeats a ticket type that's open or one of your last eight.
  - Talk to users in chat. Verify identity with employee ID, manager and a one-time code sent to their phone. Temporary passwords are generated and sent for you.
  - Classify with two plain questions (how many people? can they work?) instead of memorizing a matrix.
- **Remote into the user's PC** on a Windows 11-style desktop: Start menu with search, taskbar, File Explorer, Settings (system, display, network, printers, storage), Command Prompt and Software Center.
- **Look people up like in Microsoft Entra ID**: 40 people in a searchable, filterable user list with a profile for each.
- **Search the documentation** by keyword; every article and section opens as a drop-down.
- **Step-by-step hints you reveal one click at a time**, so you only see as much help as you need.
- **Earn rewards and recognition** on the Progress page: XP and levels, badges, ticket-count certificates, thank-you notes from the people you helped, and analytics on scores, categories, activity and courses.
- **Practice until it sticks**: every lesson and project can be repeated from memory in a fresh lab, and only counts as mastered (★) after clean runs with no hints, solutions or typing help. Every lesson explains each command it uses, word by word.
- **Start at your level**: a placement (experience, certifications, goals, daily study time) plus an adaptive skills check that climbs from A+ to AZ-500/SC-200 level unlocks every career stage you're ready for and builds a study plan for it. Every course stays open to everyone.
- **Study sessions** from 30 minutes to 8 hours: timed focus blocks of extra practice (practice rounds, question drills, tickets and free resources) on top of the courses.
- **Courses grouped by career stage**, and a **free resources** page (Professor Messer, Microsoft Learn, Jeremy's IT Lab, Cisco Networking Academy and more).
- **Sign in** (`signin.html`): GitHub or Microsoft through Azure Static Web Apps, or a password-protected profile on this device (names use letters, numbers and spaces only), with a human check; each profile keeps its own progress. In the Claude artifact, people continue with their Claude account and their history is saved to it. Settings → Appearance has themes, backgrounds, page width, density and text size. The owner account gets full access to every stage and lesson. See [SECURITY.md](SECURITY.md).
- **Knowledge check bank**: 135 practice questions across A+ Core 1 (220-1201), A+ Core 2 (220-1202) and ITIL 4 Foundation, with missed questions saved for drilling.
- **Get graded like a lead would grade you**, then review every ticket in **Ticket records** next to its standard operating procedure. Read the **Policies and procedures** (8 policies, 24 SOPs).
- **Learn eight courses from zero** (Linux, Python, Networking, Windows PowerShell, Mac Terminal, Git, Docker and Kubernetes), on a journey map of lessons with XP and a day streak. Each lesson is a short Lesson tab, then a Challenge, one step at a time, beside a realistic terminal, network lab or code editor. Units end with a recap quiz and a project. Step-by-step hints appear only if you turn them on.
  - **Linux** (10 units, 58 items, including 8 hands-on practicals): from "what is a terminal?" to running an Ubuntu server: users and sudo, services and logs, packages, networking and the firewall, shell scripts, backups and cron. Projects are real admin jobs, like bringing a website back up or locking down a server.
  - **Python** (10 units, 61 items): from `print()` to automation scripts: text, files and CSV, error handling, dates and IP addresses, JSON, a password policy checker, a user onboarding tool and a script that writes the weekly service desk report. Real Python in the browser, with Run, Check, numbered tests and lessons broken into small parts.
  - **Windows PowerShell** (5 units, 33 items, starting with one cmdlet per lesson): the object pipeline, admin tasks, event logs and scripts on a simulated company laptop.
  - **Mac Terminal** (5 units, 30 items, starting with one command per lesson): zsh, Homebrew and fixing Mac tickets from the command line.
  - **Git and GitHub** (6 units, 30 items, starting with the shell basics Git needs): commits to pull requests, merge conflicts and keeping secrets out of repos.
  - **Docker** (5 units, 31 items, starting with one command per lesson): run, build and ship containers, Compose, and Azure Container Registry.
  - **Kubernetes** (4 units, 16 items): Deployments, Services, YAML, rollouts, troubleshooting and AKS.
  - Every course ends with a big **capstone project**; Python's is a script that automates the weekly service desk report.
  - **Networking** (7 units, 38 items, mapped to Cisco CCNA, starting with everyday commands): routers, SSH, VLANs and trunks, IPv4 subnetting drills, router on a stick and static routes, in clickable network labs where pings only work when your configuration is right. Mapped to the CCNA 200-301 v2.0 exam domains.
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

## Two apps in this repo

- **HelpDesk to Cloud** (`index.html`): the full career simulator, Help Desk plus courses.
- **[CommandPath](commandpath/README.md)** (`commandpath/index.html`): the courses on their own, for studying. It uses the same course and simulator files, so both stay in step.

## Run it

No install and no build step.

- **Locally:** download or clone the repo and open `index.html` in a browser.
- **Online:** enable GitHub Pages for this repo (Settings → Pages → deploy from the `main` branch).
- **One file:** `dist/helpdesk-to-cloud.html` is the whole simulator in a single HTML file. Open it from anywhere, email it, or host it alone. Rebuild it after changes with `python3 tools/build-single.py`.

Progress saves automatically in your browser (the top bar shows when it last saved). In **Settings → Your progress and data** you can download a backup file, restore one, or reset a single category (Help Desk, one course, XP and streak, or settings) without touching the rest.

## How it's built

No server, no database, no build step: plain HTML, CSS and JavaScript that run in the browser, so beginners can read it and contribute. Content (tickets, policies, lessons) lives in data files separate from the simulators and screens.

```
index.html            the page and menu
css/styles.css        themes, backgrounds and layout
js/util.js            helpers (escaping, toast, temporary passwords)
js/state.js           progress storage (localStorage, optional Claude account sync)
js/data/              content: career stages, tickets + grading, policies + procedures,
                      how-to articles, quiz, subnetting drills, and the three courses
js/sim/               simulators: shared terminal, Linux shell, Cisco router and
                      switch, network lab, Windows command prompt, Python (Pyodide),
                      caller chat
js/views/             one file per screen
js/app.js             menu and page switching
docs/                 architecture, roadmap, development log
```

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how the pieces fit together and how to add a ticket or a lesson. A React + Vite edition is planned (see the roadmap).

## Contributing

New tickets, lessons and fixes are welcome. Start with **`contribute.html`**: open it in a browser for a map of every file, step-by-step guides for common changes, and a ticket builder that writes the code for you. Then read [CONTRIBUTING.md](CONTRIBUTING.md), the code rules in [AGENTS.md](AGENTS.md) (we follow [ponytail](https://github.com/DietrichGebert/ponytail): the least code that works) and the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

Free for learning and any other noncommercial use. **No one may sell it or use it commercially.**

- Code: [PolyForm Noncommercial License 1.0.0](LICENSE.md)
- Lessons, tickets, policies, procedures, quiz questions and knowledge base articles: [CC BY-NC-SA 4.0](LICENSE-CONTENT.md)

Because it forbids commercial use, this is *source-available* rather than open source under the OSI definition.

CompTIA, A+, Network+ and Security+ are trademarks of CompTIA. Cisco and CCNA are trademarks of Cisco Systems. Microsoft and Azure are trademarks of Microsoft. ITIL is a trademark of PeopleCert. LPI is a trademark of the Linux Professional Institute. This project is not affiliated with or endorsed by any of them.
