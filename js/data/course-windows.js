// Windows PowerShell course: from Verb-Noun basics to the object pipeline, admin tasks,
// troubleshooting and scripts, on a simulated Windows 11 company laptop (WS-LAB-042).
// PowerShell ignores letter case, so checks use case-insensitive patterns.
(function (HTC) {
  "use strict";
  const PS = () => HTC.sim.ps;
  const HOME = "C:\\Users\\student";
  const ran = (l, re) => !!l && re.test(l.cmd);
  const out = (l, re) => !!l && re.test(l.out || "");
  const okRan = (l, re) => ran(l, re) && l.status === 0;
  const st = (s, p) => PS().stat(s, p);
  const has = (s, p, re) => { const f = st(s, p); return !!f && f.type === "file" && re.test(f.content); };
  const svc = (s, n) => PS().svc(s, n);
  const ex = (lines) => `<div class="example">${lines}</div>`;
  const P = "PS C:\\Users\\student&gt; ";
  const run = (s, cmds) => { cmds.forEach((c) => PS().run(s, c)); s.history = []; s.last = null; };
  const stuckJobs = (s) => { s.printers[0].PrinterStatus = "Error"; s.printers[0].jobs = [{ Id: 41, DocumentName: "Q4 Report.docx", SubmittedTime: "11/29/2026 8:51:02 AM", JobStatus: "Error, Printing" }, { Id: 42, DocumentName: "Invoice-1042.pdf", SubmittedTime: "11/29/2026 8:53:40 AM", JobStatus: "Error, Printing" }, { Id: 43, DocumentName: "Timesheet.xlsx", SubmittedTime: "11/29/2026 9:02:13 AM", JobStatus: "Error, Printing" }]; };

  HTC.data.courses.windows = {
    id: "windows", title: "Windows PowerShell", sim: "powershell",
    units: [
      {
        title: "Unit 1: PowerShell basics",
        items: [
          {
            id: "ws-01", kind: "lesson", title: "Verb-Noun and getting help", minutes: 8, obj: "CompTIA A+ 220-1202 1.2 · MD-102",
            learn: `<p><strong>PowerShell</strong> is Windows' command line and scripting language. It's how admins manage hundreds of PCs at once, and it also runs Azure (<code>Az</code> module), Microsoft 365 and Entra ID.</p>
<p>Open it from Start → <em>Terminal</em>. Commands are called <strong>cmdlets</strong> and are named <strong>Verb-Noun</strong>:</p>
${ex(P + "Get-Service      <span class=\"d\">← get (read) services</span>\n" + P + "Restart-Service  <span class=\"d\">← restart one</span>\n" + P + "Get-Process\n" + P + "Stop-Process")}
<p>So if you know the noun, you can guess the command. Two cmdlets help you find the rest:</p>
<ul><li><code>Get-Command -Noun Service</code> lists every command that works on services.</li><li><code>Get-Help Get-Service</code> explains one. Add <code>-Examples</code> for examples.</li></ul>
<p>PowerShell doesn't care about capital letters: <code>get-service</code> works too. And familiar names like <code>ls</code>, <code>cd</code> and <code>cat</code> are <strong>aliases</strong> for the real cmdlets.</p>`,
            steps: [
              { text: "List every command whose noun is <code>Service</code>.", check: (s, l) => ran(l, /^get-command\s+-noun\s+service$/i) && out(l, /Restart-Service/), answer: "Get-Command -Noun Service", hint: "Get-Command -Noun Service" },
              { text: "Read the help for <code>Get-Service</code>.", check: (s, l) => ran(l, /^(get-help|help|man)\s+get-service/i), answer: "Get-Help Get-Service", hint: "Get-Help Get-Service" },
              { text: "Find every command that <em>restarts</em> something.", check: (s, l) => ran(l, /^get-command\s+-verb\s+restart$/i), answer: "Get-Command -Verb Restart", hint: "Get-Command -Verb Restart" },
              { text: "See which real cmdlet <code>ls</code> is an alias for.", check: (s, l) => ran(l, /^get-alias\s+ls$/i) && out(l, /Get-ChildItem/), answer: "Get-Alias ls", hint: "Get-Alias ls" },
              { text: "Show the PowerShell version.", check: (s, l) => ran(l, /^\$psversiontable/i), answer: "$PSVersionTable", hint: "$PSVersionTable" },
            ],
          },
          {
            id: "ws-02", kind: "lesson", title: "Moving around", minutes: 7, obj: "CompTIA A+ 220-1202 1.2",
            learn: `<p>Windows paths start with a drive letter and use backslashes: <code>C:\\Users\\student\\Documents</code>.</p>
<table><tr><td><code>Get-Location</code> (<code>pwd</code>)</td><td>where am I?</td></tr>
<tr><td><code>Get-ChildItem</code> (<code>ls</code>, <code>dir</code>)</td><td>what's here?</td></tr>
<tr><td><code>Set-Location</code> (<code>cd</code>)</td><td>go somewhere</td></tr></table>
${ex(P + "Set-Location Documents\nPS C:\\Users\\student\\Documents&gt; cd ..\n" + P + "cd C:\\Logs")}
<p>In the listing, <code>d----</code> in the Mode column means a folder. <kbd>Tab</kbd> completes names, including ones with spaces (it adds quotes for you).</p>`,
            steps: [
              { text: "Where are you?", check: (s, l) => ran(l, /^(get-location|pwd|gl)$/i), answer: "Get-Location", hint: "Get-Location" },
              { text: "List what's here.", check: (s, l) => ran(l, /^(get-childitem|ls|dir|gci)$/i), answer: "Get-ChildItem", hint: "Get-ChildItem" },
              { text: "Go into Documents.", check: (s) => /\\Documents$/i.test(s.cwd), answer: "Set-Location Documents", hint: "Set-Location Documents (or cd Documents)" },
              { text: "Go back up one level.", check: (s) => s.cwd.toLowerCase() === HOME.toLowerCase(), answer: "cd ..", hint: "cd .." },
              { text: "Jump to <code>C:\\Logs</code> and list it.", check: (s, l) => /^C:\\Logs$/i.test(s.cwd) && ran(l, /^(get-childitem|ls|dir|gci)/i), answer: "cd C:\\Logs   then   Get-ChildItem", hint: "cd C:\\Logs, then Get-ChildItem" },
            ],
          },
          {
            id: "ws-03", kind: "lesson", title: "Working with files", minutes: 10, obj: "CompTIA A+ 220-1202 1.2",
            learn: `<p>The file cmdlets follow the same pattern:</p>
${ex(P + "New-Item -ItemType Directory -Name Reports\n" + P + 'New-Item -Path Reports\\ticket.txt -ItemType File -Value "Printer jammed"\n' + P + "Get-Content Reports\\ticket.txt\n" + P + 'Add-Content -Path Reports\\ticket.txt -Value "Cleared the jam"\n' + P + "Copy-Item Reports\\ticket.txt C:\\Temp\n" + P + "Remove-Item C:\\Temp\\ticket.txt")}
<ul><li><code>-Name</code>, <code>-Path</code>, <code>-Value</code> are <strong>parameters</strong>. Type <code>-</code> and press <kbd>Tab</kbd> to see them.</li><li><code>Remove-Item</code> skips the Recycle Bin. Gone is gone.</li><li>Deleting a folder that isn't empty needs <code>-Recurse</code>.</li></ul>`,
            steps: [
              { text: "Make a folder called <code>Reports</code> in your home folder.", check: (s) => !!st(s, HOME + "\\Reports"), answer: "New-Item -ItemType Directory -Name Reports", hint: "New-Item -ItemType Directory -Name Reports (or mkdir Reports)" },
              { text: "Create <code>Reports\\ticket-4410.txt</code> containing <code>Printer on floor 2 jammed</code>.", check: (s) => has(s, HOME + "\\Reports\\ticket-4410.txt", /jammed/i), answer: 'New-Item -Path Reports\\ticket-4410.txt -ItemType File -Value "Printer on floor 2 jammed"', hint: 'New-Item -Path Reports\\ticket-4410.txt -ItemType File -Value "..."' },
              { text: "Add a second line: <code>Cleared the jam, test page OK</code>.", check: (s) => has(s, HOME + "\\Reports\\ticket-4410.txt", /test page/i), answer: 'Add-Content -Path Reports\\ticket-4410.txt -Value "Cleared the jam, test page OK"', hint: 'Add-Content -Path ... -Value "..."' },
              { text: "Print the file.", check: (s, l) => ran(l, /^(get-content|cat|gc|type)\s+/i) && out(l, /test page/i), answer: "Get-Content Reports\\ticket-4410.txt", hint: "Get-Content Reports\\ticket-4410.txt" },
              { text: "Copy it to <code>C:\\Temp</code>.", check: (s) => !!st(s, "C:\\Temp\\ticket-4410.txt"), answer: "Copy-Item Reports\\ticket-4410.txt C:\\Temp", hint: "Copy-Item SOURCE DESTINATION" },
              { text: "Delete the copy in <code>C:\\Temp</code>.", check: (s) => !st(s, "C:\\Temp\\ticket-4410.txt") && !!st(s, HOME + "\\Reports\\ticket-4410.txt"), answer: "Remove-Item C:\\Temp\\ticket-4410.txt", hint: "Remove-Item C:\\Temp\\ticket-4410.txt" },
            ],
          },
          {
            id: "ws-r1", kind: "recap", title: "Recap: PowerShell basics", minutes: 3, obj: "Theory check for this unit",
            questions: [
              { q: "Which command lists every cmdlet that works on services?", a: ["Get-Command -Noun Service", "Get-Service -All", "Get-Help Service", "ls services"], c: 0, why: "Get-Command finds commands by verb or noun." },
              { q: "In PowerShell, ls is…", a: ["An alias for Get-ChildItem", "A Linux program", "A different command with fewer features", "Not available"], c: 0, why: "Aliases make familiar names work." },
              { q: "Remove-Item on a file…", a: ["Deletes it without the Recycle Bin", "Moves it to the Recycle Bin", "Hides it", "Asks for admin rights"], c: 0, why: "There's no undo." },
              { q: "Does capitalization matter in cmdlet names?", a: ["No", "Yes, always", "Only for the verb", "Only in scripts"], c: 0, why: "get-service and Get-Service are the same." },
            ],
          },
          {
            id: "ws-p1", kind: "project", title: "Project: Organize a user's Downloads", minutes: 10, obj: "Uses lessons 1 to 3",
            brief: `<p><strong>Ticket REQ-7720:</strong> "I can't find anything in Downloads." Sort the files into <code>PDFs</code>, <code>Images</code> and <code>Installers</code> (the <code>.exe</code> and <code>.zip</code> files), and delete <code>notes-old.txt</code>, which the user says is safe to remove.</p>
<p><code>*.pdf</code> matches every file ending in .pdf, and <code>Move-Item</code> takes wildcards.</p>`,
            steps: [
              { text: "Go to Downloads and list it.", check: (s, l) => /\\Downloads$/i.test(s.cwd) && ran(l, /^(get-childitem|ls|dir|gci)/i), answer: "cd Downloads   then   Get-ChildItem", hint: "cd Downloads, then Get-ChildItem" },
              { text: "Make the three folders.", check: (s) => ["PDFs", "Images", "Installers"].every((d) => !!st(s, HOME + "\\Downloads\\" + d)), answer: "mkdir PDFs   then   mkdir Images   then   mkdir Installers", hint: "mkdir NAME three times (mkdir is short for New-Item -ItemType Directory)." },
              { text: "Move the PDFs.", check: (s) => !!st(s, HOME + "\\Downloads\\PDFs\\w2-2025.pdf") && !st(s, HOME + "\\Downloads\\w2-2025.pdf"), answer: "Move-Item *.pdf PDFs", hint: "Move-Item *.pdf PDFs" },
              { text: "Move the photos.", check: (s) => !!st(s, HOME + "\\Downloads\\Images\\IMG_2231.jpg"), answer: "Move-Item *.jpg Images", hint: "Move-Item *.jpg Images" },
              { text: "Move the installers and the driver pack.", check: (s) => !!st(s, HOME + "\\Downloads\\Installers\\ChromeSetup.exe") && !!st(s, HOME + "\\Downloads\\Installers\\old-driver-pack.zip"), answer: "Move-Item *.exe Installers   then   Move-Item *.zip Installers", hint: "Two Move-Item commands." },
              { text: "Delete <code>notes-old.txt</code>.", check: (s) => !st(s, HOME + "\\Downloads\\notes-old.txt"), answer: "Remove-Item notes-old.txt", hint: "Remove-Item notes-old.txt" },
              { text: "Show every file in Downloads and its new folders.", check: (s, l) => ran(l, /-recurse/i) && out(l, /PDFs/), answer: "Get-ChildItem -Recurse -File", hint: "Get-ChildItem -Recurse -File" },
            ],
          },
        ],
      },
      {
        title: "Unit 2: Objects and the pipeline",
        items: [
          {
            id: "ws-04", kind: "lesson", title: "Everything is an object", minutes: 9, obj: "MD-102 · AZ-104 PowerShell",
            learn: `<p>This is the big idea that makes PowerShell different from Linux shells. A Linux command outputs <em>text</em>. A PowerShell cmdlet outputs <strong>objects</strong>: little records with named <strong>properties</strong>.</p>
${ex(P + "Get-Process chrome\n\nHandles  WS(M) CPU(s)   Id ProcessName\n------- ------ ------ ---- -----------\n    980 410.00 512.30 7440 chrome")}
<p>The table is just how PowerShell <em>shows</em> the objects. Each process really has properties like <code>Name</code>, <code>Id</code>, <code>CPU</code> and <code>WS</code> (memory in bytes). <code>Get-Member</code> lists them:</p>
${ex(P + "Get-Process | Get-Member")}
<p>Wrap a command in brackets to use its result: <code>(Get-Process).Count</code> counts processes.</p>`,
            steps: [
              { text: "List the running processes.", check: (s, l) => ran(l, /^(get-process|ps|gps)$/i), answer: "Get-Process", hint: "Get-Process" },
              { text: "Show only Chrome.", check: (s, l) => ran(l, /^(get-process|ps|gps)\s+(-name\s+)?chrome$/i), answer: "Get-Process chrome", hint: "Get-Process chrome" },
              { text: "List the properties a process object has.", check: (s, l) => ran(l, /^(get-process|ps|gps)\s*\|\s*(get-member|gm)$/i), answer: "Get-Process | Get-Member", hint: "Get-Process | Get-Member" },
              { text: "Count the processes.", check: (s, l) => ran(l, /^\(\s*(get-process|ps|gps)\s*\)\.count$/i), answer: "(Get-Process).Count", hint: "(Get-Process).Count" },
              { text: "Show every property of the Print Spooler service as a list.", check: (s, l) => ran(l, /^(get-service|gsv)\s+spooler\s*\|\s*(format-list|fl)/i) && out(l, /StartType/), answer: "Get-Service Spooler | Format-List *", hint: "Get-Service Spooler | Format-List *" },
            ],
          },
          {
            id: "ws-05", kind: "lesson", title: "Filtering and sorting", minutes: 10, obj: "MD-102 · SC-200 KQL thinking",
            learn: `<p>Because the pipeline carries objects, you filter and sort by property name, not by cutting up text:</p>
${ex(P + "Get-Service | Where-Object Status -eq Stopped\n" + P + "Get-Process | Sort-Object CPU -Descending | Select-Object -First 5\n" + P + "Get-Process | Where-Object { $_.WS -gt 200MB }")}
<ul><li><code>Where-Object</code> keeps matching objects. Inside <code>{ }</code>, <code>$_</code> means "the current object".</li><li>Comparison operators are words: <code>-eq</code>, <code>-ne</code>, <code>-gt</code>, <code>-lt</code>, <code>-like 'win*'</code>. Combine with <code>-and</code> / <code>-or</code>.</li><li><code>Sort-Object</code> orders; <code>Select-Object</code> picks properties or <code>-First N</code>.</li><li>PowerShell understands <code>KB</code>, <code>MB</code> and <code>GB</code>: <code>200MB</code> is a number.</li></ul>
<p>If you go on to Microsoft Sentinel, its KQL queries filter and sort the same way.</p>`,
            setup: (s) => { svc(s, "WSearch").Status = "Stopped"; },
            steps: [
              { text: "List the stopped services.", check: (s, l) => ran(l, /where-object\s+status\s+-eq\s+stopped|where-object\s*\{\s*\$_\.status\s+-eq\s+['"]?stopped/i) && out(l, /RemoteRegistry/), answer: "Get-Service | Where-Object Status -eq Stopped", hint: "Get-Service | Where-Object Status -eq Stopped" },
              { text: "Show the 5 processes using the most CPU.", check: (s, l) => ran(l, /sort-object\s+(-property\s+)?cpu\s+-desc/i) && ran(l, /-first\s+5/i), answer: "Get-Process | Sort-Object CPU -Descending | Select-Object -First 5", hint: "Sort, then Select-Object -First 5." },
              { text: "Show processes using more than 200 MB of memory.", check: (s, l) => ran(l, /\$_\.ws\s+-gt\s+200mb/i), answer: "Get-Process | Where-Object { $_.WS -gt 200MB }", hint: "Where-Object { $_.WS -gt 200MB }" },
              { text: "Find services set to start automatically that aren't running. (This is a real health check.)", check: (s, l) => ran(l, /starttype.*-eq.*automatic/i) && ran(l, /-and/i) && out(l, /WSearch/), answer: 'Get-Service | Where-Object { $_.StartType -eq "Automatic" -and $_.Status -ne "Running" }', hint: 'Where-Object { $_.StartType -eq "Automatic" -and $_.Status -ne "Running" }', why: "Windows Search should be running but isn't. That's why the user's Start menu search is broken." },
              { text: "Show just the name and status of services whose name starts with <code>Win</code>.", check: (s, l) => ran(l, /-like\s+['"]?win\*/i) && ran(l, /select-object/i), answer: 'Get-Service | Where-Object { $_.Name -like "Win*" } | Select-Object Name, Status', hint: 'Where-Object { $_.Name -like "Win*" } | Select-Object Name, Status' },
            ],
          },
          {
            id: "ws-06", kind: "lesson", title: "Reports with Measure and Export-Csv", minutes: 10, obj: "MD-102 · reporting",
            learn: `<p>Managers want numbers and spreadsheets. PowerShell turns objects into both:</p>
${ex(P + "Get-ChildItem -Recurse -File | Measure-Object -Property Length -Sum\n" + P + "Get-Service | Group-Object Status\n" + P + "Get-Service | Select-Object Name, Status, StartType | Export-Csv C:\\Temp\\services.csv -NoTypeInformation\n" + P + "Import-Csv C:\\Temp\\services.csv | Where-Object Status -eq Stopped")}
<ul><li><code>Measure-Object</code> counts, and with <code>-Sum</code>/<code>-Average</code>/<code>-Maximum</code> does the maths.</li><li><code>Group-Object</code> counts how many objects share a value.</li><li><code>Export-Csv</code> writes a file Excel opens. <code>-NoTypeInformation</code> leaves out an extra header line older PowerShell adds.</li><li><code>Import-Csv</code> reads it back <em>as objects</em>.</li></ul>`,
            steps: [
              { text: "Count services by status.", check: (s, l) => ran(l, /group-object\s+(-property\s+)?status/i), answer: "Get-Service | Group-Object Status", hint: "Get-Service | Group-Object Status" },
              { text: "Total the size of every file in your home folder.", check: (s, l) => ran(l, /measure-object\s+(-property\s+)?length\s+-sum/i), answer: "Get-ChildItem -Recurse -File | Measure-Object -Property Length -Sum", hint: "Get-ChildItem -Recurse -File | Measure-Object -Property Length -Sum" },
              { text: "Export each service's name, status and start type to <code>C:\\Temp\\services.csv</code>.", check: (s) => has(s, "C:\\Temp\\services.csv", /"Name","Status","StartType"/), answer: "Get-Service | Select-Object Name, Status, StartType | Export-Csv C:\\Temp\\services.csv -NoTypeInformation", hint: "Select-Object Name, Status, StartType | Export-Csv PATH -NoTypeInformation" },
              { text: "Look at the first 3 lines of the file.", check: (s, l) => ran(l, /get-content\s+.*services\.csv.*-(totalcount|head|first)\s+3/i), answer: "Get-Content C:\\Temp\\services.csv -TotalCount 3", hint: "Get-Content PATH -TotalCount 3" },
              { text: "Read it back as objects and show only the stopped ones.", check: (s, l) => ran(l, /import-csv/i) && out(l, /RemoteRegistry/), answer: "Import-Csv C:\\Temp\\services.csv | Where-Object Status -eq Stopped", hint: "Import-Csv PATH | Where-Object Status -eq Stopped" },
            ],
          },
          {
            id: "ws-r2", kind: "recap", title: "Recap: objects and the pipeline", minutes: 4, obj: "Theory check for this unit",
            questions: [
              { q: "In Where-Object { $_.CPU -gt 100 }, what is $_?", a: ["The current object in the pipeline", "The last command's text", "A variable you must create first", "The CPU count"], c: 0, why: "$_ (or $PSItem) is each object as it passes through." },
              { q: "Which operator means 'greater than'?", a: ["-gt", ">", "-greater", "gt"], c: 0, why: "> means redirect to a file in PowerShell, so comparisons use -gt, -lt, -eq..." },
              { q: "Why is Import-Csv better than Get-Content for a CSV?", a: ["It gives objects with named properties", "It's faster to type", "It edits the file", "It sorts automatically"], c: 0, why: "Then you can Where-Object and Sort-Object by column name." },
              { q: "How do you see which properties an object has?", a: ["Pipe it to Get-Member", "Get-Help", "Format-Table", "Select-Object -First 1"], c: 0, why: "Get-Member lists properties and methods." },
            ],
          },
          {
            id: "ws-p2", kind: "project", title: "Project: Health snapshot for a slow-PC ticket", minutes: 15, obj: "Uses lessons 4 to 6",
            brief: `<p><strong>Ticket INC-7731:</strong> "My PC is slow and Start menu search doesn't work." Before you change anything, collect evidence for the ticket and save it in <code>C:\\Temp</code>:</p>
<ul><li><code>top-processes.csv</code>: the 5 processes using the most memory (Name, Id, CPU, WS)</li><li><code>stopped-services.csv</code>: automatic services that aren't running (Name, DisplayName, Status)</li><li>the free space on drive C:</li><li>which apps have updates waiting</li></ul>`,
            setup: (s) => { svc(s, "WSearch").Status = "Stopped"; },
            steps: [
              { text: "Show the 5 processes using the most memory.", check: (s, l) => ran(l, /sort-object\s+(-property\s+)?ws\s+-desc/i) && ran(l, /-first\s+5/i), answer: "Get-Process | Sort-Object WS -Descending | Select-Object -First 5", hint: "Sort by WS (working set = memory)." },
              { text: "Save those 5 (Name, Id, CPU, WS) to <code>C:\\Temp\\top-processes.csv</code>.", check: (s) => has(s, "C:\\Temp\\top-processes.csv", /"Name","Id","CPU","WS"[\s\S]*chrome/i), answer: "Get-Process | Sort-Object WS -Descending | Select-Object -First 5 Name, Id, CPU, WS | Export-Csv C:\\Temp\\top-processes.csv -NoTypeInformation", hint: "Select-Object -First 5 Name, Id, CPU, WS | Export-Csv ..." },
              { text: "Save automatic-but-stopped services (Name, DisplayName, Status) to <code>C:\\Temp\\stopped-services.csv</code>.", check: (s) => has(s, "C:\\Temp\\stopped-services.csv", /WSearch/), answer: 'Get-Service | Where-Object { $_.StartType -eq "Automatic" -and $_.Status -ne "Running" } | Select-Object Name, DisplayName, Status | Export-Csv C:\\Temp\\stopped-services.csv -NoTypeInformation', hint: "Lesson 5's filter, then Select-Object and Export-Csv." },
              { text: "Check free space on C:.", check: (s, l) => ran(l, /get-psdrive\s+(-name\s+)?c|win32_logicaldisk|get-volume/i), answer: "Get-PSDrive C", hint: "Get-PSDrive C" },
              { text: "List apps with updates waiting.", check: (s, l) => ran(l, /^winget\s+upgrade$/i), answer: "winget upgrade", hint: "winget upgrade" },
              { text: "Confirm both reports are in <code>C:\\Temp</code>.", check: (s, l) => ran(l, /^(get-childitem|ls|dir|gci)\s+c:\\temp/i) && out(l, /stopped-services/), answer: "Get-ChildItem C:\\Temp", hint: "Get-ChildItem C:\\Temp" },
            ],
          },
        ],
      },
      {
        title: "Unit 3: Admin and troubleshooting",
        items: [
          {
            id: "ws-07", kind: "lesson", title: "Run as administrator", minutes: 9, obj: "CompTIA A+ 220-1202 2.x (UAC, least privilege)",
            learn: `<p>Even if your account is an administrator, Windows runs programs with <em>standard</em> rights until you approve more. That's <strong>User Account Control (UAC)</strong>, and it's why so many fixes fail with "Access denied" in a normal window.</p>
${ex(P + "Restart-Service Spooler\nRestart-Service: Service 'Spooler' cannot be changed... Cannot open Spooler service\n" + P + "Start-Process pwsh -Verb RunAs     <span class=\"d\">← opens an elevated window (UAC prompt)</span>")}
<p>An elevated window says <strong>Administrator:</strong> in its title. <code>whoami /groups</code> shows the difference: in a normal window the Administrators group is marked <em>deny only</em>.</p>
<p>Elevate for the task, then close that window. Doing everyday work as admin is how one bad click becomes a compromised PC.</p>`,
            steps: [
              { text: "Check the Print Spooler service.", check: (s, l) => ran(l, /^(get-service|gsv)\s+(-name\s+)?spooler$/i), answer: "Get-Service Spooler", hint: "Get-Service Spooler" },
              { text: "Try to restart it in this normal window.", check: (s, l) => ran(l, /^restart-service\s+(-name\s+)?spooler$/i) && out(l, /Administrator/), answer: "Restart-Service Spooler", hint: "Restart-Service Spooler" },
              { text: "Look at your groups. Find <em>deny only</em>.", check: (s, l) => ran(l, /^whoami\s+\/groups$/i), answer: "whoami /groups", hint: "whoami /groups" },
              { text: "Open an elevated PowerShell window.", check: (s) => s.admin, answer: "Start-Process pwsh -Verb RunAs", hint: "Start-Process pwsh -Verb RunAs" },
              { text: "Restart the spooler again.", check: (s, l) => okRan(l, /^restart-service\s+(-name\s+)?spooler$/i), answer: "Restart-Service Spooler", hint: "Restart-Service Spooler" },
              { text: "Confirm it's running.", check: (s, l) => ran(l, /^(get-service|gsv)\s+(-name\s+)?spooler$/i) && out(l, /Running/), answer: "Get-Service Spooler", hint: "Get-Service Spooler" },
            ],
          },
          {
            id: "ws-08", kind: "lesson", title: "Network troubleshooting", minutes: 10, obj: "Network+ 5.5 · CompTIA A+ 220-1201 5.x",
            learn: `<p>Classic commands and their PowerShell versions:</p>
<table><tr><td><code>ipconfig /all</code></td><td>address, gateway, DNS servers, DHCP</td></tr>
<tr><td><code>Test-NetConnection fs01 -Port 445</code></td><td>can I reach this server <em>on this port</em>? (445 = file sharing, 3389 = Remote Desktop, 443 = HTTPS)</td></tr>
<tr><td><code>Resolve-DnsName fs01</code></td><td>does the name resolve, and to what?</td></tr>
<tr><td><code>Get-NetIPAddress -AddressFamily IPv4</code></td><td>addresses as objects</td></tr>
<tr><td><code>Test-Connection dc01 -Count 2</code></td><td>PowerShell's ping</td></tr></table>
<p><code>Test-NetConnection</code> with <code>-Port</code> beats ping: firewalls often block ping while the service works, or allow ping while the service is down. <code>TcpTestSucceeded : True</code> settles it.</p>`,
            steps: [
              { text: "Show the full IP configuration.", check: (s, l) => ran(l, /^ipconfig\s+\/all$/i), answer: "ipconfig /all", hint: "ipconfig /all" },
              { text: "List IPv4 addresses as objects.", check: (s, l) => ran(l, /^get-netipaddress\s+-addressfamily\s+ipv4$/i), answer: "Get-NetIPAddress -AddressFamily IPv4", hint: "Get-NetIPAddress -AddressFamily IPv4" },
              { text: "Resolve the file server's name.", check: (s, l) => ran(l, /^resolve-dnsname\s+fs01/i), answer: "Resolve-DnsName fs01", hint: "Resolve-DnsName fs01" },
              { text: "Ping the domain controller twice.", check: (s, l) => ran(l, /^test-connection\s+dc01/i), answer: "Test-Connection dc01 -Count 2", hint: "Test-Connection dc01 -Count 2" },
              { text: "Test file sharing (port 445) on fs01.", check: (s, l) => ran(l, /^(test-netconnection|tnc)\s+fs01\s+-port\s+445$/i) && out(l, /TcpTestSucceeded : True/), answer: "Test-NetConnection fs01 -Port 445", hint: "Test-NetConnection fs01 -Port 445" },
              { text: "Test Remote Desktop (port 3389) on dc01.", check: (s, l) => ran(l, /^(test-netconnection|tnc)\s+dc01\s+-port\s+3389$/i), answer: "Test-NetConnection dc01 -Port 3389", hint: "Test-NetConnection dc01 -Port 3389" },
            ],
          },
          {
            id: "ws-09", kind: "lesson", title: "Local users and groups", minutes: 10, obj: "CompTIA A+ 220-1202 2.x · MD-102 · least privilege",
            learn: `<p>Most company accounts live in Active Directory or Microsoft Entra ID, but every PC also has <strong>local</strong> accounts and groups. Help desk techs check them all the time: who's a local admin? Who can Remote Desktop in?</p>
${ex(P + "Get-LocalUser\n" + P + "Get-LocalGroupMember Administrators\n" + P + 'New-LocalUser -Name contractor1 -NoPassword -Description "Vendor setup"\n' + P + 'Add-LocalGroupMember -Group "Remote Desktop Users" -Member contractor1\n' + P + "Disable-LocalUser -Name contractor1")}
<p>Changing accounts needs an elevated window. Disable an account first instead of deleting it: it's reversible, and its history stays for an investigation.</p>`,
            steps: [
              { text: "List local user accounts.", check: (s, l) => ran(l, /^get-localuser$/i), answer: "Get-LocalUser", hint: "Get-LocalUser" },
              { text: "Who is a local administrator on this PC?", check: (s, l) => ran(l, /^get-localgroupmember\s+(-group\s+)?administrators$/i), answer: "Get-LocalGroupMember Administrators", hint: "Get-LocalGroupMember Administrators" },
              { text: "Open an elevated window.", check: (s) => s.admin, answer: "Start-Process pwsh -Verb RunAs", hint: "Start-Process pwsh -Verb RunAs" },
              { text: "Create a local user <code>contractor1</code> with no password and a description.", check: (s) => s.users.some((u) => u.Name.toLowerCase() === "contractor1"), answer: 'New-LocalUser -Name contractor1 -NoPassword -Description "Vendor laptop setup"', hint: 'New-LocalUser -Name contractor1 -NoPassword -Description "..."' },
              { text: "Let contractor1 sign in with Remote Desktop.", check: (s) => s.groups["Remote Desktop Users"].some((m) => m.toLowerCase() === "contractor1"), answer: 'Add-LocalGroupMember -Group "Remote Desktop Users" -Member contractor1', hint: 'Add-LocalGroupMember -Group "Remote Desktop Users" -Member contractor1' },
              { text: "The vendor's done. Disable the account.", check: (s) => s.users.some((u) => u.Name.toLowerCase() === "contractor1" && !u.Enabled), answer: "Disable-LocalUser -Name contractor1", hint: "Disable-LocalUser -Name contractor1" },
              { text: "Check it.", check: (s, l) => ran(l, /^get-localuser\s+(-name\s+)?contractor1$/i) && out(l, /False/), answer: "Get-LocalUser contractor1", hint: "Get-LocalUser contractor1" },
            ],
          },
          {
            id: "ws-10", kind: "lesson", title: "Event logs", minutes: 11, obj: "CompTIA A+ 220-1202 3.x · SC-200 · Security+ 4.9",
            learn: `<p>Windows records what happens in <strong>event logs</strong>: <em>System</em> (drivers, services, shutdowns), <em>Application</em> (program crashes) and <em>Security</em> (sign-ins, lockouts; reading it needs admin).</p>
${ex(P + "Get-WinEvent -LogName System -MaxEvents 5\n" + P + "Get-WinEvent -FilterHashtable @{LogName='System'; Level=2}       <span class=\"d\">← errors only</span>\n" + P + "Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4625}     <span class=\"d\">← failed sign-ins</span>")}
<p>Event IDs worth memorizing:</p>
<table><tr><td>4624 / 4625</td><td>sign-in succeeded / failed</td></tr><tr><td>4740</td><td>account locked out</td></tr><tr><td>41</td><td>Kernel-Power: rebooted without a clean shutdown</td></tr><tr><td>7031 / 7036</td><td>a service crashed / changed state</td></tr><tr><td>1000</td><td>an application crashed</td></tr></table>
<p>These are the same events a SIEM like Microsoft Sentinel collects; the Security Analyst stage builds on this.</p>`,
            steps: [
              { text: "Show the 5 newest System events.", check: (s, l) => ran(l, /^get-winevent\s+-logname\s+system\s+-maxevents\s+5$/i), answer: "Get-WinEvent -LogName System -MaxEvents 5", hint: "Get-WinEvent -LogName System -MaxEvents 5" },
              { text: "Show only <em>errors</em> in the System log (Level 2).", check: (s, l) => ran(l, /filterhashtable.*system.*level\s*=\s*2/i) && out(l, /Spooler/), answer: "Get-WinEvent -FilterHashtable @{LogName='System'; Level=2}", hint: "-FilterHashtable @{LogName='System'; Level=2}" },
              { text: "Look for application crashes (event 1000).", check: (s, l) => ran(l, /filterhashtable.*application.*id\s*=\s*1000/i), answer: "Get-WinEvent -FilterHashtable @{LogName='Application'; Id=1000}", hint: "@{LogName='Application'; Id=1000}" },
              { text: "Try reading failed sign-ins (4625) from the Security log.", check: (s, l) => ran(l, /filterhashtable.*security.*4625/i) && out(l, /unauthorized|Administrator/i), answer: "Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4625}", hint: "@{LogName='Security'; Id=4625}" },
              { text: "Elevate, then run it again.", check: (s, l) => s.admin && ran(l, /filterhashtable.*security.*4625/i) && out(l, /mgarcia/), answer: "Start-Process pwsh -Verb RunAs   then   Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4625}", hint: "Start-Process pwsh -Verb RunAs, then ↑ to rerun." },
              { text: "Count them.", check: (s, l) => ran(l, /4625.*\|\s*(measure-object|measure)/i) && out(l, /Count\s*:\s*5/), answer: "Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4625} | Measure-Object", hint: "Pipe to Measure-Object." },
              { text: "Was the account locked out? Check event 4740.", check: (s, l) => ran(l, /filterhashtable.*security.*4740/i) && out(l, /locked out/i), answer: "Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4740}", hint: "Id=4740", why: "5 failures from WS-LAB-088, then a lockout. Likely a saved old password on that PC, not an attack, but check with Maria." },
            ],
          },
          {
            id: "ws-r3", kind: "recap", title: "Recap: admin and troubleshooting", minutes: 4, obj: "Theory check for this unit",
            questions: [
              { q: "Restart-Service says it 'cannot open' the service. Most likely cause?", a: ["The window isn't elevated", "The service doesn't exist", "PowerShell is outdated", "The PC is offline"], c: 0, why: "Managing services needs an Administrator window." },
              { q: "Which test proves a file server's sharing service is reachable?", a: ["Test-NetConnection fs01 -Port 445", "ping fs01", "Resolve-DnsName fs01", "ipconfig /all"], c: 0, why: "Ping only proves the host answers ICMP; port 445 is SMB." },
              { q: "Event ID 4625 means…", a: ["A failed sign-in", "A successful sign-in", "A lockout", "An unexpected shutdown"], c: 0, why: "4624 success, 4625 failure, 4740 lockout." },
              { q: "A contractor's work is finished. Best first step?", a: ["Disable the account", "Delete the account", "Change its password", "Remove it from Users"], c: 0, why: "Disabling is reversible and keeps the audit trail." },
            ],
          },
          {
            id: "ws-p3", kind: "project", title: "Project: \"I can't print and my S: drive is gone\"", minutes: 18, obj: "Uses lessons 7 to 10 · A+ troubleshooting method",
            brief: `<p><strong>Ticket INC-7790 (Maria, Accounting):</strong> "Nothing I print comes out, and my S: drive disappeared this morning."</p>
<p>Two problems. For the printer: check the queue, clear the stuck jobs by restarting the spooler, confirm. For the drive: S: maps to <code>\\\\fs01\\shared</code>, so test whether fs01 is reachable, find why, and fix it. Someone "helpfully" changed her DNS settings.</p>`,
            setup: (s) => { stuckJobs(s); s.net.dns = ["8.8.8.8"]; s.net.dnsOk = false; },
            steps: [
              { text: "List the printers.", check: (s, l) => ran(l, /^get-printer$/i), answer: "Get-Printer", hint: "Get-Printer" },
              { text: "Show the jobs in the HP-Floor2 queue.", check: (s, l) => ran(l, /^get-printjob\s+(-printername\s+)?hp-floor2$/i) && out(l, /Error/), answer: "Get-PrintJob -PrinterName HP-Floor2", hint: "Get-PrintJob -PrinterName HP-Floor2" },
              { text: "Open an elevated window.", check: (s) => s.admin, answer: "Start-Process pwsh -Verb RunAs", hint: "Start-Process pwsh -Verb RunAs" },
              { text: "Restart the Print Spooler to clear the stuck jobs.", check: (s) => s.printers[0].jobs.length === 0, answer: "Restart-Service Spooler", hint: "Restart-Service Spooler" },
              { text: "Confirm the queue is empty.", check: (s, l) => ran(l, /^get-printjob\s+(-printername\s+)?hp-floor2$/i) && !out(l, /Error/), answer: "Get-PrintJob -PrinterName HP-Floor2", hint: "Run Get-PrintJob again." },
              { text: "Now the drive. Test file sharing on fs01.", check: (s, l) => ran(l, /^(test-netconnection|tnc)\s+fs01/i) && out(l, /resolution|False/i), answer: "Test-NetConnection fs01 -Port 445", hint: "Test-NetConnection fs01 -Port 445" },
              { text: "The name won't resolve. Which DNS servers is this PC using?", check: (s, l) => ran(l, /^get-dnsclientserveraddress/i) && out(l, /8\.8\.8\.8/), answer: "Get-DnsClientServerAddress", hint: "Get-DnsClientServerAddress", why: "8.8.8.8 is Google's public DNS. It can't know corp.local names; only the company's DNS servers (the domain controllers) can." },
              { text: "Set DNS back to the company servers, 10.0.0.10 and 10.0.0.11.", check: (s) => s.net.dns.includes("10.0.0.10"), answer: "Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses 10.0.0.10,10.0.0.11", hint: "Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses 10.0.0.10,10.0.0.11" },
              { text: "Clear the DNS cache so the old failures are forgotten.", check: (s, l) => ran(l, /^(clear-dnsclientcache|ipconfig\s+\/flushdns)$/i), answer: "Clear-DnsClientCache", hint: "Clear-DnsClientCache" },
              { text: "Test fs01 on port 445 again.", check: (s, l) => ran(l, /^(test-netconnection|tnc)\s+fs01\s+-port\s+445/i) && out(l, /TcpTestSucceeded : True/), answer: "Test-NetConnection fs01 -Port 445", hint: "Test-NetConnection fs01 -Port 445" },
            ],
          },
        ],
      },
      {
        title: "Unit 4: PowerShell scripting",
        items: [
          {
            id: "ws-11", kind: "lesson", title: "Variables and strings", minutes: 9, obj: "AZ-104 PowerShell · automation",
            learn: `<p>Variables start with <code>$</code> and can hold anything: text, numbers, or whole objects.</p>
${ex(P + '$server = "fs01"\n' + P + '"Checking $server"\nChecking fs01\n' + P + "$svc = Get-Service Spooler\n" + P + "$svc.Status\nRunning")}
<ul><li>Double quotes expand variables; single quotes don't: <code>'$server'</code> prints <code>$server</code>.</li><li>For a property inside a string, wrap it: <code>"Spooler is $($svc.Status)"</code>.</li><li>The <code>-f</code> operator formats numbers: <code>"{0:N1} GB" -f 23.79</code> gives <code>23.8 GB</code>.</li></ul>`,
            steps: [
              { text: "Store <code>fs01</code> in <code>$server</code>.", check: (s) => s.vars.server === "fs01", answer: '$server = "fs01"', hint: '$server = "fs01"' },
              { text: "Print <code>Checking fs01</code> using the variable.", check: (s, l) => ran(l, /\$server/i) && out(l, /Checking fs01/), answer: '"Checking $server"', hint: '"Checking $server" (double quotes)' },
              { text: "Store the Spooler service object in <code>$svc</code>.", check: (s) => s.vars.svc && s.vars.svc.Name === "Spooler", answer: "$svc = Get-Service Spooler", hint: "$svc = Get-Service Spooler" },
              { text: "Print a sentence with its status, like <code>Spooler is Running</code>.", check: (s, l) => ran(l, /\$\(\$svc\.status\)/i) && out(l, /Spooler is Running/i), answer: '"Spooler is $($svc.Status)"', hint: '"Spooler is $($svc.Status)"' },
              { text: "Format free disk space: store <code>23.79</code> in <code>$gb</code>, then print <code>Free: 23.8 GB</code> with <code>-f</code>.", check: (s, l) => ran(l, /-f\s+\$gb/i) && out(l, /Free: 23\.8 GB/), answer: '$gb = 23.79   then   "Free: {0:N1} GB" -f $gb', hint: '"Free: {0:N1} GB" -f $gb' },
            ],
          },
          {
            id: "ws-12", kind: "lesson", title: "Loops and decisions", minutes: 11, obj: "AZ-104 PowerShell · automation",
            learn: `<p><code>foreach</code> repeats for each item; <code>if</code> decides:</p>
${ex('foreach ($s in "dc01", "fs01", "print01") {\n    "$s : $(Test-Connection $s -Count 1 -Quiet)"\n}\n\n$disk = Get-CimInstance Win32_LogicalDisk\n$gb = $disk.FreeSpace / 1GB\nif ($gb -lt 30) { "Low disk: {0:N1} GB free" -f $gb } else { "Disk OK" }')}
<p><code>Test-Connection -Quiet</code> returns just <code>True</code> or <code>False</code>, which is perfect for scripts. <code>Get-CimInstance</code> reads system information (the same data WMI tools and Intune use).</p>
<p>In this lab, type a loop or an <code>if</code> on one line: <code>foreach ($s in "a","b") { "$s" }</code>.</p>`,
            steps: [
              { text: "Loop over <code>dc01</code>, <code>fs01</code> and <code>print01</code> and print each name with whether it answers.", check: (s, l) => ran(l, /^foreach\s*\(/i) && out(l, /fs01 : True/i), answer: 'foreach ($s in "dc01", "fs01", "print01") { "$s : $(Test-Connection $s -Count 1 -Quiet)" }', hint: 'foreach ($s in "dc01","fs01","print01") { "$s : $(Test-Connection $s -Count 1 -Quiet)" }' },
              { text: "Store the C: drive's info in <code>$disk</code>.", check: (s) => s.vars.disk && s.vars.disk.DeviceID === "C:", answer: "$disk = Get-CimInstance Win32_LogicalDisk", hint: "$disk = Get-CimInstance Win32_LogicalDisk" },
              { text: "Work out free space in GB into <code>$gb</code>.", check: (s) => typeof s.vars.gb === "number" && s.vars.gb > 20 && s.vars.gb < 30, answer: "$gb = $disk.FreeSpace / 1GB", hint: "$gb = $disk.FreeSpace / 1GB" },
              { text: "If it's under 30 GB, print <code>Low disk: … GB free</code> (1 decimal); otherwise print <code>Disk OK</code>.", check: (s, l) => ran(l, /^if\s*\(/i) && out(l, /Low disk: 23\.8 GB free/), answer: 'if ($gb -lt 30) { "Low disk: {0:N1} GB free" -f $gb } else { "Disk OK" }', hint: 'if ($gb -lt 30) { ... } else { ... }' },
              { text: "Loop over the services <code>Spooler</code>, <code>WinDefend</code> and <code>WSearch</code> and print each name and status.", check: (s, l) => ran(l, /^foreach/i) && out(l, /WinDefend/) && out(l, /Running|Stopped/), answer: 'foreach ($n in "Spooler", "WinDefend", "WSearch") { $svc = Get-Service $n; "$($svc.Name): $($svc.Status)" }', hint: 'Inside the loop: $svc = Get-Service $n; "$($svc.Name): $($svc.Status)"' },
            ],
          },
          {
            id: "ws-13", kind: "lesson", title: "Your first .ps1 script", minutes: 10, obj: "AZ-104 PowerShell · Security+ (script execution control)",
            learn: `<p>Save commands in a <code>.ps1</code> file and you have a script. But by default Windows <strong>won't run scripts</strong>: the <strong>execution policy</strong> is <code>Restricted</code>, so a script someone emails you can't just run.</p>
${ex(P + "Get-ExecutionPolicy\nRestricted\n" + P + "Set-ExecutionPolicy RemoteSigned -Scope CurrentUser")}
<p><code>RemoteSigned</code> lets your own scripts run, but scripts downloaded from the internet must be signed. <code>-Scope CurrentUser</code> changes it just for you, no admin needed. (Companies usually set this for everyone through Group Policy or Intune.)</p>
<p>Run a script with <code>.\\name.ps1</code>. The <code>.\\</code> is required: PowerShell never runs a script from the current folder by name alone, so a planted file called <code>ipconfig.ps1</code> can't hijack you.</p>
<p><code>notepad FILE</code> opens the editor.</p>`,
            steps: [
              { text: "Check the execution policy.", check: (s, l) => ran(l, /^get-executionpolicy$/i), answer: "Get-ExecutionPolicy", hint: "Get-ExecutionPolicy" },
              { text: "Go to <code>Documents\\Scripts</code>.", check: (s) => /\\Documents\\Scripts$/i.test(s.cwd), answer: "cd Documents\\Scripts", hint: "cd Documents\\Scripts" },
              { text: "Write <code>hello.ps1</code> in Notepad: a comment line and a line that prints <code>Hello from</code> and the computer name.", file: { path: "hello.ps1", content: "# hello.ps1 - my first PowerShell script\n\"Hello from $env:COMPUTERNAME\"\n" }, check: (s) => has(s, HOME + "\\Documents\\Scripts\\hello.ps1", /computername/i), answer: "notepad hello.ps1", hint: 'One line: "Hello from $env:COMPUTERNAME"' },
              { text: "Try to run it.", check: (s, l) => ran(l, /^\.\\hello\.ps1$/i) && out(l, /disabled/i), answer: ".\\hello.ps1", hint: ".\\hello.ps1", why: "Blocked: the policy is Restricted." },
              { text: "Allow your own scripts, just for your account.", check: (s) => s.policy.CurrentUser === "RemoteSigned", answer: "Set-ExecutionPolicy RemoteSigned -Scope CurrentUser", hint: "Set-ExecutionPolicy RemoteSigned -Scope CurrentUser" },
              { text: "Run it again.", check: (s, l) => ran(l, /^\.\\hello\.ps1$/i) && out(l, /Hello from WS-LAB-042/), answer: ".\\hello.ps1", hint: ".\\hello.ps1" },
            ],
          },
          {
            id: "ws-r4", kind: "recap", title: "Recap: PowerShell scripting", minutes: 3, obj: "Theory check for this unit",
            questions: [
              { q: "Why does .\\hello.ps1 fail on a new PC?", a: ["The execution policy is Restricted", "Scripts need admin rights", ".ps1 isn't a script type", "Notepad saved it wrong"], c: 0, why: "Windows blocks scripts until the policy allows them." },
              { q: "Which execution policy lets your own scripts run but requires downloaded ones to be signed?", a: ["RemoteSigned", "Unrestricted", "Bypass", "Restricted"], c: 0, why: "RemoteSigned is the common sensible choice." },
              { q: '"$($svc.Status)" is needed instead of "$svc.Status" because…', a: ["Only the variable expands; $( ) evaluates the property", "Quotes break properties", "It's faster", "Status is a method"], c: 0, why: "\"$svc.Status\" would print the object, then the text .Status." },
              { q: "Why must you type .\\ before a script name?", a: ["So a planted script can't run just because it's in the folder", "It's shorter", "It runs as admin", "It skips the execution policy"], c: 0, why: "PowerShell never runs scripts from the current folder by name alone." },
            ],
          },
          {
            id: "ws-c1", kind: "project", capstone: true, title: "Capstone: PC health-check script", minutes: 30, obj: "Whole course · Intune remediation scripts · AZ-104 automation",
            brief: `<p>The help desk runs the same checks on every "my PC is acting up" ticket. Write a script that does them in seconds and saves a report you can attach to the ticket.</p>
<p><code>Documents\\Scripts\\health.ps1</code> should write <code>C:\\Temp\\health-COMPUTERNAME.txt</code> with: a header line, free space on C: (warning under 30 GB), the status of Spooler, WinDefend and WSearch, whether dc01, fs01 and print01 answer, and how many errors are in the System log.</p>
<p>Then use the report: fix what it found and run it again. (In Intune, scripts like this run on every company PC automatically as <em>remediations</em>.)</p>`,
            setup: (s) => { svc(s, "WSearch").Status = "Stopped"; },
            steps: [
              { text: "Allow your own scripts for your account.", check: (s) => s.policy.CurrentUser === "RemoteSigned", answer: "Set-ExecutionPolicy RemoteSigned -Scope CurrentUser", hint: "Lesson 13." },
              { text: "Go to <code>Documents\\Scripts</code>.", check: (s) => /\\Documents\\Scripts$/i.test(s.cwd), answer: "cd Documents\\Scripts", hint: "cd Documents\\Scripts" },
              { text: "Write <code>health.ps1</code>. Use <code>Out-File</code> for the first line and <code>Out-File -Append</code> for the rest.", file: { path: "health.ps1", content: "# health.ps1 - quick health check for a help desk ticket\n$report = \"C:\\Temp\\health-$env:COMPUTERNAME.txt\"\n\"== Health check for $env:COMPUTERNAME ==\" | Out-File $report\n\n$disk = Get-CimInstance Win32_LogicalDisk\n$gb = $disk.FreeSpace / 1GB\n\"Free space on C: {0:N1} GB\" -f $gb | Out-File $report -Append\nif ($gb -lt 30) { \"WARNING: low disk space\" | Out-File $report -Append }\n\nforeach ($name in \"Spooler\", \"WinDefend\", \"WSearch\") {\n    $svc = Get-Service $name\n    \"$($svc.Name): $($svc.Status)\" | Out-File $report -Append\n}\n\nforeach ($server in \"dc01\", \"fs01\", \"print01\") {\n    $ok = Test-Connection $server -Count 1 -Quiet\n    \"Ping $server : $ok\" | Out-File $report -Append\n}\n\n$errors = (Get-WinEvent -FilterHashtable @{LogName='System'; Level=2}).Count\n\"Errors in System log: $errors\" | Out-File $report -Append\nGet-Content $report\n" }, check: (s) => has(s, HOME + "\\Documents\\Scripts\\health.ps1", /out-file/i) && has(s, HOME + "\\Documents\\Scripts\\health.ps1", /foreach/i) && has(s, HOME + "\\Documents\\Scripts\\health.ps1", /get-service/i), answer: "notepad health.ps1", hint: "Turn on hints for a full example; build it from lessons 11 and 12." },
              { text: "Run it.", check: (s) => has(s, "C:\\Temp\\health-WS-LAB-042.txt", /WSearch: Stopped/), answer: ".\\health.ps1", hint: ".\\health.ps1" },
              { text: "Read the report.", check: (s, l) => ran(l, /^(get-content|cat|gc|type)\s+c:\\temp\\health/i), answer: "Get-Content C:\\Temp\\health-WS-LAB-042.txt", hint: "Get-Content C:\\Temp\\health-WS-LAB-042.txt", why: "Two findings: low disk space, and Windows Search stopped (that's the broken Start-menu search)." },
              { text: "Open an elevated window.", check: (s) => s.admin, answer: "Start-Process pwsh -Verb RunAs", hint: "Start-Process pwsh -Verb RunAs" },
              { text: "Start Windows Search.", check: (s) => svc(s, "WSearch").Status === "Running", answer: "Start-Service WSearch", hint: "Start-Service WSearch" },
              { text: "Free some space: delete the files in the user's Temp folder.", check: (s) => { const t = st(s, HOME + "\\AppData\\Local\\Temp"); return !!t && Object.keys(t.children).length === 0; }, answer: "Remove-Item $env:TEMP\\*", hint: "Remove-Item $env:TEMP\\* (Temp files are safe to delete)" },
              { text: "Run the health check again.", check: (s) => has(s, "C:\\Temp\\health-WS-LAB-042.txt", /WSearch: Running/), answer: ".\\health.ps1", hint: ".\\health.ps1" },
              { text: "Copy the report to the ticket attachments folder <code>C:\\Temp\\INC-7731</code> (make it first).", check: (s) => !!st(s, "C:\\Temp\\INC-7731\\health-WS-LAB-042.txt"), answer: "New-Item -ItemType Directory -Path C:\\Temp\\INC-7731   then   Copy-Item C:\\Temp\\health-WS-LAB-042.txt C:\\Temp\\INC-7731", hint: "New-Item -ItemType Directory, then Copy-Item." },
            ],
          },
        ],
      },
    ],
  };
})(window.HTC);
