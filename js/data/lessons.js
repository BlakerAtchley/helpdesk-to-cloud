// Practice-track lessons (Coddy-style): a short explanation, then steps that are
// checked live against a simulated terminal or real Python.
// Linux/CCNA step checks get (sim, ctx): sim = simulator state, ctx = { cmd } for the last command.
(function (HTC) {
  "use strict";
  const ran = (ctx, re) => ctx && re.test(ctx.cmd.trim());

  HTC.data.lessons = {
    linux: [
      {
        id: "lx-1", title: "Find your way around", minutes: 10,
        obj: "Linux Essentials: Finding your way on a Linux system",
        intro: `<p>On Linux you work in a <strong>shell</strong>, typing commands. Everything is a file inside one tree that starts at <code>/</code>. Your home folder here is <code>/home/student</code>, shown as <code>~</code> in the prompt.</p>
<p><code>pwd</code> prints where you are, <code>ls</code> lists what's here, <code>cd</code> changes folder, and <code>cat</code> prints a file. <code>cd ..</code> goes up one level.</p>`,
        setup: "home",
        steps: [
          { text: "Print the folder you're in with <code>pwd</code>.", check: (s, c) => ran(c, /^pwd$/), hint: "Type pwd and press Enter.", answer: "pwd" },
          { text: "List what's in your home folder.", check: (s, c) => ran(c, /^ls(\s|$)/), hint: "The list command is two letters.", answer: "ls" },
          { text: "Move into the <code>documents</code> folder.", check: (s) => s.cwd === "/home/student/documents", hint: "cd followed by the folder name.", answer: "cd documents" },
          { text: "Read <code>notes.txt</code>.", check: (s) => s.lastRead === "/home/student/documents/notes.txt", hint: "cat prints a file to the screen.", answer: "cat notes.txt" },
          { text: "Go back up one level to your home folder.", check: (s) => s.cwd === "/home/student", hint: "Two dots mean the parent folder.", answer: "cd .." },
          { text: "Make a new folder called <code>labs</code>.", check: (s) => !!HTC.sim.linux.stat(s, "/home/student/labs"), hint: "mkdir makes a directory.", answer: "mkdir labs" },
        ],
      },
      {
        id: "lx-2", title: "Create, copy and move files", minutes: 12,
        obj: "Linux Essentials: The power of the command line",
        intro: `<p><code>touch</code> creates an empty file. <code>echo "text" &gt; file</code> writes text into a file (<code>&gt;</code> replaces, <code>&gt;&gt;</code> adds to the end). <code>cp</code> copies, <code>mv</code> moves or renames, <code>rm</code> deletes. There's no recycle bin: <code>rm</code> is permanent.</p>`,
        setup: "home",
        steps: [
          { text: "Make a folder called <code>labs</code> and move into it.", check: (s) => s.cwd === "/home/student/labs", hint: "mkdir labs, then cd labs.", answer: "mkdir labs   then   cd labs" },
          { text: "Create an empty file named <code>hosts.txt</code>.", check: (s) => !!HTC.sim.linux.stat(s, "/home/student/labs/hosts.txt"), hint: "touch creates empty files.", answer: "touch hosts.txt" },
          { text: "Write the line <code>10.0.0.10 dc01</code> into <code>hosts.txt</code>.", check: (s) => { const f = HTC.sim.linux.stat(s, "/home/student/labs/hosts.txt"); return f && /10\.0\.0\.10\s+dc01/.test(f.content || ""); }, hint: "echo the text and redirect it with >.", answer: 'echo "10.0.0.10 dc01" > hosts.txt' },
          { text: "Copy <code>hosts.txt</code> to <code>hosts.bak</code>.", check: (s) => !!HTC.sim.linux.stat(s, "/home/student/labs/hosts.bak"), hint: "cp source destination", answer: "cp hosts.txt hosts.bak" },
          { text: "Rename <code>hosts.bak</code> to <code>backup.txt</code>.", check: (s) => !!HTC.sim.linux.stat(s, "/home/student/labs/backup.txt") && !HTC.sim.linux.stat(s, "/home/student/labs/hosts.bak"), hint: "Renaming is a move.", answer: "mv hosts.bak backup.txt" },
          { text: "Delete <code>backup.txt</code>.", check: (s) => !HTC.sim.linux.stat(s, "/home/student/labs/backup.txt") && !!HTC.sim.linux.stat(s, "/home/student/labs/hosts.txt"), hint: "rm removes a file for good.", answer: "rm backup.txt" },
        ],
      },
      {
        id: "lx-3", title: "Hunt through logs", minutes: 12,
        obj: "Linux Essentials: The power of the command line · Security+: log review",
        intro: `<p>Security work means reading logs. On Linux they live in <code>/var/log</code>. <code>head</code> and <code>tail</code> show the first or last lines, <code>grep</code> finds lines containing a word, <code>grep -c</code> counts them, and <code>grep -i</code> ignores upper/lower case.</p>`,
        setup: "home",
        steps: [
          { text: "Go to <code>/var/log</code>.", check: (s) => s.cwd === "/var/log", hint: "Use the full path, starting with /.", answer: "cd /var/log" },
          { text: "Show the last lines of <code>auth.log</code>.", check: (s, c) => ran(c, /^tail(\s+-n\s*\d+)?\s+auth\.log$/), hint: "tail shows the end of a file.", answer: "tail auth.log" },
          { text: "Show only the lines with <code>Failed</code> in them.", check: (s, c) => ran(c, /^grep\s+(-i\s+)?["']?failed["']?\s+auth\.log$/i), hint: "grep word file", answer: "grep Failed auth.log" },
          { text: "Count how many failed logins there were.", check: (s, c) => ran(c, /^grep\s/) && /\s-\w*c/.test(c.cmd) && /auth\.log\s*$/.test(c.cmd), hint: "grep has a flag that counts matches.", answer: "grep -c Failed auth.log" },
          { text: "Which account were the failures aimed at? Find lines mentioning <code>root</code>.", check: (s, c) => ran(c, /^grep\s+(-i\s+)?["']?root["']?\s+auth\.log$/), hint: "Same grep, different word.", answer: "grep root auth.log" },
        ],
      },
    ],

    python: [
      {
        id: "py-1", title: "Variables and print", minutes: 10,
        obj: "Python for IT Automation: basics",
        intro: `<p>A <strong>variable</strong> stores a value: <code>hostname = "web01"</code>. <code>print()</code> shows output. An <strong>f-string</strong> puts variables inside text: <code>print(f"Checking {hostname}")</code>.</p>`,
        task: "Create a variable <code>hostname</code> set to <code>\"web01\"</code>, then print <code>Checking web01</code> using an f-string.",
        starter: '# your code here\n',
        tests: 'assert "hostname" in globals(), "Create a variable named hostname."\nassert hostname == "web01", "hostname should be \\"web01\\"."\nassert "Checking web01" in __out__, "Print exactly: Checking web01"',
        hints: ["Strings go in quotes.", "f-strings start with f before the quote: f\"...{hostname}\"."],
        answer: 'hostname = "web01"\nprint(f"Checking {hostname}")',
      },
      {
        id: "py-2", title: "Lists and loops", minutes: 12,
        obj: "Python for IT Automation: lists and loops",
        intro: `<p>A <strong>list</strong> holds many values: <code>servers = ["dc01", "fs01"]</code>. A <code>for</code> loop runs the same code for each one. Indent the loop body with four spaces.</p>`,
        task: "Loop over <code>servers</code> and print <code>ping dc01</code>, <code>ping fs01</code>, <code>ping print01</code>, one per line.",
        starter: 'servers = ["dc01", "fs01", "print01"]\n\n# loop here\n',
        tests: 'lines = [l.strip() for l in __out__.strip().splitlines()]\nassert lines == ["ping dc01", "ping fs01", "ping print01"], "Expected three lines: ping dc01, ping fs01, ping print01. Got: " + repr(lines)',
        hints: ["for name in servers:", "Inside the loop: print(f\"ping {name}\")"],
        answer: 'servers = ["dc01", "fs01", "print01"]\n\nfor name in servers:\n    print(f"ping {name}")',
      },
      {
        id: "py-3", title: "Functions that decide", minutes: 15,
        obj: "Python for IT Automation: functions · Network+: private addressing",
        intro: `<p>A <strong>function</strong> packages logic you can reuse. <code>def name(arg):</code> starts one and <code>return</code> sends back a value. Strings have handy methods like <code>ip.startswith("10.")</code>.</p>`,
        task: "Write <code>is_private(ip)</code> that returns <code>True</code> for addresses starting with <code>10.</code> or <code>192.168.</code>, and <code>False</code> otherwise. (Real private ranges also include 172.16–31.x; we'll add that later.)",
        starter: 'def is_private(ip):\n    # return True or False\n    pass\n',
        tests: 'assert is_private("10.40.2.9") is True, "10.40.2.9 is private"\nassert is_private("192.168.1.5") is True, "192.168.1.5 is private"\nassert is_private("8.8.8.8") is False, "8.8.8.8 is public"\nassert is_private("100.10.1.1") is False, "100.10.1.1 is public: careful, it starts with 10 but not 10."',
        hints: ["Use ip.startswith(...) for each prefix.", "Combine the two checks with or, and return the result."],
        answer: 'def is_private(ip):\n    return ip.startswith("10.") or ip.startswith("192.168.")',
      },
    ],

    ccna: [
      {
        id: "cc-1", title: "IOS modes", minutes: 10,
        obj: "CCNA: Network fundamentals · device access",
        intro: `<p>Cisco IOS has layers of modes. <strong>User EXEC</strong> (<code>R1&gt;</code>) only lets you look. <code>enable</code> enters <strong>privileged EXEC</strong> (<code>R1#</code>). <code>configure terminal</code> enters <strong>global configuration</strong> (<code>R1(config)#</code>). <code>exit</code> goes back one level, <code>end</code> jumps back to privileged EXEC.</p>
<p>IOS accepts short forms: <code>conf t</code> works for <code>configure terminal</code>. Type <code>?</code> to see what's allowed.</p>`,
        setup: "router",
        steps: [
          { text: "Enter privileged EXEC mode.", check: (s) => s.mode === "priv", hint: "One word: it enables more commands.", answer: "enable" },
          { text: "Enter global configuration mode.", check: (s) => s.mode === "config", hint: "configure terminal (or conf t).", answer: "configure terminal" },
          { text: "Go back to privileged EXEC with <code>exit</code>.", check: (s, c) => s.mode === "priv" && ran(c, /^exit$/), hint: "exit leaves one level.", answer: "exit" },
          { text: "Look at the running configuration.", check: (s, c) => ran(c, /^sh(o(w)?)?\s+run/), hint: "show running-config (or sh run).", answer: "show running-config" },
        ],
      },
      {
        id: "cc-2", title: "Basic router setup", minutes: 15,
        obj: "CCNA: IP connectivity · interface configuration",
        intro: `<p>A new router needs a <strong>hostname</strong>, addresses on its interfaces, and those interfaces turned on: router interfaces start <strong>administratively down</strong>. Save with <code>copy running-config startup-config</code> or the configuration is lost on reboot.</p>`,
        setup: "router",
        steps: [
          { text: "Get to global configuration mode.", check: (s) => s.mode === "config" || s.mode === "if", hint: "enable, then conf t.", answer: "enable   then   configure terminal" },
          { text: "Name the router <code>HQ-R1</code>.", check: (s) => s.hostname === "HQ-R1", hint: "hostname NAME", answer: "hostname HQ-R1" },
          { text: "Enter interface <code>GigabitEthernet0/0</code>.", check: (s) => s.mode === "if" && s.iface === "GigabitEthernet0/0", hint: "interface g0/0", answer: "interface g0/0" },
          { text: "Give it <code>192.168.10.1</code> with mask <code>255.255.255.0</code>.", check: (s) => { const i = s.interfaces["GigabitEthernet0/0"]; return i.ip === "192.168.10.1" && i.mask === "255.255.255.0"; }, hint: "ip address ADDRESS MASK", answer: "ip address 192.168.10.1 255.255.255.0" },
          { text: "Turn the interface on.", check: (s) => s.interfaces["GigabitEthernet0/0"].up, hint: "The opposite of shutdown.", answer: "no shutdown" },
          { text: "Return to privileged EXEC and check the interface summary.", check: (s, c) => s.mode === "priv" && ran(c, /^sh(o(w)?)?\s+ip\s+int(erface)?\s+br(ief)?$/), hint: "end, then show ip interface brief.", answer: "end   then   show ip interface brief" },
          { text: "Save the configuration.", check: (s) => s.saved, hint: "Copy the running config to the startup config.", answer: "copy running-config startup-config" },
        ],
      },
      {
        id: "cc-3", title: "Lock down device access", minutes: 15,
        obj: "CCNA: Security fundamentals · device access control",
        intro: `<p>Protect privileged mode with <code>enable secret</code> (stored as a hash). Protect the console line with a password and <code>login</code>. <code>service password-encryption</code> hides other passwords in the config so they can't be read over your shoulder.</p>`,
        setup: "router",
        steps: [
          { text: "From global configuration, set the enable secret to <code>Cl@ss2027</code>.", check: (s) => s.enableSecret === "Cl@ss2027", hint: "enable secret PASSWORD", answer: "enable secret Cl@ss2027" },
          { text: "Enter console line 0.", check: (s) => s.mode === "line" && s.line === "con", hint: "line console 0", answer: "line console 0" },
          { text: "Set the console password to <code>C0ns0le!</code> and require it at login.", check: (s) => s.lines.con.password === "C0ns0le!" && s.lines.con.login, hint: "password ..., then login", answer: "password C0ns0le!   then   login" },
          { text: "Back in global configuration, encrypt plain-text passwords.", check: (s) => s.spe, hint: "service password-encryption", answer: "exit   then   service password-encryption" },
          { text: "Check your work in the running configuration.", check: (s, c) => ran(c, /^(do\s+)?sh(o(w)?)?\s+run/), hint: "From config mode you can prefix show with do.", answer: "do show running-config" },
        ],
      },
    ],
  };
})(window.HTC);
