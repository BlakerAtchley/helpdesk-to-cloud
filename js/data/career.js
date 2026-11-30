// The career pathway: six stages, each unlocked by mastering the one before.
// Certification details are a study map, not official objectives: always check the
// vendor's current objectives page (linked) before booking an exam.
(function (HTC) {
  "use strict";

  HTC.data.stages = [
    {
      id: "helpdesk",
      title: "Help Desk Technician",
      jobs: "Service Desk Analyst, IT Support Specialist (Tier 1)",
      summary:
        "First contact for every IT problem: accounts, passwords, Wi-Fi, printers, software installs. " +
        "You learn to troubleshoot calmly, document everything, and know when to escalate.",
      status: "live",
      work: [
        "Password resets and account unlocks, with identity checks",
        "Workstation fixes over remote desktop: network, time zone, printers, drives, displays",
        "Classifying tickets as incidents or requests and setting priority",
        "Spotting phishing and escalating outages to the right team",
      ],
      certs: [
        {
          name: "CompTIA A+ Core 1 (220-1201)",
          url: "https://www.comptia.org/en-us/certifications/a/",
          domains: ["Mobile devices", "Networking", "Hardware", "Virtualization and cloud computing", "Hardware and network troubleshooting"],
        },
        {
          name: "CompTIA A+ Core 2 (220-1202)",
          url: "https://www.comptia.org/en-us/certifications/a/",
          domains: ["Operating systems (28%)", "Security (28%)", "Software troubleshooting (23%)", "Operational procedures (21%)"],
        },
        {
          name: "ITIL 4 Foundation",
          url: "https://www.peoplecert.org/",
          domains: ["Service value system and value chain", "Incident vs. service request", "Priority from impact and urgency", "Change enablement and continual improvement"],
        },
      ],
    },
    {
      id: "sysadmin",
      title: "Systems Administrator",
      jobs: "Junior Systems Administrator, IT Specialist (federal GS-2210 entry)",
      summary:
        "You own the servers users depend on: Active Directory, Group Policy, file shares, patching, backups and Linux servers.",
      status: "planned",
      work: [
        "Building users, groups and Group Policy in Active Directory",
        "Patching Windows and Linux servers on a schedule",
        "Restoring files from backup and checking backup jobs",
        "Managing DNS and DHCP scopes",
      ],
      certs: [
        {
          name: "CompTIA Network+ (N10-009)",
          url: "https://www.comptia.org/en-us/certifications/network/",
          domains: ["Networking concepts", "Network implementation", "Network operations", "Network security", "Network troubleshooting"],
        },
        {
          name: "LPI Linux Essentials (010-160)",
          url: "https://www.lpi.org/our-certifications/linux-essentials-overview/",
          domains: ["The Linux community and open source", "Finding your way on a Linux system", "The power of the command line", "The Linux operating system", "Security and file permissions"],
        },
      ],
    },
    {
      id: "network",
      title: "Network Technician",
      jobs: "Network Technician, Network Administrator (junior)",
      summary:
        "Switches, routers, VLANs and routing. You configure Cisco gear from the command line and find why packets don't arrive.",
      status: "planned",
      work: [
        "Configuring switch ports, VLANs and trunks",
        "Setting up static routes and OSPF",
        "Writing access control lists",
        "Troubleshooting with ping, traceroute and show commands",
      ],
      certs: [
        {
          name: "Cisco CCNA (200-301)",
          url: "https://www.cisco.com/site/us/en/learn/training-certifications/exams/ccna.html",
          domains: ["Network fundamentals", "Network access", "IP connectivity", "IP services", "Security fundamentals", "Automation and programmability"],
          note: "Version 2.0 of the exam starts February 3, 2027 with the same 200-301 number. Check Cisco's exam topics for the version you'll sit.",
        },
      ],
    },
    {
      id: "security",
      title: "Security Analyst",
      jobs: "SOC Analyst, ISSO / ISSA (federal), Cybersecurity Specialist",
      summary:
        "You watch for attacks, investigate alerts, harden systems and keep the paperwork auditors need.",
      status: "planned",
      work: [
        "Triaging security alerts and phishing reports",
        "Reviewing logs for suspicious sign-ins",
        "Applying STIG and CIS hardening settings",
        "Writing incident reports and POA&M items",
      ],
      certs: [
        {
          name: "CompTIA Security+ (SY0-801)",
          url: "https://www.comptia.org/en-us/certifications/security/",
          domains: ["See the official SY0-801 objectives"],
          note: "SY0-801 launched in November 2026, replacing SY0-701. Study from SY0-801 materials.",
        },
      ],
    },
    {
      id: "cloudadmin",
      title: "Cloud Administrator (Azure)",
      jobs: "Azure Administrator, Cloud Support Engineer",
      summary:
        "You build and run Azure: identities, networks, VMs, storage, monitoring and cost control.",
      status: "planned",
      work: [
        "Managing Entra ID users, groups and RBAC",
        "Building virtual networks, NSGs and peering",
        "Deploying VMs and storage with Bicep",
        "Setting budgets, alerts and Azure Monitor dashboards",
      ],
      certs: [
        {
          name: "Microsoft AZ-900: Azure Fundamentals",
          url: "https://learn.microsoft.com/en-us/credentials/certifications/azure-fundamentals/",
          domains: ["Cloud concepts", "Azure architecture and services", "Azure management and governance"],
        },
        {
          name: "Microsoft AZ-104: Azure Administrator",
          url: "https://learn.microsoft.com/en-us/credentials/certifications/azure-administrator/",
          domains: ["Manage Azure identities and governance", "Implement and manage storage", "Deploy and manage Azure compute resources", "Implement and manage virtual networking", "Monitor and maintain Azure resources"],
        },
      ],
    },
    {
      id: "cloudsec",
      title: "Cloud Security Engineer",
      jobs: "Cloud Security Engineer, Azure Security Engineer",
      summary:
        "You design and enforce security in the cloud: Conditional Access, Defender for Cloud, Sentinel, Key Vault and policy as code.",
      status: "planned",
      work: [
        "Writing Conditional Access and PIM policies",
        "Raising Secure Score with Defender for Cloud",
        "Building Sentinel analytics rules in KQL",
        "Enforcing Azure Policy and reviewing access",
      ],
      certs: [
        {
          name: "Microsoft SC-500: Cloud and AI Security Engineer",
          url: "https://learn.microsoft.com/en-us/credentials/certifications/cloud-and-ai-security-engineer-associate",
          domains: ["See Microsoft's study guide for the current skills measured"],
          note: "Replaced AZ-500 in 2026.",
        },
        {
          name: "Microsoft SC-200: Security Operations Analyst",
          url: "https://learn.microsoft.com/en-us/credentials/certifications/security-operations-analyst/",
          domains: ["See Microsoft's study guide for the current skills measured"],
        },
      ],
    },
  ];

  HTC.data.trackInfo = {
    linux: { title: "Linux", blurb: "From never having opened a terminal to running an Ubuntu server: users and sudo, services, packages, the firewall, scripts, backups and cron.", cert: "CompTIA A+ (Linux commands), LPI Linux Essentials, Linux+, Security+ log review" },
    python: { title: "Python", blurb: "From your first line of code to automating real IT work, ending with a script that writes the weekly service desk report. Runs real Python in your browser.", cert: "PCEP (Certified Entry-Level Python Programmer), AZ-104 and cloud automation" },
    git: { title: "Git and GitHub", blurb: "Version control from your first commit to branches, merge conflicts, pull requests and keeping secrets out of public repos.", cert: "GitHub Foundations, AZ-400 (source control), every DevOps and cloud job" },
    macos: { title: "Mac Terminal", blurb: "zsh on a MacBook: Finder versus the terminal, Homebrew, your .zshrc, and fixing Mac tickets from the command line.", cert: "Apple Device Support, help desk Mac support, cloud engineers who work on a Mac" },
    windows: { title: "Windows PowerShell", blurb: "PowerShell from Verb-Noun basics to the object pipeline, services, users, event logs, networking and your own .ps1 scripts.", cert: "CompTIA A+ Core 2, MD-102, AZ-104 (Azure PowerShell), SC-200 log hunting" },
    docker: { title: "Docker", blurb: "Run, build and ship containers: images, Dockerfiles, ports, volumes, networks and Compose, plus pushing to Azure Container Registry.", cert: "AZ-104 (containers), AZ-204, Docker Certified Associate topics" },
    kubernetes: { title: "Kubernetes", blurb: "kubectl from pods to Deployments, Services, YAML manifests, rolling updates, troubleshooting and running on Azure Kubernetes Service.", cert: "CKAD/CKA foundations, AZ-104 (AKS), AZ-500 container security" },
    ccna: { title: "Networking", blurb: "From what a router is to subnetting, VLANs, trunks and routing between networks, in clickable network labs.", cert: "Cisco CCNA 200-301 (v2.0 domains 1 to 4)" },
  };
})(window.HTC);
