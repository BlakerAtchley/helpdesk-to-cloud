// Mac Terminal course: zsh on a MacBook Pro. Finder versus the terminal, Homebrew, .zshrc,
// and fixing common Mac tickets from the command line. Runs on the Linux engine's "mac" profile.
(function (HTC) {
  "use strict";
  const L = () => HTC.sim.linux;
  const H = "/Users/student";
  const ran = (l, re) => !!l && re.test(l.cmd);
  const out = (l, re) => !!l && re.test(l.out || "");
  const has = (s, p, re) => { const f = L().stat(s, p); return !!f && f.type === "file" && re.test(f.content); };
  const ex = (lines) => `<div class="example">${lines}</div>`;
  const P = "student@MacBook-Pro ~ % ";
  const sh = (s, cmds) => { cmds.forEach((c) => L().run(s, c)); s.history = []; s.last = null; s.sudoUsed = false; };

  HTC.data.courses.macos = {
    id: "macos", title: "Mac Terminal", sim: "linux", profile: "mac",
    units: [
      {
        title: "Unit 1: zsh on a Mac",
        items: [
          {
            id: "mc-01", kind: "lesson", title: "Terminal and zsh", minutes: 6, obj: "Apple Device Support · help desk Mac support",
            learn: `<p>macOS is built on Unix, a close cousin of Linux, so most of what you learned in the Linux course works here. Open <strong>Terminal</strong> with <kbd>Cmd</kbd>+<kbd>Space</kbd>, type <em>Terminal</em>, press <kbd>Enter</kbd>.</p>
<p>The program reading your commands is the <strong>shell</strong>. Since 2019 the Mac's default shell is <strong>zsh</strong>; Linux servers usually use bash. They're nearly identical for everyday use.</p>
${ex(P + "sw_vers\nProductName:      macOS\nProductVersion:   15.1\n" + P + "echo $SHELL\n/bin/zsh")}
<p>The zsh prompt ends in <code>%</code> instead of bash's <code>$</code>, and shows only the current folder's name.</p>
<p>Help desk tip: <code>sw_vers</code> is the fastest way to answer "which macOS version is this?" on a ticket.</p>`,
            steps: [
              { text: "Show the macOS version.", check: (s, l) => ran(l, /^sw_vers$/), answer: "sw_vers", hint: "sw_vers" },
              { text: "Which shell are you using?", check: (s, l) => ran(l, /^echo\s+\$SHELL$/) && out(l, /zsh/), answer: "echo $SHELL", hint: "echo $SHELL" },
              { text: "Who are you logged in as?", check: (s, l) => ran(l, /^whoami$/), answer: "whoami", hint: "whoami" },
              { text: "Get the Mac's friendly name (what shows in AirDrop and on the network).", check: (s, l) => ran(l, /^scutil\s+--get\s+ComputerName$/), answer: "scutil --get ComputerName", hint: "scutil --get ComputerName" },
            ],
          },
          {
            id: "mc-02", kind: "lesson", title: "Finding your way around macOS", minutes: 8, obj: "Apple Device Support",
            learn: `<p>Mac folders are laid out differently from Linux:</p>
<table><tr><td><code>/Users/student</code></td><td>your home folder (<code>~</code>), with Desktop, Documents, Downloads</td></tr>
<tr><td><code>/Applications</code></td><td>installed apps; each <code>.app</code> is really a folder</td></tr>
<tr><td><code>~/Library</code></td><td>your app settings and caches (hidden in Finder)</td></tr>
<tr><td><code>/Volumes</code></td><td>disks, USB drives and mounted network shares</td></tr></table>
<p><code>open</code> is the bridge between Terminal and the Mac's apps:</p>
${ex(P + "open .                 <span class=\"d\">← Finder window of this folder</span>\n" + P + "open report.pdf        <span class=\"d\">← opens in Preview</span>\n" + P + "open -a Safari https://portal.azure.com")}`,
            steps: [
              { text: "Print the folder you're in.", check: (s, l) => ran(l, /^pwd$/) && out(l, /\/Users\/student/), answer: "pwd", hint: "pwd" },
              { text: "List the apps in <code>/Applications</code>.", check: (s, l) => ran(l, /^ls(\s+-\w+)*\s+\/Applications\/?$/), answer: "ls /Applications", hint: "ls /Applications" },
              { text: "Go to your Downloads folder.", check: (s) => s.cwd === H + "/Downloads", answer: "cd ~/Downloads", hint: "cd ~/Downloads" },
              { text: "List it with sizes in human units.", check: (s, l) => ran(l, /^ls\s+-\w*l\w*h|^ls\s+-\w*h\w*l/), answer: "ls -lh", hint: "ls -lh" },
              { text: "Open this folder in Finder.", check: (s, l) => ran(l, /^open\s+\.$/), answer: "open .", hint: "open ." },
            ],
          },
          {
            id: "mc-03", kind: "lesson", title: "Files and the clipboard", minutes: 7, obj: "Apple Device Support",
            learn: `<p>Two Mac-only commands connect the terminal to the clipboard:</p>
${ex(P + "cat ~/Desktop/todo.txt | pbcopy     <span class=\"d\">← copy the file's text (paste with Cmd+V anywhere)</span>\n" + P + "pbpaste                          <span class=\"d\">← print what's on the clipboard</span>")}
<p>That's handy on tickets: copy a log, an IP address or <code>sw_vers</code> output straight into the ticket without selecting text with the mouse.</p>
<p>Names with spaces need quotes or a backslash: <code>cd "Screen Shots"</code> or <code>cd Screen\\ Shots</code>. Press <kbd>Tab</kbd> and the shell adds them for you.</p>`,
            steps: [
              { text: "Print <code>~/Desktop/todo.txt</code>.", check: (s) => s.lastRead === H + "/Desktop/todo.txt", answer: "cat ~/Desktop/todo.txt", hint: "cat ~/Desktop/todo.txt" },
              { text: "Copy it to the clipboard with a pipe.", check: (s) => /UPS|A\+|back up/i.test(s.clipboard), answer: "cat ~/Desktop/todo.txt | pbcopy", hint: "cat FILE | pbcopy" },
              { text: "Print the clipboard to check.", check: (s, l) => ran(l, /^pbpaste$/) && out(l, /\S/), answer: "pbpaste", hint: "pbpaste" },
              { text: "Copy your macOS version to the clipboard, ready to paste into a ticket.", check: (s) => /ProductVersion/.test(s.clipboard), answer: "sw_vers | pbcopy", hint: "sw_vers | pbcopy" },
            ],
          },
          {
            id: "mc-r1", kind: "recap", title: "Recap: zsh on a Mac", minutes: 3, obj: "Theory check for this unit",
            questions: [
              { q: "What's the default shell on a new Mac?", a: ["zsh", "bash", "PowerShell", "sh"], c: 0, why: "Apple switched from bash to zsh in macOS Catalina (2019)." },
              { q: "What does open . do?", a: ["Opens the current folder in Finder", "Lists hidden files", "Opens Terminal settings", "Deletes the folder"], c: 0, why: ". means this folder; open sends it to the default app (Finder)." },
              { q: "Where do installed Mac apps live?", a: ["/Applications", "/Program Files", "/usr/bin", "~/Desktop"], c: 0, why: "Each app is a .app folder in /Applications." },
              { q: "sw_vers | pbcopy…", a: ["Copies the macOS version text to the clipboard", "Prints the clipboard", "Updates macOS", "Saves a screenshot"], c: 0, why: "pbcopy takes whatever is piped into it." },
            ],
          },
          {
            id: "mc-p1", kind: "project", title: "Project: Tidy a cluttered Downloads folder", minutes: 10, obj: "Uses lessons 1 to 3",
            brief: `<p><strong>Ticket REQ-3381:</strong> "My Downloads folder is a mess and I can't find my tax form." Sort it: PDFs into <code>PDFs</code>, photos into <code>Images</code>, installers (<code>.pkg</code> and <code>.dmg</code>) into <code>Installers</code>.</p>
<p>New trick: <code>*.pdf</code> matches every file ending in <code>.pdf</code>, and <code>mv</code> can move many files into a folder at once.</p>`,
            steps: [
              { text: "Go to Downloads and list it.", check: (s, l) => s.cwd === H + "/Downloads" && ran(l, /^ls/), answer: "cd ~/Downloads   then   ls", hint: "cd ~/Downloads, then ls" },
              { text: "Make the three folders with one command.", check: (s) => ["PDFs", "Images", "Installers"].every((d) => !!L().stat(s, H + "/Downloads/" + d)), answer: "mkdir PDFs Images Installers", hint: "mkdir takes several names." },
              { text: "Move every PDF into <code>PDFs</code>.", check: (s) => !!L().stat(s, H + "/Downloads/PDFs/w2-2025.pdf") && !L().stat(s, H + "/Downloads/w2-2025.pdf"), answer: "mv *.pdf PDFs", hint: "mv *.pdf PDFs" },
              { text: "Move the photos into <code>Images</code>.", check: (s) => !!L().stat(s, H + "/Downloads/Images/vacation.jpg") && !L().stat(s, H + "/Downloads/IMG_2231.jpg"), answer: "mv *.jpg Images", hint: "mv *.jpg Images" },
              { text: "Move the installers into <code>Installers</code>.", check: (s) => !!L().stat(s, H + "/Downloads/Installers/Zoom.pkg") && !!L().stat(s, H + "/Downloads/Installers/googlechrome.dmg"), answer: "mv *.pkg *.dmg Installers", hint: "mv *.pkg *.dmg Installers" },
              { text: "List the tax form's new home.", check: (s, l) => ran(l, /^ls(\s+-\w+)*\s+PDFs\/?$/) && out(l, /w2-2025/), answer: "ls PDFs", hint: "ls PDFs" },
              { text: "Open the folder in Finder for the user.", check: (s, l) => ran(l, /^open\s+(\.|~\/Downloads|\/Users\/student\/Downloads)$/), answer: "open .", hint: "open ." },
            ],
          },
        ],
      },
      {
        title: "Unit 2: Homebrew and your shell setup",
        items: [
          {
            id: "mc-04", kind: "lesson", title: "Homebrew: the Mac's package manager", minutes: 8, obj: "Apple Device Support · developer workstation setup",
            learn: `<p>macOS has no <code>apt</code>. IT and developers install command-line tools with <strong>Homebrew</strong> (<code>brew</code>), the "missing package manager for macOS".</p>
${ex(P + "brew search tree\n" + P + "brew install tree\n" + P + "brew list\n" + P + "brew upgrade")}
<ul><li>Don't use <code>sudo</code> with brew: it installs into <code>/opt/homebrew</code>, which you own.</li><li><code>brew update</code> refreshes the catalog; <code>brew upgrade</code> updates what you've installed.</li><li><code>brew doctor</code> checks for problems.</li></ul>`,
            steps: [
              { text: "Check that Homebrew is installed.", check: (s, l) => ran(l, /^brew\s+(--version|doctor)$/), answer: "brew --version", hint: "brew --version" },
              { text: "Refresh Homebrew's catalog.", check: (s) => s.brewUpdated, answer: "brew update", hint: "brew update" },
              { text: "Search for a tool that draws folder trees.", check: (s, l) => ran(l, /^brew\s+search\s+tree$/), answer: "brew search tree", hint: "brew search tree" },
              { text: "Install it.", check: (s) => !!s.pkgs.tree, answer: "brew install tree", hint: "brew install tree" },
              { text: "Try it on your Desktop.", check: (s, l) => ran(l, /^tree\s+(~\/Desktop|Desktop|\/Users\/student\/Desktop)\/?$/), answer: "tree ~/Desktop", hint: "tree ~/Desktop" },
              { text: "List everything brew installed.", check: (s, l) => ran(l, /^brew\s+(list|ls)$/), answer: "brew list", hint: "brew list" },
            ],
          },
          {
            id: "mc-05", kind: "lesson", title: "Installing apps with casks", minutes: 7, obj: "Apple Device Support",
            learn: `<p>Homebrew also installs regular Mac apps. These are called <strong>casks</strong>:</p>
${ex(P + "brew install --cask visual-studio-code\n==> Moving App 'Visual Studio Code.app' to '/Applications/Visual Studio Code.app'")}
<p>One command, no dragging icons from a disk image. That's why IT teams script new-Mac setups with brew. (Companies with many Macs use a management tool like Microsoft Intune or Jamf, which can run the same commands.)</p>
<p><code>open -a "App Name"</code> launches an app by name.</p>`,
            steps: [
              { text: "Read about the Chrome cask before installing.", check: (s, l) => ran(l, /^brew\s+info\s+google-chrome$/), answer: "brew info google-chrome", hint: "brew info google-chrome" },
              { text: "Install Visual Studio Code as a cask.", check: (s) => !!s.casks["visual-studio-code"], answer: "brew install --cask visual-studio-code", hint: "brew install --cask visual-studio-code" },
              { text: "Check it landed in <code>/Applications</code>.", check: (s, l) => ran(l, /^ls(\s+-\w+)*\s+\/Applications/) && out(l, /Visual Studio Code/), answer: "ls /Applications", hint: "ls /Applications" },
              { text: "Open it on this folder.", check: (s, l) => ran(l, /^open\s+-a\s+.*Visual Studio Code/), answer: 'open -a "Visual Studio Code" .', hint: 'open -a "Visual Studio Code" .' },
              { text: "List only casks.", check: (s, l) => ran(l, /^brew\s+list\s+--cask$/), answer: "brew list --cask", hint: "brew list --cask" },
            ],
          },
          {
            id: "mc-06", kind: "lesson", title: ".zshrc, aliases and PATH", minutes: 10, obj: "Shell configuration",
            learn: `<p>Every time a Terminal window opens, zsh runs the commands in <code>~/.zshrc</code>. That's where you put your shortcuts.</p>
<h3>Aliases</h3>
${ex("alias ll='ls -lah'\nalias flushdns='sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder'")}
<h3>PATH</h3>
<p><code>PATH</code> is the list of folders the shell searches for programs. Homebrew's tools live in <code>/opt/homebrew/bin</code>, so the line <code>export PATH="/opt/homebrew/bin:$PATH"</code> puts them first.</p>
<p>Edits to <code>.zshrc</code> only apply to <em>new</em> windows. To load them now: <code>source ~/.zshrc</code>.</p>`,
            steps: [
              { text: "Look at your current <code>~/.zshrc</code>.", check: (s) => s.lastRead === H + "/.zshrc", answer: "cat ~/.zshrc", hint: "cat ~/.zshrc" },
              { text: "Edit it and add an alias <code>ll</code> for <code>ls -lah</code>.", file: { path: "~/.zshrc", content: "# zsh settings: runs every time a Terminal window opens\nexport PATH=\"/opt/homebrew/bin:$PATH\"\nalias ll='ls -lah'\n" }, check: (s) => has(s, H + "/.zshrc", /alias\s+ll=/), answer: "nano ~/.zshrc", hint: "Add: alias ll='ls -lah'" },
              { text: "Load the file into this window.", check: (s) => !!s.aliases.ll, answer: "source ~/.zshrc", hint: "source ~/.zshrc" },
              { text: "Try your alias.", check: (s, l) => ran(l, /^ll(\s|$)/) && out(l, /total/), answer: "ll", hint: "ll" },
              { text: "Print your PATH.", check: (s, l) => ran(l, /^echo\s+\$PATH$/) && out(l, /homebrew/), answer: "echo $PATH", hint: "echo $PATH" },
            ],
          },
          {
            id: "mc-r2", kind: "recap", title: "Recap: Homebrew and your shell", minutes: 3, obj: "Theory check for this unit",
            questions: [
              { q: "How do you install a Mac app (not a command-line tool) with Homebrew?", a: ["brew install --cask NAME", "brew app NAME", "sudo brew install NAME", "apt install NAME"], c: 0, why: "Apps are casks." },
              { q: "Should you run brew with sudo?", a: ["No", "Yes, always", "Only for casks", "Only for upgrades"], c: 0, why: "Homebrew refuses to run as root; it installs into a folder you own." },
              { q: "You added an alias to .zshrc but it doesn't work yet. Why?", a: ["The file only loads in new windows; run source ~/.zshrc", "Aliases need sudo", "zsh doesn't support aliases", "You must reboot"], c: 0, why: "source runs the file in the current shell." },
              { q: "What is PATH?", a: ["The folders the shell searches for programs", "Your home folder", "The current folder", "A list of aliases"], c: 0, why: "Earlier folders win when two have the same program." },
            ],
          },
          {
            id: "mc-p2", kind: "project", title: "Project: Set up a new hire's MacBook", minutes: 14, obj: "Uses lessons 4 to 6",
            brief: `<p><strong>Ticket REQ-3402:</strong> Maria starts in IT on Monday. Her MacBook needs the team's standard tools:</p>
<ul><li>Command-line: <code>git</code>, <code>gh</code> (GitHub CLI), <code>azure-cli</code> (the <code>az</code> command)</li><li>Apps: <code>microsoft-teams</code> and <code>microsoft-remote-desktop</code> (Windows App)</li><li>A <code>ll</code> alias in her <code>.zshrc</code>, ready in this window</li></ul>`,
            steps: [
              { text: "Refresh Homebrew.", check: (s) => s.brewUpdated, answer: "brew update", hint: "brew update" },
              { text: "Install the three command-line tools in one command.", check: (s) => s.pkgs.git && s.pkgs.gh && s.pkgs["azure-cli"], answer: "brew install git gh azure-cli", hint: "brew install git gh azure-cli" },
              { text: "Install the two apps in one command.", check: (s) => s.casks["microsoft-teams"] && s.casks["microsoft-remote-desktop"], answer: "brew install --cask microsoft-teams microsoft-remote-desktop", hint: "brew install --cask NAME NAME" },
              { text: "Add the alias to <code>.zshrc</code> without opening an editor: append it with <code>echo</code> and <code>&gt;&gt;</code>.", check: (s) => has(s, H + "/.zshrc", /alias\s+ll=/), answer: "echo \"alias ll='ls -lah'\" >> ~/.zshrc", hint: "echo \"alias ll='ls -lah'\" >> ~/.zshrc (>> appends; > would wipe the file!)" },
              { text: "Load it.", check: (s) => !!s.aliases.ll, answer: "source ~/.zshrc", hint: "source ~/.zshrc" },
              { text: "Confirm the Azure CLI is on the PATH.", check: (s, l) => ran(l, /^which\s+az$/) && out(l, /homebrew/), answer: "which az", hint: "which az" },
              { text: "List everything installed for the ticket notes.", check: (s, l) => ran(l, /^brew\s+list$/) && out(l, /azure-cli/), answer: "brew list", hint: "brew list" },
            ],
          },
        ],
      },
      {
        title: "Unit 3: Mac troubleshooting",
        items: [
          {
            id: "mc-07", kind: "lesson", title: "System information", minutes: 8, obj: "Apple Device Support · asset management",
            learn: `<p>The first questions on any Mac ticket: what model, which macOS, how much storage left?</p>
${ex(P + "system_profiler SPHardwareDataType   <span class=\"d\">← model, chip, memory, serial number</span>\n" + P + "sw_vers                              <span class=\"d\">← macOS version</span>\n" + P + "df -h                                <span class=\"d\">← disk space</span>\n" + P + "diskutil list                        <span class=\"d\">← disks and volumes</span>")}
<p>The serial number from <code>system_profiler</code> is what you look up for warranty and asset records.</p>
<p>macOS uses <strong>APFS</strong>, which splits the disk into volumes that share space. In <code>df -h</code>, the line for <code>/System/Volumes/Data</code> is where your files actually live.</p>`,
            steps: [
              { text: "Show the hardware overview.", check: (s, l) => ran(l, /^system_profiler\s+SPHardwareDataType$/), answer: "system_profiler SPHardwareDataType", hint: "system_profiler SPHardwareDataType" },
              { text: "Copy just the serial-number line to the clipboard for the asset record.", check: (s) => /Serial Number/.test(s.clipboard), answer: "system_profiler SPHardwareDataType | grep Serial | pbcopy", hint: "Pipe through grep Serial, then pbcopy." },
              { text: "Check disk space.", check: (s, l) => ran(l, /^df\s+-h$/), answer: "df -h", hint: "df -h", why: "93% used. Under about 10% free, macOS gets slow and updates fail." },
              { text: "List the disks and volumes.", check: (s, l) => ran(l, /^diskutil\s+list$/), answer: "diskutil list", hint: "diskutil list" },
            ],
          },
          {
            id: "mc-08", kind: "lesson", title: "Network checks", minutes: 9, obj: "Network+ 5.5 · Apple Device Support",
            learn: `<p>Mac network commands differ from both Linux and Windows:</p>
<table><tr><td><code>ipconfig getifaddr en0</code></td><td>your IP address (en0 is usually Wi-Fi)</td></tr>
<tr><td><code>ifconfig en0</code></td><td>full details for one interface</td></tr>
<tr><td><code>networksetup -getdnsservers Wi-Fi</code></td><td>DNS servers</td></tr>
<tr><td><code>networksetup -getairportnetwork en0</code></td><td>which Wi-Fi network you're on</td></tr>
<tr><td><code>ping -c 4 HOST</code></td><td>basic reachability</td></tr></table>
<p>An address starting with <code>169.254</code> means the Mac couldn't get one from DHCP, just like on Windows.</p>`,
            steps: [
              { text: "What's this Mac's IP address on Wi-Fi?", check: (s, l) => ran(l, /^ipconfig\s+getifaddr\s+en0$/), answer: "ipconfig getifaddr en0", hint: "ipconfig getifaddr en0" },
              { text: "Show the full details of <code>en0</code>.", check: (s, l) => ran(l, /^ifconfig\s+en0$/), answer: "ifconfig en0", hint: "ifconfig en0" },
              { text: "Which Wi-Fi network is it on?", check: (s, l) => ran(l, /^networksetup\s+-getairportnetwork\s+en0$/), answer: "networksetup -getairportnetwork en0", hint: "networksetup -getairportnetwork en0" },
              { text: "Which DNS server does Wi-Fi use?", check: (s, l) => ran(l, /^networksetup\s+-getdnsservers\s+Wi-Fi$/), answer: "networksetup -getdnsservers Wi-Fi", hint: "networksetup -getdnsservers Wi-Fi" },
              { text: "Ping google.com 4 times.", check: (s, l) => ran(l, /^ping\s+-c\s*\d+\s+google\.com$/), answer: "ping -c 4 google.com", hint: "ping -c 4 google.com" },
            ],
          },
          {
            id: "mc-09", kind: "lesson", title: "Processes and frozen apps", minutes: 9, obj: "Apple Device Support",
            learn: `<p>Activity Monitor is the Mac's Task Manager. In Terminal, the same information comes from <code>top</code> and <code>ps</code>:</p>
${ex(P + "top -o cpu          <span class=\"d\">← busiest first</span>\n" + P + "ps aux | grep Chrome\n" + P + "kill 3100           <span class=\"d\">← ask a process to quit</span>\n" + P + "killall Finder      <span class=\"d\">← quit by name (Finder and Dock restart themselves)</span>")}
<p><code>killall Finder</code> is a classic fix when Finder hangs or after changing a Finder setting from the terminal.</p>`,
            setup: (s) => L().addProc(s, { user: "student", cpu: 97.4, mem: 6.1, cmd: "/Applications/Google Chrome.app/Contents/Frameworks/Google Chrome Helper (Renderer).app/Contents/MacOS/Google Chrome Helper (Renderer) --type=renderer" }),
            steps: [
              { text: "The fans are loud. Find the busiest process.", check: (s, l) => ran(l, /^h?top/), answer: "top", hint: "top" },
              { text: "Find the Chrome process and its PID.", check: (s, l) => ran(l, /^(ps\s+aux\s*\|\s*grep\s+\S+|pgrep\s+\S+)/) && out(l, /3100/), answer: "ps aux | grep Chrome", hint: "ps aux | grep Chrome" },
              { text: "Quit that runaway tab process.", check: (s) => !s.procs.some((p) => p.pid === 3100), answer: "kill 3100", hint: "kill and the PID." },
              { text: "Finder is frozen too. Restart it.", check: (s, l) => ran(l, /^killall\s+Finder$/), answer: "killall Finder", hint: "killall Finder" },
            ],
          },
          {
            id: "mc-10", kind: "lesson", title: "Settings and updates from the terminal", minutes: 9, obj: "Apple Device Support · patch management",
            learn: `<p>Many Mac settings live in <strong>preference files</strong> you can read and change with <code>defaults</code>. Admins script these so every Mac is set up the same way.</p>
${ex(P + "defaults write com.apple.finder AppleShowAllFiles -bool true\n" + P + "killall Finder              <span class=\"d\">← Finder rereads its settings</span>\n" + P + "defaults read com.apple.finder AppleShowAllFiles\n1")}
<p>Updates from the terminal:</p>
${ex(P + "softwareupdate -l             <span class=\"d\">← list available updates</span>\n" + P + "sudo softwareupdate -i -a     <span class=\"d\">← install them all</span>")}
<p>Patching is one of the most important security jobs in IT: most breaches use holes that already had a fix available.</p>`,
            steps: [
              { text: "Make Finder show hidden files.", check: (s) => s.defaults["com.apple.finder"].AppleShowAllFiles === "1", answer: "defaults write com.apple.finder AppleShowAllFiles -bool true", hint: "defaults write com.apple.finder AppleShowAllFiles -bool true" },
              { text: "Restart Finder so it takes effect.", check: (s, l) => ran(l, /^killall\s+Finder$/), answer: "killall Finder", hint: "killall Finder" },
              { text: "Read the setting back.", check: (s, l) => ran(l, /^defaults\s+read\s+com\.apple\.finder/) && out(l, /1/), answer: "defaults read com.apple.finder AppleShowAllFiles", hint: "defaults read com.apple.finder AppleShowAllFiles" },
              { text: "List available updates.", check: (s, l) => ran(l, /^softwareupdate\s+(-l|--list)$/), answer: "softwareupdate -l", hint: "softwareupdate -l" },
              { text: "Install them (this needs admin rights).", check: (s) => s.macUpdates === false, answer: "sudo softwareupdate -i -a", hint: "sudo softwareupdate -i -a" },
            ],
          },
          {
            id: "mc-r3", kind: "recap", title: "Recap: Mac troubleshooting", minutes: 3, obj: "Theory check for this unit",
            questions: [
              { q: "Which command shows a Mac's serial number?", a: ["system_profiler SPHardwareDataType", "sw_vers", "diskutil list", "scutil --dns"], c: 0, why: "SPHardwareDataType has model, chip, memory and serial." },
              { q: "How do you get a Mac's Wi-Fi IP address?", a: ["ipconfig getifaddr en0", "ipconfig /all", "ip a", "hostname -I"], c: 0, why: "Same name as Windows' ipconfig, different command." },
              { q: "Finder is frozen. Quickest fix from Terminal?", a: ["killall Finder", "sudo reboot", "brew upgrade", "kill 1"], c: 0, why: "Finder restarts itself after it quits." },
              { q: "Why does patching matter so much?", a: ["Most attacks use flaws that already have fixes", "It frees disk space", "Apple requires it monthly", "It resets passwords"], c: 0, why: "Unpatched known vulnerabilities are a top cause of breaches." },
            ],
          },
          {
            id: "mc-p3", kind: "project", title: "Project: \"My Mac is slow and says the disk is full\"", minutes: 15, obj: "Uses lessons 7 to 10",
            brief: `<p><strong>Ticket INC-6610:</strong> "My MacBook is crawling, the fan is loud, and it keeps saying my disk is almost full."</p>
<p>Find what's eating the CPU and stop it, find what's eating the disk and clear what the user doesn't need (old installers and screen recordings in Downloads), and check for updates. Document as you go.</p>`,
            setup: (s) => L().addProc(s, { user: "student", cpu: 94.2, mem: 3.4, cmd: "/Applications/Microsoft Teams.app/Contents/MacOS/MSTeams --background-update" }),
            steps: [
              { text: "Check disk space.", check: (s, l) => ran(l, /^df\s+-h$/), answer: "df -h", hint: "df -h" },
              { text: "How much space does Downloads use?", check: (s, l) => ran(l, /^du\s+-\w*s\w*\s+(~\/Downloads|\/Users\/student\/Downloads|Downloads)\/?$/), answer: "du -sh ~/Downloads", hint: "du -sh ~/Downloads" },
              { text: "Find files over 1 MB in your home folder.", check: (s, l) => ran(l, /^find\s+(~|\/Users\/student|\.)\S*\s+-size\s+\+1M$/) && out(l, /screen-recording/), answer: "find ~ -size +1M", hint: "find ~ -size +1M" },
              { text: "The user confirmed: delete the screen recording and the Chrome installer.", check: (s) => !L().stat(s, H + "/Downloads/screen-recording.mov") && !L().stat(s, H + "/Downloads/googlechrome.dmg"), answer: "rm ~/Downloads/screen-recording.mov ~/Downloads/googlechrome.dmg", hint: "rm both files (only after the user confirms!)" },
              { text: "Now the CPU: find the busiest process.", check: (s, l) => ran(l, /^h?top/), answer: "top", hint: "top" },
              { text: "Stop the stuck Teams background update.", check: (s) => !s.procs.some((p) => /MSTeams/.test(p.cmd)), answer: "kill 3100", hint: "kill its PID (from top or ps aux | grep Teams)." },
              { text: "Check for macOS updates.", check: (s, l) => ran(l, /^softwareupdate\s+(-l|--list)$/), answer: "softwareupdate -l", hint: "softwareupdate -l" },
              { text: "Copy the current disk space line for <code>/System/Volumes/Data</code> to the clipboard for your ticket notes.", check: (s) => /Volumes\/Data/.test(s.clipboard), answer: "df -h | grep Data | pbcopy", hint: "df -h | grep Data | pbcopy" },
            ],
          },
        ],
      },
      {
        title: "Capstone",
        items: [
          {
            id: "mc-c1", kind: "project", capstone: true, title: "Capstone: Mac onboarding script", minutes: 25, obj: "Whole course · automation · Intune/Jamf script style",
            brief: `<p>Turn the new-hire setup into a script any tech can run on a fresh MacBook. That's how IT teams make every Mac the same, whether it runs by hand or through Microsoft Intune or Jamf.</p>
<p>Write <code>~/setup-mac.sh</code> that installs the standard tools and apps with Homebrew, sets Finder to show hidden files, adds the <code>ll</code> alias to <code>.zshrc</code>, and prints a short summary. Then make it executable, run it, and check the results.</p>`,
            steps: [
              { text: "Write <code>~/setup-mac.sh</code>. Start with <code>#!/bin/zsh</code>, then the brew installs, the <code>defaults</code> setting, the alias (appended with <code>&gt;&gt;</code>), and an <code>echo</code> summary.", file: { path: "~/setup-mac.sh", content: "#!/bin/zsh\n# setup-mac.sh - standard IT setup for a new MacBook\necho \"== Setting up $(scutil --get ComputerName) ==\"\nbrew update\nbrew install git gh azure-cli\nbrew install --cask microsoft-teams microsoft-remote-desktop visual-studio-code\ndefaults write com.apple.finder AppleShowAllFiles -bool true\nkillall Finder\necho \"alias ll='ls -lah'\" >> ~/.zshrc\necho \"Done: $(brew list | wc -l) items installed on macOS $(sw_vers -productVersion)\"\n" }, check: (s) => has(s, H + "/setup-mac.sh", /brew install/) && has(s, H + "/setup-mac.sh", /--cask/) && has(s, H + "/setup-mac.sh", /defaults write/), answer: "nano ~/setup-mac.sh", hint: "Turn hints on: the button can fill in a full example." },
              { text: "Make it executable.", check: (s) => { const f = L().stat(s, H + "/setup-mac.sh"); return !!f && f.mode[2] === "x"; }, answer: "chmod +x ~/setup-mac.sh", hint: "chmod +x ~/setup-mac.sh" },
              { text: "Run it.", check: (s) => s.casks["visual-studio-code"] && s.pkgs["azure-cli"] && s.defaults["com.apple.finder"].AppleShowAllFiles === "1", answer: "~/setup-mac.sh", hint: "~/setup-mac.sh (or ./setup-mac.sh from your home folder)" },
              { text: "Load the new alias into this window.", check: (s) => !!s.aliases.ll, answer: "source ~/.zshrc", hint: "source ~/.zshrc" },
              { text: "Check the apps arrived.", check: (s, l) => ran(l, /^ls(\s+-\w+)*\s+\/Applications/) && out(l, /Visual Studio Code/), answer: "ls /Applications", hint: "ls /Applications" },
              { text: "Check the command-line tools are on the PATH.", check: (s, l) => ran(l, /^which\s+(az|gh|git)/) , answer: "which az", hint: "which az" },
              { text: "Put the list of installed brew items on the clipboard for the ticket.", check: (s) => /azure-cli/.test(s.clipboard), answer: "brew list | pbcopy", hint: "brew list | pbcopy" },
            ],
          },
        ],
      },
    ],
  };
})(window.HTC);
