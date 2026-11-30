// Draft 9: which courses belong to which career stage (where they're used most on the job), and a
// list of free outside study resources. Every course stays open to everyone; this only decides
// where each one is shown first and what the study plan and study sessions recommend.
(function (HTC) {
  "use strict";
  HTC.data.stageCourses = {
    helpdesk: [["windows", "Windows PowerShell: units 1 to 3 (the Windows command line every help desk uses)"], ["macos", "Mac Terminal: supporting Mac users"], ["ccna", "Networking: unit 1, everyday commands (ipconfig, ping, show commands)"]],
    sysadmin: [["linux", "Linux: users, services, packages, firewall, scripts, backups, cron"], ["windows", "Windows PowerShell: admin tasks, event logs and scripts"], ["git", "Git and GitHub: version control for scripts and configs"], ["python", "Python: units 1 to 6, automating admin chores"]],
    network: [["ccna", "Networking: routers, switches, VLANs, subnetting and routing (CCNA)"]],
    security: [["python", "Python: logs, regex and the brute-force triage project"], ["linux", "Linux: users, sudo, SSH, firewall and auth logs"], ["git", "Git: keeping secrets out of repositories, push protection"]],
    cloudadmin: [["docker", "Docker: containers and Azure Container Registry"], ["kubernetes", "Kubernetes: running apps on AKS"], ["windows", "Windows PowerShell: scripting"], ["git", "Git and GitHub: pull requests and teamwork"]],
    cloudsec: [["kubernetes", "Kubernetes: Secrets, namespaces and troubleshooting"], ["docker", "Docker: images, registries and what goes into them"], ["git", "Git: push protection and secrets"], ["python", "Python: automation and log analysis"]],
  };
  /** Courses (track ids) recommended for a stage index, primary ones first. */
  HTC.stagePlanCourses = (idx) => { const id = (HTC.data.stages[idx] || {}).id; return (HTC.data.stageCourses[id] || []).map(([t]) => t); };
  /** The stage a course is shown under on the Learn page: the first stage that lists it. */
  const PRIMARY = { windows: "helpdesk", macos: "helpdesk", linux: "sysadmin", git: "sysadmin", python: "security", ccna: "network", docker: "cloudadmin", kubernetes: "cloudadmin" };
  HTC.stageOfCourse = (t) => PRIMARY[t] || "helpdesk";

  // Free outside resources. Availability and content change; each opens on the provider's site.
  HTC.data.resources = [
    { name: "Professor Messer: CompTIA A+, Network+ and Security+ courses", url: "https://www.professormesser.com/", what: "Free video courses for every exam objective, plus monthly study-group streams", stages: ["helpdesk", "sysadmin", "security"], kind: "Video course" },
    { name: "Microsoft Learn: Azure training", url: "https://learn.microsoft.com/en-us/training/azure/", what: "Free official learning paths for AZ-900, AZ-104, AZ-500 and SC-200, with free sandbox labs on some modules", stages: ["cloudadmin", "cloudsec", "sysadmin"], kind: "Official training" },
    { name: "Microsoft Learn: certification study guides", url: "https://learn.microsoft.com/en-us/credentials/", what: "The official skills-measured lists for every Microsoft exam", stages: ["cloudadmin", "cloudsec"], kind: "Exam objectives" },
    { name: "Microsoft Learn: free practice assessments", url: "https://learn.microsoft.com/en-us/credentials/certifications/practice-assessments-for-microsoft-certifications", what: "Free practice questions for Microsoft certification exams", stages: ["cloudadmin", "cloudsec"], kind: "Practice exams" },
    { name: "CompTIA exam objectives", url: "https://www.comptia.org/en-us/certifications/", what: "Download the official objectives PDF for A+, Network+ and Security+ and track each item", stages: ["helpdesk", "sysadmin", "security"], kind: "Exam objectives" },
    { name: "Jeremy's IT Lab: free CCNA course", url: "https://www.youtube.com/@JeremysITLab", what: "A full CCNA video course with Packet Tracer labs and flashcards", stages: ["network"], kind: "Video course" },
    { name: "Cisco Networking Academy", url: "https://www.netacad.com/", what: "Free self-paced networking courses and the Packet Tracer simulator", stages: ["network", "helpdesk"], kind: "Course and simulator" },
    { name: "Linux Journey", url: "https://linuxjourney.com/", what: "Short, free Linux lessons from the command line to networking", stages: ["sysadmin", "helpdesk"], kind: "Reading" },
    { name: "OverTheWire: Bandit", url: "https://overthewire.org/wargames/bandit/", what: "A free command-line game: SSH in and solve levels with Linux commands", stages: ["sysadmin", "security"], kind: "Hands-on game" },
    { name: "TryHackMe (free rooms)", url: "https://tryhackme.com/", what: "Guided security labs in the browser; many beginner rooms are free", stages: ["security", "cloudsec"], kind: "Hands-on labs" },
    { name: "Automate the Boring Stuff with Python", url: "https://automatetheboringstuff.com/", what: "Free online book on practical Python automation", stages: ["sysadmin", "security"], kind: "Book" },
    { name: "Python tutorial (python.org)", url: "https://docs.python.org/3/tutorial/", what: "The official Python tutorial", stages: ["sysadmin", "security"], kind: "Reading" },
    { name: "Pro Git book", url: "https://git-scm.com/book/en/v2", what: "The free official Git book", stages: ["sysadmin", "cloudadmin"], kind: "Book" },
    { name: "GitHub Skills", url: "https://skills.github.com/", what: "Free interactive GitHub courses that run in real repositories", stages: ["sysadmin", "cloudadmin"], kind: "Hands-on" },
    { name: "Docker documentation: Get started", url: "https://docs.docker.com/get-started/", what: "Official getting-started guide", stages: ["cloudadmin"], kind: "Reading" },
    { name: "Kubernetes tutorials", url: "https://kubernetes.io/docs/tutorials/", what: "Official interactive tutorials", stages: ["cloudadmin", "cloudsec"], kind: "Reading" },
    { name: "Killercoda", url: "https://killercoda.com/", what: "Free browser-based Linux and Kubernetes playgrounds", stages: ["cloudadmin", "cloudsec", "sysadmin"], kind: "Hands-on labs" },
    { name: "roadmap.sh", url: "https://roadmap.sh/", what: "Free community roadmaps for DevOps, cyber security and more", stages: ["helpdesk", "sysadmin", "network", "security", "cloudadmin", "cloudsec"], kind: "Roadmaps" },
  ];
})(window.HTC);
