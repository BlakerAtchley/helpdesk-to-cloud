// Draft 8: a "start from zero" unit at the front of the Mac, Windows, Git, Docker and Networking
// courses. One command per lesson, every part of it explained, then the same command repeated in a
// few variations so it sticks. The courses' existing units follow, renumbered.
// Load after the course files.
(function (HTC) {
  "use strict";
  const C = HTC.data.courses;
  const ran = (l, re) => !!l && re.test(l.cmd);
  const out = (l, re) => !!l && re.test(l.out || "");
  const ex = (lines) => `<div class="example">${lines}</div>`;
  const syn = (rows) => `<table class="syntax"><tbody>${rows.map(([a, b]) => `<tr><td><code>${a}</code></td><td>${b}</td></tr>`).join("")}</tbody></table>`;
  const L = () => HTC.sim.linux, PS = () => HTC.sim.ps;
  const lesson = (id, title, learn, steps, extra) => Object.assign({ id, kind: "lesson", title, minutes: 5, learn, steps }, extra || {});
  /** Put a unit first and renumber "Unit N:" titles. */
  function prepend(course, unit) {
    if (!course || course.units.some((u) => u.items.some((i) => i.id === unit.items[0].id))) return;
    course.units.unshift(unit);
    course.units.forEach((u, i) => { u.title = u.title.replace(/^Unit \d+:/, "Unit " + (i + 1) + ":"); });
  }

  // ======================================================================= Mac
  {
    const H = "/Users/student", P = "student@MacBook-Pro ~ % ";
    prepend(C.macos, {
      title: "Unit 1: Terminal basics, one command at a time",
      items: [
        lesson("mb-01", "Where am I? pwd", `<p>The <strong>Terminal</strong> app lets you control the Mac by typing. Open it with <kbd>Cmd</kbd>+<kbd>Space</kbd>, type <em>Terminal</em>, press <kbd>Enter</kbd>. You type after the <strong>prompt</strong> and press <kbd>Enter</kbd> to run it.</p>
${ex(P)}
${syn([["student", "the account you're signed in as"], ["MacBook-Pro", "this computer's name"], ["~", "the folder you're in (~ is short for your home folder)"], ["%", "the shell is ready for a command"]])}
<p>Your first command: <code>pwd</code> means <strong>p</strong>rint <strong>w</strong>orking <strong>d</strong>irectory. A directory is a folder; the working directory is the one you're "standing in".</p>
${ex(P + "pwd\n/Users/student")}
<p><code>/Users/student</code> is a <strong>path</strong>: start at the top of the disk (<code>/</code>), go into <code>Users</code>, then into <code>student</code>. That's your home folder, the same one Finder shows with a house icon.</p>`, [
          { text: "Type <code>pwd</code> and press <kbd>Enter</kbd>.", check: (s, l) => ran(l, /^pwd$/), answer: "pwd", hint: "Three letters: pwd" },
          { text: "Run it once more and read the answer out loud: that's where you are.", check: (s, l) => ran(l, /^pwd$/) && s.history.length >= 2, answer: "pwd", hint: "pwd again. Use the ↑ key to bring back the last command." },
        ]),
        lesson("mb-02", "What's here? ls", `<p><code>ls</code> (short for <strong>l</strong>i<strong>s</strong>t) shows what's in a folder. On its own it lists the folder you're in. Add a folder name after it to look somewhere else without moving.</p>
${ex(P + "ls\nDesktop    Documents  Downloads  Library    Movies     Music      Pictures\n" + P + "ls Desktop\nScreenshot 2026-11-28 at 9.14.02 AM.png  todo.txt")}
${syn([["ls", "list the folder you're in"], ["ls Desktop", "list the Desktop folder inside the one you're in"], ["ls /Applications", "a full path starting with /: list that folder wherever you are"]])}
<p>The word after a command is called an <strong>argument</strong>: it tells the command what to work on.</p>`, [
          { text: "List your home folder.", check: (s, l) => ran(l, /^ls$/), answer: "ls", hint: "ls" },
          { text: "List your Desktop.", check: (s, l) => ran(l, /^ls\s+(~\/)?Desktop\/?$/), answer: "ls Desktop", hint: "ls, a space, then the folder name" },
          { text: "List your Documents.", check: (s, l) => ran(l, /^ls\s+(~\/)?Documents\/?$/), answer: "ls Documents", hint: "Same pattern: ls Documents" },
          { text: "List the installed apps in <code>/Applications</code>.", check: (s, l) => ran(l, /^ls\s+\/Applications\/?$/), answer: "ls /Applications", hint: "A full path starts with /" },
        ]),
        lesson("mb-03", "More detail: ls -l, -a and -h", `<p>Commands take <strong>options</strong> (also called flags) that change what they do. They start with a dash.</p>
${syn([["ls -l", "<strong>l</strong>ong format: permissions, owner, size and date for each item"], ["ls -a", "<strong>a</strong>ll: also show hidden files, whose names start with a dot (like <code>.zshrc</code>)"], ["ls -h", "<strong>h</strong>uman sizes like 4.2M instead of 4404019 (use it with -l)"], ["ls -la", "you can join options: -l and -a together"]])}
${ex(P + "ls -la\ndrwxr-x---+ 14 student staff  448 Nov 28 09:14 .\n-rw-r--r--   1 student staff   96 Nov 20 10:01 .zshrc\ndrwx------+  4 student staff  128 Nov 28 09:14 Desktop")}
<p>In the long listing, a line starting with <code>d</code> is a folder and <code>-</code> is a file.</p>`, [
          { text: "Long listing of your home folder.", check: (s, l) => ran(l, /^ls\s+-l$/), answer: "ls -l", hint: "ls -l" },
          { text: "Show hidden files too.", check: (s, l) => ran(l, /^ls\s+-a$/) && out(l, /\.zshrc/), answer: "ls -a", hint: "ls -a" },
          { text: "Both together.", check: (s, l) => ran(l, /^ls\s+-(la|al)$/), answer: "ls -la", hint: "ls -la" },
          { text: "Long listing of Downloads with human-readable sizes.", check: (s, l) => ran(l, /^ls\s+-(lh|hl)\s+(~\/)?Downloads\/?$/), answer: "ls -lh Downloads", hint: "Options first, then the folder: ls -lh Downloads" },
        ]),
        lesson("mb-04", "Moving around: cd", `<p><code>cd</code> means <strong>c</strong>hange <strong>d</strong>irectory: walk into another folder. It prints nothing when it works; the prompt changes instead.</p>
${syn([["cd Desktop", "go into Desktop (inside where you are now)"], ["cd ..", "go up one level (two dots = the folder above)"], ["cd ~", "go home from anywhere (cd on its own does the same)"], ["cd /Applications", "go to a full path"]])}
${ex(P + "cd Desktop\nstudent@MacBook-Pro Desktop % pwd\n/Users/student/Desktop\nstudent@MacBook-Pro Desktop % cd ..\n" + P)}
<p>Press <kbd>Tab</kbd> after the first few letters and the shell finishes the name for you.</p>`, [
          { text: "Go into your Desktop folder.", check: (s) => s.cwd === H + "/Desktop", answer: "cd Desktop", hint: "cd Desktop" },
          { text: "Check where you are.", check: (s, l) => ran(l, /^pwd$/) && s.cwd === H + "/Desktop", answer: "pwd", hint: "pwd" },
          { text: "Go back up one level.", check: (s) => s.cwd === H, answer: "cd ..", hint: "cd .. (two dots)" },
          { text: "Go into Documents.", check: (s) => s.cwd === H + "/Documents", answer: "cd Documents", hint: "cd Documents" },
          { text: "Jump straight to /Applications.", check: (s) => s.cwd === "/Applications", answer: "cd /Applications", hint: "cd /Applications" },
          { text: "Go home in one step.", check: (s) => s.cwd === H && s.history.length >= 5, answer: "cd ~", hint: "cd ~ (or just cd)" },
        ]),
        lesson("mb-05", "Reading files: cat", `<p><code>cat</code> prints a text file onto the screen. (The name comes from con<strong>cat</strong>enate, joining files together.)</p>
${syn([["cat Desktop/todo.txt", "print a file inside Desktop, from your home folder"], ["cat ~/Documents/notes.txt", "~/ makes it work from anywhere"], ["cat .zshrc", "hidden files work too"]])}
${ex(P + "cat Desktop/todo.txt\n- finish A+ practice exam\n- back up laptop")}
<p>A path with a <code>/</code> in the middle means "go into this folder, then that file". On a ticket, <code>cat</code> is how you read a log or settings file without opening an app.</p>`, [
          { text: "Read <code>Desktop/todo.txt</code>.", check: (s) => s.lastRead === H + "/Desktop/todo.txt", answer: "cat Desktop/todo.txt", hint: "cat, then the path" },
          { text: "Read <code>Documents/notes.txt</code>.", check: (s) => s.lastRead === H + "/Documents/notes.txt", answer: "cat Documents/notes.txt", hint: "cat Documents/notes.txt" },
          { text: "Read the hidden settings file <code>.zshrc</code> in your home folder.", check: (s) => s.lastRead === H + "/.zshrc", answer: "cat .zshrc", hint: "cat .zshrc (with the dot)" },
        ], { setup: (s) => { s.cwd = H; } }),
        lesson("mb-06", "Tidy screen and your history: clear, history", `<p>Two small commands you'll use all day:</p>
${syn([["clear", "wipe the screen (nothing is deleted; it's just tidier). Shortcut: <kbd>Cmd</kbd>+<kbd>K</kbd> in Terminal"], ["history", "number and list every command you've typed"], ["<kbd>↑</kbd>", "bring back the previous command to run it again or edit it"]])}
<p>On a ticket, <code>history</code> answers "what did I just run?" when something changes unexpectedly.</p>`, [
          { text: "Run <code>ls</code> so there's something on the screen.", check: (s, l) => ran(l, /^ls/), answer: "ls", hint: "ls" },
          { text: "Clear the screen.", check: (s, l) => ran(l, /^clear$/), answer: "clear", hint: "clear" },
          { text: "List the commands you've typed.", check: (s, l) => ran(l, /^history$/), answer: "history", hint: "history" },
        ]),
        lesson("mb-07", "Making folders: mkdir", `<p><code>mkdir</code> means <strong>m</strong>a<strong>k</strong>e <strong>dir</strong>ectory: create a new folder.</p>
${syn([["mkdir Tickets", "make a folder called Tickets where you are"], ["mkdir -p Tickets/2026/Nov", "-p (parents) makes every folder in the path that doesn't exist yet"]])}
<p>No output means it worked. Check with <code>ls</code>.</p>`, [
          { text: "Make a folder called <code>Tickets</code> in your home folder.", check: (s) => { const f = L().stat(s, H + "/Tickets"); return !!f && f.type === "dir"; }, answer: "mkdir Tickets", hint: "mkdir Tickets" },
          { text: "Check it's there.", check: (s, l) => ran(l, /^ls/) && out(l, /Tickets/), answer: "ls", hint: "ls" },
          { text: "Make <code>Tickets/2026/Nov</code> in one command.", check: (s) => !!L().stat(s, H + "/Tickets/2026/Nov"), answer: "mkdir -p Tickets/2026/Nov", hint: "mkdir -p makes the folders in between too" },
          { text: "List inside <code>Tickets</code>.", check: (s, l) => ran(l, /^ls\s+(~\/)?Tickets\/?$/) && out(l, /2026/), answer: "ls Tickets", hint: "ls Tickets" },
        ], { setup: (s) => { s.cwd = H; } }),
        lesson("mb-08", "Empty files: touch", `<p><code>touch</code> creates an empty file (or updates the date on one that exists). It's the quickest way to start a notes file.</p>
${syn([["touch notes.txt", "create notes.txt where you are"], ["touch a.txt b.txt", "several at once: separate names with spaces"], ["touch Tickets/REQ-1001.txt", "create it inside another folder"]])}`, [
          { text: "Go into <code>Tickets</code>.", check: (s) => s.cwd === H + "/Tickets", answer: "cd Tickets", hint: "cd Tickets" },
          { text: "Create <code>REQ-1001.txt</code>.", check: (s) => !!L().stat(s, H + "/Tickets/REQ-1001.txt"), answer: "touch REQ-1001.txt", hint: "touch REQ-1001.txt" },
          { text: "Create <code>REQ-1002.txt</code> and <code>REQ-1003.txt</code> in one command.", check: (s) => !!L().stat(s, H + "/Tickets/REQ-1002.txt") && !!L().stat(s, H + "/Tickets/REQ-1003.txt"), answer: "touch REQ-1002.txt REQ-1003.txt", hint: "touch, then both names with a space between" },
          { text: "Long listing to see them (size 0, because they're empty).", check: (s, l) => ran(l, /^ls\s+-l/) && out(l, /REQ-1003/), answer: "ls -l", hint: "ls -l" },
        ], { setup: (s) => { L().run(s, "mkdir -p " + H + "/Tickets"); s.cwd = H; s.history = []; s.last = null; } }),
        lesson("mb-09", "Copy and move: cp, mv", `<p>Both take two arguments: <strong>what</strong>, then <strong>where</strong>.</p>
${syn([["cp todo.txt Tickets/", "copy: the original stays, a copy appears in Tickets"], ["mv Tickets/todo.txt Tickets/old-todo.txt", "move to a new name in the same folder = rename"], ["mv report.pdf Documents/", "move it somewhere else"]])}
<p>A trailing <code>/</code> makes it clear the destination is a folder.</p>`, [
          { text: "Copy <code>~/Desktop/todo.txt</code> into <code>~/Tickets/</code>.", check: (s) => !!L().stat(s, H + "/Tickets/todo.txt") && !!L().stat(s, H + "/Desktop/todo.txt"), answer: "cp ~/Desktop/todo.txt ~/Tickets/", hint: "cp WHAT WHERE" },
          { text: "Rename the copy to <code>old-todo.txt</code>.", check: (s) => !!L().stat(s, H + "/Tickets/old-todo.txt") && !L().stat(s, H + "/Tickets/todo.txt"), answer: "mv ~/Tickets/todo.txt ~/Tickets/old-todo.txt", hint: "mv OLDNAME NEWNAME" },
          { text: "List <code>~/Tickets</code> to check.", check: (s, l) => ran(l, /^ls/) && out(l, /old-todo/), answer: "ls ~/Tickets", hint: "ls ~/Tickets" },
        ], { setup: (s) => { L().run(s, "mkdir -p " + H + "/Tickets"); s.history = []; s.last = null; } }),
        lesson("mb-10", "Deleting: rm", `<p><code>rm</code> <strong>r</strong>e<strong>m</strong>oves files. There's no Trash in the terminal: it's gone. Read the line twice before you press <kbd>Enter</kbd>.</p>
${syn([["rm old.txt", "delete one file"], ["rm -r Folder", "-r (recursive) deletes a folder and everything inside it"], ["rm -i file", "-i asks before each delete"]])}`, [
          { text: "Delete <code>~/Tickets/old-todo.txt</code>.", check: (s) => !L().stat(s, H + "/Tickets/old-todo.txt"), answer: "rm ~/Tickets/old-todo.txt", hint: "rm, then the path" },
          { text: "Delete the folder <code>~/Tickets/2026</code> and everything in it.", check: (s) => !L().stat(s, H + "/Tickets/2026"), answer: "rm -r ~/Tickets/2026", hint: "Folders need -r" },
          { text: "List <code>~/Tickets</code> to confirm.", check: (s, l) => ran(l, /^ls/) && !/2026/.test(l.out || ""), answer: "ls ~/Tickets", hint: "ls ~/Tickets" },
        ], { setup: (s) => { ["mkdir -p " + H + "/Tickets/2026/Nov", "touch " + H + "/Tickets/old-todo.txt"].forEach((c) => L().run(s, c)); s.history = []; s.last = null; } }),
        lesson("mb-11", "Getting help: man", `<p>Every command has a <strong>manual</strong>. <code>man</code> opens it. You don't need to memorise options; you need to know where to look.</p>
${syn([["man ls", "the manual for ls: every option explained"], ["man cp", "the manual for cp"]])}
<p>In a real terminal the manual opens full screen: <kbd>Space</kbd> for the next page, <kbd>q</kbd> to quit, <kbd>/</kbd> to search.</p>`, [
          { text: "Open the manual for <code>ls</code>.", check: (s, l) => ran(l, /^man\s+ls$/), answer: "man ls", hint: "man ls" },
          { text: "Open the manual for <code>cp</code>.", check: (s, l) => ran(l, /^man\s+cp$/), answer: "man cp", hint: "man cp" },
          { text: "And for <code>mkdir</code>. Which option makes parent folders?", check: (s, l) => ran(l, /^man\s+mkdir$/), answer: "man mkdir", hint: "man mkdir (the answer is -p)" },
        ]),
        { id: "mb-r1", kind: "recap", title: "Recap: terminal basics", minutes: 4, obj: "Theory check for this unit", questions: [
          { q: "What does pwd show?", a: ["The folder you're in", "Your password", "Running programs", "The Mac's name"], c: 0, why: "Print working directory." },
          { q: "Which shows hidden files?", a: ["ls -a", "ls -l", "ls -h", "ls -r"], c: 0, why: "-a = all, including names starting with a dot." },
          { q: "cd .. does what?", a: ["Goes up one folder", "Goes home", "Lists two folders", "Deletes the folder"], c: 0, why: "Two dots mean the parent folder." },
          { q: "mv notes.txt old.txt…", a: ["Renames notes.txt to old.txt", "Copies it", "Deletes both", "Opens both"], c: 0, why: "Moving to a new name in the same folder is a rename." },
          { q: "Which deletes a folder and everything inside?", a: ["rm -r Folder", "rm Folder", "rmdir -a Folder", "del Folder"], c: 0, why: "-r = recursive." },
          { q: "In a path, what does ~ mean?", a: ["Your home folder", "The top of the disk", "The previous folder", "Any file"], c: 0, why: "~ is short for /Users/your-name." },
        ] },
        { id: "mb-p1", kind: "project", title: "Project: Set up a ticket notes folder", minutes: 10, obj: "Uses every command in this unit",
          brief: `<p><strong>Your first week on the help desk.</strong> Your lead wants every tech to keep ticket notes in the same layout. Build it using only what you just learned:</p><ol><li>Start by checking where you are.</li><li>Make <code>~/HelpDesk/Open</code> and <code>~/HelpDesk/Closed</code>.</li><li>Create <code>REQ-2001.txt</code> in Open.</li><li>Copy your Desktop to-do list into HelpDesk as <code>todo.txt</code>.</li><li>Move REQ-2001 to Closed (it's fixed!).</li><li>Show the layout with a long listing, and read the to-do file.</li></ol>`,
          steps: [
            { text: "Where are you?", check: (s, l) => ran(l, /^pwd$/), answer: "pwd", hint: "pwd" },
            { text: "Make <code>~/HelpDesk/Open</code> (and HelpDesk) in one command.", check: (s) => !!L().stat(s, H + "/HelpDesk/Open"), answer: "mkdir -p ~/HelpDesk/Open", hint: "mkdir -p" },
            { text: "Make <code>~/HelpDesk/Closed</code>.", check: (s) => !!L().stat(s, H + "/HelpDesk/Closed"), answer: "mkdir ~/HelpDesk/Closed", hint: "mkdir" },
            { text: "Go into <code>~/HelpDesk</code>.", check: (s) => s.cwd === H + "/HelpDesk", answer: "cd ~/HelpDesk", hint: "cd" },
            { text: "Create <code>Open/REQ-2001.txt</code>.", check: (s) => !!L().stat(s, H + "/HelpDesk/Open/REQ-2001.txt"), answer: "touch Open/REQ-2001.txt", hint: "touch" },
            { text: "Copy <code>~/Desktop/todo.txt</code> here as <code>todo.txt</code>.", check: (s) => !!L().stat(s, H + "/HelpDesk/todo.txt"), answer: "cp ~/Desktop/todo.txt todo.txt", hint: "cp WHAT WHERE" },
            { text: "Move REQ-2001 into <code>Closed</code>.", check: (s) => !!L().stat(s, H + "/HelpDesk/Closed/REQ-2001.txt") && !L().stat(s, H + "/HelpDesk/Open/REQ-2001.txt"), answer: "mv Open/REQ-2001.txt Closed/", hint: "mv WHAT WHERE" },
            { text: "Long listing of Closed.", check: (s, l) => ran(l, /^ls\s+-l/) && out(l, /REQ-2001/), answer: "ls -l Closed", hint: "ls -l Closed" },
            { text: "Read your to-do list.", check: (s) => s.lastRead === H + "/HelpDesk/todo.txt", answer: "cat todo.txt", hint: "cat" },
          ] },
      ],
    });
  }

  // ======================================================================= Windows PowerShell
  {
    const HOME = "C:\\Users\\student", P = "PS C:\\Users\\student&gt; ";
    const at = (s, p) => s.cwd.toLowerCase() === p.toLowerCase();
    const st = (s, p) => PS().stat(s, p);
    prepend(C.windows, {
      title: "Unit 1: PowerShell basics, one command at a time",
      items: [
        lesson("wb-01", "Where am I? Get-Location", `<p><strong>PowerShell</strong> is the Windows command line. Open it from Start: type <em>PowerShell</em> (or <em>Terminal</em>) and press <kbd>Enter</kbd>.</p>
${ex(P)}
${syn([["PS", "you're in PowerShell"], ["C:\\Users\\student", "the folder you're in: drive C:, then Users, then student"], ["&gt;", "ready for a command"]])}
<p>PowerShell commands are called <strong>cmdlets</strong> and are named <strong>Verb-Noun</strong>: what to do, then what to do it to. Your first: <code>Get-Location</code> (get the location you're in).</p>
${ex(P + "Get-Location\n\nPath\n----\nC:\\Users\\student")}
<p>Capital letters don't matter: <code>get-location</code> works too. Most cmdlets also have a short <strong>alias</strong>; <code>pwd</code> is the alias for this one.</p>`, [
          { text: "Type <code>Get-Location</code> and press <kbd>Enter</kbd>.", check: (s, l) => ran(l, /^get-location$/i), answer: "Get-Location", hint: "Get-Location (with the dash)" },
          { text: "Now use its short alias.", check: (s, l) => ran(l, /^pwd$/i), answer: "pwd", hint: "pwd" },
        ]),
        lesson("wb-02", "What's here? Get-ChildItem", `<p><code>Get-ChildItem</code> lists the items inside a folder (its "children"). Its aliases are <code>dir</code> (like old Command Prompt) and <code>ls</code> (like Mac and Linux).</p>
${syn([["Get-ChildItem", "list the folder you're in"], ["Get-ChildItem Desktop", "list the Desktop folder inside this one"], ["dir Documents", "same cmdlet, shorter name"]])}
${ex(P + "Get-ChildItem Desktop\n\nMode   LastWriteTime      Length Name\n----   -------------      ------ ----\n-a---  11/28/2026 9:02 AM  11264 Q4 Report.docx\n-a---  11/27/2026 4:15 PM     72 todo.txt")}
<p>In the <strong>Mode</strong> column, <code>d</code> means a folder (directory) and <code>-a</code> means a file.</p>`, [
          { text: "List your home folder with the full cmdlet name.", check: (s, l) => ran(l, /^get-childitem$/i), answer: "Get-ChildItem", hint: "Get-ChildItem" },
          { text: "List your Desktop.", check: (s, l) => ran(l, /^(get-childitem|dir|ls|gci)\s+(\.\\)?desktop\\?$/i), answer: "Get-ChildItem Desktop", hint: "Get-ChildItem, a space, then the folder" },
          { text: "List Documents using the <code>dir</code> alias.", check: (s, l) => ran(l, /^dir\s+(\.\\)?documents\\?$/i), answer: "dir Documents", hint: "dir Documents" },
          { text: "List Downloads using <code>ls</code>.", check: (s, l) => ran(l, /^ls\s+(\.\\)?downloads\\?$/i), answer: "ls Downloads", hint: "ls Downloads" },
        ]),
        lesson("wb-03", "Moving around: Set-Location", `<p><code>Set-Location</code> moves you into another folder. Its alias is <code>cd</code>.</p>
${syn([["Set-Location Desktop", "go into Desktop"], ["cd ..", "up one level"], ["cd ~", "back to your profile folder"], ["cd C:\\", "the top of the C: drive"]])}
<p>Windows paths use backslashes (<code>\\</code>). Press <kbd>Tab</kbd> to finish names; it adds quotes around names with spaces.</p>`, [
          { text: "Go into Desktop with the full cmdlet.", check: (s, l) => at(s, HOME + "\\Desktop") && ran(l, /^set-location/i), answer: "Set-Location Desktop", hint: "Set-Location Desktop" },
          { text: "Check where you are.", check: (s, l) => ran(l, /^(get-location|pwd)$/i) && at(s, HOME + "\\Desktop"), answer: "Get-Location", hint: "Get-Location" },
          { text: "Go up one level with the alias.", check: (s) => at(s, HOME), answer: "cd ..", hint: "cd .." },
          { text: "Go into Documents.", check: (s) => at(s, HOME + "\\Documents"), answer: "cd Documents", hint: "cd Documents" },
          { text: "Go to the top of the C: drive.", check: (s) => /^c:\\?$/i.test(s.cwd), answer: "cd C:\\", hint: "cd C:\\" },
          { text: "Go home in one step.", check: (s) => at(s, HOME) && s.history.length >= 5, answer: "cd ~", hint: "cd ~" },
        ]),
        lesson("wb-04", "Reading files: Get-Content", `<p><code>Get-Content</code> prints a text file. Aliases: <code>cat</code> and <code>type</code>.</p>
${syn([["Get-Content Desktop\\todo.txt", "print a file inside Desktop"], ["cat Documents\\notes.txt", "the alias"], ["Get-Content C:\\Logs\\backup.log -Tail 2", "-Tail 2: only the last 2 lines (logs get long)"]])}`, [
          { text: "Read <code>Desktop\\todo.txt</code>.", check: (s, l) => ran(l, /^(get-content|cat|type|gc)\s+/i) && out(l, /map the S: drive/), answer: "Get-Content Desktop\\todo.txt", hint: "Get-Content, then the path" },
          { text: "Read <code>Documents\\notes.txt</code> with <code>cat</code>.", check: (s, l) => ran(l, /^cat\s+/i) && out(l, /Help desk notes/), answer: "cat Documents\\notes.txt", hint: "cat Documents\\notes.txt" },
          { text: "Show only the last 2 lines of <code>C:\\Logs\\backup.log</code>.", check: (s, l) => ran(l, /-tail\s+2/i) && out(l, /FAILED/), answer: "Get-Content C:\\Logs\\backup.log -Tail 2", hint: "Add -Tail 2 at the end" },
        ]),
        lesson("wb-05", "Clearing the screen: Clear-Host", `<p><code>Clear-Host</code> wipes the screen; aliases <code>cls</code> and <code>clear</code>. Nothing is deleted. Press <kbd>↑</kbd> to bring back earlier commands.</p>`, [
          { text: "List something so the screen isn't empty.", check: (s, l) => ran(l, /^(get-childitem|dir|ls)/i), answer: "dir", hint: "dir" },
          { text: "Clear it with the full cmdlet.", check: (s, l) => ran(l, /^clear-host$/i), answer: "Clear-Host", hint: "Clear-Host" },
          { text: "List again, then clear it with the short alias.", check: (s, l) => ran(l, /^cls$/i), answer: "cls", hint: "cls" },
        ]),
        lesson("wb-06", "Getting help: Get-Help", `<p>You'll never memorise every cmdlet. <code>Get-Help</code> explains any of them.</p>
${syn([["Get-Help Get-ChildItem", "what it does and its syntax"], ["Get-Help Set-Location", "same for another cmdlet"]])}
<p>In the <strong>SYNTAX</strong> section, words in <code>[ ]</code> are optional and <code>&lt; &gt;</code> shows the kind of value expected.</p>`, [
          { text: "Read the help for <code>Get-ChildItem</code>.", check: (s, l) => ran(l, /^(get-help|help|man)\s+get-childitem/i), answer: "Get-Help Get-ChildItem", hint: "Get-Help Get-ChildItem" },
          { text: "Read the help for <code>Get-Content</code>.", check: (s, l) => ran(l, /^(get-help|help|man)\s+get-content/i), answer: "Get-Help Get-Content", hint: "Get-Help Get-Content" },
          { text: "Read the help for <code>Set-Location</code>.", check: (s, l) => ran(l, /^(get-help|help|man)\s+set-location/i), answer: "Get-Help Set-Location", hint: "Get-Help Set-Location" },
        ]),
        lesson("wb-07", "Finding commands: Get-Command", `<p>Because every cmdlet is Verb-Noun, you can search by either half.</p>
${syn([["Get-Command -Verb Get", "every cmdlet that gets something"], ["Get-Command -Noun Service", "everything you can do to services"], ["-Verb, -Noun", "parameters: a dash and a name, then the value"]])}`, [
          { text: "Every command whose noun is <code>Service</code>.", check: (s, l) => ran(l, /^get-command\s+-noun\s+service$/i), answer: "Get-Command -Noun Service", hint: "Get-Command -Noun Service" },
          { text: "Every command whose noun is <code>Item</code> (files and folders).", check: (s, l) => ran(l, /^get-command\s+-noun\s+item$/i), answer: "Get-Command -Noun Item", hint: "Get-Command -Noun Item" },
          { text: "Every command whose verb is <code>Stop</code>.", check: (s, l) => ran(l, /^get-command\s+-verb\s+stop$/i), answer: "Get-Command -Verb Stop", hint: "Get-Command -Verb Stop" },
        ]),
        lesson("wb-08", "Making folders and files: New-Item", `<p><code>New-Item</code> creates folders and files. <code>-ItemType</code> says which; <code>mkdir</code> is a shortcut for folders.</p>
${syn([["New-Item -ItemType Directory -Name Tickets", "a folder called Tickets here"], ["mkdir Projects", "the folder shortcut"], ["New-Item -ItemType File -Name notes.txt", "an empty file"]])}`, [
          { text: "Make a folder <code>Tickets</code> with New-Item.", check: (s) => { const f = st(s, HOME + "\\Tickets"); return !!f && f.type === "dir"; }, answer: "New-Item -ItemType Directory -Name Tickets", hint: "New-Item -ItemType Directory -Name Tickets" },
          { text: "Make a folder <code>Projects</code> with the shortcut.", check: (s) => !!st(s, HOME + "\\Projects"), answer: "mkdir Projects", hint: "mkdir Projects" },
          { text: "Go into Tickets.", check: (s) => at(s, HOME + "\\Tickets"), answer: "cd Tickets", hint: "cd Tickets" },
          { text: "Create an empty file <code>REQ-1001.txt</code> here.", check: (s) => !!st(s, HOME + "\\Tickets\\REQ-1001.txt"), answer: "New-Item -ItemType File -Name REQ-1001.txt", hint: "-ItemType File" },
        ], { setup: (s) => { s.cwd = HOME; } }),
        lesson("wb-09", "Copy and move: Copy-Item, Move-Item", `<p>Both take <strong>what</strong>, then <strong>where</strong>. Aliases: <code>copy</code>/<code>cp</code> and <code>move</code>/<code>mv</code>.</p>
${syn([["Copy-Item Desktop\\todo.txt Tickets", "copy into Tickets; the original stays"], ["Move-Item Tickets\\todo.txt Tickets\\old.txt", "move to a new name = rename"]])}`, [
          { text: "Copy <code>Desktop\\todo.txt</code> into <code>Tickets</code>.", check: (s) => !!st(s, HOME + "\\Tickets\\todo.txt") && !!st(s, HOME + "\\Desktop\\todo.txt"), answer: "Copy-Item Desktop\\todo.txt Tickets", hint: "Copy-Item WHAT WHERE" },
          { text: "Rename the copy to <code>old-todo.txt</code>.", check: (s) => !!st(s, HOME + "\\Tickets\\old-todo.txt") && !st(s, HOME + "\\Tickets\\todo.txt"), answer: "Move-Item Tickets\\todo.txt Tickets\\old-todo.txt", hint: "Move-Item OLD NEW" },
          { text: "List Tickets to check.", check: (s, l) => ran(l, /^(get-childitem|dir|ls|gci)\s+/i) && out(l, /old-todo/), answer: "dir Tickets", hint: "dir Tickets" },
        ], { setup: (s) => { PS().run(s, "mkdir Tickets"); s.cwd = HOME; s.history = []; s.last = null; } }),
        lesson("wb-10", "Deleting: Remove-Item", `<p><code>Remove-Item</code> deletes (aliases <code>del</code>, <code>rm</code>). From PowerShell it skips the Recycle Bin. Add <code>-WhatIf</code> to see what <em>would</em> happen without doing it; a good habit on real systems.</p>
${syn([["Remove-Item Tickets\\old-todo.txt -WhatIf", "dry run: shows, changes nothing"], ["Remove-Item Tickets\\old-todo.txt", "delete it"], ["Remove-Item Projects -Recurse", "a folder and everything in it"]])}`, [
          { text: "Dry run: what would deleting <code>Tickets\\old-todo.txt</code> do?", check: (s, l) => ran(l, /^(remove-item|del|rm)\s+.*-whatif/i), answer: "Remove-Item Tickets\\old-todo.txt -WhatIf", hint: "Add -WhatIf" },
          { text: "Now delete it for real.", check: (s) => !st(s, HOME + "\\Tickets\\old-todo.txt"), answer: "Remove-Item Tickets\\old-todo.txt", hint: "Same command without -WhatIf" },
          { text: "Delete the <code>Projects</code> folder.", check: (s) => !st(s, HOME + "\\Projects"), answer: "Remove-Item Projects -Recurse", hint: "-Recurse for folders" },
        ], { setup: (s) => { ["mkdir Tickets", "mkdir Projects", "Copy-Item Desktop\\todo.txt Tickets\\old-todo.txt"].forEach((c) => PS().run(s, c)); s.cwd = HOME; s.history = []; s.last = null; } }),
        { id: "wb-r1", kind: "recap", title: "Recap: PowerShell basics", minutes: 4, obj: "Theory check for this unit", questions: [
          { q: "PowerShell cmdlets are named…", a: ["Verb-Noun", "Noun-Verb", "verb_noun", "Any way you like"], c: 0, why: "Like Get-Service: what to do, then to what." },
          { q: "Which lists a folder's contents?", a: ["Get-ChildItem", "Get-Location", "Get-Content", "Get-Command"], c: 0, why: "Aliases dir and ls." },
          { q: "Get-Content's alias is…", a: ["cat", "cd", "pwd", "cls"], c: 0, why: "cat and type both run Get-Content." },
          { q: "What does -WhatIf do?", a: ["Shows what would happen without changing anything", "Deletes without asking", "Runs as admin", "Opens help"], c: 0, why: "A dry run." },
          { q: "How do you see a cmdlet's syntax?", a: ["Get-Help NAME", "Show-Syntax NAME", "NAME /?", "Get-Command -Help"], c: 0, why: "Get-Help explains any cmdlet." },
          { q: "cd .. does what?", a: ["Goes up one folder", "Goes to C:\\", "Lists folders", "Opens Explorer"], c: 0, why: ".. is the parent folder." },
        ] },
        { id: "wb-p1", kind: "project", title: "Project: Organise a user's Downloads", minutes: 10, obj: "Uses every cmdlet in this unit",
          brief: `<p><strong>Ticket REQ-4471:</strong> "I can't find my W-2 in Downloads." Make a <code>Downloads\\PDFs</code> folder, move the two PDFs into it, delete the old installer, and show the user the result. Use only what you just learned.</p>`,
          steps: [
            { text: "Check where you are.", check: (s, l) => ran(l, /^(get-location|pwd)$/i), answer: "Get-Location", hint: "Get-Location" },
            { text: "Go into Downloads.", check: (s) => at(s, HOME + "\\Downloads"), answer: "cd Downloads", hint: "cd Downloads" },
            { text: "List what's there.", check: (s, l) => ran(l, /^(get-childitem|dir|ls|gci)$/i), answer: "Get-ChildItem", hint: "Get-ChildItem" },
            { text: "Make a folder <code>PDFs</code>.", check: (s) => !!st(s, HOME + "\\Downloads\\PDFs"), answer: "New-Item -ItemType Directory -Name PDFs", hint: "New-Item or mkdir" },
            { text: "Move <code>w2-2025.pdf</code> into PDFs.", check: (s) => !!st(s, HOME + "\\Downloads\\PDFs\\w2-2025.pdf"), answer: "Move-Item w2-2025.pdf PDFs", hint: "Move-Item WHAT WHERE" },
            { text: "Move <code>invoice-1042.pdf</code> into PDFs.", check: (s) => !!st(s, HOME + "\\Downloads\\PDFs\\invoice-1042.pdf"), answer: "Move-Item invoice-1042.pdf PDFs", hint: "Same as before" },
            { text: "Delete the old installer <code>ChromeSetup.exe</code>.", check: (s) => !st(s, HOME + "\\Downloads\\ChromeSetup.exe"), answer: "Remove-Item ChromeSetup.exe", hint: "Remove-Item" },
            { text: "Show the user the PDFs folder.", check: (s, l) => ran(l, /^(get-childitem|dir|ls|gci)\s+(\.\\)?pdfs\\?$/i) && out(l, /w2-2025/), answer: "Get-ChildItem PDFs", hint: "Get-ChildItem PDFs" },
          ] },
      ],
    });
  }

  // ======================================================================= Git: shell survival kit
  {
    const H = "/home/student", P = "<span class=\"g\">student@web01</span>:~$ ";
    prepend(C.git, {
      title: "Unit 1: Shell basics you'll use with Git",
      items: [
        lesson("gb-01", "Where am I and what's here? pwd, ls", `<p>Git runs in a terminal, so first the four commands you'll type around it all day. This practice server runs Ubuntu Linux; the same commands work on a Mac.</p>
${syn([["pwd", "<strong>p</strong>rint <strong>w</strong>orking <strong>d</strong>irectory: the folder you're in"], ["ls", "<strong>l</strong>i<strong>s</strong>t what's in it"], ["ls -a", "<strong>a</strong>ll: include hidden names starting with a dot. Git's own data lives in a hidden <code>.git</code> folder"]])}
${ex(P + "pwd\n/home/student\n" + P + "ls -a\n.  ..  .bashrc  notes.txt")}`, [
          { text: "Show where you are.", check: (s, l) => ran(l, /^pwd$/), answer: "pwd", hint: "pwd" },
          { text: "List what's here.", check: (s, l) => ran(l, /^ls$/), answer: "ls", hint: "ls" },
          { text: "List again, including hidden files.", check: (s, l) => ran(l, /^ls\s+-a$/), answer: "ls -a", hint: "ls -a" },
        ]),
        lesson("gb-02", "Making and entering folders: mkdir, cd", `<p>Every Git project is a folder. You'll make one and step into it.</p>
${syn([["mkdir home-lab", "<strong>m</strong>a<strong>k</strong>e a <strong>dir</strong>ectory (folder) called home-lab"], ["cd home-lab", "<strong>c</strong>hange <strong>d</strong>irectory: go into it"], ["cd ..", "up one level"], ["cd ~", "back to your home folder"]])}`, [
          { text: "Make a folder called <code>practice</code>.", check: (s) => !!L().stat(s, H + "/practice"), answer: "mkdir practice", hint: "mkdir practice" },
          { text: "Go into it.", check: (s) => s.cwd === H + "/practice", answer: "cd practice", hint: "cd practice" },
          { text: "Confirm with pwd.", check: (s, l) => ran(l, /^pwd$/) && s.cwd === H + "/practice", answer: "pwd", hint: "pwd" },
          { text: "Go back up.", check: (s) => s.cwd === H, answer: "cd ..", hint: "cd .." },
        ]),
        lesson("gb-03", "Writing a file: echo and >", `<p>The quickest way to put a line of text in a file:</p>
${syn([["echo \"# Home lab\"", "print the text in quotes"], ["&gt; README.md", "send that text into README.md instead of the screen (creates or <strong>replaces</strong> it)"], ["&gt;&gt; README.md", "two arrows <strong>add</strong> to the end instead of replacing"]])}
${ex(P + "echo \"# Home lab\" &gt; README.md\n" + P + "echo \"Notes and scripts\" &gt;&gt; README.md")}`, [
          { text: "Write <code># Practice</code> into <code>notes.md</code>.", check: (s) => { const f = L().stat(s, H + "/notes.md"); return !!f && /# Practice/.test(f.content); }, answer: "echo \"# Practice\" > notes.md", hint: "echo \"...\" > notes.md" },
          { text: "Add a second line, <code>Line two</code>, without replacing the first.", check: (s) => { const f = L().stat(s, H + "/notes.md"); return !!f && /# Practice/.test(f.content) && /Line two/.test(f.content); }, answer: "echo \"Line two\" >> notes.md", hint: "Two arrows: >>" },
        ]),
        lesson("gb-04", "Reading a file: cat", `<p><code>cat</code> prints a file. You'll use it to check a file before you commit it.</p>
${syn([["cat notes.md", "print notes.md"], ["cat ~/.bashrc", "a hidden file in your home folder"]])}`, [
          { text: "Print <code>notes.md</code>.", check: (s) => s.lastRead === H + "/notes.md", answer: "cat notes.md", hint: "cat notes.md" },
          { text: "Add a third line, <code>Line three</code>, then print the file again.", check: (s, l) => ran(l, /^cat\s+notes\.md$/) && out(l, /Line three/), answer: "echo \"Line three\" >> notes.md   then   cat notes.md", hint: "echo ... >> notes.md, then cat notes.md" },
        ], { setup: (s) => { L().put(s, H + "/notes.md", "# Practice\nLine two\n"); } }),
        lesson("gb-05", "Editing a file: nano", `<p><code>nano</code> opens a simple editor for longer changes.</p>
${syn([["nano README.md", "open (or create) README.md"], ["Ctrl+O", "save (O for Output). Here, the Save button does it"], ["Ctrl+X", "exit"]])}`, [
          { text: "Open <code>README.md</code> in nano, write <code># My first repo</code>, save and exit.", file: { path: "README.md", content: "# My first repo\n" }, check: (s) => { const f = L().stat(s, H + "/README.md"); return !!f && /# My first repo/.test(f.content); }, answer: "nano README.md", hint: "nano README.md" },
          { text: "Check it with cat.", check: (s, l) => ran(l, /^cat\s+README\.md$/) && out(l, /first repo/), answer: "cat README.md", hint: "cat README.md" },
        ]),
        { id: "gb-r1", kind: "recap", title: "Recap: shell basics", minutes: 3, obj: "Theory check for this unit", questions: [
          { q: "Which shows hidden files like .git?", a: ["ls -a", "ls", "pwd -a", "cat -a"], c: 0, why: "-a = all." },
          { q: "echo \"hi\" > file.txt…", a: ["Replaces file.txt's contents with hi", "Adds hi to the end", "Prints file.txt", "Deletes file.txt"], c: 0, why: "One > replaces; >> appends." },
          { q: "What does cd .. do?", a: ["Up one folder", "Into a folder called ..", "Home", "Lists folders"], c: 0, why: ".. is the parent folder." },
          { q: "How do you save in nano?", a: ["Ctrl+O", "Ctrl+S", ":w", "Esc"], c: 0, why: "Ctrl+O writes the file out; Ctrl+X exits." },
        ] },
      ],
    });
  }

  // ======================================================================= Docker: one command per lesson
  {
    const P = "<span class=\"g\">student@web01</span>:~$ ";
    const D = (s) => HTC.sim.docker.init(s);
    const Cn = (s, n) => D(s).containers.find((c) => c.name === n);
    const ready = (s) => { L().grantSudo(s); HTC.sim.docker.ready(s); };
    const pre = (cmds) => (s) => { ready(s); cmds.forEach((c) => L().run(s, c)); s.history = []; s.last = null; s.sudoUsed = false; };
    prepend(C.docker, {
      title: "Unit 1: Docker one command at a time",
      items: [
        lesson("db-01", "Is Docker installed? docker --version", `<p>Every Docker command starts with the word <code>docker</code>, followed by what you want it to do. First, prove it's installed:</p>
${syn([["docker", "the Docker program"], ["--version", "an option: print the version number and stop"]])}
${ex(P + "docker --version\nDocker version 27.3.1, build ce12230")}
<p>On a real machine you'd install Docker Engine (Linux) or Docker Desktop (Mac/Windows) first. Here it's ready, and you're already in the <code>docker</code> group that's allowed to use it.</p>`, [
          { text: "Show Docker's version.", check: (s, l) => ran(l, /^docker\s+(--version|-v)$/), answer: "docker --version", hint: "docker --version" },
          { text: "Run it again with the short form <code>-v</code>.", check: (s, l) => ran(l, /^docker\s+-v$/), answer: "docker -v", hint: "docker -v" },
        ], { setup: ready }),
        lesson("db-02", "Your first container: docker run", `<p><code>docker run IMAGE</code> starts a container from an image. If the image isn't on this machine yet, Docker downloads (<strong>pulls</strong>) it first.</p>
${syn([["docker", "the Docker program"], ["run", "create and start a container"], ["hello-world", "the image to run: a tiny test image that prints a message and exits"]])}
<p>Run it twice and compare: the first time you'll see "Unable to find image locally… Pulling"; the second time it starts immediately because the image is already here.</p>`, [
          { text: "Run the <code>hello-world</code> image.", check: (s, l) => ran(l, /^docker\s+run\s+hello-world$/) && out(l, /Hello from Docker/), answer: "docker run hello-world", hint: "docker run hello-world" },
          { text: "Run it again. Notice there's no download this time.", check: (s, l) => ran(l, /^docker\s+run\s+hello-world$/) && !/Pulling/.test(l.out || ""), answer: "docker run hello-world", hint: "↑ then Enter" },
        ], { setup: ready }),
        lesson("db-03", "What images do I have? docker images", `<p><code>docker images</code> lists the images stored on this machine: the recipes containers are made from.</p>
${syn([["docker images", "list images: REPOSITORY (name), TAG (version), IMAGE ID, CREATED, SIZE"]])}
<p>A name with no tag means the tag <code>latest</code>.</p>`, [
          { text: "List the images on this machine.", check: (s, l) => ran(l, /^docker\s+(images|image\s+ls)$/) && out(l, /hello-world/), answer: "docker images", hint: "docker images" },
        ], { setup: pre(["docker run hello-world"]) }),
        lesson("db-04", "What's running? docker ps", `<p><code>docker ps</code> lists <em>running</em> containers (ps = process status). hello-world already exited, so you need <code>-a</code> to see it.</p>
${syn([["docker ps", "running containers only"], ["docker ps -a", "-a (all): stopped ones too, with their exit status"]])}`, [
          { text: "List running containers.", check: (s, l) => ran(l, /^docker\s+ps$/), answer: "docker ps", hint: "docker ps" },
          { text: "List all containers, including stopped ones.", check: (s, l) => ran(l, /^docker\s+ps\s+-a$/) && out(l, /Exited/), answer: "docker ps -a", hint: "docker ps -a" },
        ], { setup: pre(["docker run hello-world"]) }),
        lesson("db-05", "Download without running: docker pull", `<p><code>docker pull IMAGE</code> downloads an image without starting anything. Teams pull ahead of time so starting is fast.</p>
${syn([["docker pull nginx", "the nginx web server, tag latest"], ["docker pull alpine:3.20", "name:tag picks a version"]])}`, [
          { text: "Pull <code>nginx</code>.", check: (s, l) => ran(l, /^docker\s+pull\s+nginx$/), answer: "docker pull nginx", hint: "docker pull nginx" },
          { text: "Pull <code>alpine</code>, a tiny Linux image.", check: (s, l) => ran(l, /^docker\s+pull\s+alpine/), answer: "docker pull alpine", hint: "docker pull alpine" },
          { text: "List your images to see both.", check: (s, l) => ran(l, /^docker\s+images$/) && out(l, /nginx/) && out(l, /alpine/), answer: "docker images", hint: "docker images" },
        ], { setup: ready }),
        lesson("db-06", "Run in the background: docker run -d --name", `<p>A web server keeps running, so start it <strong>detached</strong> (in the background) and give it a name you'll use in later commands.</p>
${syn([["-d", "detached: run in the background and give you the prompt back"], ["--name web1", "call the container web1 (otherwise Docker invents a name)"], ["nginx", "the image"]])}
${ex(P + "docker run -d --name web1 nginx\n3f9a1c2b7d8e…")}
<p>The long string is the new container's ID.</p>`, [
          { text: "Start nginx in the background, named <code>web1</code>.", check: (s) => !!Cn(s, "web1") && Cn(s, "web1").state === "running", answer: "docker run -d --name web1 nginx", hint: "docker run -d --name web1 nginx" },
          { text: "Confirm it's running.", check: (s, l) => ran(l, /^docker\s+ps$/) && out(l, /web1/), answer: "docker ps", hint: "docker ps" },
          { text: "Start a second one named <code>web2</code>.", check: (s) => !!Cn(s, "web2") && Cn(s, "web2").state === "running", answer: "docker run -d --name web2 nginx", hint: "Same command, new name" },
        ], { setup: ready }),
        lesson("db-07", "What did it say? docker logs", `<p>A background container's output goes to its <strong>log</strong>. <code>docker logs NAME</code> shows it: the first place to look when a container misbehaves.</p>
${syn([["docker logs web1", "everything web1 has printed"], ["docker logs --tail 5 web1", "--tail 5: only the last 5 lines"]])}`, [
          { text: "Show web1's log.", check: (s, l) => ran(l, /^docker\s+logs\s+web1$/), answer: "docker logs web1", hint: "docker logs web1" },
          { text: "Show only its last 2 lines.", check: (s, l) => ran(l, /^docker\s+logs\s+--tail\s+2\s+web1$/), answer: "docker logs --tail 2 web1", hint: "docker logs --tail 2 web1" },
        ], { setup: pre(["docker run -d --name web1 nginx"]) }),
        lesson("db-08", "Stopping: docker stop", `<p><code>docker stop NAME</code> asks a container to shut down cleanly. It still exists (stopped), so you can start it again.</p>
${syn([["docker stop web1", "stop web1"]])}`, [
          { text: "Stop web1.", check: (s) => !!Cn(s, "web1") && Cn(s, "web1").state !== "running", answer: "docker stop web1", hint: "docker stop web1" },
          { text: "Show that it's gone from the running list.", check: (s, l) => ran(l, /^docker\s+ps$/) && !/web1/.test(l.out || ""), answer: "docker ps", hint: "docker ps" },
          { text: "Show that it still exists, stopped.", check: (s, l) => ran(l, /^docker\s+ps\s+-a$/) && out(l, /web1/), answer: "docker ps -a", hint: "docker ps -a" },
        ], { setup: pre(["docker run -d --name web1 nginx"]) }),
        lesson("db-09", "Starting again: docker start", `<p><code>docker start NAME</code> restarts a stopped container with the same settings. (<code>docker restart NAME</code> does stop + start in one go.)</p>`, [
          { text: "Start web1 again.", check: (s) => !!Cn(s, "web1") && Cn(s, "web1").state === "running", answer: "docker start web1", hint: "docker start web1" },
          { text: "Restart it in one command.", check: (s, l) => ran(l, /^docker\s+restart\s+web1$/), answer: "docker restart web1", hint: "docker restart web1" },
        ], { setup: pre(["docker run -d --name web1 nginx", "docker stop web1"]) }),
        lesson("db-10", "Deleting containers: docker rm", `<p><code>docker rm NAME</code> deletes a stopped container. A running one needs stopping first, or <code>-f</code> (force) to stop and delete in one go.</p>
${syn([["docker rm old", "delete a stopped container"], ["docker rm -f web1", "-f: stop it and delete it"]])}`, [
          { text: "Delete the stopped container <code>old</code>.", check: (s) => !Cn(s, "old"), answer: "docker rm old", hint: "docker rm old" },
          { text: "Force-delete the running <code>web1</code>.", check: (s) => !Cn(s, "web1"), answer: "docker rm -f web1", hint: "docker rm -f web1" },
          { text: "Check nothing is left.", check: (s, l) => ran(l, /^docker\s+ps\s+-a$/) && !/web1|old/.test(l.out || ""), answer: "docker ps -a", hint: "docker ps -a" },
        ], { setup: pre(["docker run -d --name web1 nginx", "docker run -d --name old nginx", "docker stop old"]) }),
        lesson("db-11", "Deleting images: docker rmi", `<p><code>docker rmi IMAGE</code> deletes an image to free disk space. Docker refuses while a container (even a stopped one) still uses it.</p>
${syn([["docker rmi hello-world", "delete the hello-world image"]])}`, [
          { text: "Try to delete <code>hello-world</code>. It's still used by a stopped container.", check: (s, l) => ran(l, /^docker\s+rmi\s+hello-world$/), answer: "docker rmi hello-world", hint: "docker rmi hello-world" },
          { text: "Find that container (it has a random name).", check: (s, l) => ran(l, /^docker\s+ps\s+-a$/), answer: "docker ps -a", hint: "docker ps -a" },
          { text: "Clean up every stopped container in one go: <code>docker system prune -f</code> (-f = don't ask to confirm).", check: (s) => !D(s).containers.some((c) => c.image.startsWith("hello-world")), answer: "docker system prune -f", hint: "docker system prune -f" },
          { text: "Now delete the image.", check: (s) => !Object.keys(D(s).images).some((k) => k.startsWith("hello-world")), answer: "docker rmi hello-world", hint: "docker rmi hello-world" },
        ], { setup: pre(["docker run hello-world"]) }),
        lesson("db-12", "Reaching a container: -p", `<p>A container has its own private network. <code>-p HOST:CONTAINER</code> <strong>publishes</strong> a port so traffic to the server reaches it.</p>
${syn([["-p 8080:80", "connections to port 8080 on this server go to port 80 in the container"], ["curl localhost:8080", "fetch the page to test it"]])}`, [
          { text: "Run nginx in the background named <code>site</code>, publishing 8080 to 80.", check: (s) => { const c = Cn(s, "site"); return !!c && c.state === "running" && JSON.stringify(c.ports || "").includes("8080"); }, answer: "docker run -d -p 8080:80 --name site nginx", hint: "docker run -d -p 8080:80 --name site nginx" },
          { text: "Test it.", check: (s, l) => ran(l, /^curl\s+(http:\/\/)?(localhost|127\.0\.0\.1):8080/) && out(l, /nginx/i), answer: "curl localhost:8080", hint: "curl localhost:8080" },
        ], { setup: ready }),
        lesson("db-13", "Inside a container: docker exec", `<p><code>docker exec NAME COMMAND</code> runs a command inside a running container. Great for looking around while troubleshooting.</p>
${syn([["docker exec site ls /usr/share/nginx/html", "list nginx's web folder inside the container"], ["docker exec -it site sh", "-it: an interactive shell inside it (exit to leave)"]])}`, [
          { text: "List <code>/usr/share/nginx/html</code> inside <code>site</code>.", check: (s, l) => ran(l, /^docker\s+exec\s+site\s+ls\s+\/usr\/share\/nginx\/html\/?$/), answer: "docker exec site ls /usr/share/nginx/html", hint: "docker exec site ls /usr/share/nginx/html" },
          { text: "Print the container's hostname.", check: (s, l) => ran(l, /^docker\s+exec\s+site\s+hostname$/), answer: "docker exec site hostname", hint: "docker exec site hostname" },
        ], { setup: pre(["docker run -d -p 8080:80 --name site nginx"]) }),
        { id: "db-r1", kind: "recap", title: "Recap: one command at a time", minutes: 4, obj: "Theory check for this unit", questions: [
          { q: "docker ps shows…", a: ["Running containers", "All images", "Stopped containers only", "Docker's version"], c: 0, why: "Add -a for stopped ones." },
          { q: "What does -d do in docker run -d?", a: ["Runs it in the background", "Deletes it after", "Debug mode", "Downloads only"], c: 0, why: "Detached." },
          { q: "-p 8080:80 means…", a: ["Server port 8080 goes to container port 80", "Container 8080 to server 80", "Two containers", "Pull port 80"], c: 0, why: "HOST:CONTAINER." },
          { q: "Why might docker rmi fail?", a: ["A container still uses the image", "The image is too big", "You aren't root", "It never fails"], c: 0, why: "Remove the containers first." },
          { q: "Which shows a container's output?", a: ["docker logs NAME", "docker cat NAME", "docker ps NAME", "docker show NAME"], c: 0, why: "logs." },
          { q: "docker stop vs docker rm…", a: ["stop shuts it down; rm deletes it", "They're the same", "rm stops; stop deletes", "stop deletes the image"], c: 0, why: "A stopped container still exists until rm." },
        ] },
        { id: "db-p1", kind: "project", title: "Project: A test web server, start to finish", minutes: 10, obj: "Uses every command in this unit",
          brief: `<p><strong>Request REQ-5520:</strong> the web team wants a throwaway nginx on port 8081 to test a page. Pull it, run it, prove it works, check its log, then clean everything up.</p>`,
          setup: ready,
          steps: [
            { text: "Check Docker is installed.", check: (s, l) => ran(l, /^docker\s+(--version|-v)$/), answer: "docker --version", hint: "docker --version" },
            { text: "Pull <code>nginx</code>.", check: (s, l) => ran(l, /^docker\s+pull\s+nginx/), answer: "docker pull nginx", hint: "docker pull" },
            { text: "Run it in the background as <code>test-site</code> on port 8081.", check: (s) => { const c = Cn(s, "test-site"); return !!c && c.state === "running" && JSON.stringify(c.ports || "").includes("8081"); }, answer: "docker run -d -p 8081:80 --name test-site nginx", hint: "-d, -p 8081:80, --name" },
            { text: "Prove it's serving.", check: (s, l) => ran(l, /^curl\s+(http:\/\/)?(localhost|127\.0\.0\.1):8081/), answer: "curl localhost:8081", hint: "curl" },
            { text: "Check its log for your request.", check: (s, l) => ran(l, /^docker\s+logs\s+(--tail\s+\d+\s+)?test-site$/), answer: "docker logs test-site", hint: "docker logs" },
            { text: "Stop it.", check: (s) => !!Cn(s, "test-site") && Cn(s, "test-site").state !== "running", answer: "docker stop test-site", hint: "docker stop" },
            { text: "Delete it.", check: (s) => !Cn(s, "test-site"), answer: "docker rm test-site", hint: "docker rm" },
            { text: "Show nothing is left running or stopped.", check: (s, l) => ran(l, /^docker\s+ps\s+-a$/) && !/test-site/.test(l.out || ""), answer: "docker ps -a", hint: "docker ps -a" },
          ] },
      ],
    });
  }

  // ======================================================================= Networking: everyday commands
  {
    const SHOW = (what) => new RegExp("^(do\\s+)?sh(o(w)?)?\\s+" + what, "i");
    const pcLab = () => ({
      devices: [{ id: "R1", kind: "router", x: 380, y: 50, hostname: "Router" }, { id: "SW1", kind: "switch", x: 380, y: 150 }, { id: "PC1", kind: "pc", x: 230, y: 270, ip: "192.168.1.11", mask: "255.255.255.0", gw: "192.168.1.1" }, { id: "PC2", kind: "pc", x: 530, y: 270, ip: "192.168.1.12", mask: "255.255.255.0", gw: "192.168.1.1" }],
      links: [["R1", "GigabitEthernet0/0", "SW1", "Gi0/1"], ["PC1", "eth0", "SW1", "Fa0/1"], ["PC2", "eth0", "SW1", "Fa0/2"]],
      setup: (lab) => { const r = HTC.netlab.dev(lab, "R1").state; r.awaitReturn = false; Object.assign(r.interfaces["GigabitEthernet0/0"], { ip: "192.168.1.1", mask: "255.255.255.0", up: true }); },
    });
    const onDev = (l, id, re) => !!l && l.dev === id && re.test(l.cmd);
    const ready = (s) => { s.awaitReturn = false; };
    prepend(C.ccna, {
      title: "Unit 1: Everyday commands for new network techs",
      items: [
        lesson("nb-01", "A PC's address: ipconfig", `<p>Before touching a router, start where help desk tickets start: the user's PC. Every device on a network has an <strong>IP address</strong> (its address, like <code>192.168.1.11</code>), a <strong>subnet mask</strong> (which addresses are "local") and a <strong>default gateway</strong> (the router it sends everything else to).</p>
<p>On Windows, <code>ipconfig</code> shows all three. In this lab, click a PC to open its command prompt.</p>
${ex("C:\\&gt; ipconfig\n   IPv4 Address. . . : 192.168.1.11\n   Subnet Mask . . . : 255.255.255.0\n   Default Gateway . : 192.168.1.1")}
${syn([["ipconfig", "show this PC's address, mask and gateway"], ["ipconfig /all", "on a real PC: also the MAC address, DNS servers and DHCP details"]])}`, [
          { text: "Click <strong>PC1</strong> and show its address.", check: (s, l) => onDev(l, "PC1", /^ipconfig$/i), answer: "ipconfig", hint: "Click PC1, then type ipconfig" },
          { text: "Now do the same on <strong>PC2</strong>. Different address, same gateway?", check: (s, l) => onDev(l, "PC2", /^ipconfig$/i), answer: "ipconfig", hint: "Click PC2, then ipconfig" },
        ], { lab: pcLab() }),
        lesson("nb-02", "Can it reach? ping", `<p><code>ping</code> sends small test messages to an address and waits for replies. It's the first test on almost every network ticket.</p>
${syn([["ping 192.168.1.12", "is PC2 reachable from here?"], ["ping 192.168.1.1", "can I reach my gateway (the router)?"]])}
<p>Replies mean the path works. "Request timed out" means something in between is broken, or the other device is off or blocking pings.</p>`, [
          { text: "From PC1, ping PC2 (<code>192.168.1.12</code>).", check: (s, l, lab) => { const p = HTC.netlab.dev(lab, "PC1").state.lastPing; return !!p && p.to === "192.168.1.12" && p.ok; }, answer: "ping 192.168.1.12", hint: "Click PC1, then ping 192.168.1.12" },
          { text: "From PC1, ping the gateway (<code>192.168.1.1</code>).", check: (s, l, lab) => { const p = HTC.netlab.dev(lab, "PC1").state.lastPing; return !!p && p.to === "192.168.1.1" && p.ok; }, answer: "ping 192.168.1.1", hint: "ping 192.168.1.1" },
          { text: "From PC2, ping PC1.", check: (s, l, lab) => { const p = HTC.netlab.dev(lab, "PC2").state.lastPing; return !!p && p.to === "192.168.1.11" && p.ok; }, answer: "ping 192.168.1.11", hint: "Click PC2, then ping 192.168.1.11" },
        ], { lab: pcLab() }),
        lesson("nb-03", "Getting in: enable and disable", `<p>A Cisco router starts you in <strong>user mode</strong>, shown by <code>&gt;</code> at the end of the prompt. You can look at a little, change nothing.</p>
${syn([["Router&gt;", "user mode: look only"], ["enable", "go up to <strong>privileged mode</strong>; the prompt ends in #"], ["Router#", "privileged mode: see everything, save, restart"], ["disable", "back down to user mode"]])}
<p>Short forms work: <code>en</code> for enable.</p>`, [
          { text: "Click the router console, then go to privileged mode.", check: (s) => s.mode === "priv", answer: "enable", hint: "enable" },
          { text: "Go back down to user mode.", check: (s, l) => ran(l, /^disable$/i) && s.mode === "user", answer: "disable", hint: "disable" },
          { text: "Up again, using the short form.", check: (s, l) => ran(l, /^en$/i) && s.mode === "priv", answer: "en", hint: "en" },
        ], { setup: ready }),
        lesson("nb-04", "About the device: show version", `<p><code>show</code> commands look; they never change anything, so they're safe to run any time. <code>show version</code> answers "what is this box?": model, IOS software version, how long it's been up, and how it last restarted.</p>
${syn([["show", "display information"], ["version", "about the hardware and software"], ["sh ver", "the short form: IOS accepts any unique abbreviation"]])}`, [
          { text: "Show the router's version info.", check: (s, l) => ran(l, SHOW("ver")), answer: "show version", hint: "show version" },
          { text: "Same thing, short form.", check: (s, l) => ran(l, /^sh\s+ver/i), answer: "sh ver", hint: "sh ver" },
        ], { setup: (s) => { s.awaitReturn = false; s.mode = "priv"; } }),
        lesson("nb-05", "Interfaces at a glance: show ip interface brief", `<p>The command network techs type most. One line per port (interface) with its address and whether it's up.</p>
${syn([["show ip interface brief", "address and status of every interface"], ["Status / Protocol", "up/up = working. administratively down = someone turned it off (shutdown). down/down = no cable or the other end is off"], ["sh ip int br", "short form"]])}`, [
          { text: "Show every interface's address and status.", check: (s, l) => ran(l, SHOW("ip\\s+int")), answer: "show ip interface brief", hint: "show ip interface brief" },
          { text: "Again with the short form <code>sh ip int br</code>.", check: (s, l) => ran(l, /^sh\s+ip\s+int\s+br/i), answer: "sh ip int br", hint: "sh ip int br" },
        ], { setup: (s) => { s.awaitReturn = false; s.mode = "priv"; } }),
        lesson("nb-06", "The whole setup: show running-config", `<p>The <strong>running configuration</strong> is every setting in use right now. The <strong>startup configuration</strong> is the saved copy loaded at boot. Changes go into running immediately and are lost on reboot unless you save.</p>
${syn([["show running-config", "every current setting (sh run)"], ["show startup-config", "the saved copy"], ["copy running-config startup-config", "save (copy run start)"]])}`, [
          { text: "Show the running configuration.", check: (s, l) => ran(l, SHOW("run")), answer: "show running-config", hint: "show running-config" },
          { text: "Show the saved (startup) configuration.", check: (s, l) => ran(l, SHOW("start")), answer: "show startup-config", hint: "show startup-config" },
          { text: "Save the running config.", check: (s) => s.saved, answer: "copy running-config startup-config", hint: "copy running-config startup-config (copy run start)" },
        ], { setup: (s) => { s.awaitReturn = false; s.mode = "priv"; } }),
        lesson("nb-07", "Asking the router: ? and Tab", `<p>You don't have to remember everything. Type <code>?</code> to list what you can type next, or a few letters then <code>?</code> to see matches. <kbd>Tab</kbd> finishes a word.</p>
${syn([["?", "every command available in this mode"], ["show ?", "everything you can show"], ["sh<kbd>Tab</kbd>", "completes to show"]])}`, [
          { text: "List the commands available here.", check: (s, l) => ran(l, /^\?$/), answer: "?", hint: "Just a question mark" },
          { text: "List what you can <code>show</code>.", check: (s, l) => ran(l, /^show\s+\?$/i), answer: "show ?", hint: "show ?" },
        ], { setup: (s) => { s.awaitReturn = false; s.mode = "priv"; } }),
        lesson("nb-08", "Changing settings: configure terminal, exit, end", `<p>To change anything you enter <strong>configuration mode</strong>. The prompt shows where you are:</p>
${syn([["configure terminal", "enter global configuration: Router(config)#. Short: conf t"], ["interface g0/0", "go into one port's settings: Router(config-if)#"], ["exit", "up one level"], ["end", "all the way out to Router#"]])}`, [
          { text: "Enter configuration mode.", check: (s) => s.mode === "config", answer: "configure terminal", hint: "configure terminal (conf t)" },
          { text: "Go into interface <code>g0/0</code>.", check: (s) => s.mode === "if", answer: "interface g0/0", hint: "interface g0/0" },
          { text: "Go up one level.", check: (s, l) => ran(l, /^exit$/i) && s.mode === "config", answer: "exit", hint: "exit" },
          { text: "Back into g0/0, then all the way out in one command.", check: (s, l) => ran(l, /^end$/i) && s.mode === "priv", answer: "interface g0/0   end", hint: "interface g0/0, then end" },
        ], { setup: (s) => { s.awaitReturn = false; s.mode = "priv"; } }),
        lesson("nb-09", "Naming it: hostname", `<p>A good name tells you where you are on a busy network. <code>hostname</code> sets it (in configuration mode) and the prompt changes right away.</p>
${syn([["hostname DAL-R1", "name the router DAL-R1 (site and role)"]])}`, [
          { text: "Enter configuration mode.", check: (s) => s.mode === "config", answer: "conf t", hint: "conf t" },
          { text: "Name the router <code>DAL-R1</code>.", check: (s) => s.hostname === "DAL-R1", answer: "hostname DAL-R1", hint: "hostname DAL-R1" },
          { text: "Leave configuration mode and save.", check: (s) => s.saved && /hostname DAL-R1/.test(s.savedConfig || ""), answer: "end   copy running-config startup-config", hint: "end, then copy run start" },
        ], { setup: (s) => { s.awaitReturn = false; s.mode = "priv"; } }),
        { id: "nb-r1", kind: "recap", title: "Recap: everyday commands", minutes: 4, obj: "Theory check for this unit", questions: [
          { q: "What does ipconfig show?", a: ["The PC's IP address, mask and gateway", "Every router's config", "Which apps are open", "The Wi-Fi password"], c: 0, why: "Address, mask, gateway (and more with /all)." },
          { q: "Router> means…", a: ["User mode: look only", "Configuration mode", "Privileged mode", "The router is off"], c: 0, why: "# is privileged; (config)# is configuration." },
          { q: "Which command is used most to check interfaces?", a: ["show ip interface brief", "show version", "show clock", "ping"], c: 0, why: "One line per port with address and status." },
          { q: "administratively down means…", a: ["Someone turned the port off with shutdown", "No cable", "Bad IP address", "The router is rebooting"], c: 0, why: "no shutdown turns it on." },
          { q: "Changes are lost on reboot unless you…", a: ["copy running-config startup-config", "exit", "show running-config", "end"], c: 0, why: "That saves the running config." },
          { q: "What does ? do?", a: ["Lists what you can type next", "Shows help on a website", "Repeats the last command", "Restarts the router"], c: 0, why: "Context help." },
        ] },
      ],
    });
  }
})(window.HTC);
