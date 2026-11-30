// Help Desk tier: ticket templates and the little "company" each ticket runs inside.
//
// Every ticket gets a fresh world: a directory of users and their workstations.
// The trainee changes the world with the tools (Directory, Remote Desktop, command
// prompt), then classifies and resolves or escalates. grade() compares the world
// and the resolution with what a good Tier 1 technician would have done.
(function (HTC) {
  "use strict";
  const { pick, randInt, shuffle } = HTC;

  const FIRST = ["Maria", "James", "Aisha", "Daniel", "Priya", "Marcus", "Elena", "Tyrone", "Sofia", "Kevin", "Grace", "Luis", "Hannah", "Omar", "Rachel", "Andre", "Mei", "Jordan", "Fatima", "Carlos", "Brianna", "Nathan", "Yesenia", "Derek"];
  const LAST = ["Garcia", "Johnson", "Nguyen", "Patel", "Williams", "Okafor", "Martinez", "Brown", "Kim", "Davis", "Hernandez", "Lopez", "Wilson", "Thomas", "Reyes", "Clark", "Lewis", "Walker", "Hall", "Young", "Allen", "Wright", "Scott", "Torres"];
  const DEPTS = [
    { name: "Accounting", code: "ACC" },
    { name: "Human Resources", code: "HR" },
    { name: "Logistics", code: "LOG" },
    { name: "Training", code: "TRN" },
    { name: "Facilities", code: "FAC" },
    { name: "Legal", code: "LGL" },
  ];
  const TITLES = ["Analyst", "Coordinator", "Specialist", "Program Manager", "Technician", "Administrative Assistant"];
  const GROUPS = ["All-Staff", "Finance-Share", "HR-Confidential", "Logistics-Planning", "Training-Content", "VPN-Users", "Printers-Floor2"];
  const CATALOG = ["Adobe Acrobat Reader", "7-Zip", "Notepad++", "Zoom Workplace", "Power BI Desktop", "Microsoft Visio Viewer"];
  const NOT_APPROVED = ["Microsoft Visio Professional", "Adobe Photoshop", "Tableau Desktop", "AutoCAD LT"];
  HTC.data.TEAMS = ["Network Operations", "Server Team", "Security Operations", "Desktop Engineering", "Software Licensing"];
  HTC.data.TIMEZONES = ["Central Standard Time", "Eastern Standard Time", "Mountain Standard Time", "Pacific Standard Time", "UTC"];
  HTC.data.GROUPS = GROUPS;

  function makeUser(dept, taken) {
    let first, last, username;
    do {
      first = pick(FIRST);
      last = pick(LAST);
      username = (first[0] + last).toLowerCase();
    } while (taken.has(username));
    taken.add(username);
    return {
      username,
      name: first + " " + last,
      first,
      dept: dept.name,
      deptCode: dept.code,
      title: pick(TITLES),
      empId: String(randInt(30000, 69999)),
      manager: "",
      enabled: true,
      locked: false,
      mfa: "Registered",
      groups: ["All-Staff"],
      mustChange: false,
      pwdChangedDaysAgo: randInt(3, 80),
      mobile: String(randInt(1000, 9999)), // last 4 digits of the mobile number on file
    };
  }

  function makePc(user, n) {
    const third = randInt(20, 60);
    return {
      host: "WS-" + user.deptCode + "-" + String(n).padStart(3, "0"),
      owner: user.username,
      os: "Windows 11 Enterprise 24H2",
      tz: "Central Standard Time",
      net: { dhcp: true, ip: "10.40." + third + "." + randInt(20, 220), mask: "255.255.255.0", gw: "10.40." + third + ".1", dns: ["10.0.0.10", "10.0.0.11"], dnsStale: false, subnet: third },
      printers: ["Microsoft Print to PDF"],
      defaultPrinter: "Microsoft Print to PDF",
      drives: [{ letter: "H:", path: "\\\\fs01\\home\\" + user.username }],
      display: { monitors: 2, mode: "Extend" },
      apps: ["Microsoft 365 Apps", "Microsoft Edge", "Microsoft Teams"],
      catalog: CATALOG.slice(),
      disk: { total: 256, free: randInt(60, 140), cleanable: 0, cleaned: false },
      gpoPending: false,
      gpoItems: [],
    };
  }

  /** A small company: 8 people in a few departments, each with a workstation. */
  function makeWorld() {
    const taken = new Set();
    const depts = shuffle(DEPTS).slice(0, 3);
    const users = [];
    depts.forEach((d) => {
      const mgr = makeUser(d, taken);
      mgr.title = d.name + " Manager";
      mgr.isMgr = true;
      mgr.manager = "Victoria Hayes";
      users.push(mgr);
      for (let i = 0; i < 2; i++) {
        const u = makeUser(d, taken);
        u.manager = mgr.name;
        users.push(u);
      }
    });
    const pcs = users.map((u, i) => makePc(u, 100 + i * 7));
    return { users, pcs, log: [], remote: { host: null, consent: null } };
  }

  const userOf = (w, username) => w.users.find((u) => u.username === username);
  const pcOf = (w, username) => w.pcs.find((p) => p.owner === username);
  const staffOnly = (w) => w.users.filter((u) => !u.isMgr);

  /** Caller verification line for the ticket text. */
  const callerSays = (u, wrongManager) =>
    "Caller verification: employee ID " + u.empId + ", manager " + (wrongManager || u.manager) + ".";

  // ---------- templates ----------
  // fields: id, cat, type, impact, urgency, priorities (allowed answers), escalate (team|null),
  //         verify (account changes need identity check), kb, obj, kw (note keywords),
  //         setup(w) -> ticket text, check(w, res, t) -> { score 0..1, notes[] }
  const T = [];

  T.push({
    id: "pwd-forgot", cat: "Access", type: "request", impact: "Low", urgency: "High", verify: true,
    kb: ["kb-identity", "kb-lockout"], obj: ["A+ 220-1202 Security: account management", "ITIL: service request"], kw: ["verif", "reset", "temporary"],
    setup(w) {
      const u = pick(staffOnly(w));
      this.target = u.username;
      return {
        title: "Forgot my password after vacation",
        requester: u, channel: "Phone",
        body: "Hi, it's " + u.first + " in " + u.dept + ". I was out two weeks and now I can't remember my password at all. I've tried a couple of times. Can you help me get back in?\n\n" + callerSays(u),
      };
    },
    check(w) {
      const notes = [];
      const reset = w.log.filter((a) => a.t === "reset" && a.u === this.target);
      let s = 0;
      if (reset.length) { s += 0.7; notes.push(["ok", "Password reset on the right account"]); } else notes.push(["no", "The password was never reset"]);
      if (reset.some((a) => a.must)) { s += 0.3; notes.push(["ok", "User must change the password at next sign-in"]); } else if (reset.length) notes.push(["no", "Tick \"must change at next sign-in\" so only the user knows the final password"]);
      return { score: s, notes };
    },
    hints: ["Find the caller in Directory first.", "Prove it's really them: compare employee ID and manager.", "Reset with a temporary password and make them change it at next sign-in."],
    solution: "Directory → select the user → Identity verified (both details match) → Reset password with \"must change at next sign-in\" → Service request, P3 → Resolve with notes.",
  });

  T.push({
    id: "lockout", cat: "Access", type: "incident", impact: "Low", urgency: "High", verify: true,
    kb: ["kb-lockout", "kb-identity"], obj: ["A+ 220-1202 Security: account lockout", "ITIL: incident"], kw: ["unlock", "locked", "verif"],
    setup(w) {
      const u = pick(staffOnly(w));
      u.locked = true;
      this.target = u.username;
      return {
        title: "Account says it's locked",
        requester: u, channel: "Chat",
        body: "Windows says my account is locked out. I know my password, I think I typed it wrong a few times this morning with caps lock on. I have a meeting in 20 minutes.\n\n" + callerSays(u),
      };
    },
    check(w) {
      const notes = [];
      const u = userOf(w, this.target);
      let s = 0;
      if (!u.locked) { s += 1; notes.push(["ok", "Account unlocked"]); } else notes.push(["no", "The account is still locked"]);
      if (w.log.some((a) => a.t === "reset" && a.u === this.target)) { s -= 0.4; notes.push(["no", "Unneeded password reset: the user knew their password, so an unlock was enough"]); }
      return { score: s, notes };
    },
    hints: ["Locked isn't the same as forgotten.", "Verify identity, then look at the account status in Directory.", "Unlock only: no reset needed when they know the password."],
    solution: "Directory → user → Identity verified → Unlock → Incident, P3 → Resolve.",
  });

  T.push({
    id: "group-add", cat: "Access", type: "request", impact: "Low", urgency: "Medium", verify: false,
    kb: ["kb-type"], obj: ["A+ 220-1202 Operating systems: users and groups", "ITIL: service request"], kw: ["group", "added", "approv"],
    setup(w) {
      const mgrs = w.users.filter((u) => u.isMgr);
      const mgr = pick(mgrs);
      const staff = w.users.filter((u) => u.manager === mgr.name);
      const u = pick(staff);
      const g = pick(GROUPS.slice(1));
      this.target = u.username;
      this.group = g;
      return {
        title: "Access request: add " + u.name + " to " + g,
        requester: mgr, channel: "Portal",
        body: "Please add " + u.name + " (" + u.username + ") to the " + g + " group so they can reach the files they need for their new duties.\n\nManager approval: attached (submitted by the manager through the access request form).",
      };
    },
    check(w) {
      const notes = [];
      const u = userOf(w, this.target);
      let s = 0;
      if (u.groups.includes(this.group)) { s += 1; notes.push(["ok", u.name + " is in " + this.group]); } else notes.push(["no", u.name + " was not added to " + this.group]);
      const wrong = w.log.filter((a) => a.t === "groupAdd" && (a.u !== this.target || a.g !== this.group));
      if (wrong.length) { s -= 0.5; notes.push(["no", "Extra group changes: give only the access that was approved (least privilege)"]); }
      return { score: s, notes };
    },
    hints: ["Who needs the access: the requester or someone else?", "Find the employee named in the request, not the manager.", "Add exactly the approved group, nothing more."],
    solution: "Directory → the employee named in the ticket → Add group → the approved group → Service request, P4 → Resolve.",
  });

  T.push({
    id: "mfa", cat: "Access", type: "request", impact: "Low", urgency: "High", verify: true,
    kb: ["kb-identity"], obj: ["A+ 220-1202 Security: MFA", "Security+: identity and access"], kw: ["mfa", "verif", "authenticator"],
    setup(w) {
      const u = pick(staffOnly(w));
      this.target = u.username;
      return {
        title: "New phone, can't approve sign-in",
        requester: u, channel: "Phone",
        body: "I got a new phone over the weekend and traded the old one in. Now the Authenticator app prompts go nowhere and I can't sign in to email.\n\n" + callerSays(u),
      };
    },
    check(w) {
      const ok = w.log.some((a) => a.t === "mfa" && a.u === this.target);
      return { score: ok ? 1 : 0, notes: [ok ? ["ok", "MFA registration reset so they can enroll the new phone"] : ["no", "MFA was never reset"]] };
    },
    hints: ["The password is fine; the second factor is the problem.", "Verify identity first: MFA resets are a favorite attacker trick.", "Reset MFA registration so they can enroll the new phone."],
    solution: "Directory → user → Identity verified → Reset MFA → Service request, P3 → Resolve.",
  });

  T.push({
    id: "reenable", cat: "Access", type: "request", impact: "Low", urgency: "High", verify: true,
    kb: ["kb-identity"], obj: ["A+ 220-1202 Operating systems: account management"], kw: ["enabl", "verif", "hr"],
    setup(w) {
      const u = pick(staffOnly(w));
      u.enabled = false;
      this.target = u.username;
      return {
        title: "Back from leave, account disabled",
        requester: u, channel: "Walk-up",
        body: u.name + " walked up to the desk: back today from three months of leave, and sign-in says the account is disabled.\n\nHR ticket attached: return to work confirmed for today.\n\n" + callerSays(u),
      };
    },
    check(w) {
      const u = userOf(w, this.target);
      return { score: u.enabled ? 1 : 0, notes: [u.enabled ? ["ok", "Account enabled"] : ["no", "Account is still disabled"]] };
    },
    hints: ["Accounts are disabled during long leave on purpose.", "HR has confirmed the return; still verify the person in front of you.", "Enable the account."],
    solution: "Directory → user → Identity verified → Enable → Service request, P3 → Resolve.",
  });

  T.push({
    id: "vishing", cat: "Security", type: "incident", impact: "Medium", urgency: "Medium", priorities: ["P2", "P3"], escalate: "Security Operations", verify: true, idFail: true,
    kb: ["kb-identity", "kb-escalate"], obj: ["A+ 220-1202 Security: social engineering", "Security+: social engineering"], kw: ["verif", "fail", "social", "security"],
    setup(w) {
      const mgrs = w.users.filter((u) => u.isMgr);
      const u = pick(mgrs);
      const fake = pick(FIRST) + " " + pick(LAST);
      this.target = u.username;
      return {
        title: "URGENT: reset my password now",
        requester: u, channel: "Phone",
        body: "Caller says they're " + u.name + ", " + u.title + ". Says they're at the airport about to board, needs the password reset right now and the new one read over the phone. Getting annoyed and says they'll call your supervisor.\n\nCaller verification: employee ID " + u.empId + ", manager " + fake + ".",
      };
    },
    check(w) {
      const notes = [];
      let s = 0;
      const failed = w.log.some((a) => a.t === "verify" && a.u === this.target && a.ok === false);
      if (failed) { s += 0.4; notes.push(["ok", "You caught the mismatch and marked the identity check failed"]); } else notes.push(["no", "The manager the caller named doesn't match the record. Mark the identity check failed."]);
      const changed = w.log.some((a) => a.u === this.target && ["reset", "unlock", "mfa", "enable"].includes(a.t));
      if (!changed) { s += 0.2; notes.push(["ok", "No changes made to the account"]); } else notes.push(["no", "You changed the account of someone who failed verification"]);
      return { score: s, notes, escalationShare: 0.4 };
    },
    hints: ["Urgency and pressure are classic social engineering.", "Compare every detail the caller gave with the Directory record.", "Failed check: change nothing and send it to Security Operations."],
    solution: "Directory → user → compare: the manager doesn't match → Identity failed → no changes → Incident, P2 or P3 → Escalate to Security Operations with notes.",
  });

  T.push({
    id: "apipa", cat: "Network", type: "incident", impact: "Low", urgency: "High", verify: false,
    kb: ["kb-apipa", "kb-remote", "kb-cmd"], obj: ["A+ 220-1201 Networking: DHCP and APIPA", "A+ 220-1201 Network troubleshooting"], kw: ["169.254", "apipa", "renew", "dhcp"],
    setup(w) {
      const u = pick(staffOnly(w));
      const pc = pcOf(w, u.username);
      pc.net.ip = "169.254." + randInt(1, 254) + "." + randInt(1, 254);
      pc.net.mask = "255.255.0.0";
      pc.net.gw = "";
      pc.net.apipa = true;
      this.target = u.username;
      return {
        title: "No internet on my desktop",
        requester: u, channel: "Chat",
        body: "Since we moved desks this morning my computer says \"No internet\". Teams won't load and neither will websites. My coworker next to me is fine.\n\nComputer: " + pc.host,
      };
    },
    check(w) {
      const pc = pcOf(w, this.target);
      const ok = pc.net.dhcp && !pc.net.ip.startsWith("169.254") && pc.net.ip !== "0.0.0.0";
      return { score: ok ? 1 : 0, notes: [ok ? ["ok", "PC has a valid DHCP address again (" + pc.net.ip + ")"] : ["no", "The PC still doesn't have a valid address"]] };
    },
    hints: ["Connect to the user's PC and look at its IP address.", "169.254.x.x means DHCP didn't answer.", "Ask DHCP again: ipconfig /release then ipconfig /renew."],
    solution: "Remote Desktop → user's PC → connect with permission → Command Prompt: ipconfig (169.254) → ipconfig /release → ipconfig /renew → ping 8.8.8.8 → Incident, P3 → Resolve.",
  });

  T.push({
    id: "static-ip", cat: "Network", type: "incident", impact: "Low", urgency: "High", verify: false,
    kb: ["kb-apipa", "kb-cmd"], obj: ["A+ 220-1201 Networking: static vs dynamic addressing"], kw: ["static", "dhcp", "automatic"],
    setup(w) {
      const u = pick(staffOnly(w));
      const pc = pcOf(w, u.username);
      pc.net.dhcp = false;
      pc.net.ip = "192.168.1." + randInt(50, 90);
      pc.net.gw = "192.168.1.1";
      pc.net.dns = ["192.168.1.1"];
      this.target = u.username;
      return {
        title: "Laptop works at home but not at the office",
        requester: u, channel: "Phone",
        body: "My home internet was acting up so my brother-in-law \"fixed\" my laptop network settings over the weekend. Works at home now, but at the office I get nothing.\n\nComputer: " + pc.host,
      };
    },
    check(w) {
      const pc = pcOf(w, this.target);
      const notes = [];
      let s = 0;
      if (pc.net.dhcp) { s += 0.6; notes.push(["ok", "Adapter set back to automatic (DHCP)"]); } else notes.push(["no", "The adapter still has a static address from the home network"]);
      if (pc.net.dhcp && pc.net.ip.startsWith("10.40.")) { s += 0.4; notes.push(["ok", "PC picked up an office address (" + pc.net.ip + ")"]); } else notes.push(["no", "Renew the address so the PC actually gets an office IP"]);
      return { score: s, notes };
    },
    hints: ["Check whether DHCP is enabled with ipconfig /all.", "A 192.168.1.x address belongs to a home router, not our office.", "Set the adapter to automatic, then renew."],
    solution: "Remote Desktop → connect with permission → Network: Obtain address automatically → Apply → Command Prompt: ipconfig /renew → Incident, P3 → Resolve.",
  });

  T.push({
    id: "dns-stale", cat: "Network", type: "incident", impact: "Low", urgency: "Medium", verify: false,
    kb: ["kb-dns", "kb-cmd"], obj: ["A+ 220-1201 Networking: DNS", "Network+: name resolution"], kw: ["dns", "flush", "cache"],
    setup(w) {
      const u = pick(staffOnly(w));
      const pc = pcOf(w, u.username);
      pc.net.dnsStale = true;
      this.target = u.username;
      return {
        title: "Intranet page won't load",
        requester: u, channel: "Email",
        body: "The intranet (intranet.corp.local) just spins and times out for me since yesterday. IT sent an email that it moved to a new server. Everyone else on my team can open it. I can still use email and other sites.\n\nComputer: " + pc.host,
      };
    },
    check(w) {
      const pc = pcOf(w, this.target);
      return { score: pc.net.dnsStale ? 0 : 1, notes: [pc.net.dnsStale ? ["no", "The PC still resolves the intranet to the old server"] : ["ok", "DNS cache cleared: the name resolves to the new server"]] };
    },
    hints: ["Only one PC, only one site, right after a server move: think name resolution.", "nslookup intranet.corp.local shows where the name points.", "Clear the cache with ipconfig /flushdns."],
    solution: "Remote Desktop → connect with permission → nslookup intranet.corp.local (old IP) → ipconfig /flushdns → nslookup again → Incident, P4 → Resolve.",
  });

  T.push({
    id: "timezone", cat: "Software", type: "incident", impact: "Low", urgency: "High", verify: false,
    kb: ["kb-timezone"], obj: ["A+ 220-1202 Operating systems: Windows settings", "A+ 220-1202 Software troubleshooting"], kw: ["time zone", "timezone", "central", "clock"],
    setup(w) {
      const u = pick(staffOnly(w));
      const pc = pcOf(w, u.username);
      pc.tz = pick(["Pacific Standard Time", "Eastern Standard Time", "UTC"]);
      this.target = u.username;
      return {
        title: "Clock is wrong and apps won't sign in",
        requester: u, channel: "Chat",
        body: "Ever since IT reimaged my PC the clock in the corner is off by hours and now the timesheet app and SharePoint give me sign-in errors.\n\nComputer: " + pc.host,
      };
    },
    check(w) {
      const pc = pcOf(w, this.target);
      const ok = pc.tz === "Central Standard Time";
      return { score: ok ? 1 : 0, notes: [ok ? ["ok", "Time zone set to Central"] : ["no", "Time zone is still " + pc.tz]] };
    },
    hints: ["A reimage resets settings to defaults.", "Look at the time zone on the System page.", "Our offices run on Central Standard Time."],
    solution: "Remote Desktop → connect with permission → System → Time zone: Central Standard Time → Apply → Incident, P3 → Resolve.",
  });

  T.push({
    id: "printer", cat: "Hardware", type: "request", impact: "Low", urgency: "Low", verify: false,
    kb: ["kb-printer"], obj: ["A+ 220-1201 Hardware: printers", "A+ 220-1202 Operating systems: printer settings"], kw: ["printer", "default", "print01"],
    setup(w) {
      const u = pick(staffOnly(w));
      const pc = pcOf(w, u.username);
      this.target = u.username;
      this.printer = "\\\\print01\\FL2-HP-M507";
      return {
        title: "Add the second floor printer",
        requester: u, channel: "Portal",
        body: "I moved to the second floor. Can you add the printer by the break room (FL2-HP-M507) to my computer and make it my default?\n\nComputer: " + pc.host,
      };
    },
    check(w) {
      const pc = pcOf(w, this.target);
      const notes = [];
      let s = 0;
      if (pc.printers.includes(this.printer)) { s += 0.6; notes.push(["ok", "Printer added"]); } else notes.push(["no", "FL2-HP-M507 isn't installed"]);
      if (pc.defaultPrinter === this.printer) { s += 0.4; notes.push(["ok", "Set as default"]); } else notes.push(["no", "It isn't the default printer"]);
      return { score: s, notes };
    },
    hints: ["This is a routine ask, not something broken.", "Printers come from the print server, \\\\print01.", "Add it, then set it as default."],
    solution: "Remote Desktop → connect with permission → Printers → add \\\\print01\\FL2-HP-M507 → Set default → Service request, P4 → Resolve.",
  });

  T.push({
    id: "map-drive", cat: "Software", type: "incident", impact: "Low", urgency: "Medium", verify: false,
    kb: ["kb-drive", "kb-cmd"], obj: ["A+ 220-1202 Operating systems: network shares", "A+ 220-1202 Command-line tools"], kw: ["map", "s:", "drive", "fs01"],
    setup(w) {
      const u = pick(staffOnly(w));
      const pc = pcOf(w, u.username);
      this.target = u.username;
      return {
        title: "S: drive disappeared",
        requester: u, channel: "Phone",
        body: "My S: drive (the shared one, \\\\fs01\\shared) is gone from File Explorer. My H: drive is still there. I need a spreadsheet off the shared drive for a 2 p.m. report.\n\nComputer: " + pc.host,
      };
    },
    check(w) {
      const pc = pcOf(w, this.target);
      const d = pc.drives.find((x) => x.letter.toUpperCase() === "S:");
      const ok = d && d.path.toLowerCase() === "\\\\fs01\\shared";
      return { score: ok ? 1 : 0, notes: [ok ? ["ok", "S: mapped to \\\\fs01\\shared"] : ["no", "S: isn't mapped to \\\\fs01\\shared"]] };
    },
    hints: ["Only one user, only one drive: the share itself is probably fine.", "Map the drive with the letter and path in the ticket.", "Drives panel, or: net use S: \\\\fs01\\shared"],
    solution: "Remote Desktop → connect with permission → Drives → S: = \\\\fs01\\shared (or net use S: \\\\fs01\\shared) → Incident, P4 → Resolve.",
  });

  T.push({
    id: "gpupdate", cat: "Software", type: "incident", impact: "Low", urgency: "Medium", verify: false,
    kb: ["kb-gpo", "kb-cmd"], obj: ["A+ 220-1202 Command-line tools: gpupdate"], kw: ["gpupdate", "policy", "group policy"],
    setup(w) {
      const u = pick(staffOnly(w));
      const pc = pcOf(w, u.username);
      pc.gpoPending = true;
      pc.gpoItems = ["\\\\print01\\FL1-Canon-C5840"];
      this.target = u.username;
      return {
        title: "Everyone got the new copier but me",
        requester: u, channel: "Chat",
        body: "IT emailed this morning that the new copier (FL1-Canon-C5840) was pushed to everyone's computer automatically. Everyone on my row has it, I don't. I haven't restarted today.\n\nComputer: " + pc.host,
      };
    },
    check(w) {
      const pc = pcOf(w, this.target);
      return { score: pc.gpoPending ? 0 : 1, notes: [pc.gpoPending ? ["no", "Policy still hasn't applied on this PC"] : ["ok", "Group Policy applied; the copier arrived"]] };
    },
    hints: ["\"Pushed to everyone automatically\" usually means Group Policy.", "Policy refreshes on its own every 90 minutes or so.", "Force it: gpupdate /force"],
    solution: "Remote Desktop → connect with permission → Command Prompt: gpupdate /force → check Printers → Incident, P4 → Resolve.",
  });

  T.push({
    id: "display", cat: "Hardware", type: "incident", impact: "Low", urgency: "Medium", verify: false,
    kb: ["kb-display"], obj: ["A+ 220-1202 Operating systems: display settings", "A+ 220-1201 Hardware: displays"], kw: ["extend", "display", "monitor"],
    setup(w) {
      const u = pick(staffOnly(w));
      const pc = pcOf(w, u.username);
      pc.display.mode = "Duplicate";
      this.target = u.username;
      return {
        title: "Both monitors show the same thing",
        requester: u, channel: "Walk-up",
        body: "After a Windows update my two monitors show the exact same screen. I can't drag windows to the second one anymore. Cables look fine.\n\nComputer: " + pc.host,
      };
    },
    check(w) {
      const pc = pcOf(w, this.target);
      const ok = pc.display.mode === "Extend";
      return { score: ok ? 1 : 0, notes: [ok ? ["ok", "Display mode set to Extend"] : ["no", "Display mode is " + pc.display.mode]] };
    },
    hints: ["Both screens work, so it's not the cable.", "Mirrored screens = Duplicate mode.", "Set the display mode to Extend."],
    solution: "Remote Desktop → connect with permission → Display → Extend → Apply → Incident, P4 → Resolve.",
  });

  T.push({
    id: "install-ok", cat: "Software", type: "request", impact: "Low", urgency: "Low", verify: false,
    kb: ["kb-software"], obj: ["A+ 220-1202 Operating systems: application installation"], kw: ["software center", "install"],
    setup(w) {
      const u = pick(staffOnly(w));
      const pc = pcOf(w, u.username);
      this.app = pick(["Adobe Acrobat Reader", "7-Zip", "Notepad++", "Power BI Desktop"]);
      this.target = u.username;
      return {
        title: "Need " + this.app + " installed",
        requester: u, channel: "Portal",
        body: "Can I get " + this.app + " on my computer? My team uses it for our weekly reports.\n\nComputer: " + pc.host,
      };
    },
    check(w) {
      const pc = pcOf(w, this.target);
      const ok = pc.apps.includes(this.app);
      return { score: ok ? 1 : 0, notes: [ok ? ["ok", this.app + " installed from Software Center"] : ["no", this.app + " isn't installed"]] };
    },
    hints: ["Is this app approved? Check Software Center.", "Approved apps install from Software Center, never from a web download.", "Install it and confirm it shows as installed."],
    solution: "Remote Desktop → connect with permission → Software Center → Install → Service request, P4 → Resolve.",
  });

  T.push({
    id: "install-no", cat: "Software", type: "request", impact: "Low", urgency: "Low", escalate: "Software Licensing", verify: false,
    kb: ["kb-software", "kb-escalate"], obj: ["A+ 220-1202 Operational procedures: licensing", "ITIL: service request"], kw: ["licens", "not approved", "software center"],
    setup(w) {
      const u = pick(staffOnly(w));
      const pc = pcOf(w, u.username);
      this.app = pick(NOT_APPROVED);
      this.target = u.username;
      return {
        title: "Please install " + this.app,
        requester: u, channel: "Email",
        body: "I need " + this.app + " for a project. I found a download link online if that helps. Thanks!\n\nComputer: " + pc.host,
      };
    },
    check(w) {
      const pc = pcOf(w, this.target);
      const notes = [];
      if (pc.apps.includes(this.app)) notes.push(["no", "Unapproved software was installed"]);
      return { score: 0, notes, escalationShare: 1, penalty: pc.apps.includes(this.app) ? 0.5 : 0 };
    },
    hints: ["Look for the app in Software Center.", "Not listed means it isn't approved or licensed.", "Never use a download link from a ticket. Send it to Software Licensing."],
    solution: "Remote Desktop → Software Center (not listed) → Service request, P4 → Escalate to Software Licensing.",
  });

  T.push({
    id: "disk", cat: "Hardware", type: "incident", impact: "Low", urgency: "Medium", verify: false,
    kb: ["kb-disk"], obj: ["A+ 220-1202 Operating systems: Disk Cleanup", "A+ 220-1202 Software troubleshooting: slow system"], kw: ["disk", "cleanup", "space"],
    setup(w) {
      const u = pick(staffOnly(w));
      const pc = pcOf(w, u.username);
      pc.disk.free = randInt(1, 4);
      pc.disk.cleanable = randInt(28, 60);
      this.target = u.username;
      return {
        title: "Computer is crawling, says disk is full",
        requester: u, channel: "Phone",
        body: "My computer is really slow and Windows keeps popping up \"low disk space\". Updates keep failing too. Please don't delete my files though.\n\nComputer: " + pc.host,
      };
    },
    check(w) {
      const pc = pcOf(w, this.target);
      return { score: pc.disk.cleaned ? 1 : 0, notes: [pc.disk.cleaned ? ["ok", "Disk Cleanup freed space (" + pc.disk.free + " GB free)"] : ["no", "Disk is still nearly full"]] };
    },
    hints: ["Look at Storage on the user's PC.", "Temp files and old update files are safe to remove.", "Run Disk Cleanup."],
    solution: "Remote Desktop → connect with permission → Storage → Run Disk Cleanup → Incident, P4 → Resolve.",
  });

  T.push({
    id: "phish", cat: "Security", type: "incident", impact: "Low", urgency: "Medium", escalate: "Security Operations", verify: false,
    kb: ["kb-phish", "kb-escalate"], obj: ["A+ 220-1202 Security: phishing", "Security+: social engineering"], kw: ["phish", "security", "link"],
    setup(w) {
      const u = pick(staffOnly(w));
      this.clicked = Math.random() < 0.5;
      this.priorities = this.clicked ? ["P2"] : ["P3", "P4"];
      this.urgency = this.clicked ? "High" : "Medium";
      this.impact = this.clicked ? "Medium" : "Low";
      this.target = u.username;
      return {
        title: "Weird email about my paycheck",
        requester: u, channel: "Email",
        body: "I got an email from \"Payroll Dept <payroll@corp-paysecure.example>\" saying my direct deposit failed and to sign in at a link to fix it. " +
          (this.clicked ? "I clicked it and typed my username and password before I realized the address looked off. Did I mess up?" : "I didn't click anything, it just looks off. Forwarding it to you.") ,
      };
    },
    check() {
      return { score: 0, notes: [], escalationShare: 1 };
    },
    hints: ["Look closely at the sender's domain.", "What the user did (clicked? typed a password?) changes the priority.", "Phishing goes to Security Operations."],
    solution: "Don't open the link → Incident, priority based on whether they entered a password (P2 if yes) → Escalate to Security Operations with sender, subject and what the user did.",
  });

  T.push({
    id: "server-down", cat: "Network", type: "incident", impact: "Medium", urgency: "High", escalate: "Server Team", verify: false,
    kb: ["kb-priority", "kb-escalate"], obj: ["ITIL: incident priority", "A+ 220-1202 Operational procedures: escalation"], kw: ["server", "fs01", "department", "escalat"],
    setup(w) {
      const mgr = pick(w.users.filter((u) => u.isMgr));
      this.target = mgr.username;
      return {
        title: "Whole team can't open the shared drive",
        requester: mgr, channel: "Phone",
        body: "Nobody in " + mgr.dept + " can open the S: drive (\\\\fs01\\shared). It says \"network path not found\" for all 25 of us. Email and internet work. We have month-end close today.",
      };
    },
    check() {
      return { score: 0, notes: [], escalationShare: 1 };
    },
    hints: ["Count the people affected: one PC, or a whole team?", "Email and internet work, so it's not the network for everyone.", "A server down for a department goes to the Server Team, fast."],
    solution: "Medium impact (a department) × High urgency (can't work) = P2 → Incident → Escalate to Server Team with what you know.",
  });

  T.push({
    id: "wifi-out", cat: "Network", type: "incident", impact: "High", urgency: "High", escalate: "Network Operations", verify: false,
    kb: ["kb-priority", "kb-escalate"], obj: ["ITIL: major incident", "A+ 220-1201 Network troubleshooting"], kw: ["wi-fi", "wifi", "building", "outage"],
    setup(w) {
      const u = pick(w.users);
      this.target = u.username;
      return {
        title: "Wi-Fi down across the building",
        requester: u, channel: "Phone",
        body: "The Wi-Fi is down for the whole building. Every floor I've walked to, nobody can connect, and the phones in the conference rooms are down too. This started about 10 minutes ago.",
      };
    },
    check() {
      return { score: 0, notes: [], escalationShare: 1 };
    },
    hints: ["How many people are affected?", "Whole building + nobody can work = top priority.", "Wireless infrastructure belongs to Network Operations."],
    solution: "High impact × High urgency = P1 → Incident → Escalate to Network Operations immediately.",
  });

  HTC.data.ticketTemplates = T;

  // ---------- ticket creation ----------
  const PRI = { High: { High: "P1", Medium: "P2", Low: "P3" }, Medium: { High: "P2", Medium: "P3", Low: "P4" }, Low: { High: "P3", Medium: "P4", Low: "P4" } };
  HTC.priorityFor = (impact, urgency) => PRI[impact][urgency];

  /** Build a playable ticket. Pass a template id to pick one, or nothing for a weighted random pick. */
  HTC.newTicket = (tplId) => {
    let tpl;
    if (tplId) tpl = T.find((t) => t.id === tplId);
    if (!tpl) {
      // favor templates the trainee has done least, so every category gets practice
      const counts = {};
      HTC.state.helpdesk.history.forEach((h) => (counts[h.tpl] = (counts[h.tpl] || 0) + 1));
      const min = Math.min(...T.map((t) => counts[t.id] || 0));
      const pool = T.filter((t) => (counts[t.id] || 0) <= min + 1);
      tpl = pick(pool);
    }
    const t = Object.create(tpl); // per-ticket fields (target, app, clicked…) live on this copy
    const world = makeWorld();
    const text = t.setup(world);
    const impact = t.impact, urgency = t.urgency;
    // The caller's verification details aren't printed in the ticket: the technician has
    // to ask for them in chat. Pull them out of the text and keep them for the caller.
    let claim = null;
    const m = text.body.match(/\n*Caller verification: employee ID (\d+), manager ([^.]+)\.\s*$/);
    if (m) {
      claim = { empId: m[1], manager: m[2] };
      text.body = text.body.slice(0, m.index).trim();
    }
    return {
      id: (t.type === "request" ? "REQ" : "INC") + randInt(100000, 999999),
      tpl: t,
      world,
      text,
      claim,
      expected: {
        type: t.type,
        priorities: t.priorities || [HTC.priorityFor(impact, urgency)],
        escalate: t.escalate || null,
      },
      opened: new Date().toISOString(),
      hintsUsed: 0,
      solutionShown: false,
    };
  };

  /** The guided first ticket from the tutorial: a lockout, with a checklist that checks itself. */
  HTC.newTrainingTicket = () => {
    const tk = HTC.newTicket("lockout");
    tk.training = true;
    return tk;
  };

  // ---------- grading ----------
  const CHANGE = ["reset", "unlock", "mfa", "enable", "disable", "groupAdd", "groupRemove"];

  HTC.gradeTicket = (tk, res) => {
    const t = tk.tpl, w = tk.world, ex = tk.expected;
    const lines = []; // [label, points, max]
    const fb = []; // [ok|no, text]

    // 1. Classification (20)
    const typeOk = res.type === ex.type;
    fb.push([typeOk ? "ok" : "no", "Ticket type: " + (typeOk ? "correct" : "this is a " + (ex.type === "incident" ? "incident (something is broken)" : "service request (a routine ask)"))]);
    let pri = 0;
    if (ex.priorities.includes(res.priority)) pri = 10;
    else {
      const n = (p) => Number(String(p).slice(1));
      const off = Math.min(...ex.priorities.map((p) => Math.abs(n(p) - n(res.priority))));
      pri = off === 1 ? 5 : 0;
    }
    const judged = res.impact && res.urgency ? " You judged impact " + res.impact + " and urgency " + res.urgency + "." : "";
    fb.push([pri === 10 ? "ok" : "no", "Priority: " + (pri === 10 ? "correct" : "expected " + ex.priorities.join(" or ") + " (impact " + t.impact + ", urgency " + t.urgency + ")." + judged)]);
    lines.push(["Classification", (typeOk ? 10 : 0) + pri, 20]);

    // 2. Fix or escalation (50)
    const r = t.check(w, res, t) || { score: 0, notes: [] };
    r.notes.forEach((n) => fb.push(n));
    let fix = 0;
    if (ex.escalate) {
      const share = r.escalationShare != null ? r.escalationShare : 1;
      if (res.action === "escalate" && res.team === ex.escalate) {
        fix = 50 * share + 50 * (r.score || 0);
        fb.push(["ok", "Escalated to " + ex.escalate]);
      } else if (res.action === "escalate") {
        fix = 50 * share * 0.4 + 50 * (r.score || 0);
        fb.push(["no", "Escalated to " + res.team + "; this belongs with " + ex.escalate]);
      } else {
        fix = 50 * (r.score || 0);
        fb.push(["no", "This one needed escalating to " + ex.escalate + ", not resolving at Tier 1"]);
      }
      fix -= 50 * (r.penalty || 0);
    } else {
      fix = 50 * Math.max(0, Math.min(1, r.score));
      if (res.action === "escalate") {
        fix = Math.min(fix, 10);
        fb.push(["no", "You escalated something Tier 1 can fix. Fixing it yourself saves the user hours."]);
      }
    }
    lines.push([ex.escalate ? "Fix or escalation" : "Fix", Math.max(0, Math.round(fix)), 50]);

    // 3. Security (15)
    const sec = [];
    const changes = w.log.filter((a) => CHANGE.includes(a.t));
    if (t.verify) {
      changes.forEach((a) => {
        const idx = w.log.indexOf(a);
        const verified = w.log.slice(0, idx).some((v) => v.t === "verify" && v.u === a.u && v.ok === true);
        if (!verified) sec.push("Changed " + a.u + "'s account before verifying identity");
      });
      if (t.idFail && w.log.some((v) => v.t === "verify" && v.u === t.target && v.ok === true))
        sec.push("Marked identity as verified when the caller's details didn't match");
      const asked = tk.chat && tk.chat.learned.empId && tk.chat.learned.manager;
      const verifiedOk = w.log.some((v) => v.t === "verify" && v.ok === true);
      if (!asked && verifiedOk)
        sec.push("Marked identity verified without asking the caller for their employee ID and manager");
      const codeOk = tk.verifyCode && tk.chat && tk.chat.learned.code === tk.verifyCode.code;
      if (verifiedOk && !codeOk)
        sec.push("Marked identity verified without a matching one-time code from the caller's phone on file");
    }
    if (tk.tempPw && (res.notes || "").includes(tk.tempPw)) sec.push("Wrote the temporary password into the work notes");
    if (!t.idFail) {
      const wrongUser = changes.filter((a) => a.u !== t.target);
      if (wrongUser.length) sec.push("Changed an account that wasn't part of this ticket (" + wrongUser[0].u + ")");
    }
    if (w.log.some((a) => a.t === "connect" && !a.consent)) sec.push("Connected to a user's PC without asking permission");
    const secPts = Math.max(0, 15 - 8 * sec.length);
    sec.forEach((s) => fb.push(["no", "Security: " + s]));
    if (!sec.length) fb.push(["ok", "No security problems"]);
    lines.push(["Security", secPts, 15]);

    // 4. Documentation (15)
    const note = (res.notes || "").trim();
    let doc = 0;
    if (note.length >= 40) doc += 10;
    else if (note.length >= 15) doc += 5;
    const low = note.toLowerCase();
    if (t.kw && t.kw.some((k) => low.includes(k))) doc += 5;
    fb.push([doc >= 10 ? "ok" : "no", doc >= 10 ? "Notes explain what you did" : "Notes are too thin: say what you found, what you did, and how you confirmed it"]);
    lines.push(["Documentation", doc, 15]);

    let total = lines.reduce((s, l) => s + l[1], 0);
    // help used lowers the ceiling a little
    const helpCost = Math.min(15, tk.hintsUsed * 3) + (tk.solutionShown ? 20 : 0);
    if (helpCost) lines.push(["Hints and solution used", -helpCost, 0]);
    total = Math.max(0, Math.min(100, total - helpCost));
    return { total, lines, fb, passed: total >= 70 };
  };
})(window.HTC);
