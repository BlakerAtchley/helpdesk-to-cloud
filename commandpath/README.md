# CommandPath

Free, hands-on IT courses in simulated terminals. Every lesson runs in a working simulator, one step at a time, from the first command to real admin work:

| Course | Simulator |
| --- | --- |
| Linux (10 units, including 8 hands-on practicals) | Ubuntu server: files, users, services, firewall, cron |
| Windows PowerShell | PowerShell 7 on a company laptop |
| Mac Terminal | zsh on a MacBook |
| Networking (Cisco) | IOS routers and switches in a clickable lab |
| Python | Real Python in the browser (Pyodide) |
| Git and GitHub | git and gh |
| Docker | docker and docker compose |
| Kubernetes | kubectl, plus az for AKS |

You also get a learning rank from Novice to Master, course and rank certificates, badges, a level check with a study plan, timed study sessions and free outside resources.

## Run it

Open `commandpath/index.html` in a browser. There's no install and no build step.

## How it relates to HelpDesk to Cloud

CommandPath is the Learn half of [HelpDesk to Cloud](../README.md), on its own. Both apps use the **same** course, simulator and page files in `../js`, so a fix to a lesson or a simulator reaches both. This page sets `data-app="commandpath"`, and shared code checks `HTC.LEARN_ONLY` to leave out the Help Desk. On the same website both apps share saved progress, so lessons finished in one count in the other.

To contribute, see [contribute.html](../contribute.html), [AGENTS.md](../AGENTS.md) and [CONTRIBUTING.md](../CONTRIBUTING.md).
