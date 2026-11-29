// Linux course: from "what is a terminal?" to investigating a security alert.
// Each lesson has a Learn part (read and look at examples) and a Practice part (do it in the
// terminal; each step is checked live). Projects come after a few lessons and put it together.
// check(sim, last): sim = shell state, last = { cmd, out } for the command just run.
(function (HTC) {
  "use strict";
  const ran = (last, re) => !!last && re.test(last.cmd);
  const at = (s, p) => s.cwd === p;
  const file = (s, p) => HTC.sim.linux.stat(s, p);
  const ex = (lines) => `<div class="example">${lines}</div>`;
  const P = "<span class=\"g\">student@web01</span>:~$ ";

  HTC.data.courses = HTC.data.courses || {};
  HTC.data.courses.linux = {
    id: "linux",
    title: "Linux",
    sim: "linux",
    units: [
      {
        title: "Unit 1: First steps",
        items: [
          {
            id: "lx-01", kind: "lesson", title: "What is a terminal?", minutes: 6,
            obj: "A+ 220-1202 1.9 Linux commands · Linux Essentials 1.3",
            learn: `<p>Most people use a computer by clicking. A <strong>terminal</strong> is another way: you type a short instruction, called a <strong>command</strong>, press <kbd>Enter</kbd>, and the computer answers in text.</p>
<p>IT people use terminals every day because most servers (the computers that run websites, email and cloud services) don't have a screen to click on. Linux runs most of the internet and most of Azure's virtual machines.</p>
<h3>Reading the prompt</h3>
<p>The text before your cursor is the <strong>prompt</strong>. It tells you who and where you are:</p>
${ex(P + "<span class=\"d\">← you type after the $</span>")}
<ul><li><code>student</code> is your username.</li><li><code>web01</code> is the computer's name.</li><li><code>~</code> is the folder you're in (<code>~</code> means your home folder).</li><li><code>$</code> means "ready for a command".</li></ul>
<h3>Your first commands</h3>
${ex(P + "whoami\nstudent\n" + P + "hostname\nweb01")}
<p>Commands are <strong>case-sensitive</strong>: <code>whoami</code> works, <code>WhoAmI</code> doesn't. If you see <code>command not found</code>, check the spelling.</p>
<p>Tip: press <kbd>↑</kbd> to bring back your last command, and <kbd>Ctrl</kbd>+<kbd>L</kbd> or <code>clear</code> to clear the screen.</p>`,
            steps: [
              { text: "Ask the computer who you are: type <code>whoami</code> and press Enter.", check: (s, l) => ran(l, /^whoami$/), hint: "All lowercase, no spaces: whoami", answer: "whoami" },
              { text: "Ask for the computer's name.", check: (s, l) => ran(l, /^hostname$/), hint: "The command is the word for a computer's name on a network.", answer: "hostname" },
              { text: "Show today's date and time.", check: (s, l) => ran(l, /^date$/), hint: "It's just the word date.", answer: "date" },
              { text: "Clear the screen.", check: (s, l) => ran(l, /^clear$/), hint: "Type clear (or press Ctrl+L, but type it this time).", answer: "clear" },
            ],
          },
          {
            id: "lx-02", kind: "lesson", title: "Where am I? Listing files", minutes: 8,
            obj: "A+ 220-1202 1.9 (ls, pwd) · Linux Essentials 2.3",
            learn: `<p>Files on Linux live in <strong>folders</strong> (also called <strong>directories</strong>). All folders hang off one top folder called <code>/</code> ("root"), like an upside-down tree.</p>
${ex("/\n├── home\n│   └── student      <span class=\"d\">← your home folder, shown as ~</span>\n│       ├── documents\n│       └── downloads\n├── etc              <span class=\"d\">← settings files</span>\n└── var\n    └── log          <span class=\"d\">← log files</span>")}
<p><code>pwd</code> (<strong>p</strong>rint <strong>w</strong>orking <strong>d</strong>irectory) shows the folder you're in. <code>ls</code> (<strong>l</strong>i<strong>s</strong>t) shows what's inside.</p>
${ex(P + "pwd\n/home/student\n" + P + "ls\n<span class=\"c\">documents</span>  <span class=\"c\">downloads</span>")}
<h3>Options change what a command does</h3>
<p>Options start with a dash. <code>ls -l</code> shows a <strong>l</strong>ong list with sizes and dates. <code>ls -a</code> shows <strong>a</strong>ll files, including hidden ones whose names start with a dot.</p>`,
            steps: [
              { text: "Print the folder you're in.", check: (s, l) => ran(l, /^pwd$/), hint: "Three letters: print working directory.", answer: "pwd" },
              { text: "List what's in your home folder.", check: (s, l) => ran(l, /^ls$/), hint: "Two letters.", answer: "ls" },
              { text: "Show the long list, with sizes and dates.", check: (s, l) => ran(l, /^ls\s+-\w*l/), hint: "ls with the -l option.", answer: "ls -l" },
              { text: "Show hidden files too. Can you spot <code>.bashrc</code>?", check: (s, l) => ran(l, /^ls\s+-\w*a/), hint: "The option for all is -a.", answer: "ls -a" },
            ],
          },
          {
            id: "lx-03", kind: "lesson", title: "Moving around", minutes: 8,
            obj: "A+ 220-1202 1.9 (cd) · Linux Essentials 2.3",
            learn: `<p><code>cd</code> (<strong>c</strong>hange <strong>d</strong>irectory) moves you into another folder. Watch the prompt change as you move.</p>
${ex(P + "cd documents\n<span class=\"g\">student@web01</span>:~/documents$ cd ..\n" + P)}
<ul><li><code>cd documents</code>: go into a folder inside the one you're in (a <strong>relative</strong> path).</li>
<li><code>cd ..</code>: go up one level. Two dots always mean "the folder above".</li>
<li><code>cd /var/log</code>: a path starting with <code>/</code> is an <strong>absolute</strong> path: it starts from the top, so it works from anywhere.</li>
<li><code>cd ~</code> or just <code>cd</code>: go home.</li></ul>
<p><strong>Tab completion:</strong> type the first few letters of a folder and press <kbd>Tab</kbd>. The terminal finishes the name for you. Professionals use it constantly.</p>`,
            steps: [
              { text: "Go into the <code>documents</code> folder. Try typing <code>cd doc</code> and pressing Tab.", check: (s) => at(s, "/home/student/documents"), hint: "cd then the folder name.", answer: "cd documents" },
              { text: "Go back up one level.", check: (s) => at(s, "/home/student"), hint: "Two dots mean the folder above.", answer: "cd .." },
              { text: "Jump straight to <code>/var/log</code> with an absolute path.", check: (s) => at(s, "/var/log"), hint: "Start the path with a slash.", answer: "cd /var/log" },
              { text: "List the log files here.", check: (s, l) => at(s, "/var/log") && ran(l, /^ls/), hint: "Same command as last lesson.", answer: "ls" },
              { text: "Go home in one step.", check: (s, l) => at(s, "/home/student") && ran(l, /^cd(\s+~)?$/), hint: "cd ~ (or cd on its own).", answer: "cd ~" },
            ],
          },
          {
            id: "lx-04", kind: "lesson", title: "Reading files", minutes: 8,
            obj: "A+ 220-1202 1.9 (cat) · Linux Essentials 3.1",
            learn: `<p>Most Linux settings and logs are plain text files. Three commands read them:</p>
<ul><li><code>cat FILE</code> prints the whole file.</li>
<li><code>head FILE</code> prints the first 10 lines. <code>head -n 3 FILE</code> prints the first 3.</li>
<li><code>tail FILE</code> prints the last 10 lines: perfect for logs, where the newest lines are at the bottom.</li></ul>
${ex(P + "cat /etc/hostname\nweb01\n" + P + "head -n 1 documents/todo.txt\n- study A+ Core 2")}
<p>You can read a file without going to its folder: give its path, like <code>documents/todo.txt</code> or <code>/etc/hostname</code>.</p>`,
            steps: [
              { text: "Read <code>documents/notes.txt</code> with <code>cat</code>.", check: (s) => s.lastRead === "/home/student/documents/notes.txt", hint: "cat followed by the path.", answer: "cat documents/notes.txt" },
              { text: "Show only the first 2 lines of <code>documents/todo.txt</code>.", check: (s, l) => ran(l, /^head\s+-n\s*2\s+\S*todo\.txt$/), hint: "head -n 2 then the file.", answer: "head -n 2 documents/todo.txt" },
              { text: "Read the server's name from <code>/etc/hostname</code>.", check: (s) => s.lastRead === "/etc/hostname", hint: "It's a file in /etc.", answer: "cat /etc/hostname" },
              { text: "Show the end of the system log, <code>/var/log/syslog</code>.", check: (s, l) => ran(l, /^tail\b.*syslog$/), hint: "tail shows the end of a file.", answer: "tail /var/log/syslog" },
            ],
          },
          {
            id: "lx-r1", kind: "recap", title: "Recap: check what you learned", minutes: 3,
            obj: "Theory check for this unit",
            questions: [
              { q: "What does pwd show?", a: ["The folder you're in", "The files in this folder", "Your username", "The computer's name"], c: 0, why: "pwd = print working directory: where you are." },
              { q: "Which command goes up one folder?", a: ["cd ..", "cd ~", "cd /", "ls .."], c: 0, why: "Two dots always mean the folder above." },
              { q: "You want the newest lines of a log file. Which command?", a: ["tail", "head", "cat -n", "pwd"], c: 0, why: "New log lines are added at the bottom, and tail shows the end." },
            ],
          },
          {
            id: "lx-p1", kind: "project", title: "Project: First day on the server", minutes: 12,
            obj: "Uses lessons 1 to 4",
            brief: `<p>It's your first shift as a junior admin. Sam from the night shift left you a hand-off note on the server in <code>/srv/handoff</code>. Find it, read it, and find the phone extension you'd call if you spotted a security problem.</p>
<p>No new commands here: just the ones you've learned. Use <kbd>Tab</kbd> to save typing.</p>`,
            steps: [
              { text: "Confirm you're on the right server: print its name.", check: (s, l) => ran(l, /^hostname$/) || s.lastRead === "/etc/hostname", hint: "Lesson 1.", answer: "hostname" },
              { text: "Go to the hand-off folder.", check: (s) => at(s, "/srv/handoff"), hint: "It's an absolute path.", answer: "cd /srv/handoff" },
              { text: "See what Sam left you.", check: (s, l) => at(s, "/srv/handoff") && ran(l, /^ls/), hint: "List the folder.", answer: "ls" },
              { text: "Read Sam's note.", check: (s) => s.lastRead === "/srv/handoff/README.txt", hint: "It's the README.", answer: "cat README.txt" },
              { text: "Read the server inventory.", check: (s) => s.lastRead === "/srv/handoff/inventory.txt", hint: "The note names the file.", answer: "cat inventory.txt" },
              { text: "Find the security on-call extension.", check: (s) => s.lastRead === "/srv/handoff/contacts.txt", hint: "Read the contacts file.", answer: "cat contacts.txt" },
              { text: "Head back to your home folder.", check: (s) => at(s, "/home/student"), hint: "cd on its own goes home.", answer: "cd" },
            ],
          },
        ],
      },
      {
        title: "Unit 2: Working with files",
        items: [
          {
            id: "lx-05", kind: "lesson", title: "Making files and folders", minutes: 8,
            obj: "A+ 220-1202 1.9 · Linux Essentials 2.4",
            learn: `<ul><li><code>mkdir NAME</code> makes a folder (<strong>m</strong>a<strong>k</strong>e <strong>dir</strong>ectory).</li>
<li><code>touch NAME</code> makes an empty file.</li>
<li><code>echo TEXT</code> prints text back to you. Add <code>&gt; FILE</code> to send it into a file instead.</li></ul>
${ex(P + "mkdir labs\n" + P + "cd labs\n<span class=\"g\">student@web01</span>:~/labs$ echo \"hello\" &gt; hello.txt\n<span class=\"g\">student@web01</span>:~/labs$ cat hello.txt\nhello")}
<p><code>&gt;</code> <strong>replaces</strong> what's in the file. <code>&gt;&gt;</code> <strong>adds</strong> to the end. Mixing them up is a classic way to wipe a file by accident.</p>`,
            steps: [
              { text: "Make a folder called <code>labs</code>.", check: (s) => !!file(s, "/home/student/labs"), hint: "mkdir then the name.", answer: "mkdir labs" },
              { text: "Move into it.", check: (s) => at(s, "/home/student/labs"), hint: "cd labs", answer: "cd labs" },
              { text: "Create an empty file called <code>notes.txt</code>.", check: (s) => !!file(s, "/home/student/labs/notes.txt"), hint: "touch makes empty files.", answer: "touch notes.txt" },
              { text: "Write <code>My first file</code> into a new file called <code>hello.txt</code>.", check: (s) => { const f = file(s, "/home/student/labs/hello.txt"); return f && /my first file/i.test(f.content); }, hint: "echo the text, then > and the file name.", answer: 'echo "My first file" > hello.txt' },
              { text: "Add a second line, <code>Line two</code>, without erasing the first.", check: (s) => { const f = file(s, "/home/student/labs/hello.txt"); return f && /my first file/i.test(f.content) && /line two/i.test(f.content); }, hint: "Two arrows add to the end.", answer: 'echo "Line two" >> hello.txt' },
              { text: "Print <code>hello.txt</code> to check both lines are there.", check: (s) => s.lastRead === "/home/student/labs/hello.txt", hint: "cat it.", answer: "cat hello.txt" },
            ],
          },
          {
            id: "lx-06", kind: "lesson", title: "Copy, move, rename, delete", minutes: 8,
            obj: "A+ 220-1202 1.9 (cp, mv, rm) · Linux Essentials 2.4",
            setup: (s) => { HTC.sim.linux.run(s, "mkdir labs"); HTC.sim.linux.run(s, "echo \"10.0.0.10 dc01\" > labs/hosts.txt"); s.history = []; },
            learn: `<ul><li><code>cp SOURCE DEST</code> copies a file.</li>
<li><code>mv SOURCE DEST</code> moves it. Moving to a new name in the same folder is how you <strong>rename</strong>.</li>
<li><code>rm FILE</code> deletes a file. <code>rm -r FOLDER</code> deletes a folder and everything in it.</li></ul>
${ex(P + "cp hosts.txt hosts.bak\n" + P + "mv hosts.bak backup.txt\n" + P + "rm backup.txt")}
<div class="callout warn"><p style="margin:0"><strong>There is no Recycle Bin.</strong> <code>rm</code> is permanent. Before deleting on a real server, run <code>ls</code> to check exactly what you're about to remove.</p></div>`,
            steps: [
              { text: "Go into the <code>labs</code> folder (we made it for you).", check: (s) => at(s, "/home/student/labs"), hint: "cd labs", answer: "cd labs" },
              { text: "Make a backup copy of <code>hosts.txt</code> called <code>hosts.bak</code>.", check: (s) => !!file(s, "/home/student/labs/hosts.bak"), hint: "cp source destination", answer: "cp hosts.txt hosts.bak" },
              { text: "Rename <code>hosts.bak</code> to <code>backup.txt</code>.", check: (s) => !!file(s, "/home/student/labs/backup.txt") && !file(s, "/home/student/labs/hosts.bak"), hint: "Renaming is a move.", answer: "mv hosts.bak backup.txt" },
              { text: "Make a folder called <code>old</code> and move <code>backup.txt</code> into it.", check: (s) => !!file(s, "/home/student/labs/old/backup.txt"), hint: "mkdir old, then mv backup.txt old/", answer: "mkdir old   then   mv backup.txt old/" },
              { text: "Delete the <code>old</code> folder and what's in it.", check: (s) => !file(s, "/home/student/labs/old") && !!file(s, "/home/student/labs/hosts.txt"), hint: "Folders need rm with -r.", answer: "rm -r old" },
            ],
          },
          {
            id: "lx-07", kind: "lesson", title: "Searching inside files", minutes: 8,
            obj: "A+ 220-1202 1.9 (grep) · Security+ 4.9 log data",
            learn: `<p>Log files can have millions of lines. <code>grep</code> shows only the lines that contain a word.</p>
${ex(P + "grep Failed /var/log/auth.log\nNov 28 06:40:17 web01 sshd[2290]: Failed password for root from 203.0.113.45 port 40122\n...")}
<ul><li><code>grep -i</code> ignores upper and lower case (<code>failed</code> matches <code>Failed</code>).</li>
<li><code>grep -c</code> counts the matching lines instead of showing them.</li>
<li><code>grep -v</code> shows the lines that do <em>not</em> match.</li></ul>
<p><code>/var/log/auth.log</code> records every sign-in attempt. Security analysts read it to spot password-guessing attacks.</p>`,
            steps: [
              { text: "Go to <code>/var/log</code>.", check: (s) => at(s, "/var/log"), hint: "Absolute path.", answer: "cd /var/log" },
              { text: "Show the lines in <code>auth.log</code> that contain <code>Failed</code>.", check: (s, l) => ran(l, /^grep\s+["']?Failed["']?\s+\S*auth\.log$/), hint: "grep WORD FILE (capital F).", answer: "grep Failed auth.log" },
              { text: "Count them instead of listing them.", check: (s, l) => ran(l, /^grep\s+-\w*c/) && /auth\.log$/.test(l.cmd) && l.out.trim() === "7", hint: "Add the count option.", answer: "grep -c Failed auth.log" },
              { text: "Show only the successful logins: lines with <code>accepted</code>, ignoring case.", check: (s, l) => ran(l, /^grep\s+-\w*i\w*\s+["']?accepted["']?\s+\S*auth\.log$/i), hint: "-i makes accepted match Accepted.", answer: "grep -i accepted auth.log" },
            ],
          },
          {
            id: "lx-08", kind: "lesson", title: "Pipes: commands working together", minutes: 10,
            obj: "Linux Essentials 3.2 · Security+ 4.9",
            learn: `<p>The <strong>pipe</strong> <code>|</code> sends one command's output into the next command. Small commands chained together answer big questions.</p>
${ex(P + "grep Failed /var/log/auth.log | wc -l\n7")}
<p>Useful commands to pipe into:</p>
<ul><li><code>wc -l</code> counts lines.</li>
<li><code>awk '{print $11}'</code> prints the 11th word of each line. In this log, the 11th word of a failed login is the attacker's IP address.</li>
<li><code>sort</code> puts lines in order. <code>uniq -c</code> squashes repeated lines and counts them (it needs sorted input).</li></ul>
${ex(P + "grep Failed /var/log/auth.log | awk '{print $11}' | sort | uniq -c\n      1 10.40.12.31\n      2 198.51.100.7\n      4 203.0.113.45")}
<p>Read a pipeline left to right: find the failures, pull out the IP, sort them, count each one.</p>`,
            steps: [
              { text: "Count every line in <code>/var/log/auth.log</code> by piping <code>cat</code> into <code>wc -l</code>.", check: (s, l) => ran(l, /^cat\s+\S*auth\.log\s*\|\s*wc\s+-l$/), hint: "cat FILE | wc -l", answer: "cat /var/log/auth.log | wc -l" },
              { text: "Count only the failed logins with a pipe.", check: (s, l) => ran(l, /^grep\s+["']?Failed["']?\s+\S*auth\.log\s*\|\s*wc\s+-l$/), hint: "grep Failed FILE | wc -l", answer: "grep Failed /var/log/auth.log | wc -l" },
              { text: "Print just the IP address from each failed login.", check: (s, l) => ran(l, /\|\s*awk\s+'\{\s*print\s+\$11\s*\}'$/) && /203\.0\.113\.45/.test(l.out), hint: "Pipe into awk '{print $11}'", answer: "grep Failed /var/log/auth.log | awk '{print $11}'" },
              { text: "Count how many failures came from each IP.", check: (s, l) => /uniq\s+-c/.test(l ? l.cmd : "") && /4\s+203\.0\.113\.45/.test(l.out), hint: "Add | sort | uniq -c to the end.", answer: "grep Failed /var/log/auth.log | awk '{print $11}' | sort | uniq -c" },
            ],
          },
          {
            id: "lx-09", kind: "lesson", title: "Who can read this? Permissions", minutes: 10,
            obj: "A+ 220-1202 1.9 (chmod) · Linux Essentials 5.3",
            setup: (s) => { HTC.sim.linux.run(s, 'echo "Quarterly findings" > report.txt'); HTC.sim.linux.run(s, 'echo "tar czf /tmp/backup.tgz ~/documents" > backup.sh'); s.history = []; },
            learn: `<p>Every file has <strong>permissions</strong>: who can <strong>r</strong>ead it, <strong>w</strong>rite (change) it, and e<strong>x</strong>ecute (run) it. <code>ls -l</code> shows them:</p>
${ex("-rw-r--r-- 1 student student 19 Nov 28 09:14 report.txt\n <span class=\"d\">└┬┘└┬┘└┬┘</span>\n <span class=\"d\"> │  │  └ everyone else: r-- (read only)</span>\n <span class=\"d\"> │  └─── the file's group: r--</span>\n <span class=\"d\"> └────── the owner (you): rw- (read and write)</span>")}
<p><code>chmod</code> changes them. The quick way uses numbers: <strong>r=4, w=2, x=1</strong>, added up for owner, group and everyone.</p>
<ul><li><code>chmod 600 report.txt</code>: owner can read and write (4+2), nobody else can do anything. Use it for anything private.</li>
<li><code>chmod +x backup.sh</code>: make a script runnable.</li></ul>
<p>Least privilege applies to files too: give only the access that's needed.</p>`,
            steps: [
              { text: "Look at the permissions on the files in your home folder.", check: (s, l) => ran(l, /^ls\s+-\w*l/), hint: "Long listing.", answer: "ls -l" },
              { text: "Make <code>report.txt</code> private: only you can read and write it.", check: (s) => { const f = file(s, "/home/student/report.txt"); return f && f.mode === "rw-------"; }, hint: "4 (read) + 2 (write) for you, 0 for the rest.", answer: "chmod 600 report.txt" },
              { text: "Make <code>backup.sh</code> runnable.", check: (s) => { const f = file(s, "/home/student/backup.sh"); return f && f.mode[2] === "x"; }, hint: "chmod +x FILE", answer: "chmod +x backup.sh" },
              { text: "List again and check: the script should now show in green.", check: (s, l) => ran(l, /^ls\s+-\w*l/) && file(s, "/home/student/backup.sh").mode[2] === "x", hint: "Same as step 1.", answer: "ls -l" },
            ],
          },
          {
            id: "lx-r2", kind: "recap", title: "Recap: check what you learned", minutes: 3,
            obj: "Theory check for this unit",
            questions: [
              { q: "What does echo hi >> notes.txt do?", a: ["Adds a line to the end of notes.txt", "Replaces everything in notes.txt", "Deletes notes.txt", "Prints hi without saving it"], c: 0, why: "> replaces; >> appends." },
              { q: "grep -c Failed auth.log prints\u2026", a: ["How many lines contain Failed", "Every line containing Failed", "Lines that don't contain Failed", "The size of the file"], c: 0, why: "-c counts matching lines." },
              { q: "chmod 600 report.txt means\u2026", a: ["Only the owner can read and write it", "Everyone can read it", "It can be run as a program", "Nobody can open it"], c: 0, why: "6 = read (4) + write (2) for the owner; 0 for group and others." },
            ],
          },
          {
            id: "lx-p2", kind: "project", title: "Project: Investigate a brute-force alert", minutes: 15,
            obj: "Uses lessons 1 to 9 · Security+ 4.9 · CySA+ log analysis",
            brief: `<p><strong>Alert from the monitoring system:</strong> "Unusual number of failed SSH logins on web01."</p>
<p>Your lead asks you to investigate and write up what you find for Security Operations. Find out how many failed logins there were and which IP addresses they came from, save your findings to a file in your home folder, and lock the file down: it contains attack details.</p>`,
            steps: [
              { text: "Go to the folder where Linux keeps its logs.", check: (s) => at(s, "/var/log"), hint: "Lesson 3.", answer: "cd /var/log" },
              { text: "Count the failed logins in <code>auth.log</code>.", check: (s, l) => !!l && /Failed/.test(l.cmd) && l.out.trim() === "7", hint: "grep -c, or grep piped into wc -l.", answer: "grep -c Failed auth.log" },
              { text: "Count failures per IP address.", check: (s, l) => !!l && /uniq\s+-c/.test(l.cmd) && /4\s+203\.0\.113\.45/.test(l.out), hint: "Lesson 8's pipeline.", answer: "grep Failed auth.log | awk '{print $11}' | sort | uniq -c" },
              { text: "Save that same per-IP count to <code>~/incident.txt</code>.", check: (s) => { const f = file(s, "/home/student/incident.txt"); return f && /203\.0\.113\.45/.test(f.content); }, hint: "Add > ~/incident.txt to the end of the pipeline (↑ brings it back).", answer: "grep Failed auth.log | awk '{print $11}' | sort | uniq -c > ~/incident.txt" },
              { text: "Add a line to the file: <code>Top source 203.0.113.45 - escalated to Security Operations</code>.", check: (s) => { const f = file(s, "/home/student/incident.txt"); return f && /203\.0\.113\.45/.test(f.content) && /escalated/i.test(f.content); }, hint: "echo with >> adds a line without erasing.", answer: 'echo "Top source 203.0.113.45 - escalated to Security Operations" >> ~/incident.txt' },
              { text: "Make <code>~/incident.txt</code> readable only by you.", check: (s) => { const f = file(s, "/home/student/incident.txt"); return f && f.mode === "rw-------"; }, hint: "Lesson 9.", answer: "chmod 600 ~/incident.txt" },
              { text: "Print the file to double-check your write-up.", check: (s) => s.lastRead === "/home/student/incident.txt", hint: "cat it.", answer: "cat ~/incident.txt" },
            ],
          },
        ],
      },
    ],
  };
})(window.HTC);
