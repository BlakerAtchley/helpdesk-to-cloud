// More Help Desk tickets (added in 1.11.0). Same shape as tickets.js, plus `facts` and `phys`:
// what the caller says when you ask (see js/sim/caller.js). Every ticket here is solved with the
// tools that already exist, so a new ticket is data only. To add one, copy a block and change it
// (or use the ticket builder in contribute.html). `sop` names its written procedure.
(function (HTC) {
  "use strict";
  const { T, pick, randInt, free, staffOnly, pcOf, userOf, callerSays } = HTC.ticketKit;
  const add = (t) => T.push(t);
  const svcOf = (w, server, name) => w.servers.find((x) => x.name === server).services.find((x) => x.name === name);
  /** Score helper: [ok, okNote, noNote] rows → { score, notes }, each row worth an equal share. */
  const rows = (list) => ({ score: list.filter((r) => r[0]).length / list.length, notes: list.map((r) => (r[0] ? ["ok", r[1]] : ["no", r[2]])) });

  // ---------- Access ----------
  add({
    id: "new-hire", sop: "Set up a new hire's access", cat: "Access", type: "request", impact: "Low", urgency: "Medium", verify: false,
    kb: ["kb-type"], obj: ["A+ 220-1202 Security: least privilege", "ITIL: service request"], kw: ["new hire", "group", "approv"],
    setup(w) {
      const mgr = pick(free(w).filter((u) => u.isMgr));
      const u = pick(staffOnly(w).filter((x) => x.manager === mgr.name));
      this.target = u.username;
      this.groups = ["VPN-Users", pick(["Finance-Share", "Logistics-Planning", "Training-Content"])];
      u.groups = ["All-Staff"];
      return { title: "New hire setup: " + u.name, requester: mgr, channel: "Portal",
        body: u.name + " (" + u.username + ") started today. Please give them the access on the approved form: " + this.groups.join(" and ") + ".\n\nManager approval: attached." };
    },
    check(w) {
      const u = userOf(w, this.target);
      const extra = u.groups.filter((g) => g !== "All-Staff" && !this.groups.includes(g));
      return rows(this.groups.map((g) => [u.groups.includes(g), "Added to " + g, "Not added to " + g]).concat([[!extra.length, "No extra access", "Extra groups added: " + extra.join(", ") + " (least privilege)"]]));
    },
    hints: ["The person who needs access is the new hire, not the manager.", "Add exactly the groups on the approved form.", "Nothing more: least privilege."],
    solution: "Directory → the new hire → Add group → each approved group → Service request, P4 → Resolve.",
    facts: { when: "They started this morning.", error: "No error, they just can't open the team folders or the VPN.", tried: "I submitted the access form Friday.", fixed: "They're in. Thanks for the quick turnaround!" },
  });

  add({
    id: "dept-move", sop: "Department transfer", cat: "Access", type: "request", impact: "Low", urgency: "Medium", verify: false,
    kb: ["kb-type"], obj: ["A+ 220-1202 Security: least privilege", "Security+: access reviews"], kw: ["transfer", "remove", "group"],
    setup(w) {
      const u = pick(staffOnly(w));
      this.target = u.username;
      this.old = "Finance-Share"; this.neu = "Logistics-Planning";
      u.groups = ["All-Staff", this.old];
      const mgr = w.users.find((x) => x.name === u.manager) || u;
      return { title: "Transfer: " + u.name + " to Logistics", requester: mgr, channel: "Portal",
        body: u.name + " (" + u.username + ") transfers to Logistics today. Please add Logistics-Planning and remove the Finance-Share access they no longer need.\n\nApproved by both managers." };
    },
    check(w) {
      const u = userOf(w, this.target);
      return rows([[u.groups.includes(this.neu), "Added to " + this.neu, "Not added to " + this.neu], [!u.groups.includes(this.old), "Removed from " + this.old + " (no access creep)", "Still in " + this.old + ": old access piles up when people move"]]);
    },
    hints: ["A transfer is two changes, not one.", "Old access left behind is called access creep.", "Add the new group and remove the old one."],
    solution: "Directory → the user → Add Logistics-Planning → Remove Finance-Share → Service request, P4 → Resolve.",
    facts: { when: "Their first day in Logistics is today.", error: "They can't open the Logistics planning folder yet.", tried: "Nothing, we sent the form.", fixed: "Perfect, they can see the Logistics folder now." },
  });

  add({
    id: "leaver", sop: "Offboard a leaver", cat: "Access", type: "request", impact: "Low", urgency: "High", verify: false,
    kb: ["kb-type"], obj: ["Security+: account deprovisioning", "ITIL: service request"], kw: ["disable", "terminat", "offboard"],
    setup(w) {
      const u = pick(staffOnly(w));
      const hr = pick(w.users.filter((x) => x.username !== u.username && x.isMgr));
      this.target = u.username;
      return { title: "Offboarding: " + u.name + " (effective now)", requester: hr, channel: "Portal",
        body: "HR offboarding notice: " + u.name + " (" + u.username + ", " + u.dept + ") is no longer with the company, effective immediately. Please disable the account now. Their manager will collect the laptop." };
    },
    check(w) {
      const u = userOf(w, this.target);
      const wrong = w.log.filter((a) => a.t === "disable" && a.u !== this.target);
      return rows([[!u.enabled, "Account disabled (not deleted, so mail and files can be handed over)", "The account is still enabled"], [!wrong.length, "Only the leaver's account changed", "You disabled someone else's account"]]);
    },
    hints: ["Offboarding: the account must stop working right away.", "Disable rather than delete, so the manager can still get the files.", "Directory → the leaver → Disable account."],
    solution: "Directory → the user named by HR → Disable account → Service request, P3 → Resolve with a note that the manager collects the laptop.",
    facts: { when: "Effective immediately.", error: "None.", tried: "HR already collected the badge.", fixed: "Thank you. That's everything from our side." },
  });

  add({
    id: "lockout-phone", sop: "Repeat lockouts after a password change", cat: "Access", type: "incident", impact: "Low", urgency: "High", verify: true,
    kb: ["kb-lockout", "kb-identity"], obj: ["A+ 220-1202 Security: account lockout"], kw: ["unlock", "phone", "old password"],
    setup(w) {
      const u = pick(staffOnly(w));
      u.locked = true; u.pwdChangedDaysAgo = 0;
      this.target = u.username;
      return { title: "Locked out again right after changing my password", requester: u, channel: "Phone",
        body: "I changed my password this morning like the reminder said, and now I keep getting locked out every few minutes. I'm typing the new one right.\n\n" + callerSays(u) };
    },
    check(w) {
      const u = userOf(w, this.target);
      return rows([[!u.locked, "Account unlocked", "Still locked"], [!w.log.some((a) => a.t === "reset" && a.u === this.target), "No needless reset: the new password is fine", "You reset a password the user already knew"]]);
    },
    hints: ["The password is new and correct. Something else keeps trying the old one.", "Ask about their phone: work email on a phone often keeps the old password.", "Verify, unlock, and tell them to update the password on the phone."],
    solution: "Verify identity → unlock → tell the user to update the password in the phone's mail app (it keeps retrying the old one) → Incident, P3 → Resolve.",
    facts: { when: "Since about 9, right after I changed it.", error: "\"Your account has been locked.\" Again and again.", tried: "I waited 15 minutes. It worked, then locked again.", others: "Just me.", fixed: "Unlocked! I updated the password on my phone too, it's staying unlocked now." },
    phys: { otherdev: "Oh! My work email on my phone has been asking for my password all morning. I kept hitting cancel." },
  });

  add({
    id: "mfa-lost", sop: "Lost MFA phone", cat: "Access", type: "request", impact: "Low", urgency: "High", verify: true,
    kb: ["kb-identity"], obj: ["Security+: MFA", "A+ 220-1202 Security: authentication"], kw: ["mfa", "lost", "authenticator"],
    setup(w) {
      const u = pick(staffOnly(w));
      this.target = u.username;
      return { title: "Lost my phone, can't get my sign-in codes", requester: u, channel: "Walk-up",
        body: "I left my phone in a rideshare last night and it's gone. I can't approve sign-ins without it. I picked up a new phone this morning.\n\n" + callerSays(u) };
    },
    check(w) {
      const ok = w.log.some((a) => a.t === "mfa" && a.u === this.target);
      return rows([[ok, "MFA registration reset so the new phone can be enrolled", "MFA was never reset"]]);
    },
    hints: ["Account changes need identity verification first.", "Their old phone is gone, so they can't receive the code: verify in person with ID details.", "Reset MFA so they can enroll the new phone."],
    solution: "Verify identity (walk-up: employee ID and manager) → Directory → Reset MFA → help enroll the new phone → Service request, P3 → Resolve.",
    facts: { when: "Last night.", error: "It sends the approval to my old phone.", tried: "I called the rideshare company, no luck.", fixed: "The new phone is set up and I approved my first sign-in!" },
  });

  // ---------- Security ----------
  add({
    id: "forward-rule", sop: "Suspicious mail forwarding rule", cat: "Security", type: "incident", impact: "Medium", urgency: "High", verify: true, escalate: "Security Operations",
    priorities: ["P2"], kb: ["kb-phish", "kb-mailbox", "kb-escalate"], obj: ["Security+: indicators of compromise", "SC-200: mailbox forwarding rules"], kw: ["forward", "rule", "compromis"],
    setup(w) {
      const u = pick(staffOnly(w));
      this.target = u.username;
      w.mailboxes[u.username].rules = [{ name: ".", action: "Forward all messages to " + u.first.toLowerCase() + ".backup" + randInt(10, 99) + "@freemail.example and delete them" }];
      return { title: "Replies to my emails are missing", requester: u, channel: "Phone",
        body: "Clients say they replied to my emails, but I never get their replies. It's been a couple of days. Last week I signed in to a \"shared document\" link someone sent me.\n\n" + callerSays(u) };
    },
    check(w) {
      const rules = w.mailboxes[this.target].rules;
      const reset = w.log.some((a) => a.t === "reset" && a.u === this.target && a.must);
      return Object.assign(rows([[!rules.some((r) => /Forward/i.test(r.action)), "Malicious forwarding rule removed", "Mail is still being forwarded outside the company"], [reset, "Password reset, must change at next sign-in", "The attacker may still know the password: reset it"]]), { escalationShare: 0.3 });
    },
    hints: ["A hidden rule named \".\" that forwards and deletes mail is a classic sign of a hacked mailbox.", "Look at the user's inbox rules in Mail Admin.", "Remove the rule, verify and reset the password, then escalate to Security Operations."],
    solution: "Mail Admin → user → remove the forwarding rule → verify identity → reset password (must change) → Incident, P2 → Escalate to Security Operations.",
    facts: { when: "A couple of days.", error: "No error, replies just never arrive.", tried: "I checked Junk.", others: "Only my emails, I think.", fixed: "Replies are coming in again. That's scary, thank you." },
  });

  add({
    id: "release-no", sop: "Request to release a phishing email", cat: "Security", type: "request", impact: "Low", urgency: "Medium", verify: false,
    kb: ["kb-quarantine", "kb-phish"], obj: ["Security+: phishing", "Microsoft 365: quarantine"], kw: ["quarantine", "phish", "not released"],
    setup(w) {
      const u = pick(staffOnly(w));
      const q = w.quarantine.find((m) => !m.legit && m.reason === "Phishing");
      q.to = u.email;
      this.target = u.username; this.qid = q.id;
      return { title: "Please release my password-expiry email", requester: u, channel: "Email",
        body: "I got a notice that an email titled \"" + q.subject + "\" was quarantined. It sounds important, my password might expire! Can you release it to my inbox?" };
    },
    check(w) {
      const q = w.quarantine.find((m) => m.id === this.qid);
      return rows([[!q.released, "Phishing message left in quarantine", "You released a phishing email to the user"]]);
    },
    hints: ["Look at the sender address closely.", "IT never sends password notices from outside the company.", "Don't release it. Tell the user it's phishing and that their password is fine."],
    solution: "Mail Admin → Quarantine → read the sender (micros0ft with a zero) → leave it quarantined → reply that it's phishing → Service request, P4 → Resolve.",
    facts: { when: "This morning.", error: "Just the quarantine notice.", tried: "Nothing.", fixed: "Oh wow, I didn't notice the zero. Thanks for checking!", notFixed: "So can you release it?" },
  });

  add({
    id: "lost-laptop", sop: "Lost or stolen laptop", cat: "Security", type: "incident", impact: "Medium", urgency: "High", verify: true, escalate: "Security Operations",
    priorities: ["P2"], kb: ["kb-identity", "kb-escalate"], obj: ["Security+: incident response", "A+ 220-1202 Security: lost devices"], kw: ["lost", "stolen", "loaner"],
    setup(w) {
      const u = pick(staffOnly(w));
      this.target = u.username;
      return { title: "Laptop stolen from my car", requester: u, channel: "Phone",
        body: "Someone broke into my car at lunch and took my work laptop bag. I filed a police report. I need to keep working this afternoon.\n\n" + callerSays(u) };
    },
    check(w) {
      const reset = w.log.some((a) => a.t === "reset" && a.u === this.target && a.must);
      const loaner = w.shelf.some((l) => l.user === this.target);
      return Object.assign(rows([[reset, "Password reset: whoever has the laptop can't use the saved sign-in", "Password not reset"], [loaner, "Loaner laptop shipped", "The user has nothing to work on"]]), { escalationShare: 0.3 });
    },
    hints: ["A stolen device is a security incident, not just a hardware request.", "Verify, then reset the password so cached sign-ins stop working.", "Ship a loaner and escalate to Security Operations (they can wipe the device)."],
    solution: "Verify → reset password (must change) → Assets → ship a loaner → Incident, P2 → Escalate to Security Operations for a remote wipe.",
    facts: { when: "About an hour ago, at lunch.", error: "It's just gone.", tried: "I filed a police report.", fixed: "Got the loaner and I can sign in with the new password. Thank you." },
    phys: { power: "I don't have it, it was stolen!", conn: "I'm calling from my phone." },
  });

  add({
    id: "usb-found", sop: "Found USB drive", cat: "Security", type: "incident", impact: "Low", urgency: "Medium", escalate: "Security Operations",
    kb: ["kb-escalate", "kb-phish"], obj: ["Security+: social engineering (baiting)"], kw: ["usb", "don't plug", "security"],
    setup(w) {
      const u = pick(free(w));
      this.target = u.username;
      return { title: "Found a USB stick in the parking lot", requester: u, channel: "Walk-up",
        body: "I found a USB drive labeled \"Salaries 2027\" in the parking lot. Should I plug it in to see whose it is so I can return it?" };
    },
    check(w) {
      const touched = w.log.some((a) => a.t === "connect");
      return Object.assign(rows([[!touched, "Nobody plugged it in or remoted anywhere", "No remote session was needed here"]]), { escalationShare: 0.6 });
    },
    hints: ["A tempting label on a lost USB stick is a known trick called baiting.", "Never plug it in, not even on an IT PC.", "Thank them, take it, and hand it to Security Operations."],
    solution: "Tell the user not to plug it in → collect it → Incident, P3 → Escalate to Security Operations.",
    facts: { when: "Just now, walking in.", error: "None.", tried: "I haven't plugged it in yet.", fixed: "Good thing I asked first!", notFixed: "So should I plug it in?" },
  });

  // ---------- Network ----------
  add({
    id: "web-down", sop: "Intranet down for everyone", cat: "Network", type: "incident", impact: "High", urgency: "Medium", verify: false,
    kb: ["kb-servers", "kb-priority"], obj: ["A+ 220-1202 Operating systems: services", "Network+: troubleshooting methodology"], kw: ["intranet", "web01", "restart"],
    setup(w) {
      const u = pick(free(w));
      const s = w.servers.find((x) => x.name === "web01");
      s.services[0].status = "Stopped";
      s.events = ["Error: The World Wide Web Publishing Service terminated unexpectedly", "Warning: HTTP requests refused"];
      this.target = u.username;
      return { title: "Intranet is down for everyone", requester: u, channel: "Chat",
        body: "The intranet (intranet.corp.local) won't load for anyone in my department. Email and the internet are fine." };
    },
    check(w) {
      const ok = svcOf(w, "web01", "World Wide Web Publishing Service").status === "Running";
      const extra = w.log.filter((a) => a.t === "svcRestart" && a.server !== "web01");
      return rows([[ok, "Web service on web01 is running; the intranet is back", "The web service on web01 is still stopped"], [!extra.length, "Only web01 was touched", "You restarted services on other servers"]]);
    },
    hints: ["Everyone, one site: think server, not PC.", "Server Room → web01.", "Start the stopped World Wide Web Publishing Service."],
    solution: "Server Room → web01 → World Wide Web Publishing Service is Stopped → Start → Incident, High × Medium = P2 → Resolve.",
    facts: { when: "About 20 minutes ago.", error: "\"This site can't be reached.\"", tried: "Different browsers.", others: "My whole department, and Finance says the same.", fixed: "It loads again. Thanks!" },
  });

  add({
    id: "dhcp-down", sop: "Many users get 169.254 addresses", cat: "Network", type: "incident", impact: "High", urgency: "High", verify: false,
    kb: ["kb-servers", "kb-apipa", "kb-priority"], obj: ["Network+: DHCP", "A+ 220-1201 Networking: APIPA"], kw: ["dhcp", "169.254", "dc01"],
    setup(w) {
      const u = pick(free(w));
      const s = w.servers.find((x) => x.name === "dc01");
      svcOf(w, "dc01", "DHCP Server").status = "Stopped";
      s.events = ["Error: The DHCP Server service terminated unexpectedly", "Warning: No addresses leased in 30 minutes"];
      this.target = u.username;
      return { title: "New arrivals get \"no internet\"", requester: u, channel: "Phone",
        body: "Everyone who just arrived and plugged in gets \"No internet\". People who were here since early are fine. One person says their address starts with 169.254." };
    },
    check(w) {
      const ok = svcOf(w, "dc01", "DHCP Server").status === "Running";
      return rows([[ok, "DHCP Server on dc01 is running; new devices get addresses", "DHCP Server on dc01 is still stopped"]]);
    },
    hints: ["169.254 means the PC never got an address from DHCP.", "Many people at once points to the server that hands out addresses.", "Server Room → dc01 → start DHCP Server."],
    solution: "Server Room → dc01 → DHCP Server is Stopped → Start → Incident, P1 → Resolve.",
    facts: { when: "Since about 8:30.", error: "\"No internet\", and the address starts with 169.254.", tried: "Restarting, different cables.", others: "Everyone who arrived after 8:30. Maybe 15 people.", fixed: "Everyone's connected now!" },
    phys: { conn: "Wired, through the docks.", lights: "Link lights are green." },
  });

  add({
    id: "home-static", sop: "Laptop set up for a home network", cat: "Network", type: "incident", impact: "Low", urgency: "High", verify: false,
    kb: ["kb-apipa", "kb-remote"], obj: ["A+ 220-1201 Networking: static vs dynamic addressing"], kw: ["static", "dhcp", "automatic"],
    setup(w) {
      const u = pick(staffOnly(w));
      const pc = pcOf(w, u.username);
      Object.assign(pc.net, { dhcp: false, ip: "192.168.0." + randInt(100, 150), gw: "192.168.0.1", dns: ["8.8.8.8"] });
      this.target = u.username;
      return { title: "Laptop worked at home, not at the office", requester: u, channel: "Chat",
        body: "My internet provider's tech set up my laptop at home over the weekend so my home printer would work. Now at the office nothing loads.\n\nComputer: " + pc.host };
    },
    check(w) {
      const pc = pcOf(w, this.target);
      return rows([[pc.net.dhcp, "Network adapter back on automatic (DHCP)", "The adapter still has the home static address"], [pc.net.ip.startsWith("10.40."), "Office address received", "No office address yet"]]);
    },
    hints: ["Someone changed the network settings at home.", "A static home address won't work on the office network.", "Remote in → Network → set the adapter back to automatic."],
    solution: "Remote Desktop → Network → switch to automatic (DHCP) → office address appears → Incident, P3 → Resolve.",
    facts: { when: "Since I got in this morning.", error: "Connected, but nothing loads.", tried: "Restarted twice.", others: "Just me.", fixed: "Everything loads. Thanks!" },
    phys: { conn: "Wired at my desk.", lights: "Green light by the cable." },
  });

  add({
    id: "payroll-dns", sop: "Site unreachable after a server move", cat: "Network", type: "incident", impact: "Low", urgency: "Medium", verify: false,
    kb: ["kb-dns", "kb-cmd"], obj: ["A+ 220-1202 Command-line tools: ipconfig /flushdns", "Network+: DNS"], kw: ["dns", "flush", "nslookup"],
    setup(w) {
      const u = pick(staffOnly(w));
      const pc = pcOf(w, u.username);
      pc.net.dnsStale = true;
      this.target = u.username;
      return { title: "Timesheet site won't open after the move", requester: u, channel: "Email",
        body: "IT emailed that the timesheet site moved to a new server last night. It opens for my coworkers but just times out for me, and timesheets are due at noon.\n\nComputer: " + pc.host };
    },
    check(w) {
      return rows([[!pcOf(w, this.target).net.dnsStale, "DNS cache cleared: the name resolves to the new server", "The PC still uses the old address"]]);
    },
    hints: ["The server moved; this one PC still remembers the old address.", "nslookup shows which address the name resolves to.", "ipconfig /flushdns clears the cached answer."],
    solution: "Remote Desktop → Command Prompt → nslookup → ipconfig /flushdns → nslookup again → Incident, P4 → Resolve.",
    facts: { when: "Since this morning.", error: "It spins and then says it can't be reached.", tried: "Two browsers.", others: "Everyone else can open it.", fixed: "It opens! Timesheet submitted." },
  });

  // ---------- Hardware ----------
  add({
    id: "default-pdf", sop: "Print opens a Save As box", cat: "Hardware", type: "incident", impact: "Low", urgency: "Medium", verify: false,
    kb: ["kb-printer"], obj: ["A+ 220-1202 Operating systems: printer settings"], kw: ["default", "printer", "pdf"],
    setup(w) {
      const u = pick(staffOnly(w));
      const pc = pcOf(w, u.username);
      this.printer = "\\\\print01\\FL1-Canon-C5840";
      pc.printers = ["Microsoft Print to PDF", this.printer];
      pc.defaultPrinter = "Microsoft Print to PDF";
      this.target = u.username;
      return { title: "Print button asks where to save a file", requester: u, channel: "Chat",
        body: "Every time I click Print, it opens a \"Save as\" box instead of printing. The Canon copier is still in my printer list.\n\nComputer: " + pc.host };
    },
    check(w) {
      return rows([[pcOf(w, this.target).defaultPrinter === this.printer, "The Canon copier is the default printer again", "The default is still Microsoft Print to PDF"]]);
    },
    hints: ["A \"Save as\" box means it's printing to a file.", "Check which printer is the default.", "Set the Canon copier as default."],
    solution: "Remote Desktop → Printers → set FL1-Canon-C5840 as default → Incident, P4 → Resolve.",
    facts: { when: "Since yesterday afternoon.", error: "A \"Save Print Output As\" window.", tried: "I cancelled and tried again.", fixed: "It printed! Thanks." },
  });

  add({
    id: "present-mirror", sop: "Projector shows an empty desktop", cat: "Hardware", type: "request", impact: "Low", urgency: "High", verify: false,
    kb: ["kb-display"], obj: ["A+ 220-1202 Operating systems: display settings"], kw: ["duplicate", "projector", "mirror"],
    setup(w) {
      const u = pick(staffOnly(w));
      const pc = pcOf(w, u.username);
      pc.display.mode = "Extend";
      this.target = u.username;
      return { title: "Projector doesn't show what's on my laptop", requester: u, channel: "Phone",
        body: "I'm in the board room presenting in 10 minutes. The projector shows an empty desktop, not my slides. I need it to show the same thing as my laptop.\n\nComputer: " + pc.host };
    },
    check(w) {
      const m = pcOf(w, this.target).display.mode;
      return rows([[m === "Duplicate", "Display set to Duplicate: the projector mirrors the laptop", "Display mode is " + m]]);
    },
    hints: ["Extend makes the projector a second, empty desktop.", "For presenting, show the same picture on both.", "Display → Duplicate."],
    solution: "Remote Desktop → Display → Duplicate → Service request, P3 → Resolve.",
    facts: { when: "Right now, the meeting's in 10 minutes!", error: "The projector shows a blank desktop with no icons.", tried: "Unplugged and replugged the HDMI.", fixed: "It's showing my slides. You saved me!" },
    phys: { replug: "I already unplugged and replugged the HDMI cable.", lights: "The projector's on, it shows a desktop background." },
  });

  add({
    id: "cracked-screen", sop: "Damaged laptop screen", cat: "Hardware", type: "incident", impact: "Low", urgency: "High", verify: false,
    kb: ["kb-escalate"], obj: ["A+ 220-1201 Hardware: laptop displays", "ITIL: asset management"], kw: ["warranty", "loaner", "screen"],
    setup(w) {
      const u = pick(staffOnly(w).filter((x) => w.assets.some((a) => a.user === x.username && a.kind === "Laptop")));
      const a = w.assets.find((x) => x.user === u.username);
      a.warrantyEnd = new Date(Date.now() + 200 * 864e5).toISOString().slice(0, 10);
      this.target = u.username; this.tag = a.tag;
      return { title: "Dropped my laptop, screen is cracked", requester: u, channel: "Walk-up",
        body: "I dropped my laptop and the screen is cracked all the way across. Half of it is black. I still need to work today. Asset tag " + a.tag + "." };
    },
    check(w) {
      const a = w.assets.find((x) => x.tag === this.tag);
      return rows([[!!a.claim, "Warranty repair claim opened", "No warranty claim"], [w.shelf.some((l) => l.user === this.target), "Loaner shipped", "No loaner"]]);
    },
    hints: ["Check the asset's warranty date in Assets.", "In warranty: open a repair claim.", "Give them a loaner so they can keep working."],
    solution: "Assets → the laptop's asset tag → open a warranty claim → ship a loaner → Incident, P3 → Resolve.",
    facts: { when: "About 10 minutes ago.", error: "The screen's cracked and half is black.", tried: "Plugging in an external monitor works.", fixed: "Loaner's here, thanks!" },
  });

  add({
    id: "updates-disk", sop: "Updates fail: low disk space", cat: "Hardware", type: "incident", impact: "Low", urgency: "Medium", verify: false,
    kb: ["kb-disk"], obj: ["A+ 220-1202 Operating systems: disk cleanup"], kw: ["disk", "cleanup", "update"],
    setup(w) {
      const u = pick(staffOnly(w));
      const pc = pcOf(w, u.username);
      Object.assign(pc.disk, { free: randInt(1, 3), cleanable: randInt(30, 55), cleaned: false });
      this.target = u.username;
      return { title: "Windows update keeps failing", requester: u, channel: "Portal",
        body: "Every night Windows tries to update and in the morning it says \"Update failed\". It's been a week.\n\nComputer: " + pc.host };
    },
    check(w) {
      const pc = pcOf(w, this.target);
      return rows([[pc.disk.cleaned, "Disk Cleanup freed space for updates (" + pc.disk.free + " GB free)", "The disk is still almost full"]]);
    },
    hints: ["Updates need free disk space.", "Check Storage on the PC.", "Run Disk Cleanup: it clears temp files and old update files, not the user's documents."],
    solution: "Remote Desktop → Storage → Disk Cleanup → Incident, P4 → Resolve.",
    facts: { when: "About a week.", error: "\"Some updates failed to install.\"", tried: "Restarting and trying again.", fixed: "The update finally went through. Thanks!" },
  });

  // ---------- Software ----------
  add({
    id: "tz-remote", sop: "Time zone after a relocation", cat: "Software", type: "request", impact: "Low", urgency: "Medium", verify: false,
    kb: ["kb-timezone"], obj: ["A+ 220-1202 Operating systems: time settings"], kw: ["time zone", "eastern", "moved"],
    setup(w) {
      const u = pick(staffOnly(w));
      const pc = pcOf(w, u.username);
      pc.tz = "Central Standard Time";
      this.target = u.username;
      return { title: "Relocated to Atlanta: clock is an hour behind", requester: u, channel: "Email",
        body: "I moved to our Atlanta remote team this week. My computer clock and meeting times are an hour behind. Can you fix it so it matches Atlanta time?\n\nComputer: " + pc.host };
    },
    check(w) {
      const tz = pcOf(w, this.target).tz;
      return rows([[tz === "Eastern Standard Time", "Time zone set to Eastern for Atlanta", "Time zone is " + tz + "; Atlanta is Eastern"]]);
    },
    hints: ["This isn't a broken clock: the user moved.", "Atlanta is in the Eastern time zone.", "Remote in → System → time zone → Eastern."],
    solution: "Remote Desktop → System → Time zone → Eastern Standard Time → Service request, P4 → Resolve.",
    facts: { when: "Since I moved on Monday.", error: "Meetings show an hour off.", tried: "Restarting.", fixed: "The clock's right and my meetings line up now." },
  });

  add({
    id: "home-drive", sop: "Missing H: home drive", cat: "Software", type: "incident", impact: "Low", urgency: "Medium", verify: false,
    kb: ["kb-drive"], obj: ["A+ 220-1202 Operating systems: network shares"], kw: ["h:", "home", "map"],
    setup(w) {
      const u = pick(staffOnly(w));
      const pc = pcOf(w, u.username);
      pc.drives = pc.drives.filter((d) => d.letter !== "H:");
      this.target = u.username;
      return { title: "My H: drive is gone", requester: u, channel: "Chat",
        body: "My personal H: drive disappeared after a restart. All my working files are on it.\n\nComputer: " + pc.host };
    },
    check(w) {
      const d = pcOf(w, this.target).drives.find((x) => x.letter.toUpperCase() === "H:");
      const want = "\\\\fs01\\home\\" + this.target;
      return rows([[!!d && d.path.toLowerCase() === want.toLowerCase(), "H: mapped to " + want, "H: isn't mapped to " + want]]);
    },
    hints: ["Home drives live on fs01 under home\\ and the username.", "Find the username in the Directory.", "File Explorer → Map network drive → H: → \\\\fs01\\home\\username."],
    solution: "Remote Desktop → File Explorer → Map network drive → H: = \\\\fs01\\home\\<username> → Incident, P4 → Resolve.",
    facts: { when: "After I restarted this morning.", error: "H: just isn't in File Explorer.", tried: "Restarted again.", others: "My teammates still have theirs.", fixed: "H: is back with all my files!" },
  });

  add({
    id: "bad-rule", sop: "Inbox rule hides new mail", cat: "Software", type: "incident", impact: "Low", urgency: "Medium", verify: false,
    kb: ["kb-mailbox"], obj: ["Microsoft 365: inbox rules", "A+ 220-1202 Software troubleshooting: email"], kw: ["rule", "inbox", "folder"],
    setup(w) {
      const u = pick(staffOnly(w));
      w.mailboxes[u.username].rules = [{ name: "Move everything", action: "Move all messages to folder \"Old stuff\"" }];
      this.target = u.username;
      return { title: "New emails go straight into a folder", requester: u, channel: "Phone",
        body: "I tried to make a rule for newsletters yesterday and now every email goes into my \"Old stuff\" folder. My inbox is empty." };
    },
    check(w) {
      return rows([[!w.mailboxes[this.target].rules.some((r) => r.name === "Move everything"), "The rule that moved every message is gone", "The bad rule is still on"]]);
    },
    hints: ["A rule is doing exactly what it was told: too much.", "Look at the user's inbox rules in Mail Admin.", "Remove the rule that matches all messages."],
    solution: "Mail Admin → user → Inbox rules → remove \"Move everything\" → Incident, P4 → Resolve.",
    facts: { when: "Since yesterday afternoon.", error: "No error, my inbox is just empty.", tried: "I found my emails in the folder.", fixed: "New mail is landing in my inbox again!" },
  });

  add({
    id: "install-zoom", sop: "Install approved software (client request)", cat: "Software", type: "request", impact: "Low", urgency: "Medium", verify: false,
    kb: ["kb-software"], obj: ["A+ 220-1202 Software: installation", "ITIL: standard change"], kw: ["software center", "install", "approved"],
    setup(w) {
      const u = pick(staffOnly(w));
      this.app = pick(["Zoom Workplace", "Microsoft Visio Viewer"]);
      this.target = u.username;
      return { title: "Need " + this.app + " for a client", requester: u, channel: "Portal",
        body: "A client sends us files and meeting invites that need " + this.app + ". Can you install it?\n\nComputer: " + pcOf(w, u.username).host };
    },
    check(w) {
      return rows([[pcOf(w, this.target).apps.includes(this.app), this.app + " installed from Software Center", this.app + " isn't installed"]]);
    },
    hints: ["Is it in the approved catalog?", "Approved software installs from Software Center.", "Remote in → Software Center → Install."],
    solution: "Remote Desktop → Software Center → Install → Service request, P4 → Resolve.",
    facts: { when: "Our client call is tomorrow.", error: "None.", tried: "I didn't want to download it myself.", fixed: "It's installed, thanks!" },
  });

  // Every ticket with a `sop` name gets a written procedure built from its own solution, so the
  // Procedures page lists it and the result screen links to it.
  T.filter((t) => t.sop && !HTC.sopFor(t.id)).forEach((t, i) => {
    const pri = (t.priorities || [HTC.priorityFor(t.impact, t.urgency)])[0];
    HTC.data.sops.push({
      id: "SOP-" + t.cat.slice(0, 2).toUpperCase() + "-" + (21 + i), tpl: t.id, title: t.sop,
      type: t.type === "request" ? "Service request" : "Incident", priority: pri, outcome: t.escalate ? "Escalate to " + t.escalate : "Resolve",
      policies: t.verify ? ["POL-01", "POL-03"] : ["POL-03"],
      steps: t.solution.split(/\s*→\s*/).map((x) => x.charAt(0).toUpperCase() + x.slice(1) + (/[.!?]$/.test(x) ? "" : ".")),
      note: (t.facts && t.facts.fixed) || "Resolved per procedure.",
    });
  });
})(window.HTC);
