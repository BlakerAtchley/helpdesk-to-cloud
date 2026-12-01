// Linux course, units 3 to 10: the day-to-day work of a junior Linux admin, hands-on practicals, and the capstone.
// Same format as course-linux.js. Extra step fields:
//   why:  a short "why this matters" note shown under the current step
//   file: { path, content, root } for steps done in the nano editor (the hint button can fill it)
// From unit 3 on, setup() puts you in the sudo group, the way the first admin account on Ubuntu is.
(function (HTC) {
  "use strict";
  const L = () => HTC.sim.linux;
  const ran = (last, re) => !!last && re.test(last.cmd);
  const out = (last, re) => !!last && re.test(last.out || "");
  const file = (s, p) => L().stat(s, p);
  const has = (s, p, re) => { const f = file(s, p); return !!f && f.type === "file" && re.test(f.content); };
  const ex = (lines) => `<div class="example">${lines}</div>`;
  const P = "<span class=\"g\">student@web01</span>:~$ ";
  const admin = (s) => L().grantSudo(s);
  const withNginx = (s) => { admin(s); L().install(s, "nginx"); };
  const H = "/home/student";
  // Helpers for the practicals (unit 9).
  const isDir = (s, p) => { const f = file(s, p); return !!f && f.type === "dir"; };
  const names = (s, p) => { const f = file(s, p); return f && f.type === "dir" ? Object.keys(f.children) : []; };
  const allowed = (s, re) => s.fw.rules.some((r) => r.action === "ALLOW" && re.test(String(r.to)));
  const quiet = (s, cmd) => { const was = s.sudoUsed; L().runLine(s, cmd, null, { quiet: true }); s.sudoUsed = was; };

  const units = [
    // ------------------------------------------------------------------ Unit 3
    {
      title: "Unit 3: Users, groups and sudo",
      items: [
        {
          id: "lx-10", kind: "lesson", title: "Root and sudo", minutes: 8,
          obj: "Linux Essentials 5.1 · LFCS users and groups · Security+ least privilege",
          learn: `<p>Every Linux system has one all-powerful account called <strong>root</strong>. Root can read any file, delete anything and change any setting. That's exactly why admins don't log in as root.</p>
<p>Instead you log in as yourself and put <code>sudo</code> ("<strong>s</strong>uper<strong>u</strong>ser <strong>do</strong>") in front of the one command that needs root. Linux checks that you're in the <code>sudo</code> group, asks for <em>your</em> password and records the command in <code>/var/log/auth.log</code>, so there's always a trail of who did what.</p>
${ex(P + "cat /etc/shadow\ncat: /etc/shadow: Permission denied\n" + P + "sudo cat /etc/shadow\n[sudo] password for student:\nroot:$y$j9T$...")}
<p><code>/etc/shadow</code> holds the scrambled (hashed) passwords, so only root may read it. <code>id</code> shows which groups you're in, and <code>sudo -l</code> shows what sudo lets you do.</p>
<div class="callout"><p style="margin:0"><strong>Least privilege:</strong> use sudo for the single command that needs it, not for everything. A typo as root can wipe a server. This is the same idea as Azure's role-based access control: give people the smallest role that does the job.</p></div>
<p>Your lead has just added you to the <code>sudo</code> group on web01. Let's check.</p>`,
          setup: admin,
          steps: [
            { text: "Show your user ID and groups. Look for <code>sudo</code> in the list.", check: (s, l) => ran(l, /^id$/), answer: "id", hint: "Two letters." },
            { text: "Try to read the password file <code>/etc/shadow</code> as yourself.", check: (s, l) => ran(l, /^(cat|head|less)\s+\/etc\/shadow/) && out(l, /denied/), answer: "cat /etc/shadow", hint: "cat the file. It should fail.", why: "You should see Permission denied. That's Linux protecting the password hashes from normal users." },
            { text: "Now read it with sudo.", check: (s, l) => ran(l, /^sudo\s+(cat|head|less)\s+\/etc\/shadow/) && out(l, /root:/), answer: "sudo cat /etc/shadow", hint: "Put sudo in front of the same command (↑ brings it back)." },
            { text: "List what sudo lets you do.", check: (s, l) => ran(l, /^sudo\s+-l$/), answer: "sudo -l", hint: "sudo with the -l (list) option.", why: "(ALL : ALL) ALL means you can run any command as any user. That's a lot of power: treat it with care." },
            { text: "Prove sudo commands run as root: run <code>whoami</code> with sudo.", check: (s, l) => ran(l, /^sudo\s+whoami$/) && out(l, /root/), answer: "sudo whoami", hint: "sudo whoami" },
          ],
        },
        {
          id: "lx-11", kind: "lesson", title: "Creating user accounts", minutes: 10,
          obj: "LFCS users and groups · A+ 220-1202 1.9 (useradd, passwd)",
          learn: `<p>Every person who signs in gets their own account. Sharing one login means you can't tell who did what, and you can't remove one person without locking out everyone.</p>
<p>Accounts are listed in <code>/etc/passwd</code>, one per line, with fields separated by colons:</p>
${ex("student:x:1000:1000::/home/student:/bin/bash\n<span class=\"d\">name : x : user ID : group ID : comment : home folder : shell</span>")}
<p>The <code>x</code> means "the password hash is in /etc/shadow". IDs below 1000 are system accounts for services (like <code>www-data</code> for the web server); real people start at 1000.</p>
<h3>Making a user</h3>
${ex(P + "sudo useradd -m -s /bin/bash jlee\n" + P + "sudo passwd jlee\nNew password:\npasswd: password updated successfully")}
<ul><li><code>-m</code> makes a home folder (<code>/home/jlee</code>). Forget it and the user has nowhere to save files.</li><li><code>-s /bin/bash</code> sets the shell they get when they sign in.</li><li>Until you run <code>passwd</code>, the account has no password and can't sign in.</li></ul>
<p>Ubuntu also has <code>adduser</code>, a friendlier version that asks questions. Scripts and other distributions use <code>useradd</code>, so learn that one.</p>`,
          setup: admin,
          steps: [
            { text: "Find your own line in <code>/etc/passwd</code>.", check: (s, l) => ran(l, /grep\s+student\s+\/etc\/passwd/), answer: "grep student /etc/passwd", hint: "grep for your name in the file." },
            { text: "Create a user <code>jlee</code> with a home folder and the bash shell.", check: (s) => !!s.users.jlee && !!file(s, "/home/jlee") && s.users.jlee.shell === "/bin/bash", answer: "sudo useradd -m -s /bin/bash jlee", hint: "sudo useradd with -m and -s /bin/bash, then the name.", why: "Creating accounts changes /etc/passwd, so it needs sudo." },
            { text: "Give <code>jlee</code> a password.", check: (s) => s.users.jlee && s.users.jlee.pw, answer: "sudo passwd jlee", hint: "sudo passwd and the username." },
            { text: "Check the new account's ID and groups.", check: (s, l) => ran(l, /^id\s+jlee$/), answer: "id jlee", hint: "id followed by the username." },
            { text: "List <code>/home</code> to see the new home folder.", check: (s, l) => ran(l, /^ls(\s+-\w+)*\s+\/home\/?$/), answer: "ls -l /home", hint: "ls the /home folder. -l shows who owns each one." },
          ],
        },
        {
          id: "lx-12", kind: "lesson", title: "Groups", minutes: 9,
          obj: "LFCS users and groups · Security+ access control",
          learn: `<p>Giving rights to people one at a time gets messy fast. Instead you make a <strong>group</strong> (say, <code>developers</code>), give the group access, and add people to it. When someone joins or leaves the team, you change one membership, not twenty files.</p>
<p>This is the same pattern as security groups in Active Directory and Microsoft Entra ID.</p>
${ex(P + "sudo groupadd developers\n" + P + "sudo usermod -aG developers jlee\n" + P + "groups jlee\njlee : jlee developers")}
<div class="callout"><p style="margin:0"><strong>Watch the -a.</strong> <code>usermod -aG</code> <strong>a</strong>dds to the groups list. <code>usermod -G</code> without <code>-a</code> <em>replaces</em> the list, silently removing the user from every other group. That's a classic way to lock someone out of sudo.</p></div>
<p>Groups live in <code>/etc/group</code>: <code>developers:x:1004:jlee</code> means group name, x, group ID, members.</p>`,
          setup: (s) => { admin(s); L().run(s, "sudo useradd -m -s /bin/bash jlee"); s.sudoUsed = false; },
          steps: [
            { text: "Create a group called <code>developers</code>.", check: (s) => s.groupIds.developers != null, answer: "sudo groupadd developers", hint: "sudo groupadd and the name." },
            { text: "Add <code>jlee</code> to <code>developers</code> without removing any other groups.", check: (s) => s.users.jlee && s.users.jlee.groups.includes("developers"), answer: "sudo usermod -aG developers jlee", hint: "usermod with -aG, the group, then the user." },
            { text: "Check <code>jlee</code>'s groups.", check: (s, l) => ran(l, /^(groups|id)\s+jlee$/) && out(l, /developers/), answer: "groups jlee", hint: "groups jlee (or id jlee)." },
            { text: "Find the <code>developers</code> line in <code>/etc/group</code>.", check: (s, l) => ran(l, /grep\s+developers\s+\/etc\/group/), answer: "grep developers /etc/group", hint: "grep the group name in /etc/group." },
          ],
        },
        {
          id: "lx-13", kind: "lesson", title: "Owners and shared folders", minutes: 10,
          obj: "LFCS file permissions · Linux Essentials 5.3",
          learn: `<p>Every file has an <strong>owner</strong> (a user) and a <strong>group</strong>. In <code>ls -l</code> they're the two names after the permissions:</p>
${ex("drwxrwx--- 2 jlee developers 4096 Nov 29 09:14 projects\n<span class=\"d\">         owner ↑   ↑ group</span>")}
<p>Remember the three sets of <code>rwx</code> from Unit 2: <strong>owner</strong>, <strong>group</strong>, <strong>everyone else</strong>. A shared team folder usually looks like the one above: the team (group) can read, write and enter it; everyone else gets nothing.</p>
<h3>Changing owners</h3>
${ex(P + "sudo chown jlee:developers /srv/projects   <span class=\"d\">← user:group</span>\n" + P + "sudo chgrp developers report.txt          <span class=\"d\">← just the group</span>\n" + P + "sudo chown -R jlee /srv/projects           <span class=\"d\">← -R = everything inside too</span>")}
<p>Only root can give a file away, so <code>chown</code> needs sudo. <code>770</code> means owner rwx (7), group rwx (7), others nothing (0).</p>`,
          setup: (s) => { admin(s); L().run(s, "sudo useradd -m -s /bin/bash jlee"); L().run(s, "sudo groupadd developers"); L().run(s, "sudo usermod -aG developers jlee"); s.sudoUsed = false; },
          steps: [
            { text: "Make a folder <code>/srv/projects</code>. You'll need sudo: <code>/srv</code> belongs to root.", check: (s) => { const d = file(s, "/srv/projects"); return !!d && d.type === "dir"; }, answer: "sudo mkdir /srv/projects", hint: "sudo mkdir and the full path." },
            { text: "Make <code>jlee</code> the owner and <code>developers</code> the group.", check: (s) => { const d = file(s, "/srv/projects"); return !!d && d.owner === "jlee" && d.group === "developers"; }, answer: "sudo chown jlee:developers /srv/projects", hint: "chown user:group path, with sudo." },
            { text: "Let the owner and group do everything and shut everyone else out.", check: (s) => { const d = file(s, "/srv/projects"); return !!d && d.mode === "rwxrwx---"; }, answer: "sudo chmod 770 /srv/projects", hint: "7 for owner, 7 for group, 0 for others." },
            { text: "Check your work with a long listing of <code>/srv</code>.", check: (s, l) => ran(l, /^ls\s+-\w*l\w*\s+\/srv\/?$/), answer: "ls -l /srv", hint: "ls -l /srv" },
          ],
        },
        {
          id: "lx-r3", kind: "recap", title: "Recap: users, groups and sudo", minutes: 4,
          obj: "Theory check for this unit",
          questions: [
            { q: "Why do admins use sudo instead of logging in as root?", a: ["It records who ran what and limits root to single commands", "sudo is faster than root", "Root can't run commands", "sudo doesn't need a password"], c: 0, why: "sudo gives an audit trail in auth.log and keeps root power to one command at a time: least privilege." },
            { q: "What does the -m in useradd -m jlee do?", a: ["Creates a home folder", "Makes the user an admin", "Sets a password", "Adds them to every group"], c: 0, why: "-m = make home. Without it /home/jlee doesn't exist." },
            { q: "You run usermod -G developers jlee (no -a). What happens?", a: ["jlee is removed from every other extra group", "jlee is added to developers and keeps other groups", "Nothing, -a is optional", "jlee is deleted"], c: 0, why: "Without -a, -G replaces the whole list. Always use -aG to add." },
            { q: "In drwxrwx--- jlee developers, who can open the folder?", a: ["jlee and members of developers", "Everyone", "Only jlee", "Only root"], c: 0, why: "Owner rwx, group rwx, others ---." },
            { q: "Which file holds the password hashes?", a: ["/etc/shadow", "/etc/passwd", "/etc/group", "/etc/hosts"], c: 0, why: "/etc/passwd is readable by everyone, so the hashes moved to root-only /etc/shadow." },
          ],
        },
        {
          id: "lx-p3", kind: "project", title: "Project: Onboarding and offboarding", minutes: 15,
          obj: "Uses lessons 10 to 13 · Security+ account management",
          brief: `<p><strong>Ticket REQ-2291 from HR:</strong> Maria Garcia starts on the help desk Monday. Tom Smith left the company on Friday.</p>
<ul><li>Create Maria's account as <code>mgarcia</code> with a home folder and bash, and set a password.</li><li>The help desk team needs a shared folder, <code>/srv/helpdesk</code>, that only team members can use. Make a <code>helpdesk</code> group, add Maria to it, and set the folder up.</li><li>Remove Tom's account (<code>tsmith</code>) and his home folder.</li></ul>
<p>Offboarding is a security task: a leaver's account that still works is an open door.</p>`,
          setup: (s) => { admin(s); L().run(s, "sudo useradd -m -s /bin/bash tsmith"); L().run(s, "sudo passwd tsmith"); s.sudoUsed = false; },
          steps: [
            { text: "Create <code>mgarcia</code> with a home folder and bash.", check: (s) => !!s.users.mgarcia && !!file(s, "/home/mgarcia") && s.users.mgarcia.shell === "/bin/bash", answer: "sudo useradd -m -s /bin/bash mgarcia", hint: "Lesson 11." },
            { text: "Set her password.", check: (s) => s.users.mgarcia && s.users.mgarcia.pw, answer: "sudo passwd mgarcia", hint: "sudo passwd mgarcia" },
            { text: "Create the <code>helpdesk</code> group.", check: (s) => s.groupIds.helpdesk != null, answer: "sudo groupadd helpdesk", hint: "Lesson 12." },
            { text: "Add <code>mgarcia</code> to <code>helpdesk</code>.", check: (s) => s.users.mgarcia && s.users.mgarcia.groups.includes("helpdesk"), answer: "sudo usermod -aG helpdesk mgarcia", hint: "Don't forget the -a." },
            { text: "Make the folder <code>/srv/helpdesk</code>.", check: (s) => !!file(s, "/srv/helpdesk"), answer: "sudo mkdir /srv/helpdesk", hint: "sudo mkdir" },
            { text: "Give the folder to group <code>helpdesk</code> (owner can stay root).", check: (s) => { const d = file(s, "/srv/helpdesk"); return !!d && d.group === "helpdesk"; }, answer: "sudo chgrp helpdesk /srv/helpdesk", hint: "chgrp, or chown root:helpdesk." },
            { text: "Set it so owner and group have full access and others have none.", check: (s) => { const d = file(s, "/srv/helpdesk"); return !!d && d.mode === "rwxrwx---"; }, answer: "sudo chmod 770 /srv/helpdesk", hint: "Lesson 13." },
            { text: "Offboard Tom: delete <code>tsmith</code> and his home folder.", check: (s) => !s.users.tsmith && !file(s, "/home/tsmith"), answer: "sudo userdel -r tsmith", hint: "userdel with -r removes the home folder too.", why: "In a real company you'd usually archive the home folder first for records. Here HR has confirmed it can go." },
            { text: "Confirm Tom is gone: search <code>/etc/passwd</code> for him.", check: (s, l) => ran(l, /grep\s+tsmith\s+\/etc\/passwd/) && !(l.out || "").trim(), answer: "grep tsmith /etc/passwd", hint: "grep prints nothing when there's no match. Nothing is good news here." },
          ],
        },
      ],
    },
    // ------------------------------------------------------------------ Unit 4
    {
      title: "Unit 4: Processes and services",
      items: [
        {
          id: "lx-14", kind: "lesson", title: "What's running? ps and top", minutes: 9,
          obj: "LFCS processes · A+ 220-1202 1.9 (ps, top)",
          learn: `<p>Every running program is a <strong>process</strong>, and each one gets a number called a <strong>PID</strong> (process ID). The web server, the SSH server and your own shell are all processes.</p>
${ex(P + "ps aux\nUSER    PID %CPU %MEM ... COMMAND\nroot      1  0.0  0.3 ... /sbin/init\nroot    812  0.0  0.3 ... sshd: /usr/sbin/sshd -D")}
<ul><li><code>ps aux</code> lists <strong>a</strong>ll processes, with the <strong>u</strong>ser, including ones without a terminal (<strong>x</strong>).</li><li><code>%CPU</code> and <code>%MEM</code> show how hard each one works.</li><li>PID 1 is <code>init</code> (systemd): the first process, parent of everything else.</li></ul>
<p>The list is long, so pipe it into <code>grep</code> to find one program, or use <code>pgrep</code> to get just the PID. <code>top</code> shows the busiest processes first, which is the first thing to run when a server feels slow.</p>`,
          setup: admin,
          steps: [
            { text: "List every process.", check: (s, l) => ran(l, /^ps\s+(-?aux|-ef)$/), answer: "ps aux", hint: "ps with aux." },
            { text: "Find just the SSH server process with a pipe.", check: (s, l) => ran(l, /^ps\s+-?aux\s*\|\s*grep\s+sshd?$/), answer: "ps aux | grep sshd", hint: "Pipe ps aux into grep sshd." },
            { text: "Get only the PID of <code>cron</code>.", check: (s, l) => ran(l, /^pgrep\s+cron$/) && out(l, /640/), answer: "pgrep cron", hint: "pgrep and the name." },
            { text: "Show the busiest processes with <code>top</code>.", check: (s, l) => ran(l, /^h?top$/), answer: "top", hint: "Three letters.", why: "The load average shows how busy the server has been over 1, 5 and 15 minutes. Above the number of CPU cores means work is waiting." },
          ],
        },
        {
          id: "lx-15", kind: "lesson", title: "Stopping a runaway process", minutes: 9,
          obj: "LFCS processes · A+ 220-1202 1.9 (kill)",
          learn: `<p>Sometimes a program gets stuck in a loop and eats the CPU. You find its PID and send it a <strong>signal</strong> with <code>kill</code>.</p>
${ex(P + "kill 3100        <span class=\"d\">← politely asks it to stop (signal 15, TERM)</span>\n" + P + "kill -9 3100     <span class=\"d\">← forces it (signal 9, KILL): last resort</span>")}
<p>Always try plain <code>kill</code> first: it lets the program save its work and clean up. <code>kill -9</code> pulls the plug and can leave half-written files.</p>
<p>You can kill your own processes. Killing someone else's needs sudo. <code>pkill NAME</code> kills by name instead of PID, which is handy but can hit more than you meant.</p>`,
          setup: (s) => { admin(s); L().addProc(s, { user: "student", cpu: 98.7, mem: 1.2, cmd: "python3 crunch.py" }); },
          steps: [
            { text: "The server feels slow. Look at the busiest processes.", check: (s, l) => ran(l, /^h?top$/), answer: "top", hint: "top" },
            { text: "Get the PID of the runaway <code>python3</code> script.", check: (s, l) => ran(l, /^(pgrep\s+(python3?|crunch)|ps\s+-?aux\s*\|\s*grep\s+\S+)$/) && out(l, /3100/), answer: "pgrep python3", hint: "pgrep python3, or ps aux | grep crunch." },
            { text: "Stop it politely.", check: (s) => !s.procs.some((p) => p.pid === 3100), answer: "kill 3100", hint: "kill and the PID. It's yours, so no sudo needed." },
            { text: "Check the load is dropping.", check: (s, l) => ran(l, /^(uptime|top)$/), answer: "uptime", hint: "uptime shows the load average." },
          ],
        },
        {
          id: "lx-16", kind: "lesson", title: "Services with systemctl", minutes: 10,
          obj: "LFCS services · AZ-104 VM troubleshooting",
          learn: `<p>A <strong>service</strong> (or daemon) is a program that runs in the background all the time: the SSH server, the web server, cron. On Ubuntu, <strong>systemd</strong> starts and watches them, and you control it with <code>systemctl</code>.</p>
${ex(P + "systemctl status ssh\n● ssh.service - OpenBSD Secure Shell server\n     Loaded: loaded (...; enabled; ...)\n     Active: active (running) since ...")}
<table><tr><td><code>systemctl status NAME</code></td><td>Is it running? Recent log lines.</td></tr>
<tr><td><code>sudo systemctl start / stop / restart NAME</code></td><td>Change it <em>now</em>.</td></tr>
<tr><td><code>sudo systemctl enable / disable NAME</code></td><td>Should it start at <em>boot</em>?</td></tr>
<tr><td><code>systemctl is-active NAME</code></td><td>One-word answer, great for scripts.</td></tr></table>
<div class="callout"><p style="margin:0"><strong>Running and enabled are different.</strong> A service can be running now but disabled (gone after a reboot), or enabled but stopped. When a ticket says "it broke after the reboot", check enabled.</p></div>`,
          setup: admin,
          steps: [
            { text: "Check the status of <code>cron</code>.", check: (s, l) => ran(l, /^systemctl\s+status\s+cron(\.service)?$/), answer: "systemctl status cron", hint: "systemctl status cron" },
            { text: "Stop it.", check: (s) => !s.services.cron.active, answer: "sudo systemctl stop cron", hint: "Changing a service needs sudo." },
            { text: "Ask for a one-word answer: is it active?", check: (s, l) => ran(l, /^systemctl\s+is-active\s+cron/) && out(l, /inactive/), answer: "systemctl is-active cron", hint: "systemctl is-active cron" },
            { text: "Start it again.", check: (s) => s.services.cron.active, answer: "sudo systemctl start cron", hint: "sudo systemctl start cron" },
            { text: "Make sure it starts at boot.", check: (s, l) => ran(l, /^sudo\s+systemctl\s+enable\s+cron/) && s.services.cron.enabled, answer: "sudo systemctl enable cron", hint: "enable, with sudo." },
          ],
        },
        {
          id: "lx-17", kind: "lesson", title: "Service logs with journalctl", minutes: 8,
          obj: "LFCS logging · CySA+ log analysis",
          learn: `<p>systemd keeps a log (the <strong>journal</strong>) of everything services print. When a service won't start, the reason is almost always in there.</p>
${ex(P + "journalctl -u ssh -n 5\n<span class=\"d\">-u = which unit (service), -n = how many lines</span>")}
<p>Other quick health checks you'll use alongside it:</p>
<ul><li><code>systemctl --failed</code> lists services that crashed.</li><li><code>free -h</code> shows memory in human units (Mi, Gi).</li><li><code>uptime</code> shows how long since the last reboot, and the load.</li></ul>`,
          setup: admin,
          steps: [
            { text: "Show the last 5 log lines for the <code>ssh</code> service.", check: (s, l) => ran(l, /^journalctl\s+(-u\s+ssh(\.service)?\s+-n\s*\d+|-n\s*\d+\s+-u\s+ssh(\.service)?)$/), answer: "journalctl -u ssh -n 5", hint: "journalctl with -u ssh and -n 5." },
            { text: "List any failed services.", check: (s, l) => ran(l, /^systemctl\s+--failed$/), answer: "systemctl --failed", hint: "systemctl --failed" },
            { text: "Check memory in human-readable units.", check: (s, l) => ran(l, /^free\s+-h$/), answer: "free -h", hint: "free with -h." },
            { text: "How long has the server been up?", check: (s, l) => ran(l, /^uptime$/), answer: "uptime", hint: "uptime" },
          ],
        },
        {
          id: "lx-r4", kind: "recap", title: "Recap: processes and services", minutes: 4,
          obj: "Theory check for this unit",
          questions: [
            { q: "A program won't stop with kill 2210. What next?", a: ["kill -9 2210", "rm 2210", "systemctl delete 2210", "reboot right away"], c: 0, why: "-9 forces it. Use it only after plain kill fails." },
            { q: "A service is running but stops working after every reboot. What's likely wrong?", a: ["It isn't enabled", "It isn't active", "Its PID is too high", "It needs kill -9"], c: 0, why: "enable = start at boot. start = start now." },
            { q: "Where do you look first when a service fails to start?", a: ["journalctl -u NAME", "ls /home", "free -h", "ps aux"], c: 0, why: "The journal has the error message the service printed." },
            { q: "What is PID 1?", a: ["init (systemd), the first process", "The root user", "Your shell", "The busiest process"], c: 0, why: "systemd starts first and starts everything else." },
          ],
        },
        {
          id: "lx-p4", kind: "project", title: "Project: The website is down", minutes: 15,
          obj: "Uses lessons 14 to 17 · AZ-104 troubleshoot VMs · Network+ 5.x",
          brief: `<p><strong>Incident INC-4410 (High):</strong> "The intranet site on web01 isn't loading for anyone."</p>
<p>web01 runs the <code>nginx</code> web server. Find out why it's down, fix it, and prove the site works. Work like a pro: <em>look</em> before you change anything.</p>`,
          setup: (s) => { admin(s); L().addProc(s, { user: "jlee", cpu: 0.1, mem: 0.4, cmd: "python3 -m http.server 80", port: 80 }); L().install(s, "nginx"); },
          steps: [
            { text: "Check the status of <code>nginx</code>.", check: (s, l) => ran(l, /^systemctl\s+status\s+nginx/), answer: "systemctl status nginx", hint: "Lesson 16." },
            { text: "Read its last 5 log lines to find the error.", check: (s, l) => ran(l, /^journalctl\s+.*-u\s+nginx/) && out(l, /Address already in use/), answer: "journalctl -u nginx -n 5", hint: "Lesson 17.", why: "Address already in use means another program grabbed port 80 first. Two programs can't listen on the same port." },
            { text: "See which program is holding the ports. Only sudo shows the program names.", check: (s, l) => ran(l, /^sudo\s+ss\s+-\w*p/) && out(l, /python3/), answer: "sudo ss -tulpn", hint: "sudo ss -tulpn (t=TCP, u=UDP, l=listening, p=program, n=numbers)." },
            { text: "Find out who started that program and its PID.", check: (s, l) => ran(l, /(ps\s+-?aux\s*\|\s*grep\s+(http|python)|pgrep)/) && out(l, /3100/), answer: "ps aux | grep http.server", hint: "ps aux | grep http.server", why: "It's jlee's test web server, left running on the production port. Worth a word with jlee after the incident." },
            { text: "Stop it. It belongs to jlee, so you'll need sudo.", check: (s) => !s.procs.some((p) => p.pid === 3100), answer: "sudo kill 3100", hint: "sudo kill and the PID." },
            { text: "Restart nginx.", check: (s) => s.services.nginx && s.services.nginx.active, answer: "sudo systemctl restart nginx", hint: "sudo systemctl restart nginx" },
            { text: "Prove the site works by requesting it from the server itself.", check: (s, l) => ran(l, /^curl\s+(http:\/\/)?(localhost|127\.0\.0\.1)/) && out(l, /nginx/i), answer: "curl localhost", hint: "curl localhost" },
          ],
        },
      ],
    },
    // ------------------------------------------------------------------ Unit 5
    {
      title: "Unit 5: Installing software",
      items: [
        {
          id: "lx-18", kind: "lesson", title: "Packages and apt", minutes: 8,
          obj: "LFCS software management · A+ 220-1202 1.9 (apt)",
          learn: `<p>On Linux you don't download installers from websites. Software comes in <strong>packages</strong> from trusted <strong>repositories</strong>, and a <strong>package manager</strong> installs them, along with anything they depend on. Ubuntu's is <code>apt</code>. (Red Hat-style systems use <code>dnf</code>; same idea.)</p>
${ex(P + "sudo apt update          <span class=\"d\">← refresh the list of what's available</span>\n" + P + "apt search firewall      <span class=\"d\">← find a package</span>\n" + P + "apt show nginx           <span class=\"d\">← details about one</span>\n" + P + "apt list --installed     <span class=\"d\">← what's already here</span>")}
<p><code>apt update</code> doesn't install or upgrade anything. It downloads the latest <em>catalog</em>. Run it before installing, or apt may not know about a package or may fetch an old version.</p>`,
          setup: admin,
          steps: [
            { text: "List the packages already installed.", check: (s, l) => ran(l, /^apt\s+list\s+--installed$/), answer: "apt list --installed", hint: "apt list --installed" },
            { text: "Refresh the package catalog.", check: (s) => s.aptUpdated, answer: "sudo apt update", hint: "It changes system files, so it needs sudo." },
            { text: "Search for a web server.", check: (s, l) => ran(l, /^apt\s+search\s+web$/), answer: "apt search web", hint: "apt search web" },
            { text: "Show the details of <code>nginx</code>.", check: (s, l) => ran(l, /^apt\s+show\s+nginx$/), answer: "apt show nginx", hint: "apt show nginx" },
          ],
        },
        {
          id: "lx-19", kind: "lesson", title: "Install and remove", minutes: 8,
          obj: "LFCS software management",
          learn: `<p>Installing and removing need sudo, because they change files everyone uses.</p>
${ex(P + "sudo apt install tree\n" + P + "which tree\n/usr/bin/tree\n" + P + "sudo apt remove tree")}
<p><code>which NAME</code> tells you where a program lives, or prints nothing if it isn't installed. It's a quick way to check before and after.</p>
<p>Every package you install is more code that can have security holes. Install what you need, remove what you don't.</p>`,
          setup: admin,
          steps: [
            { text: "Check whether <code>tree</code> is installed.", check: (s, l) => ran(l, /^which\s+tree$/), answer: "which tree", hint: "which tree. No output means no." },
            { text: "Refresh the catalog first.", check: (s) => s.aptUpdated, answer: "sudo apt update", hint: "sudo apt update" },
            { text: "Install <code>tree</code>.", check: (s) => !!s.pkgs.tree, answer: "sudo apt install tree", hint: "sudo apt install tree" },
            { text: "Try it: draw the tree of <code>/srv</code>.", check: (s, l) => ran(l, /^tree\s+\/srv\/?$/), answer: "tree /srv", hint: "tree /srv" },
            { text: "Remove it again.", check: (s) => !s.pkgs.tree, answer: "sudo apt remove tree", hint: "sudo apt remove tree" },
          ],
        },
        {
          id: "lx-20", kind: "lesson", title: "Installing a web server", minutes: 9,
          obj: "LFCS services · AZ-104 deploy a VM workload",
          learn: `<p>Installing a <em>server</em> package does more than copy files: it creates a service, starts it, and enables it at boot. Install <code>nginx</code> and you have a working web server in seconds.</p>
${ex(P + "sudo apt install nginx\n" + P + "systemctl status nginx\n" + P + "curl localhost\n&lt;h1&gt;Welcome to nginx!&lt;/h1&gt;")}
<p><code>curl</code> requests a web page and prints the HTML. Running it on the server itself tests the web server without any network or firewall in the way. If <code>curl localhost</code> works but users still can't reach the site, look at the network next (Unit 6).</p>
<p>nginx serves files from <code>/var/www/html</code>.</p>`,
          setup: admin,
          steps: [
            { text: "Refresh the catalog.", check: (s) => s.aptUpdated, answer: "sudo apt update", hint: "sudo apt update" },
            { text: "Install <code>nginx</code>.", check: (s) => !!s.pkgs.nginx, answer: "sudo apt install nginx", hint: "sudo apt install nginx" },
            { text: "Check the new service.", check: (s, l) => ran(l, /^systemctl\s+status\s+nginx/), answer: "systemctl status nginx", hint: "systemctl status nginx" },
            { text: "Request the home page.", check: (s, l) => ran(l, /^curl\s+(http:\/\/)?(localhost|127\.0\.0\.1)/) && out(l, /nginx/i), answer: "curl localhost", hint: "curl localhost" },
            { text: "List the folder the site is served from.", check: (s, l) => ran(l, /^ls(\s+-\w+)*\s+\/var\/www\/html\/?$/), answer: "ls /var/www/html", hint: "ls /var/www/html" },
          ],
        },
        {
          id: "lx-21", kind: "lesson", title: "Editing files with nano", minutes: 10,
          obj: "Linux Essentials 3.3 · LFCS editing configuration",
          learn: `<p>Most Linux settings are plain text files, so you'll edit files on servers all the time. <code>nano</code> is the friendliest terminal editor: type <code>nano FILE</code>, edit, then save.</p>
${ex("  GNU nano 7.2            hello.txt\nHello from nano\n\n^O Write Out   ^X Exit   ^K Cut   ^U Paste")}
<p>The <code>^</code> means <kbd>Ctrl</kbd>. <kbd>Ctrl</kbd>+<kbd>O</kbd> saves, <kbd>Ctrl</kbd>+<kbd>X</kbd> exits. In this lab the editor opens over the terminal: type, then press <strong>Save and exit</strong> (or <kbd>Ctrl</kbd>+<kbd>O</kbd>).</p>
<p>Files outside your home folder belong to root, so edit them with <code>sudo nano</code>. (You'll also meet <code>vim</code>, which is powerful but confusing at first. To quit vim: <kbd>Esc</kbd>, then <code>:q!</code>.)</p>`,
          setup: withNginx,
          steps: [
            { text: "Open a new file <code>hello.txt</code> in nano, type <code>Hello from nano</code>, and save.", file: { path: "hello.txt", content: "Hello from nano\n" }, check: (s) => has(s, H + "/hello.txt", /hello from nano/i), answer: "nano hello.txt", hint: "nano hello.txt, type the line, then Save and exit." },
            { text: "Print it to check it saved.", check: (s) => s.lastRead === H + "/hello.txt", answer: "cat hello.txt", hint: "cat hello.txt" },
            { text: "Replace the nginx welcome page: edit <code>/var/www/html/index.html</code> with sudo, and put <code>&lt;h1&gt;web01 is online&lt;/h1&gt;</code> in it.", file: { path: "/var/www/html/index.html", content: "<h1>web01 is online</h1>\n", root: true }, check: (s) => has(s, "/var/www/html/index.html", /web01 is online/i), answer: "sudo nano /var/www/html/index.html", hint: "sudo nano and the full path. Without sudo, saving fails." },
            { text: "Request the page to see your change.", check: (s, l) => ran(l, /^curl\s+(http:\/\/)?(localhost|127\.0\.0\.1)/) && out(l, /web01 is online/i), answer: "curl localhost", hint: "curl localhost" },
          ],
        },
        {
          id: "lx-r5", kind: "recap", title: "Recap: installing software", minutes: 4,
          obj: "Theory check for this unit",
          questions: [
            { q: "What does sudo apt update do?", a: ["Refreshes the list of available packages", "Upgrades every package", "Installs updates for Ubuntu itself", "Removes old packages"], c: 0, why: "update = refresh the catalog. upgrade = actually install newer versions." },
            { q: "Why remove packages you don't use?", a: ["Less software means fewer security holes", "Linux slows down with many packages", "apt has a package limit", "It frees up RAM"], c: 0, why: "Every package is attack surface. Smaller is safer." },
            { q: "curl localhost works but users can't load the site. Where do you look next?", a: ["The network and the firewall", "Reinstall nginx", "The user's password", "/etc/passwd"], c: 0, why: "The web server itself works, so the problem is between users and the server." },
            { q: "How do you save in nano?", a: ["Ctrl+O", "Ctrl+S then :wq", "Esc then :w", "Ctrl+X only"], c: 0, why: "^O = Write Out. ^X exits (and asks to save if you haven't)." },
          ],
        },
        {
          id: "lx-p5", kind: "project", title: "Project: Build the intranet server", minutes: 15,
          obj: "Uses lessons 18 to 21 · CIS benchmark basics",
          brief: `<p><strong>Change request CHG-1187:</strong> Turn web01 into the company intranet server.</p>
<ul><li>Someone installed <code>telnet</code> on this server. Telnet sends passwords in plain text; remove it.</li><li>Install the <code>nginx</code> web server and make sure it starts at boot.</li><li>Put up a home page that says <code>Corp Intranet</code>.</li><li>Prove it works.</li></ul>`,
          setup: (s) => { admin(s); s.pkgs.telnet = true; },
          steps: [
            { text: "Refresh the package catalog.", check: (s) => s.aptUpdated, answer: "sudo apt update", hint: "Lesson 18." },
            { text: "Remove <code>telnet</code>.", check: (s) => !s.pkgs.telnet, answer: "sudo apt remove telnet", hint: "Lesson 19.", why: "Anyone on the network path can read a telnet session, passwords included. SSH replaced it." },
            { text: "Install <code>nginx</code>.", check: (s) => !!s.pkgs.nginx, answer: "sudo apt install nginx", hint: "Lesson 20." },
            { text: "Make sure nginx starts at boot.", check: (s, l) => ran(l, /^(sudo\s+systemctl\s+enable\s+(--now\s+)?nginx|systemctl\s+is-enabled\s+nginx)/) && s.services.nginx && s.services.nginx.enabled, answer: "sudo systemctl enable nginx", hint: "systemctl enable (it may already be, but check or set it)." },
            { text: "Write a home page with <code>Corp Intranet</code> in <code>/var/www/html/index.html</code>.", file: { path: "/var/www/html/index.html", content: "<!DOCTYPE html>\n<html><head><title>Corp Intranet</title></head>\n<body><h1>Corp Intranet</h1><p>Hosted on web01.</p></body></html>\n", root: true }, check: (s) => has(s, "/var/www/html/index.html", /Corp Intranet/), answer: "sudo nano /var/www/html/index.html", hint: "Lesson 21. Remember sudo." },
            { text: "Prove the site serves your page.", check: (s, l) => ran(l, /^curl\s+(http:\/\/)?(localhost|127\.0\.0\.1)/) && out(l, /Corp Intranet/), answer: "curl localhost", hint: "curl localhost" },
            { text: "Double-check telnet is gone from the installed list.", check: (s, l) => ran(l, /(dpkg\s+-l|apt\s+list\s+--installed)\s*\|\s*grep\s+telnet/) && !s.pkgs.telnet, answer: "dpkg -l | grep telnet", hint: "dpkg -l | grep telnet. No output means it's gone." },
          ],
        },
      ],
    },
    // ------------------------------------------------------------------ Unit 6
    {
      title: "Unit 6: Networking and the firewall",
      items: [
        {
          id: "lx-22", kind: "lesson", title: "Your server's address", minutes: 9,
          obj: "LFCS networking · Network+ 1.4 · CCNA 1.10 (verify IP on a host)",
          learn: `<p>Same questions you ask on a Windows PC with <code>ipconfig</code>, different commands:</p>
<table><tr><td><code>ip a</code></td><td>Addresses on each network card (interface)</td></tr>
<tr><td><code>ip -br a</code></td><td>The same, one line each (brief)</td></tr>
<tr><td><code>hostname -I</code></td><td>Just the IP address</td></tr>
<tr><td><code>ip route</code></td><td>Routes, including the default gateway</td></tr>
<tr><td><code>cat /etc/resolv.conf</code></td><td>Which DNS server it asks</td></tr></table>
${ex(P + "ip -br a\nlo       UNKNOWN  127.0.0.1/8\nens33    UP       10.40.12.20/24")}
<p><code>lo</code> is the <strong>loopback</strong>: the server talking to itself (localhost). <code>ens33</code> is the real network card. The <code>/24</code> is the prefix, like a subnet mask of 255.255.255.0 (you met these in the CCNA course).</p>
<p>The old command <code>ifconfig</code> is gone from new Ubuntu installs. Use <code>ip</code>.</p>`,
          setup: admin,
          steps: [
            { text: "Show every interface and its addresses.", check: (s, l) => ran(l, /^ip\s+a(ddr(ess)?)?$/), answer: "ip a", hint: "ip a" },
            { text: "Show the brief version.", check: (s, l) => ran(l, /^ip\s+-br\s+a/), answer: "ip -br a", hint: "ip -br a" },
            { text: "Print just the IP address.", check: (s, l) => ran(l, /^hostname\s+-I$/), answer: "hostname -I", hint: "hostname with a capital -I." },
            { text: "Find the default gateway.", check: (s, l) => ran(l, /^ip\s+r(oute?)?$/), answer: "ip route", hint: "ip route. Look for the line starting with default." },
            { text: "Which DNS server does web01 use?", check: (s) => s.lastRead === "/etc/resolv.conf", answer: "cat /etc/resolv.conf", hint: "cat /etc/resolv.conf" },
          ],
        },
        {
          id: "lx-23", kind: "lesson", title: "Testing connections and DNS", minutes: 9,
          obj: "Network+ 5.5 troubleshooting tools · CCNA 1.10",
          learn: `<p>Troubleshoot from the inside out: can I reach my gateway? Something on the internet by number? Something by name?</p>
${ex(P + "ping -c 4 10.40.12.1     <span class=\"d\">← gateway (my own network)</span>\n" + P + "ping -c 4 8.8.8.8        <span class=\"d\">← internet, by number</span>\n" + P + "ping -c 4 google.com     <span class=\"d\">← internet, by name (needs DNS)</span>")}
<p>On Linux, <code>ping</code> runs forever until you press <kbd>Ctrl</kbd>+<kbd>C</kbd>. <code>-c 4</code> sends 4 and stops, which you'll want in scripts.</p>
<p>If pinging an IP works but a name fails, the problem is DNS. Look a name up directly with <code>dig</code> (detailed) or <code>nslookup</code> (simple, also on Windows). <code>dig +short</code> prints just the answer.</p>`,
          setup: admin,
          steps: [
            { text: "Ping the gateway 4 times.", check: (s, l) => ran(l, /^ping\s+-c\s*\d+\s+10\.40\.12\.1$/), answer: "ping -c 4 10.40.12.1", hint: "ping -c 4 and the gateway from the last lesson." },
            { text: "Ping an internet address by number, 4 times.", check: (s, l) => ran(l, /^ping\s+-c\s*\d+\s+(8\.8\.8\.8|1\.1\.1\.1)$/), answer: "ping -c 4 8.8.8.8", hint: "8.8.8.8 is Google's public DNS server." },
            { text: "Look up <code>google.com</code> with dig.", check: (s, l) => ran(l, /^dig\s+google\.com$/), answer: "dig google.com", hint: "dig google.com. Find the ANSWER SECTION." },
            { text: "Look up the internal name <code>db01.corp.local</code> with nslookup.", check: (s, l) => ran(l, /^nslookup\s+db01\.corp\.local$/), answer: "nslookup db01.corp.local", hint: "nslookup and the name.", why: "The Server line shows which DNS server answered: 10.0.0.10, the company's domain controller." },
          ],
        },
        {
          id: "lx-24", kind: "lesson", title: "Ports and listening services", minutes: 9,
          obj: "Network+ 1.5 ports and protocols · Security+ 4.5",
          learn: `<p>One IP address, many services. Each service listens on a <strong>port</strong>: 22 for SSH, 80 for HTTP, 443 for HTTPS, 21 for FTP. <code>ss</code> lists them:</p>
${ex(P + "sudo ss -tulpn\nState  Local Address:Port  Process\nLISTEN 0.0.0.0:22          users:((\"sshd\",pid=812))\nLISTEN 0.0.0.0:80          users:((\"nginx\",pid=3100))")}
<p><code>-t</code> TCP, <code>-u</code> UDP, <code>-l</code> listening, <code>-p</code> program, <code>-n</code> numbers instead of names. Without sudo you see the ports but not the programs.</p>
<p><code>0.0.0.0</code> means "listening on every address", so anyone who can reach the server can try that port. Every listening port you don't need is an unlocked door: this is one of the first things a security review checks.</p>
<p><code>curl -I</code> fetches only the headers, which shows what's answering on a port.</p>`,
          setup: withNginx,
          steps: [
            { text: "List listening ports.", check: (s, l) => ran(l, /^ss\s+-\w+$/), answer: "ss -tulpn", hint: "ss -tulpn" },
            { text: "Run it again with sudo to see the program names.", check: (s, l) => ran(l, /^sudo\s+ss\s+-\w*p/), answer: "sudo ss -tulpn", hint: "sudo in front." },
            { text: "Ask port 80 for just its headers.", check: (s, l) => ran(l, /^curl\s+-I\s+(http:\/\/)?localhost/) && out(l, /200/), answer: "curl -I localhost", hint: "curl -I localhost" },
            { text: "Try port 8080, where nothing is listening.", check: (s, l) => ran(l, /^curl\s+.*:8080/) && out(l, /Failed to connect|Couldn't connect/), answer: "curl localhost:8080", hint: "curl localhost:8080", why: "Connection refused means nothing is listening there. A timeout instead usually means a firewall is dropping the traffic." },
          ],
        },
        {
          id: "lx-25", kind: "lesson", title: "The ufw firewall", minutes: 10,
          obj: "Security+ 4.5 firewall rules · AZ-104 network security groups",
          learn: `<p>A host firewall decides which incoming connections are allowed. Ubuntu's simple front end is <code>ufw</code> (uncomplicated firewall). It starts turned off.</p>
${ex(P + "sudo ufw allow ssh        <span class=\"d\">← same as 22/tcp</span>\n" + P + "sudo ufw allow 80/tcp\n" + P + "sudo ufw enable\n" + P + "sudo ufw status numbered")}
<p>When enabled, ufw <strong>denies</strong> every incoming connection by default and allows only what you listed. That's the "default deny" rule you'll see everywhere in security, including Azure network security groups.</p>
<div class="callout"><p style="margin:0"><strong>Order matters on a remote server.</strong> Allow SSH <em>before</em> you enable the firewall. Enable first and your own SSH session is cut off, and you're locked out of a server you can't walk up to. In Azure, that means using the serial console to get back in.</p></div>
<p>Remove a rule with <code>sudo ufw delete NUMBER</code> (numbers from <code>status numbered</code>).</p>`,
          setup: withNginx,
          steps: [
            { text: "Check the firewall's status.", check: (s, l) => ran(l, /^sudo\s+ufw\s+status/), answer: "sudo ufw status", hint: "sudo ufw status" },
            { text: "Allow SSH first, so you can't lock yourself out.", check: (s) => s.fw.rules.some((r) => r.to === "22/tcp" && r.action === "ALLOW"), answer: "sudo ufw allow ssh", hint: "sudo ufw allow ssh (or 22/tcp)." },
            { text: "Allow web traffic on port 80.", check: (s) => s.fw.rules.some((r) => r.to === "80/tcp" && r.action === "ALLOW"), answer: "sudo ufw allow 80/tcp", hint: "sudo ufw allow 80/tcp (or http)." },
            { text: "Turn the firewall on.", check: (s) => s.fw.enabled, answer: "sudo ufw enable", hint: "sudo ufw enable" },
            { text: "Show the rules with their numbers.", check: (s, l) => ran(l, /^sudo\s+ufw\s+status\s+numbered$/), answer: "sudo ufw status numbered", hint: "sudo ufw status numbered" },
          ],
        },
        {
          id: "lx-r6", kind: "recap", title: "Recap: networking and the firewall", minutes: 4,
          obj: "Theory check for this unit",
          questions: [
            { q: "ping 8.8.8.8 works but ping google.com fails. What's broken?", a: ["DNS", "The network card", "The default gateway", "The firewall on google.com"], c: 0, why: "Reaching an IP proves routing works. Failing only by name points at name resolution." },
            { q: "What does 0.0.0.0:21 in ss output mean?", a: ["Something is listening for FTP on every address", "Port 21 is blocked", "FTP is disabled", "Only localhost can use FTP"], c: 0, why: "0.0.0.0 = all addresses. 21 = FTP." },
            { q: "Configuring ufw on a remote server, what must come first?", a: ["Allow SSH (22/tcp)", "ufw enable", "ufw default deny", "Reboot"], c: 0, why: "Enabling before allowing SSH cuts off your own connection." },
            { q: "Which replaces ifconfig on modern Ubuntu?", a: ["ip a", "ipconfig", "netstat", "ifup"], c: 0, why: "ip is from iproute2; ifconfig came from the retired net-tools." },
            { q: "curl to a port says Connection refused. Most likely?", a: ["Nothing is listening on that port", "A firewall is silently dropping packets", "DNS failed", "The server is off"], c: 0, why: "Refused is an active answer: the host is up, the port is closed. A firewall drop usually causes a timeout." },
          ],
        },
        {
          id: "lx-p6", kind: "project", title: "Project: Lock down web01", minutes: 15,
          obj: "Uses lessons 22 to 25 · Security+ 4.5 hardening · CIS benchmark",
          brief: `<p><strong>Audit finding AUD-207:</strong> "web01 has unnecessary services listening and no host firewall."</p>
<p>web01 should offer exactly two things to the network: SSH for admins and the website. Find what's listening, remove what doesn't belong, and put a default-deny firewall in front of the rest.</p>`,
          setup: (s) => { withNginx(s); L().install(s, "vsftpd"); },
          steps: [
            { text: "List what's listening, with program names.", check: (s, l) => ran(l, /^sudo\s+ss\s+-\w*p/) && out(l, /:21\b/), answer: "sudo ss -tulpn", hint: "Lesson 24.", why: "Port 21 is FTP (vsftpd). FTP sends passwords in plain text and isn't needed on a web server." },
            { text: "Remove the FTP server package <code>vsftpd</code>.", check: (s) => !s.pkgs.vsftpd, answer: "sudo apt remove vsftpd", hint: "Unit 5: sudo apt remove." },
            { text: "Allow SSH in the firewall.", check: (s) => s.fw.rules.some((r) => r.to === "22/tcp" && r.action === "ALLOW"), answer: "sudo ufw allow ssh", hint: "Lesson 25. SSH first!" },
            { text: "Allow HTTP.", check: (s) => s.fw.rules.some((r) => r.to === "80/tcp" && r.action === "ALLOW"), answer: "sudo ufw allow 80/tcp", hint: "sudo ufw allow 80/tcp" },
            { text: "Enable the firewall.", check: (s) => s.fw.enabled && s.fw.rules.some((r) => r.to === "22/tcp"), answer: "sudo ufw enable", hint: "sudo ufw enable" },
            { text: "Show the detailed status, including the default policy.", check: (s, l) => ran(l, /^sudo\s+ufw\s+status\s+verbose$/) && out(l, /deny \(incoming\)/), answer: "sudo ufw status verbose", hint: "sudo ufw status verbose" },
            { text: "Check only 22 and 80 are left listening.", check: (s, l) => ran(l, /^(sudo\s+)?ss\s+-\w+/) && !out(l, /:21\b/) && out(l, /:80\b/), answer: "sudo ss -tulpn", hint: "Run ss again." },
          ],
        },
      ],
    },
    // ------------------------------------------------------------------ Unit 7
    {
      title: "Unit 7: Shell scripting",
      items: [
        {
          id: "lx-26", kind: "lesson", title: "Variables", minutes: 8,
          obj: "LFCS shell scripting · Linux Essentials 3.3",
          learn: `<p>A <strong>variable</strong> is a name that holds a value. Set one with <code>NAME=value</code> (no spaces around the <code>=</code>!) and use it with a <code>$</code> in front.</p>
${ex(P + "SERVER=web01\n" + P + "echo \"Checking $SERVER\"\nChecking web01")}
<p>Linux sets some for you: <code>$USER</code>, <code>$HOME</code>, <code>$PWD</code>.</p>
<h3>Command substitution</h3>
<p><code>$(command)</code> runs a command and drops its output into the line. It's how scripts build file names with dates:</p>
${ex(P + "echo \"Today is $(date +%F)\"\nToday is 2026-11-29")}
<p><code>date +%F</code> prints the date as year-month-day, which sorts correctly in file lists.</p>
<div class="callout"><p style="margin:0">Double quotes <code>"..."</code> expand variables. Single quotes <code>'...'</code> print exactly what you typed: <code>echo '$HOME'</code> prints <code>$HOME</code>.</p></div>`,
          setup: admin,
          steps: [
            { text: "Set a variable <code>SERVER</code> to <code>web01</code>.", check: (s) => s.vars.SERVER === "web01", answer: "SERVER=web01", hint: "SERVER=web01, with no spaces." },
            { text: "Print <code>Checking web01</code> using the variable.", check: (s, l) => ran(l, /^echo\s+.*\$\{?SERVER/) && out(l, /Checking web01/), answer: 'echo "Checking $SERVER"', hint: 'echo "Checking $SERVER"' },
            { text: "Print your home folder from the built-in variable.", check: (s, l) => ran(l, /^echo\s+.*\$\{?HOME/) && out(l, /\/home\/student/), answer: "echo $HOME", hint: "echo $HOME" },
            { text: "Print <code>Today is</code> followed by the date, using <code>$(date +%F)</code>.", check: (s, l) => ran(l, /\$\(date\s+\+%F\)/) && out(l, /Today is \d{4}-\d\d-\d\d/), answer: 'echo "Today is $(date +%F)"', hint: 'echo "Today is $(date +%F)"' },
          ],
        },
        {
          id: "lx-27", kind: "lesson", title: "Your first script", minutes: 10,
          obj: "LFCS shell scripting",
          learn: `<p>A <strong>script</strong> is a text file of commands that run top to bottom. Anything you type more than twice is a candidate for a script.</p>
${ex("#!/bin/bash\n# hello.sh - say hello\necho \"Hello from $(hostname)\"")}
<ul><li>Line 1, the <strong>shebang</strong> <code>#!/bin/bash</code>, says which program runs the file.</li><li>Lines starting with <code>#</code> are comments for humans.</li></ul>
<p>Two ways to run it:</p>
${ex(P + "bash hello.sh              <span class=\"d\">← works any time</span>\n" + P + "chmod +x hello.sh\n" + P + "./hello.sh                 <span class=\"d\">← once it's executable</span>")}
<p>The <code>./</code> means "in this folder". Linux doesn't look in the current folder for programs unless you say so: a security feature that stops a planted file from running by accident.</p>`,
          setup: admin,
          steps: [
            { text: "Create <code>hello.sh</code> in nano with a shebang, a comment, and a line that prints <code>Hello from</code> and the hostname.", file: { path: "hello.sh", content: "#!/bin/bash\n# hello.sh - say hello\necho \"Hello from $(hostname)\"\n" }, check: (s) => has(s, H + "/hello.sh", /^#!\/bin\/(ba)?sh[\s\S]*echo/), answer: "nano hello.sh", hint: "nano hello.sh. Line 1: #!/bin/bash. Then echo \"Hello from $(hostname)\"" },
            { text: "Run it with bash.", check: (s, l) => ran(l, /^(ba)?sh\s+hello\.sh$/) && out(l, /Hello from web01/), answer: "bash hello.sh", hint: "bash hello.sh" },
            { text: "Try running it directly with <code>./hello.sh</code>.", check: (s, l) => ran(l, /^\.\/hello\.sh$/), answer: "./hello.sh", hint: "./hello.sh", why: "Permission denied: new files aren't executable. That's what the next step fixes." },
            { text: "Make it executable.", check: (s) => { const f = file(s, H + "/hello.sh"); return !!f && f.mode[2] === "x"; }, answer: "chmod +x hello.sh", hint: "chmod +x hello.sh" },
            { text: "Run it directly now.", check: (s, l) => ran(l, /^\.\/hello\.sh$/) && out(l, /Hello from web01/), answer: "./hello.sh", hint: "./hello.sh" },
          ],
        },
        {
          id: "lx-28", kind: "lesson", title: "Decisions with if", minutes: 10,
          obj: "LFCS shell scripting",
          learn: `<p>Every command finishes with an <strong>exit code</strong>: <code>0</code> means success, anything else means a problem. <code>echo $?</code> shows the last one. <code>if</code> runs a command and checks that code:</p>
${ex("if systemctl is-active --quiet ssh; then\n  echo \"ssh is running\"\nelse\n  echo \"ssh is DOWN\"\nfi")}
<ul><li><code>--quiet</code> makes systemctl print nothing; we only want the exit code.</li><li><code>then</code> starts the "yes" part, <code>else</code> the "no" part, and <code>fi</code> ("if" backwards) ends it.</li></ul>
<p>To compare values, use <code>[ ]</code> with spaces inside the brackets:</p>
${ex("if [ -f /etc/hostname ]; then echo \"file exists\"; fi\nif [ \"$USER\" = \"root\" ]; then echo \"careful!\"; fi\nif [ $COUNT -gt 5 ]; then echo \"too many\"; fi")}
<p><code>-f</code> file exists, <code>-d</code> folder exists, <code>-z</code> empty text, <code>-gt</code>/<code>-lt</code>/<code>-eq</code> greater than / less than / equal for numbers.</p>`,
          setup: admin,
          steps: [
            { text: "Run <code>systemctl is-active ssh</code>, then on the next line print its exit code with <code>echo $?</code>.", check: (s, l) => ran(l, /^echo\s+\$\?$/) && out(l, /^0$/m), answer: "systemctl is-active ssh   then   echo $?", hint: "Two commands, one after the other. 0 means success." },
            { text: "Write <code>check.sh</code> that prints <code>ssh is running</code> or <code>ssh is DOWN</code>.", file: { path: "check.sh", content: "#!/bin/bash\n# check.sh - is ssh up?\nif systemctl is-active --quiet ssh; then\n  echo \"ssh is running\"\nelse\n  echo \"ssh is DOWN\"\nfi\n" }, check: (s) => has(s, H + "/check.sh", /if[\s\S]*then[\s\S]*else[\s\S]*fi/), answer: "nano check.sh", hint: "Copy the example from the Lesson tab." },
            { text: "Run it.", check: (s, l) => ran(l, /^(bash\s+|\.\/)check\.sh$/) && out(l, /ssh is running/), answer: "bash check.sh", hint: "bash check.sh" },
            { text: "Stop ssh to test the other branch.", check: (s) => !s.services.ssh.active, answer: "sudo systemctl stop ssh", hint: "sudo systemctl stop ssh", why: "On a real remote server this would cut you off. The lab keeps you connected." },
            { text: "Run the script again.", check: (s, l) => ran(l, /^(bash\s+|\.\/)check\.sh$/) && out(l, /ssh is DOWN/), answer: "bash check.sh", hint: "↑ brings it back." },
            { text: "Start ssh again.", check: (s) => s.services.ssh.active, answer: "sudo systemctl start ssh", hint: "sudo systemctl start ssh" },
          ],
        },
        {
          id: "lx-29", kind: "lesson", title: "Loops and arguments", minutes: 10,
          obj: "LFCS shell scripting",
          learn: `<p>A <code>for</code> loop repeats commands for each item in a list:</p>
${ex("for svc in ssh cron rsyslog; do\n  echo \"$svc: $(systemctl is-active $svc)\"\ndone")}
${ex("ssh: active\ncron: active\nrsyslog: active")}
<p>The loop sets <code>$svc</code> to each word in turn. <code>do</code> and <code>done</code> wrap the body.</p>
<h3>Arguments</h3>
<p>Words after the script name are <strong>arguments</strong>: <code>$1</code> is the first, <code>$2</code> the second, <code>$#</code> how many. They make one script useful for many jobs:</p>
${ex(P + "bash greet.sh Sam\nHello, Sam")}`,
          setup: admin,
          steps: [
            { text: "Write <code>services.sh</code> that loops over <code>ssh cron rsyslog</code> and prints each one's state.", file: { path: "services.sh", content: "#!/bin/bash\n# services.sh - show the state of key services\nfor svc in ssh cron rsyslog; do\n  echo \"$svc: $(systemctl is-active $svc)\"\ndone\n" }, check: (s) => has(s, H + "/services.sh", /for\s+\w+\s+in[\s\S]*do[\s\S]*done/), answer: "nano services.sh", hint: "Copy the loop from the Lesson tab." },
            { text: "Run it.", check: (s, l) => ran(l, /^(bash\s+|\.\/)services\.sh$/) && out(l, /ssh: active/) && out(l, /rsyslog: active/), answer: "bash services.sh", hint: "bash services.sh" },
            { text: "Write <code>greet.sh</code> that prints <code>Hello,</code> and its first argument.", file: { path: "greet.sh", content: "#!/bin/bash\necho \"Hello, $1\"\n" }, check: (s) => has(s, H + "/greet.sh", /\$1/), answer: "nano greet.sh", hint: 'One line after the shebang: echo "Hello, $1"' },
            { text: "Run it with the argument <code>Sam</code>.", check: (s, l) => ran(l, /^(bash\s+|\.\/)greet\.sh\s+Sam$/) && out(l, /Hello, Sam/), answer: "bash greet.sh Sam", hint: "bash greet.sh Sam" },
          ],
        },
        {
          id: "lx-r7", kind: "recap", title: "Recap: shell scripting", minutes: 4,
          obj: "Theory check for this unit",
          questions: [
            { q: "Which line sets a variable correctly?", a: ["NAME=web01", "NAME = web01", "$NAME=web01", "set NAME web01"], c: 0, why: "No spaces around =, and no $ when setting." },
            { q: "What exit code means success?", a: ["0", "1", "100", "-1"], c: 0, why: "0 = OK. Any other number is an error code." },
            { q: "./backup.sh says Permission denied. Fix?", a: ["chmod +x backup.sh", "sudo ./backup.sh", "rename it backup", "chown root backup.sh"], c: 0, why: "Scripts need the execute bit to be run directly." },
            { q: "In bash deploy.sh web01 db01, what is $2?", a: ["db01", "web01", "deploy.sh", "2"], c: 0, why: "$1 is the first argument, $2 the second. $0 is the script name." },
            { q: "What does $(date +%F) do inside a command?", a: ["Runs date and inserts its output", "Prints the text $(date +%F)", "Sets a variable named date", "Schedules the command"], c: 0, why: "That's command substitution." },
          ],
        },
        {
          id: "lx-p7", kind: "project", title: "Project: Morning health-check script", minutes: 18,
          obj: "Uses lessons 26 to 29 · Azure automation mindset",
          brief: `<p>Every morning your lead runs the same checks on web01 by hand. Automate it.</p>
<p>Write <code>~/morning.sh</code> that prints: the server name and date, the uptime, the disk use of the main disk, whether <code>ssh</code>, <code>cron</code> and <code>nginx</code> are up (OK or DOWN for each), and the number of failed logins in <code>/var/log/auth.log</code>. Then save today's report to a file.</p>
<p>This is the same thinking behind Azure Automation runbooks and Azure Monitor: computers check, humans read the results.</p>`,
          setup: withNginx,
          steps: [
            { text: "Write <code>morning.sh</code> in nano. You'll need: a shebang, <code>$(hostname)</code> and <code>$(date +%F)</code>, <code>uptime</code>, <code>df -h</code>, a <code>for</code> loop with an <code>if</code>, and <code>grep -c</code>.", file: { path: "morning.sh", content: "#!/bin/bash\n# morning.sh - daily health check for web01\necho \"== $(hostname) on $(date +%F) ==\"\nuptime\ndf -h | grep sda2\nfor svc in ssh cron nginx; do\n  if systemctl is-active --quiet $svc; then\n    echo \"$svc OK\"\n  else\n    echo \"$svc DOWN\"\n  fi\ndone\necho \"Failed logins: $(grep -c Failed /var/log/auth.log)\"\n" }, check: (s) => has(s, H + "/morning.sh", /for[\s\S]*if[\s\S]*is-active[\s\S]*grep\s+-c\s+Failed/), answer: "nano morning.sh", hint: "Build it from lessons 26 to 29. Your hints toggle can fill a full example." },
            { text: "Make it executable.", check: (s) => { const f = file(s, H + "/morning.sh"); return !!f && f.mode[2] === "x"; }, answer: "chmod +x morning.sh", hint: "chmod +x" },
            { text: "Run it and read the report.", check: (s, l) => ran(l, /^(bash\s+|\.\/)morning\.sh$/) && out(l, /nginx OK/) && out(l, /Failed logins: 7/), answer: "./morning.sh", hint: "./morning.sh. All three services should say OK, and there should be 7 failed logins." },
            { text: "Save today's report to <code>~/morning-report.txt</code>.", check: (s) => has(s, H + "/morning-report.txt", /nginx OK/), answer: "./morning.sh > ~/morning-report.txt", hint: "Redirect the output with >." },
            { text: "Print the saved report.", check: (s) => s.lastRead === H + "/morning-report.txt", answer: "cat ~/morning-report.txt", hint: "cat it." },
          ],
        },
      ],
    },
    // ------------------------------------------------------------------ Unit 8
    {
      title: "Unit 8: Files, disks, backups and scheduling",
      items: [
        {
          id: "lx-30", kind: "lesson", title: "Finding files", minutes: 9,
          obj: "LFCS essential commands · Linux Essentials 3.2",
          learn: `<p><code>find</code> searches a folder and everything below it:</p>
${ex(P + "find /srv -name \"*.txt\"       <span class=\"d\">← by name (* = anything)</span>\n" + P + "find /var/log -type f          <span class=\"d\">← only files (d = folders)</span>\n" + P + "find ~ -size +1M               <span class=\"d\">← bigger than 1 MB</span>")}
<p>Quote the pattern (<code>"*.txt"</code>) so the shell passes the <code>*</code> to find instead of expanding it itself.</p>
<p>To search inside files instead of by name, use <code>grep -r</code> (recursive). Security analysts use it constantly: "which logs mention this attacker's IP?"</p>
${ex(P + "grep -r 203.0.113.45 /var/log\n/var/log/auth.log:Nov 28 06:40:17 ... from 203.0.113.45 ...")}`,
          setup: admin,
          steps: [
            { text: "Find every <code>.txt</code> file under <code>/srv</code>.", check: (s, l) => ran(l, /^find\s+\/srv\/?\s+-i?name\s+["']?\*\.txt["']?$/) && out(l, /contacts\.txt/), answer: 'find /srv -name "*.txt"', hint: 'find /srv -name "*.txt"' },
            { text: "List only the files (not folders) under <code>/var/log</code>.", check: (s, l) => ran(l, /^find\s+\/var\/log\/?\s+-type\s+f$/), answer: "find /var/log -type f", hint: "-type f" },
            { text: "Find your own <code>.txt</code> files: search your home folder.", check: (s, l) => ran(l, /^find\s+(~|\/home\/student|\.)\/?\s+-i?name\s+["']?\*\.txt["']?$/) && out(l, /notes\.txt/), answer: 'find ~ -name "*.txt"', hint: "~ means your home folder." },
            { text: "Which files under <code>/var/log</code> mention <code>203.0.113.45</code>?", check: (s, l) => ran(l, /^grep\s+-\w*r\w*\s+203\.0\.113\.45\s+\/var\/log/) && out(l, /auth\.log/), answer: "grep -r 203.0.113.45 /var/log", hint: "grep -r, the IP, then the folder." },
          ],
        },
        {
          id: "lx-31", kind: "lesson", title: "Disk space", minutes: 8,
          obj: "LFCS storage · AZ-104 VM disks",
          learn: `<p>A full disk is one of the most common reasons a server stops working: logs can't be written, databases crash, updates fail.</p>
${ex(P + "df -h\nFilesystem  Size  Used Avail Use% Mounted on\n/dev/sda2    40G   12G   28G  29% /")}
<p><code>df</code> (<strong>d</strong>isk <strong>f</strong>ree) shows each disk. <code>du</code> (<strong>d</strong>isk <strong>u</strong>sage) shows how much a folder uses. Both take <code>-h</code> for human units; <code>du -s</code> gives one <strong>s</strong>ummary line.</p>
${ex(P + "du -sh /var/log\n" + P + "find ~ -size +1M")}
<p>The usual hunt: <code>df -h</code> to see which disk is full, <code>du -sh</code> on folders to see what's big, <code>find -size</code> to find the actual files. In Azure, you'd also watch the disk metrics in Azure Monitor.</p>`,
          setup: (s) => { admin(s); L().put(s, H + "/downloads/old-backup.tar", "x".repeat(3 * 1048576)); },
          steps: [
            { text: "Show free space on every disk.", check: (s, l) => ran(l, /^df\s+-h$/), answer: "df -h", hint: "df -h" },
            { text: "How much does your home folder use?", check: (s, l) => ran(l, /^du\s+-\w*s\w*\s+(~|\/home\/student)\/?$/), answer: "du -sh ~", hint: "du -sh ~" },
            { text: "Find files in your home bigger than 1 MB.", check: (s, l) => ran(l, /^find\s+(~|\/home\/student|\.)\/?\s+-size\s+\+1M$/) && out(l, /old-backup\.tar/), answer: "find ~ -size +1M", hint: "find ~ -size +1M" },
            { text: "That's an old backup nobody needs. Delete it.", check: (s) => !file(s, H + "/downloads/old-backup.tar"), answer: "rm ~/downloads/old-backup.tar", hint: "rm and the path find showed you." },
          ],
        },
        {
          id: "lx-32", kind: "lesson", title: "Archives with tar", minutes: 10,
          obj: "LFCS archiving and backup · A+ 220-1202 backup methods",
          learn: `<p><code>tar</code> bundles many files into one archive; with <code>z</code> it's also compressed (gzip). A <code>.tar.gz</code> file is Linux's version of a zip file.</p>
${ex(P + "tar -czvf docs.tar.gz documents      <span class=\"d\">← create</span>\n" + P + "tar -tzf docs.tar.gz                 <span class=\"d\">← list what's inside</span>\n" + P + "tar -xzf docs.tar.gz -C restore      <span class=\"d\">← extract into restore/</span>")}
<p>Read the letters: <strong>c</strong>reate, <strong>t</strong> list, e<strong>x</strong>tract, <strong>z</strong> gzip, <strong>v</strong> verbose (show names), <strong>f</strong> the next word is the archive file.</p>
<div class="callout"><p style="margin:0">A backup you've never restored is a hope, not a backup. Always test that you can get files back out.</p></div>`,
          setup: admin,
          steps: [
            { text: "Archive your <code>documents</code> folder into <code>docs.tar.gz</code>.", check: (s) => has(s, H + "/docs.tar.gz", /^TARGZ1/), answer: "tar -czvf docs.tar.gz documents", hint: "tar -czvf docs.tar.gz documents" },
            { text: "List what's inside the archive.", check: (s, l) => ran(l, /^tar\s+-?t\w*\s+docs\.tar\.gz$/) && out(l, /notes\.txt/), answer: "tar -tzf docs.tar.gz", hint: "tar -tzf docs.tar.gz" },
            { text: "Make a folder called <code>restore</code>.", check: (s) => !!file(s, H + "/restore"), answer: "mkdir restore", hint: "mkdir restore" },
            { text: "Test the backup: extract it into <code>restore</code>.", check: (s) => !!file(s, H + "/restore/documents/notes.txt"), answer: "tar -xzf docs.tar.gz -C restore", hint: "tar -xzf docs.tar.gz -C restore" },
            { text: "Check the restored files are there.", check: (s, l) => ran(l, /^ls(\s+-\w+)*\s+restore\/documents\/?$/), answer: "ls restore/documents", hint: "ls restore/documents" },
          ],
        },
        {
          id: "lx-33", kind: "lesson", title: "Scheduling with cron", minutes: 10,
          obj: "LFCS scheduling · A+ 220-1202 scheduled tasks",
          learn: `<p><strong>cron</strong> runs commands on a schedule: nightly backups, weekly reports, log clean-ups. Each user has a <strong>crontab</strong> (cron table). One line per job:</p>
${ex("0 2 * * * /home/student/backup.sh\n<span class=\"d\">│ │ │ │ │\n│ │ │ │ └ day of week (0-6, Sunday = 0)\n│ │ │ └── month (1-12)\n│ │ └──── day of month (1-31)\n│ └────── hour (0-23)\n└──────── minute (0-59)</span>")}
<p><code>*</code> means "every". So the line above runs at 2:00 every night. More examples:</p>
<table><tr><td><code>*/15 * * * *</code></td><td>every 15 minutes</td></tr><tr><td><code>0 8 * * 1-5</code></td><td>8:00 on weekdays</td></tr><tr><td><code>0 0 1 * *</code></td><td>midnight on the 1st of the month</td></tr></table>
<p><code>crontab -l</code> lists your jobs; <code>crontab -e</code> edits them. Use full paths: cron doesn't start in your home folder. (Windows has Task Scheduler; Azure has Automation schedules. Same idea.)</p>`,
          setup: admin,
          steps: [
            { text: "List your cron jobs. (There aren't any yet.)", check: (s, l) => ran(l, /^crontab\s+-l$/), answer: "crontab -l", hint: "crontab -l" },
            { text: "Edit your crontab and add a job that runs <code>/home/student/backup.sh</code> at 2:00 every night.", file: { path: "crontab", content: "# m h  dom mon dow   command\n0 2 * * * /home/student/backup.sh\n" }, check: (s) => /^\s*0\s+2\s+\*\s+\*\s+\*\s+\/home\/student\/backup\.sh/m.test(s.crontab), answer: "crontab -e", hint: "crontab -e, then add: 0 2 * * * /home/student/backup.sh" },
            { text: "List your jobs again to confirm.", check: (s, l) => ran(l, /^crontab\s+-l$/) && out(l, /backup\.sh/), answer: "crontab -l", hint: "crontab -l" },
            { text: "Print a dated file name the way a backup script would: <code>backup-</code>, the date, <code>.tar.gz</code>.", check: (s, l) => ran(l, /\$\(date\s+\+%F\)/) && out(l, /backup-\d{4}-\d\d-\d\d\.tar\.gz/), answer: "echo backup-$(date +%F).tar.gz", hint: "echo backup-$(date +%F).tar.gz" },
          ],
        },
        {
          id: "lx-r8", kind: "recap", title: "Recap: files, disks, backups and scheduling", minutes: 4,
          obj: "Theory check for this unit",
          questions: [
            { q: "What does the cron line 30 6 * * 1 do?", a: ["Runs at 6:30 every Monday", "Runs at 30 past every hour on day 6", "Runs on June 30", "Runs every 30 minutes"], c: 0, why: "minute 30, hour 6, any day, any month, weekday 1 = Monday." },
            { q: "The server's disk is full. First command?", a: ["df -h", "rm -rf /var", "free -h", "tar -czf"], c: 0, why: "df shows which disk is full before you go hunting." },
            { q: "In tar -czf, what is the f for?", a: ["The next word is the archive file name", "Force", "Find", "Folder"], c: 0, why: "f = file. Put it last in the letters, right before the archive name." },
            { q: "Why test-restore a backup?", a: ["To prove the files can actually come back", "To make it smaller", "cron requires it", "To encrypt it"], c: 0, why: "Untested backups often turn out to be empty, partial or unreadable." },
            { q: "grep -r ERROR /var/log searches…", a: ["Inside every file under /var/log", "Only file names", "Only /var/log/syslog", "The ERROR folder"], c: 0, why: "-r = recursive: every file, every subfolder." },
          ],
        },
        {
          id: "lx-p8", kind: "project", title: "Project: Nightly backups", minutes: 18,
          obj: "Uses lessons 26 to 33 · AZ-104 backup mindset",
          brief: `<p><strong>Change request CHG-1201:</strong> web01 has no backups. Set up a nightly backup of the website (<code>/var/www/html</code>) and the hand-off notes (<code>/srv/handoff</code>).</p>
<ul><li>Write <code>~/backup.sh</code> that creates <code>/var/backups/web01-DATE.tar.gz</code> (DATE from <code>date +%F</code>).</li><li><code>/var/backups</code> belongs to root; give it to <code>student</code> so the script can write there without sudo.</li><li>Run it once, check the archive, then schedule it for 2:00 every night.</li></ul>
<p>Azure Backup does this for whole VMs, but you'll still write small backup scripts for app data.</p>`,
          setup: withNginx,
          steps: [
            { text: "Write <code>backup.sh</code> using variables for the folder and file name, and <code>tar -czf</code>.", file: { path: "backup.sh", content: "#!/bin/bash\n# backup.sh - archive the website and hand-off notes\nDEST=/var/backups\nFILE=$DEST/web01-$(date +%F).tar.gz\ntar -czf $FILE /var/www/html /srv/handoff\necho \"Backup written to $FILE\"\n" }, check: (s) => has(s, H + "/backup.sh", /tar\s+-?c\w*f[\s\S]*\/var\/www\/html[\s\S]*\/srv\/handoff|tar\s+-?c\w*f[\s\S]*\/srv\/handoff[\s\S]*\/var\/www\/html/) && has(s, H + "/backup.sh", /date\s+\+%F/), answer: "nano backup.sh", hint: "Lessons 26 and 32. The hints toggle can fill a full example." },
            { text: "Make it executable.", check: (s) => { const f = file(s, H + "/backup.sh"); return !!f && f.mode[2] === "x"; }, answer: "chmod +x backup.sh", hint: "chmod +x backup.sh" },
            { text: "Give <code>/var/backups</code> to student.", check: (s) => { const d = file(s, "/var/backups"); return !!d && d.owner === "student"; }, answer: "sudo chown student:student /var/backups", hint: "sudo chown student:student /var/backups" },
            { text: "Run the backup.", check: (s) => { const d = file(s, "/var/backups"); return !!d && Object.keys(d.children).some((k) => /^web01-\d{4}-\d\d-\d\d\.tar\.gz$/.test(k)); }, answer: "./backup.sh", hint: "./backup.sh" },
            { text: "List <code>/var/backups</code> with sizes.", check: (s, l) => ran(l, /^ls\s+-\w*l\w*\s+\/var\/backups\/?$/) && out(l, /web01-/), answer: "ls -lh /var/backups", hint: "ls -lh /var/backups" },
            { text: "Schedule it for 2:00 every night.", file: { path: "crontab", content: "# m h  dom mon dow   command\n0 2 * * * /home/student/backup.sh\n" }, check: (s) => /^\s*0\s+2\s+\*\s+\*\s+\*\s+\/home\/student\/backup\.sh/m.test(s.crontab), answer: "crontab -e", hint: "crontab -e: 0 2 * * * /home/student/backup.sh (full path!)" },
            { text: "Confirm the schedule.", check: (s, l) => ran(l, /^crontab\s+-l$/) && out(l, /backup\.sh/), answer: "crontab -l", hint: "crontab -l" },
          ],
        },
      ],
    },
    // ------------------------------------------------------------------ Unit 9: practicals
    // Hands-on practicals: real tickets that mix skills from the whole course. Each task says
    // what to achieve, not which command to type, and the checks look at the result, so any
    // correct method passes. Hints point back to the lesson; the answer is one way to do it.
    {
      title: "Unit 9: Hands-on practicals",
      items: [
        {
          id: "lx-pr1", kind: "project", practical: true, title: "Practical: Clean up a messy Downloads folder", minutes: 10,
          obj: "Uses units 1 and 2 · A+ 220-1202 1.9 · Linux Essentials 2.4, 3.1",
          brief: `<p><strong>Ticket REQ-2201:</strong> "My Downloads folder is a mess. Can you sort my invoices and photos, delete the old installer, and put a copy of the meeting notes in Documents?"</p>
<p>You're signed in as the user. Work in <code>~/downloads</code>. Every task says <em>what</em> to get done; picking the commands is up to you.</p>`,
          setup: (s) => {
            ["invoice-0412.pdf", "invoice-0419.pdf", "invoice-0426.pdf"].forEach((f) => L().put(s, H + "/downloads/" + f, "%PDF-1.7 invoice\n"));
            ["team-lunch.jpg", "whiteboard.jpg"].forEach((f) => L().put(s, H + "/downloads/" + f, "JPEG image\n"));
            L().put(s, H + "/downloads/zoom-installer-old.deb", "old installer\n");
            L().put(s, H + "/downloads/meeting-notes.txt", "Q4 planning\n- budget due Friday\n- new hire starts Monday\n");
          },
          steps: [
            { text: "Inside <code>~/downloads</code>, make two folders: <code>invoices</code> and <code>pictures</code>.", check: (s) => isDir(s, H + "/downloads/invoices") && isDir(s, H + "/downloads/pictures"), answer: "mkdir ~/downloads/invoices ~/downloads/pictures", hint: "Lesson 5: mkdir can make several folders at once." },
            { text: "Move all three invoices (the <code>.pdf</code> files) into <code>invoices</code>.", check: (s) => names(s, H + "/downloads/invoices").filter((n) => n.endsWith(".pdf")).length === 3 && !names(s, H + "/downloads").some((n) => n.endsWith(".pdf")), answer: "mv ~/downloads/*.pdf ~/downloads/invoices/", hint: "A wildcard (lesson 6) moves them all in one command.", why: "*.pdf matches every name ending in .pdf. One command instead of three, and you can't miss a file." },
            { text: "Move the photos (the <code>.jpg</code> files) into <code>pictures</code>.", check: (s) => names(s, H + "/downloads/pictures").filter((n) => n.endsWith(".jpg")).length === 2 && !names(s, H + "/downloads").some((n) => n.endsWith(".jpg")), answer: "mv ~/downloads/*.jpg ~/downloads/pictures/", hint: "Same idea as the invoices." },
            { text: "The old Zoom installer isn't needed. Delete it.", check: (s) => !file(s, H + "/downloads/zoom-installer-old.deb"), answer: "rm ~/downloads/zoom-installer-old.deb", hint: "Lesson 6. Tab completes long names." },
            { text: "Put a <em>copy</em> of <code>meeting-notes.txt</code> in <code>~/documents</code>. The original stays in Downloads.", check: (s) => !!file(s, H + "/documents/meeting-notes.txt") && !!file(s, H + "/downloads/meeting-notes.txt"), answer: "cp ~/downloads/meeting-notes.txt ~/documents/", hint: "Copy, don't move." },
            { text: "Check your work: list what's in the <code>invoices</code> folder.", check: (s, l) => ran(l, /^ls\b/) && out(l, /invoice-0426\.pdf/), answer: "ls ~/downloads/invoices", hint: "ls and the folder name." },
          ],
        },
        {
          id: "lx-pr2", kind: "project", practical: true, title: "Practical: Failed-login report for Security", minutes: 12,
          obj: "Uses units 1 and 2 · Security+ 4.9 · CySA+ log analysis",
          brief: `<p><strong>Request from Security Operations:</strong> "Send us a summary of logins on web01 from <code>/var/log/auth.log</code>: how many succeeded, which accounts the attackers tried, and a block list of the addresses that failed."</p>
<p>Use what you learned about <code>grep</code>, pipes, <code>awk</code>, <code>sort</code> and <code>uniq</code>. In this log, field 9 is the username and field 11 is the IP address on <code>Failed password</code> lines.</p>`,
          steps: [
            { text: "How many <em>successful</em> logins are in the log? (Those lines say <code>Accepted</code>.)", check: (s, l) => !!l && /Accepted/.test(l.cmd) && l.out.trim() === "2", hint: "grep can count matching lines.", answer: "grep -c Accepted /var/log/auth.log" },
            { text: "Show each username the failed logins tried, with how many times.", check: (s, l) => ran(l, /uniq\s+-c/) && out(l, /\d+\s+root/) && out(l, /\d+\s+admin/), hint: "grep Failed, then awk the 9th field, sort, and uniq -c.", answer: "grep Failed /var/log/auth.log | awk '{print $9}' | sort | uniq -c" },
            { text: "Save every IP address that failed to log in to <code>~/blocklist.txt</code>, each address listed only once.", check: (s) => { const f = file(s, H + "/blocklist.txt"); if (!f) return false; const ips = f.content.split("\n").map((x) => x.trim()).filter(Boolean); return ips.length === 3 && new Set(ips).size === 3 && ["203.0.113.45", "198.51.100.7", "10.40.12.31"].every((ip) => ips.includes(ip)); }, hint: "Same pipeline with field 11, then sort and uniq (no -c), then > to save it.", answer: "grep Failed /var/log/auth.log | awk '{print $11}' | sort | uniq > ~/blocklist.txt", why: "Read the list before you send it: 10.40.12.31 is an internal address (jlee mistyping a password), so Security will want to know which ones are really outside attackers." },
            { text: "The list is sensitive. Make <code>~/blocklist.txt</code> readable and writable only by you.", check: (s) => { const f = file(s, H + "/blocklist.txt"); return !!f && f.mode === "rw-------"; }, hint: "Lesson 9: chmod with numbers.", answer: "chmod 600 ~/blocklist.txt" },
            { text: "Print the block list to double-check it.", check: (s) => s.lastRead === H + "/blocklist.txt", hint: "cat it.", answer: "cat ~/blocklist.txt" },
          ],
        },
        {
          id: "lx-pr3", kind: "project", practical: true, title: "Practical: A new hire and a leaver", minutes: 12,
          obj: "Uses unit 3 · Linux Essentials 5.2 · Security+ account management",
          brief: `<p><strong>HR ticket REQ-2214:</strong> "Maria Khan joins the web team today. Her username is <code>mkhan</code>. James Lee (<code>jlee</code>) left on Friday."</p>
<p>The web team shares a group called <code>webadmins</code>, which doesn't exist yet. Set up the new account, and remove the leaver completely: an old account that still works is a classic way in for attackers.</p>`,
          setup: (s) => { admin(s); quiet(s, "sudo useradd -m jlee"); L().put(s, "/home/jlee/notes.txt", "deploy notes\n", "rw-r--r--", "jlee"); },
          steps: [
            { text: "Create the group <code>webadmins</code>.", check: (s) => !!s.groupIds.webadmins, answer: "sudo groupadd webadmins", hint: "Lesson 12. Changing groups needs sudo." },
            { text: "Create the account <code>mkhan</code> with a home folder.", check: (s) => !!s.users.mkhan && isDir(s, "/home/mkhan"), answer: "sudo useradd -m mkhan", hint: "useradd with the option that makes a home folder." },
            { text: "Add <code>mkhan</code> to <code>webadmins</code> without removing her other groups.", check: (s) => !!s.users.mkhan && s.users.mkhan.groups.includes("webadmins"), answer: "sudo usermod -aG webadmins mkhan", hint: "usermod -aG: the a means add, not replace.", why: "Without -a, usermod -G replaces every group the user is in. That's how people accidentally lose sudo." },
            { text: "Remove <code>jlee</code>'s account and his home folder.", check: (s) => !s.users.jlee && !file(s, "/home/jlee"), answer: "sudo userdel -r jlee", hint: "userdel with the option that removes the home folder too." },
            { text: "Confirm <code>mkhan</code>'s groups.", check: (s, l) => ran(l, /^(groups|id)\s+mkhan$/) && out(l, /webadmins/), answer: "groups mkhan", hint: "groups or id, followed by the username." },
          ],
        },
        {
          id: "lx-pr4", kind: "project", practical: true, title: "Practical: The server is crawling", minutes: 10,
          obj: "Uses unit 4 · A+ 220-1202 3.x troubleshooting · LFCS processes",
          brief: `<p><strong>Incident INC-4472:</strong> "web01 is really slow this morning. Pages take ten seconds to load."</p>
<p>Find out what's hogging the CPU, stop it, and check you didn't break anything else on the way.</p>`,
          setup: (s) => { admin(s); L().addProc(s, { user: "jlee", cpu: 97.4, mem: 18.2, cmd: "python3 /home/jlee/report.py --all-years" }); L().addProc(s, { user: "www-data", cpu: 1.2, mem: 2.1, cmd: "php-fpm: pool www" }); },
          steps: [
            { text: "Find the process using the most CPU.", check: (s, l) => ran(l, /^(top|htop|ps\b)/) && out(l, /report\.py/), answer: "top", hint: "Lesson 14: top sorts by CPU, or use ps aux." },
            { text: "Stop it. It belongs to another user.", check: (s) => !s.procs.some((p) => /report\.py/.test(p.cmd)), answer: "sudo pkill -f report.py", hint: "Lesson 15: sudo kill and the PID from top or ps, or pkill -f with part of the command.", why: "Ask before killing someone's work in real life. Here the ticket is a live outage and jlee has left the company." },
            { text: "Make sure <code>ssh</code> and <code>cron</code> are still running.", check: (s, l) => ran(l, /^systemctl\s+(status|is-active)\b.*\b(ssh|cron)\b/) && s.services.ssh.active && s.services.cron.active, answer: "systemctl status ssh cron", hint: "Lesson 16: systemctl status (you can name several services)." },
            { text: "Check that the load is back to normal.", check: (s, l) => ran(l, /^(top|htop|uptime|ps\b)/) && !out(l, /report\.py/), answer: "top", hint: "Look again." },
          ],
        },
        {
          id: "lx-pr5", kind: "project", practical: true, title: "Practical: Down after a reboot", minutes: 10,
          obj: "Uses units 4 and 5 · AZ-104 VM troubleshooting · LFCS services",
          brief: `<p><strong>Incident INC-4480:</strong> "The intranet has been down since last night's patch reboot."</p>
<p>Someone stopped the web server during patching and it didn't come back. Get it running, make sure it survives the <em>next</em> reboot, and prove it works.</p>`,
          setup: (s) => { withNginx(s); L().svcStop(s, "nginx"); s.services.nginx.enabled = false; },
          steps: [
            { text: "Check the status of the web server (<code>nginx</code>).", check: (s, l) => ran(l, /^systemctl\s+status\s+nginx/), answer: "systemctl status nginx", hint: "Lesson 16.", why: "inactive (dead) and disabled: stopped now, and set not to start at boot. That's why the reboot left it down." },
            { text: "Start it.", check: (s) => s.services.nginx.active, answer: "sudo systemctl start nginx", hint: "systemctl start needs sudo." },
            { text: "Make sure it starts on its own at boot.", check: (s) => s.services.nginx.enabled, answer: "sudo systemctl enable nginx", hint: "start is for now; enable is for every boot." },
            { text: "Prove the site answers.", check: (s, l) => ran(l, /^curl\s+(http:\/\/)?(localhost|127\.0\.0\.1)/) && out(l, /nginx/i), answer: "curl localhost", hint: "Lesson 20: curl asks the server for its home page." },
          ],
        },
        {
          id: "lx-pr6", kind: "project", practical: true, title: "Practical: Firewall for a web server", minutes: 10,
          obj: "Uses unit 6 · Security+ 3.x firewalls · AZ-104 network security groups",
          brief: `<p><strong>Change request CHG-1322:</strong> "Turn on the host firewall on web01. Only SSH (for admins) and the website (HTTP and HTTPS) should be reachable."</p>
<p>Order matters: if you turn on the firewall before allowing SSH on a real remote server, you lock yourself out.</p>`,
          setup: withNginx,
          steps: [
            { text: "Allow SSH.", check: (s) => allowed(s, /^(22|ssh|openssh)\b/i), answer: "sudo ufw allow ssh", hint: "Lesson 25: ufw allow and the port number or service name." },
            { text: "Allow the website over HTTP.", check: (s) => allowed(s, /^(80|http)\b/i), answer: "sudo ufw allow 80/tcp", hint: "HTTP is port 80." },
            { text: "Allow it over HTTPS too.", check: (s) => allowed(s, /^(443|https)\b/i), answer: "sudo ufw allow 443/tcp", hint: "HTTPS is port 443." },
            { text: "Turn the firewall on.", check: (s) => s.fw.enabled && allowed(s, /^(22|ssh|openssh)\b/i), answer: "sudo ufw enable", hint: "ufw enable." },
            { text: "Show the rules to confirm.", check: (s, l) => ran(l, /^sudo\s+ufw\s+status/) && out(l, /ALLOW/), answer: "sudo ufw status", hint: "ufw status (with sudo)." },
          ],
        },
        {
          id: "lx-pr7", kind: "project", practical: true, title: "Practical: Disk space alert", minutes: 12,
          obj: "Uses unit 8 · A+ 220-1202 storage · LFCS storage and archiving",
          brief: `<p><strong>Alert:</strong> "Disk space on web01 is getting low."</p>
<p>The app keeps its old, rotated logs (<code>app.log.1</code> to <code>app.log.4</code>) in <code>/var/log/app</code>. Policy says to archive old logs to <code>/var/backups</code> before deleting them. Keep the live <code>app.log</code>: the app is still writing to it.</p>`,
          setup: (s) => { admin(s); ["", ".1", ".2", ".3", ".4"].forEach((n, i) => L().put(s, "/var/log/app/app.log" + n, Array.from({ length: 40 }, (_, k) => "Nov " + (28 - i) + " 0" + (k % 10) + ":00:00 web01 app[900]: request served\n").join(""), "rw-r-----", "root")); },
          steps: [
            { text: "Check how full the disk is.", check: (s, l) => ran(l, /^df\b/), answer: "df -h", hint: "Lesson 31: df -h." },
            { text: "See how much space <code>/var/log/app</code> uses.", check: (s, l) => ran(l, /^(sudo\s+)?du\b.*\/var\/log\/app/), answer: "sudo du -sh /var/log/app", hint: "du -sh and the folder." },
            { text: "Archive the four old logs into <code>/var/backups/app-logs.tar.gz</code>.", check: (s) => !!file(s, "/var/backups/app-logs.tar.gz"), answer: "sudo tar -czf /var/backups/app-logs.tar.gz /var/log/app/app.log.*", hint: "Lesson 32: tar -czf ARCHIVE FILES. /var/backups belongs to root.", why: "c = create, z = compress with gzip, f = the file name comes next. Archive first, then delete: never the other way round." },
            { text: "Delete the four old logs, but keep <code>app.log</code>.", check: (s) => !!file(s, "/var/log/app/app.log") && ![1, 2, 3, 4].some((n) => file(s, "/var/log/app/app.log." + n)), answer: "sudo rm /var/log/app/app.log.*", hint: "A wildcard that matches app.log.1 to .4 but not app.log itself." },
            { text: "List <code>/var/log/app</code> to confirm only <code>app.log</code> is left.", check: (s, l) => ran(l, /^(sudo\s+)?ls\b/) && (/\/var\/log\/app/.test(l.cmd) || s.cwd === "/var/log/app") && out(l, /app\.log/) && !out(l, /app\.log\.\d/), answer: "sudo ls -l /var/log/app", hint: "ls the folder." },
          ],
        },
        {
          id: "lx-pr8", kind: "project", practical: true, title: "Practical: Automate the disk check", minutes: 15,
          obj: "Uses units 7 and 8 · LFCS scripting and scheduling · AZ-104 automation",
          brief: `<p>Your lead liked the disk clean-up and asks you to automate the check: "Write a small script that prints the date and the disk usage, and have it run every weekday at 7:00 AM."</p>`,
          steps: [
            { text: "Write <code>~/disk-check.sh</code>: a shebang line, then commands that print today's date and the disk usage.", file: { path: "disk-check.sh", content: "#!/bin/bash\n# disk-check.sh - print the date and disk usage\necho \"Disk check for $(hostname) on $(date +%F)\"\ndf -h\n" }, check: (s) => has(s, H + "/disk-check.sh", /^#!\/bin\/(ba)?sh[\s\S]*date[\s\S]*df\s+-h|^#!\/bin\/(ba)?sh[\s\S]*df\s+-h[\s\S]*date/), answer: "nano ~/disk-check.sh", hint: "Lessons 26 and 27. Your hints toggle can fill an example." },
            { text: "Make it executable.", check: (s) => { const f = file(s, H + "/disk-check.sh"); return !!f && f.mode[2] === "x"; }, answer: "chmod +x ~/disk-check.sh", hint: "chmod +x" },
            { text: "Run it and read the output.", check: (s, l) => ran(l, /(bash\s+|\.\/|~\/|\/home\/student\/)disk-check\.sh$/) && out(l, /Filesystem/), answer: "./disk-check.sh", hint: "./ and the script name, from your home folder." },
            { text: "Schedule it for 7:00 AM, Monday to Friday.", file: { path: "crontab", content: "# m h  dom mon dow   command\n0 7 * * 1-5 /home/student/disk-check.sh\n" }, check: (s) => /^\s*0\s+7\s+\*\s+\*\s+(1-5|mon-fri)\s+\/home\/student\/disk-check\.sh/mi.test(s.crontab), answer: "crontab -e", hint: "crontab -e. Minute 0, hour 7, any day, any month, days 1-5. Use the full path.", why: "Cron doesn't know your current folder, so scripts in a crontab always need their full path." },
            { text: "Confirm the schedule.", check: (s, l) => ran(l, /^crontab\s+-l$/) && out(l, /disk-check\.sh/), answer: "crontab -l", hint: "crontab -l" },
          ],
        },
      ],
    },
    // ------------------------------------------------------------------ Unit 10: capstone
    {
      title: "Unit 10: Capstone",
      items: [
        {
          id: "lx-c1", kind: "project", capstone: true, title: "Capstone: Build and hand over web02", minutes: 40,
          obj: "Whole course · Linux Essentials · LFCS · AZ-104 Linux VM basics",
          brief: `<p><strong>Change request CHG-1310:</strong> the Dallas office needs its own intranet server, <code>web02</code>. You're building it from a bare Ubuntu install and handing it to the web team.</p>
<ul><li>Install and check the web server, and publish a Dallas home page.</li><li>Create an account for the new web admin <code>jlee</code> in a <code>webadmins</code> group.</li><li>Firewall: SSH and HTTP only.</li><li>A health-check script that runs every 15 minutes and logs to your home folder.</li></ul>
<p>This is a day-one task for a junior Linux or cloud admin. On Azure you'd do the same on a new Ubuntu VM, then capture it with a custom script extension or cloud-init.</p>`,
          setup: admin,
          steps: [
            { text: "Refresh the package list.", check: (s, l) => ran(l, /^sudo\s+apt(-get)?\s+update$/), answer: "sudo apt update", hint: "Unit 5." },
            { text: "Install <code>nginx</code>.", check: (s) => !!s.pkgs.nginx, answer: "sudo apt install nginx", hint: "sudo apt install nginx" },
            { text: "Check that the service is running.", check: (s, l) => ran(l, /^(sudo\s+)?systemctl\s+status\s+nginx/) && out(l, /active \(running\)/), answer: "systemctl status nginx", hint: "Unit 4: systemctl status." },
            { text: "Publish the Dallas home page: write <code>/var/www/html/index.html</code> (it belongs to root).", file: { path: "/var/www/html/index.html", root: true, content: "<h1>Dallas Intranet</h1>\n<p>Served by web02.</p>\n" }, check: (s) => has(s, "/var/www/html/index.html", /Dallas/i), answer: "sudo nano /var/www/html/index.html", hint: "sudo nano, because root owns /var/www/html." },
            { text: "Test the site from the server itself.", check: (s, l) => ran(l, /^curl\s+(http:\/\/)?(localhost|127\.0\.0\.1)/) && out(l, /Dallas/i), answer: "curl localhost", hint: "curl localhost" },
            { text: "Create the group <code>webadmins</code>.", check: (s, l) => ran(l, /^sudo\s+groupadd\s+webadmins$/) || Object.values(s.users).some((u) => u.groups.includes("webadmins")), answer: "sudo groupadd webadmins", hint: "sudo groupadd" },
            { text: "Create <code>jlee</code> with a home folder and bash.", check: (s) => !!s.users.jlee && !!file(s, "/home/jlee") && s.users.jlee.shell === "/bin/bash", answer: "sudo useradd -m -s /bin/bash jlee", hint: "Unit 3: useradd -m -s." },
            { text: "Set jlee's password.", check: (s) => s.users.jlee && s.users.jlee.pw, answer: "sudo passwd jlee", hint: "sudo passwd jlee" },
            { text: "Add jlee to <code>webadmins</code>.", check: (s) => s.users.jlee && s.users.jlee.groups.includes("webadmins"), answer: "sudo usermod -aG webadmins jlee", hint: "usermod -aG (don't forget the -a)." },
            { text: "Allow SSH through the firewall.", check: (s) => s.fw.rules.some((r) => r.to === "22/tcp" && r.action === "ALLOW"), answer: "sudo ufw allow ssh", hint: "SSH first, or you lock yourself out." },
            { text: "Allow HTTP.", check: (s) => s.fw.rules.some((r) => r.to === "80/tcp" && r.action === "ALLOW"), answer: "sudo ufw allow 80/tcp", hint: "sudo ufw allow 80/tcp" },
            { text: "Turn the firewall on.", check: (s) => s.fw.enabled, answer: "sudo ufw enable", hint: "sudo ufw enable" },
            { text: "Write <code>~/health.sh</code>: print the date, whether nginx is active, and the disk space on <code>/</code>.", file: { path: "health.sh", content: "#!/bin/bash\n# health.sh - quick check of web02\ndate\necho \"nginx: $(systemctl is-active nginx)\"\ndf -h /\n" }, check: (s) => has(s, H + "/health.sh", /systemctl\s+is-active\s+nginx|systemctl\s+status\s+nginx/) && has(s, H + "/health.sh", /df\s+-h/), answer: "nano health.sh", hint: "Unit 7. The hints toggle can fill a full example." },
            { text: "Make it executable and run it once.", check: (s, l) => ran(l, /(^|&&\s*)(\.\/|~\/|\/home\/student\/)health\.sh$/) && out(l, /nginx/), answer: "chmod +x health.sh && ./health.sh", hint: "chmod +x health.sh, then ./health.sh" },
            { text: "Schedule it every 15 minutes, appending to <code>~/health.log</code>.", file: { path: "crontab", content: "# m h  dom mon dow   command\n*/15 * * * * /home/student/health.sh >> /home/student/health.log 2>&1\n" }, check: (s) => /^\s*\*\/15\s+\*\s+\*\s+\*\s+\*\s+\/home\/student\/health\.sh\s*>>\s*\/home\/student\/health\.log/m.test(s.crontab), answer: "crontab -e", hint: "*/15 * * * * /home/student/health.sh >> /home/student/health.log 2>&1" },
            { text: "Hand-off check: show the firewall status and your schedule.", check: (s, l) => ran(l, /^crontab\s+-l$/) && out(l, /health\.sh/), answer: "crontab -l", hint: "crontab -l (you can run sudo ufw status first)." },
          ],
        },
      ],
    },
  ];

  HTC.data.courses.linux.units.push(...units);
  HTC.data.courses.linux.title = "Linux";
})(window.HTC);
