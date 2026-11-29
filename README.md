# HelpDesk to Cloud

A free, hands-on IT career simulator. Start on the help desk working realistic tickets, master each stage, and climb toward cloud security, with Linux, Python and Cisco CCNA practice along the way.

Built by a career changer, for anyone breaking into tech who wants practice that feels like the job, not just flashcards.

> **Status:** Draft 1. The Help Desk stage and the first lessons of each practice track are playable. Later stages are planned (see the [roadmap](docs/ROADMAP.md)).

## What you can do in Draft 1

- **Work Help Desk tickets.** 20 ticket types, each with randomized people and computers, so you can repeat them: password resets, lockouts, MFA, access requests, APIPA and static-IP problems, DNS, time zones, printers, mapped drives, Group Policy, displays, software requests, disk space, phishing and outages.
- **Use real-feeling tools.**
  - A **Directory** with identity checks, unlocks, resets, MFA and groups.
  - A **Remote Desktop** with system, network, printers, drives, display, Software Center and storage panels, plus a Windows command prompt (`ipconfig`, `ping`, `nslookup`, `gpupdate`, `net use`).
  - A **Knowledge base**.
- **Get graded like a lead would grade you.**
  - Classification: incident or request, and priority from impact × urgency.
  - The fix, or the right escalation.
  - Security: identity checks, consent before remote sessions, least privilege.
  - Your notes.
- **Master the stage**: 20 passed tickets, an 85 average, every category covered, and 80% on a knowledge check.
- **Practice tracks**, open at every stage:
  - **Linux**: a simulated Bash shell. Navigation, files, and reading logs with `grep`.
  - **Python**: real Python in the browser through Pyodide. Variables, loops, functions.
  - **Cisco CCNA**: a simulated IOS command line. Modes, interface addressing, device hardening.
- **Help when stuck**: tiered hints, full solutions, a knowledge base, and an optional AI coach.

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

### Optional AI coach

The simulator works fully without AI. To turn on AI hints, add your own Anthropic API key in **Settings**. The key is stored only in your browser and sent only to `api.anthropic.com`. When the app runs as a Claude artifact, the coach uses Claude directly with no key needed.

## Project layout

```
index.html            app shell
css/styles.css        all styles (light and dark)
js/util.js            helpers (escaping, toast, random)
js/state.js           progress storage (localStorage, optional Claude account sync)
js/ai.js              optional AI coach
js/data/              career stages, tickets + grading, knowledge base, quiz, lessons
js/sim/               Linux shell, Cisco IOS and Python (Pyodide) simulators
js/views/             screens: career map, help desk, tracks, profile, help, settings
js/app.js             hash router
docs/                 roadmap and development log
```

Plain HTML, CSS and JavaScript on purpose, so beginners can read it and contribute. A React + Vite edition is planned (see the roadmap).

## Contributing

New tickets, lessons and fixes are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

Free for learning and any other noncommercial use. **No one may sell it or use it commercially.**

- Code: [PolyForm Noncommercial License 1.0.0](LICENSE.md)
- Lessons, tickets, quiz questions and knowledge base articles: [CC BY-NC-SA 4.0](LICENSE-CONTENT.md)

Because it forbids commercial use, this is *source-available* rather than open source under the OSI definition.

CompTIA, A+, Network+ and Security+ are trademarks of CompTIA. Cisco and CCNA are trademarks of Cisco Systems. Microsoft and Azure are trademarks of Microsoft. ITIL is a trademark of PeopleCert. LPI is a trademark of the Linux Professional Institute. This project is not affiliated with or endorsed by any of them.
