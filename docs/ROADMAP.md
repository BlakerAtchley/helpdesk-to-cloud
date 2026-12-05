# Roadmap

The simulator follows one career path: six stages, each a job, each unlocked by mastering the one before. Linux, Python and CCNA courses stay open the whole way.

## Stage plan

| Stage | Simulator content | Mastery idea | Status |
| --- | --- | --- | --- |
| 1. Help Desk Technician | Ticket queue worked by chat: Directory, Remote Desktop, command prompt, policies and procedures, ticket records | 20 passed tickets, 85 average, all categories, 80% quiz | Playable (Draft 5) |
| 2. Systems Administrator | Active Directory OUs and Group Policy, Windows Server roles, DNS/DHCP scopes, patching, backups and restores, Linux servers (users, permissions, services, cron) | Scenario projects plus a Network+ / Linux Essentials check | Planned |
| 3. Network Technician | Multi-device Cisco labs: VLANs, trunks, inter-VLAN routing, static routes, OSPF, ACLs, NAT, DHCP; subnetting drills | Lab challenges with graded configs plus a CCNA check | Planned |
| 4. Security Analyst | SOC alert queue: phishing triage, sign-in log review, malware response, hardening (STIG/CIS), incident reports | Alert queue score plus a Security+ check | Planned |
| 5. Cloud Administrator (Azure) | Simulated Azure portal and CLI: Entra ID, RBAC, VNets/NSGs, VMs, storage, budgets, Monitor | Build tasks plus AZ-900 / AZ-104 checks | Planned |
| 6. Cloud Security Engineer | Conditional Access, PIM, Defender for Cloud Secure Score, Sentinel KQL rules, Azure Policy | Security projects plus SC-500 / SC-200 checks | Planned |

## Courses

Each unit is a few Learn → Practice lessons followed by a project.

- **Linux** (Units 1-8 done): next, SSH keys and `sshd_config` hardening, storage (partitions, `mount`, LVM), logs with `logrotate`, and a Linux VM in Azure (cloud-init, NSGs versus ufw).
- **Git, Mac Terminal, Windows PowerShell, Docker, Kubernetes** (Draft 6, each with a capstone): next, GitHub Actions CI/CD, Intune-style device management, Azure Container Apps, and Helm.
- **Python** (Units 1-9 done): next, calling REST APIs with `requests`, virtual environments and `pip`, and the Azure SDK for Python (list VMs, check storage).
- **CCNA** (Units 1-5 done: routers, SSH, VLANs, trunks, subnetting, router on a stick, static routes): next, Unit 6 DHCP, ACLs and NAT; Unit 7 OSPF and IPv6; Unit 8 Layer 2 security and STP. Mapped to the CCNA 200-301 v2.0 domains.

## Next, after the current content is smoothed out

- [ ] **AI prompting section**: how to write clear prompts and communicate with AI tools at work (requested; queued after Draft 8).
- [ ] **Explore and improve the other career stages** (Systems Administrator through Cloud Security Engineer): simulators, tickets and labs for each (requested; queued after Draft 8).
- [ ] Keep deepening every course from basics to expert, with more hands-on per unit and practice rounds until mastered.

## Features

- [x] AI "callers" you can chat with (Draft 2; optional, bring your own key)
- [ ] AI-generated tickets
- [x] Several chats at once, like a real chat queue (Draft 4)
- [x] Server Room, PC Shelf, Asset Management, Mail Admin and Mail Security tools (Draft 4)
- [ ] Voicemail inbox and a timed shift with SLA timers
- [ ] Ticket channels: voicemail and live chat transcripts
- [ ] Timed shifts: a queue that fills while you work, with SLA timers
- [x] Printable practice certificates (Draft 7)
- [x] Mastery practice: repeat lessons from memory until clean (Draft 8)
- [x] Placement questionnaire and per-stage study plan (Draft 8)
- [x] Adaptive placement check, study sessions, courses by stage, free resources, sign-in and admin (Draft 9)
- [x] Owner account, Claude pairing, appearance themes and layout, sign-in name rules (Draft 10)
- [x] 45 help desk tickets with no repeats, top-tier certificates, learning ranks and chart, contributor guide; AI removed (1.11.0)
- [ ] Host on Azure Static Web Apps with GitHub sign-in and the `admin` role assigned to the owner
- [ ] Accessibility audit (screen reader pass, keyboard-only pass)
- [ ] Automated tests (Playwright) run in GitHub Actions
- [ ] **React + Vite edition**: the same content and engine as typed modules with components, routing and a build step, for a more professional codebase. The plain edition stays as the beginner-friendly version.

## Release history

See the [development log](devlog/) and [CHANGELOG](../CHANGELOG.md).
