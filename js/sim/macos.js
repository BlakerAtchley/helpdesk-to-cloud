// macOS profile for the shell simulator: a MacBook Pro running zsh.
// Reuses the Linux engine (files, pipes, permissions, scripts) and swaps in a Mac
// filesystem, the admin group for sudo, and Mac-only commands: brew, open, pbcopy/pbpaste,
// sw_vers, system_profiler, diskutil, ifconfig, ipconfig getifaddr, networksetup, scutil,
// defaults, killall, softwareupdate, mdfind, caffeinate, say.
(function (HTC) {
  "use strict";
  const L = () => HTC.sim.linux;
  const H = "/Users/student";

  const BREW = {
    git: { ver: "2.47.1", desc: "Distributed revision control system" },
    python: { ver: "3.13.1", desc: "Interpreted, interactive, object-oriented programming language", bin: "python3" },
    wget: { ver: "1.25.0", desc: "Internet file retriever" },
    tree: { ver: "2.2.1", desc: "Display directories as trees" },
    htop: { ver: "3.3.0", desc: "Improved top (interactive process viewer)" },
    jq: { ver: "1.7.1", desc: "Lightweight and flexible command-line JSON processor" },
    nmap: { ver: "7.95", desc: "Port scanning utility for large networks" },
    "azure-cli": { ver: "2.67.0", desc: "Microsoft Azure CLI 2.0", bin: "az" },
    terraform: { ver: "1.10.2", desc: "Tool to build, change, and version infrastructure" },
    "kubernetes-cli": { ver: "1.31.3", desc: "Kubernetes command-line interface", bin: "kubectl" },
    gh: { ver: "2.63.2", desc: "GitHub command-line tool" },
    powershell: { ver: "7.4.6", desc: "Command-line shell and scripting language", cask: true, bin: "pwsh" },
  };
  const CASKS = {
    "visual-studio-code": { ver: "1.95.3", app: "Visual Studio Code.app", desc: "Open-source code editor" },
    "google-chrome": { ver: "131.0", app: "Google Chrome.app", desc: "Web browser" },
    "microsoft-teams": { ver: "24295", app: "Microsoft Teams.app", desc: "Meet, chat, call, and collaborate" },
    docker: { ver: "4.36.0", app: "Docker.app", desc: "App to build and share containerized applications" },
    wireshark: { ver: "4.4.2", app: "Wireshark.app", desc: "Network protocol analyzer" },
    rectangle: { ver: "0.85", app: "Rectangle.app", desc: "Move and resize windows using keyboard shortcuts" },
    iterm2: { ver: "3.5.10", app: "iTerm.app", desc: "Terminal emulator as alternative to Apple's Terminal app" },
    "microsoft-remote-desktop": { ver: "10.9.10", app: "Windows App.app", desc: "Remote desktop client (Windows App)" },
  };

  function macFs() {
    const { dir, file } = L();
    const big = (mb) => "x".repeat(mb * 1048576);
    return dir({
      Users: dir({
        student: dir({
          Desktop: dir({ "Screenshot 2026-11-28 at 9.14.02 AM.png": file("png"), "todo.txt": file("- finish A+ practice exam\n- back up laptop\n") }),
          Documents: dir({ "resume.docx": file("docx"), "notes.txt": file("Mac notes: Cmd+Space opens Spotlight.\n") }),
          Downloads: dir({
            "invoice-1042.pdf": file("%PDF invoice"), "w2-2025.pdf": file("%PDF tax"), "report-final.pdf": file("%PDF report"),
            "Zoom.pkg": file("pkg"), "googlechrome.dmg": file(big(1)), "vacation.jpg": file("jpg"), "IMG_2231.jpg": file("jpg"),
            "screen-recording.mov": file(big(3)), "notes-old.txt": file("old notes\n"),
          }),
          Library: dir({ Caches: dir({ "com.apple.Safari": dir({ "cache.db": file(big(2)) }) }) }, "rwx------"),
          ".zshrc": file("# zsh settings: runs every time a Terminal window opens\nexport PATH=\"/opt/homebrew/bin:$PATH\"\n"),
        }, "rwxr-x---", "student", "staff"),
        Shared: dir({}, "rwxrwxrwt"),
      }),
      Applications: dir({ "Safari.app": dir({}), "Utilities": dir({ "Terminal.app": dir({}), "Activity Monitor.app": dir({}), "Disk Utility.app": dir({}) }), "System Settings.app": dir({}), "Microsoft Outlook.app": dir({}) }),
      Library: dir({ Preferences: dir({}) }),
      System: dir({}),
      Volumes: dir({ "Macintosh HD": dir({}) }),
      opt: dir({ homebrew: dir({ bin: dir({}) }) }),
      etc: dir({ hosts: file("127.0.0.1\tlocalhost\n::1\tlocalhost\n"), "resolv.conf": file("nameserver 192.168.1.1\n"), shells: file("/bin/bash\n/bin/zsh\n") }),
      var: dir({ log: dir({ "system.log": file("Nov 29 08:58:10 MacBook-Pro loginwindow[412]: USER_PROCESS: student console\n") }), root: dir({}, "rwx------") }),
      tmp: dir({}, "rwxrwxrwt"),
      usr: dir({ bin: dir({}), local: dir({}) }),
    });
  }

  function create(baseState) {
    const s = baseState();
    Object.assign(s, {
      profile: "mac", home: H, cwd: H, host: "MacBook-Pro", fs: macFs(),
      users: {
        root: { uid: 0, home: "/var/root", shell: "/bin/sh", groups: ["wheel"], pw: true },
        student: { uid: 501, home: H, shell: "/bin/zsh", groups: ["staff", "admin", "everyone"], pw: true },
      },
      groupIds: { wheel: 0, staff: 20, admin: 80, everyone: 12 },
      procs: [
        { pid: 1, user: "root", cpu: 0.4, mem: 0.1, cmd: "/sbin/launchd" },
        { pid: 0, user: "root", cpu: 3.1, mem: 0.0, cmd: "kernel_task" },
        { pid: 142, user: "_windowserver", cpu: 6.2, mem: 1.1, cmd: "/System/Library/PrivateFrameworks/SkyLight.framework/Resources/WindowServer" },
        { pid: 401, user: "student", cpu: 0.3, mem: 0.6, cmd: "/System/Library/CoreServices/Finder.app/Contents/MacOS/Finder" },
        { pid: 402, user: "student", cpu: 0.1, mem: 0.3, cmd: "/System/Library/CoreServices/Dock.app/Contents/MacOS/Dock" },
        { pid: 511, user: "root", cpu: 1.2, mem: 0.4, cmd: "/System/Library/Frameworks/CoreServices.framework/Frameworks/Metadata.framework/Support/mds_stores" },
        { pid: 620, user: "student", cpu: 0.8, mem: 2.4, cmd: "/Applications/Safari.app/Contents/MacOS/Safari" },
        { pid: 702, user: "student", cpu: 0.0, mem: 0.1, cmd: "-zsh" },
      ],
      nextPid: 3100,
      pkgs: {}, casks: {}, brewUpdated: false,
      services: {}, journal: {},
      defaults: { "com.apple.finder": { AppleShowAllFiles: "0" }, "com.apple.screencapture": { location: H + "/Desktop" } },
      dns: ["192.168.1.1"],
      disk: { size: 494, used: 461 },
      macUpdates: true,
    });
    L().ownTree(s.fs, "/");
    return s;
  }

  const procName = (p) => p.cmd.split("/").pop().split(" ")[0];
  const reg = (name, man, run) => L().register(name, { profiles: ["mac"], man, run, which: () => "/usr/bin/" + name });

  reg("sw_vers", "sw_vers [-productVersion] - show the macOS version", (s, a) => (a[0] === "-productVersion" ? "15.1" : a[0] === "-buildVersion" ? "24B83" : "ProductName:\t\tmacOS\nProductVersion:\t\t15.1\nBuildVersion:\t\t24B83"));
  L().register("uname", { profiles: ["mac"], man: "uname [-a] - system name", run: (s, a, x) => (x.has("a") ? "Darwin MacBook-Pro 24.1.0 Darwin Kernel Version 24.1.0: Thu Oct 10 21:05:23 PDT 2024; root:xnu-11215.41.3~2/RELEASE_ARM64_T8132 arm64" : x.has("m") ? "arm64" : "Darwin") });
  reg("say", "say TEXT - your Mac speaks the text", (s, a) => "\x1b[2m(Your Mac says: \"" + a.join(" ") + "\")\x1b[0m");
  reg("caffeinate", "caffeinate [-t SECONDS] - keep the Mac awake", (s, a, x) => { const i = a.indexOf("-t"); return "\x1b[2m(Keeping the Mac awake" + (i >= 0 ? " for " + a[i + 1] + " seconds" : " until you press Ctrl+C") + ".)\x1b[0m"; });
  reg("pbcopy", "pbcopy - copy what's piped in to the clipboard, e.g. cat file | pbcopy", (s, a, x) => { s.clipboard = x.stdin != null ? x.stdin : ""; return ""; });
  reg("pbpaste", "pbpaste - print the clipboard", (s) => s.clipboard.replace(/\n$/, ""));
  reg("open", "open PATH | open -a APP [PATH] | open URL - open with the default app", (s, a, x) => {
    const ai = a.indexOf("-a");
    if (ai >= 0) {
      const app = a[ai + 1] || "";
      const apps = L().stat(s, "/Applications");
      const found = Object.keys(apps.children).find((k) => k.toLowerCase() === (app + ".app").toLowerCase()) || (app === "Terminal" || app === "Activity Monitor" ? app + ".app" : null);
      if (!found) return x.err("Unable to find application named '" + app + "'");
      return "\x1b[2m(" + found.replace(/\.app$/, "") + " opens" + (a[ai + 2] ? " " + a[ai + 2] : "") + ".)\x1b[0m";
    }
    const t = x.ops[0];
    if (!t) return x.err("Usage: open [-a APP] FILE|URL");
    if (/^https?:\/\//.test(t)) return "\x1b[2m(" + t + " opens in your default browser.)\x1b[0m";
    if (!L().stat(s, L().norm(s, t))) return x.err("The file " + L().norm(s, t) + " does not exist.");
    return "\x1b[2m(" + (t === "." ? "A Finder window opens here." : t + " opens in its default app.") + ")\x1b[0m";
  });
  reg("ifconfig", "ifconfig [en0] - network interfaces", (s, a) => {
    const lo = "lo0: flags=8049<UP,LOOPBACK,RUNNING,MULTICAST> mtu 16384\n\tinet 127.0.0.1 netmask 0xff000000";
    const en = "en0: flags=8863<UP,BROADCAST,SMART,RUNNING,SIMPLEX,MULTICAST> mtu 1500\n\tether 3c:a6:f6:12:4b:7e\n\tinet 192.168.1.23 netmask 0xffffff00 broadcast 192.168.1.255\n\tmedia: autoselect\n\tstatus: active";
    if (a[0] === "en0") return en;
    if (a[0] === "lo0") return lo;
    return lo + "\n" + en;
  });
  reg("ipconfig", "ipconfig getifaddr en0 | ipconfig getoption en0 router|domain_name_server", (s, a) => {
    if (a[0] === "getifaddr") return a[1] === "en0" ? "192.168.1.23" : "";
    if (a[0] === "getoption") return a[2] === "router" ? "192.168.1.1" : a[2] === "domain_name_server" ? s.dns[0] : "";
    return "\x1b[2m(On a Mac: ipconfig getifaddr en0 shows your IP. The Windows ipconfig /all doesn't exist here.)\x1b[0m";
  });
  reg("networksetup", "networksetup -listallhardwareports | -getdnsservers Wi-Fi | -setdnsservers Wi-Fi IP... | -getairportnetwork en0", (s, a, x) => {
    const v = a[0];
    if (v === "-listallhardwareports") return "Hardware Port: Wi-Fi\nDevice: en0\nEthernet Address: 3c:a6:f6:12:4b:7e\n\nHardware Port: Thunderbolt Bridge\nDevice: bridge0\nEthernet Address: 36:a1:2c:00:11:40";
    if (v === "-getdnsservers") return s.dns.join("\n");
    if (v === "-setdnsservers") { if (!x.root) return x.err("** Error: Command requires admin privileges. (use sudo)"); s.dns = a.slice(2); return ""; }
    if (v === "-getairportnetwork") return "Current Wi-Fi Network: CorpWiFi";
    return x.err("networksetup: try -listallhardwareports, -getdnsservers Wi-Fi or -getairportnetwork en0");
  });
  reg("scutil", "scutil --get ComputerName|LocalHostName | scutil --set ComputerName NAME | scutil --dns", (s, a, x) => {
    if (a[0] === "--get") return a[1] === "LocalHostName" ? s.host : a[1] === "HostName" ? x.err("HostName: not set") : s.computerName || "Student's MacBook Pro";
    if (a[0] === "--set") { if (!x.root) return x.err("SCPreferencesLock() failed: Permission denied (use sudo)"); if (a[1] === "ComputerName") s.computerName = a.slice(2).join(" "); else if (a[1] === "LocalHostName") s.host = a[2]; return ""; }
    if (a[0] === "--dns") return "DNS configuration\n\nresolver #1\n  nameserver[0] : " + s.dns[0] + "\n  if_index : 11 (en0)";
    return x.err("usage: scutil --get ComputerName");
  });
  reg("system_profiler", "system_profiler SPHardwareDataType | SPSoftwareDataType | SPStorageDataType", (s, a) => {
    if (a[0] === "SPHardwareDataType") return "Hardware:\n\n    Hardware Overview:\n\n      Model Name: MacBook Pro\n      Model Identifier: Mac16,1\n      Chip: Apple M4\n      Total Number of Cores: 10 (4 performance and 6 efficiency)\n      Memory: 16 GB\n      System Firmware Version: 11881.41.5\n      Serial Number (system): FVFXLAB12345\n      Hardware UUID: 00000000-0000-0000-0000-000000000000";
    if (a[0] === "SPSoftwareDataType") return "Software:\n\n    System Software Overview:\n\n      System Version: macOS 15.1 (24B83)\n      Kernel Version: Darwin 24.1.0\n      Computer Name: " + (s.computerName || "Student's MacBook Pro") + "\n      User Name: Student (student)\n      Time since boot: 3 days, 4 hours";
    if (a[0] === "SPStorageDataType") return "Storage:\n\n    Macintosh HD:\n\n      Free: " + (s.disk.size - s.disk.used).toFixed(1) + " GB\n      Capacity: " + s.disk.size + " GB\n      File System: APFS";
    return "\x1b[2m(Try SPHardwareDataType, SPSoftwareDataType or SPStorageDataType.)\x1b[0m";
  });
  reg("diskutil", "diskutil list | diskutil info /", (s, a) => {
    if (a[0] === "list") return "/dev/disk0 (internal, physical):\n   #:                       TYPE NAME                    SIZE       IDENTIFIER\n   0:      GUID_partition_scheme                        *500.3 GB   disk0\n   1:             Apple_APFS_ISC                         524.3 MB   disk0s1\n   2:                 Apple_APFS Container disk3         494.4 GB   disk0s2\n\n/dev/disk3 (synthesized):\n   0:      APFS Container Scheme -                      +494.4 GB   disk3\n   1:                APFS Volume Macintosh HD            10.9 GB    disk3s1\n   2:                APFS Volume Data                    " + (s.disk.used - 11).toFixed(1) + " GB   disk3s5";
    if (a[0] === "info") return "   Device Identifier:         disk3s1s1\n   Volume Name:               Macintosh HD\n   File System Personality:   APFS\n   Container Total Space:     " + s.disk.size + " GB\n   Container Free Space:      " + (s.disk.size - s.disk.used).toFixed(1) + " GB\n   SMART Status:              Verified";
    return "\x1b[2m(Try diskutil list or diskutil info /.)\x1b[0m";
  });
  L().register("df", { profiles: ["mac"], man: "df -h - free space per volume", run: (s) => {
    const used = s.disk.used + sizeAll(s) / 1073741824;
    const pct = Math.round((used / s.disk.size) * 100);
    return "Filesystem        Size    Used   Avail Capacity  Mounted on\n/dev/disk3s1s1   " + s.disk.size + "Gi    11Gi   " + (s.disk.size - used).toFixed(0) + "Gi    " + pct + "%    /\n/dev/disk3s5     " + s.disk.size + "Gi   " + (used - 11).toFixed(0) + "Gi   " + (s.disk.size - used).toFixed(0) + "Gi    " + pct + "%    /System/Volumes/Data";
  } });
  const sizeAll = (s) => L().sizeOf(L().stat(s, H)) - 20 * 1048576;
  reg("defaults", "defaults read DOMAIN [KEY] | defaults write DOMAIN KEY -bool true|-string VALUE", (s, a, x) => {
    const [v, dom, key] = a;
    if (v === "read") { const d = s.defaults[dom]; if (!d) return x.err("Domain " + dom + " does not exist"); if (!key) return "{\n" + Object.entries(d).map(([k, val]) => "    " + k + " = " + val + ";").join("\n") + "\n}"; return d[key] != null ? d[key] : x.err("The domain/default pair of (" + dom + ", " + key + ") does not exist"); }
    if (v === "write") { const type = a[3], val = a[4]; s.defaults[dom] = s.defaults[dom] || {}; s.defaults[dom][key] = type === "-bool" ? (val === "true" || val === "YES" ? "1" : "0") : type && type.startsWith("-") ? val : a[3]; return ""; }
    if (v === "delete") { if (s.defaults[dom]) delete s.defaults[dom][key]; return ""; }
    return x.err("usage: defaults read|write|delete DOMAIN KEY ...");
  });
  reg("killall", "killall NAME - quit every process with that name (Finder and Dock restart by themselves)", (s, a, x) => {
    const name = x.ops[0];
    const hits = s.procs.filter((p) => procName(p) === name);
    if (!hits.length) return x.err("No matching processes belonging to you were found");
    if (hits.some((p) => p.user !== "student") && !x.root) return x.err("killall: Operation not permitted (use sudo)");
    s.procs = s.procs.filter((p) => !hits.includes(p));
    if (name === "Finder" || name === "Dock") s.procs.push(Object.assign({}, hits[0], { pid: s.nextPid++, cpu: 0.2 }));
    return "";
  });
  reg("softwareupdate", "softwareupdate -l (list) | sudo softwareupdate -i -a (install all)", (s, a, x) => {
    if (a.includes("-l") || a.includes("--list")) return s.macUpdates ? "Software Update Tool\n\nFinding available software\nSoftware Update found the following new or updated software:\n* Label: macOS Sequoia 15.1.1-24B91\n\tTitle: macOS Sequoia 15.1.1, Version: 15.1.1, Size: 1253888KiB, Recommended: YES, Action: restart,\n* Label: Safari18.2Sequoia\n\tTitle: Safari, Version: 18.2, Size: 156782KiB, Recommended: YES," : "Software Update Tool\n\nFinding available software\nNo new software available.";
    if (a.includes("-i") || a.includes("--install")) { if (!x.root) return x.err("softwareupdate: Installing updates requires admin privileges (use sudo)"); s.macUpdates = false; return "Downloading macOS Sequoia 15.1.1\nDownloading Safari\nDone.\nYou have installed one or more updates that requires that you restart your computer."; }
    return x.err("usage: softwareupdate -l");
  });
  reg("mdfind", "mdfind TEXT | mdfind -name NAME - Spotlight search from the terminal", (s, a) => {
    const term = (a[0] === "-name" ? a[1] : a.join(" ")).replace(/^kind:/, "").toLowerCase();
    const hits = [];
    L().walk(s, H, (p, n) => { if (n.type === "file" && p.split("/").pop().toLowerCase().includes(term)) hits.push(p); });
    return hits.join("\n");
  });
  reg("dscl", "dscl . -list /Users - list user accounts", (s, a) => (a.includes("-list") ? ["_mbsetupuser", "_spotlight", "daemon", "nobody", "root"].concat(Object.keys(s.users).filter((u) => u !== "root")).join("\n") : "\x1b[2m(Try: dscl . -list /Users)\x1b[0m"));
  reg("dseditgroup", "dseditgroup -o checkmember -m USER admin - is a user an admin?", (s, a) => { const m = a[a.indexOf("-m") + 1]; const g = a[a.length - 1]; return s.users[m] && s.users[m].groups.includes(g) ? "yes " + m + " is a member of " + g : "no " + m + " is NOT a member of " + g; });
  reg("lsof", "lsof -i -P - programs using network ports", (s) => "COMMAND   PID    USER   FD   TYPE  NODE NAME\nSafari    620 student   23u  IPv4   TCP 192.168.1.23:52144->17.253.144.10:443 (ESTABLISHED)\nrapportd  433 student    4u  IPv4   TCP *:49152 (LISTEN)");
  reg("xcode-select", "xcode-select --install - install the command line developer tools", () => "xcode-select: note: Command line tools are already installed. Use \"Software Update\" in System Settings to install updates");

  // ---- Homebrew ----
  L().register("brew", {
    profiles: ["mac"], which: () => "/opt/homebrew/bin/brew",
    man: "brew install NAME | brew install --cask APP | brew uninstall NAME | brew list | brew search WORD | brew info NAME | brew update | brew upgrade | brew doctor",
    run(s, a, x) {
      const v = a[0];
      const isCask = a.includes("--cask");
      const names = a.slice(1).filter((n) => !n.startsWith("-"));
      if (x.root) return x.err("Error: Running Homebrew as root is extremely dangerous and no longer supported.\nRun brew without sudo.");
      if (!v || v === "help") return "Example usage:\n  brew search TEXT\n  brew info FORMULA|CASK\n  brew install FORMULA|CASK\n  brew update\n  brew upgrade\n  brew uninstall FORMULA|CASK\n  brew list";
      if (v === "--version") return "Homebrew 4.4.11";
      if (v === "doctor") return "Your system is ready to brew.";
      if (v === "update") { s.brewUpdated = true; return "==> Updating Homebrew...\nUpdated 2 taps (homebrew/core and homebrew/cask).\n==> New Formulae\nazure-dev-cli\nAlready up-to-date."; }
      if (v === "upgrade") return "==> Upgrading " + Object.keys(s.pkgs).length + " outdated packages...\n\x1b[2m(Everything is up to date in this lab.)\x1b[0m";
      if (v === "search") { const t = (names[0] || "").toLowerCase(); const f = Object.keys(BREW).filter((n) => n.includes(t) || BREW[n].desc.toLowerCase().includes(t)); const c = Object.keys(CASKS).filter((n) => n.includes(t) || CASKS[n].desc.toLowerCase().includes(t)); return (f.length ? "==> Formulae\n" + f.join("\n") : "") + (f.length && c.length ? "\n\n" : "") + (c.length ? "==> Casks\n" + c.join("\n") : "") || x.err("Error: No formulae or casks found for \"" + t + "\"."); }
      if (v === "info") { const n = names[0]; const p = BREW[n] || CASKS[n]; if (!p) return x.err("Error: No available formula with the name \"" + n + "\"."); return "==> " + n + ": stable " + p.ver + "\n" + p.desc + "\n" + (s.pkgs[n] || s.casks[n] ? "Installed" : "Not installed"); }
      if (v === "list" || v === "ls") { const f = Object.keys(s.pkgs).sort(), c = Object.keys(s.casks).sort(); if (isCask) return c.join("\n"); return (f.length ? "==> Formulae\n" + f.join("\n") : "") + (c.length ? (f.length ? "\n\n" : "") + "==> Casks\n" + c.join("\n") : "") || ""; }
      if (v === "install" || v === "reinstall") {
        if (!names.length) return x.err("Error: Invalid usage: This command requires at least 1 formula or cask argument.");
        const out = [];
        for (const n of names) {
          if (isCask || (!BREW[n] && CASKS[n])) {
            const c = CASKS[n];
            if (!c) return x.err("Error: Cask '" + n + "' is unavailable: No Cask with this name exists.");
            if (s.casks[n]) { out.push("Warning: Cask '" + n + "' is already installed."); continue; }
            s.casks[n] = true;
            L().stat(s, "/Applications").children[c.app] = L().dir({}, "rwxr-xr-x", "student", "admin");
            out.push("==> Downloading " + n + " " + c.ver, "==> Installing Cask " + n, "==> Moving App '" + c.app + "' to '/Applications/" + c.app + "'", "\u{1F37A}  " + n + " was successfully installed!");
          } else {
            const p = BREW[n];
            if (!p) return x.err("Warning: No available formula with the name \"" + n + "\". Did you mean " + (Object.keys(BREW).find((k) => k[0] === n[0]) || "something else") + "?\n==> Searching for similarly named formulae and casks...");
            if (s.pkgs[n]) { out.push("Warning: " + n + " " + p.ver + " is already installed and up-to-date."); continue; }
            s.pkgs[n] = true;
            if (p.bin) s.pkgs[p.bin] = true;
            L().stat(s, "/opt/homebrew/bin").children[p.bin || n] = L().file("#!/bin/sh\n", "rwxr-xr-x", "student", "admin");
            out.push("==> Fetching " + n, "==> Downloading https://ghcr.io/v2/homebrew/core/" + n + "/blobs/sha256:…", "==> Pouring " + n + "--" + p.ver + ".arm64_sequoia.bottle.tar.gz", "\u{1F37A}  /opt/homebrew/Cellar/" + n + "/" + p.ver + ": installed");
          }
        }
        return out.join("\n");
      }
      if (v === "uninstall" || v === "remove" || v === "rm") {
        const out = [];
        for (const n of names) {
          if (s.casks[n]) { delete s.casks[n]; delete L().stat(s, "/Applications").children[CASKS[n].app]; out.push("==> Uninstalling Cask " + n, "==> Removing App '/Applications/" + CASKS[n].app + "'"); continue; }
          if (!s.pkgs[n]) return x.err("Error: No such keg: /opt/homebrew/Cellar/" + n);
          delete s.pkgs[n]; if (BREW[n] && BREW[n].bin) delete s.pkgs[BREW[n].bin];
          delete L().stat(s, "/opt/homebrew/bin").children[(BREW[n] && BREW[n].bin) || n];
          out.push("Uninstalling /opt/homebrew/Cellar/" + n + "/" + BREW[n].ver + "...");
        }
        return out.join("\n");
      }
      return x.err("Error: Unknown command: " + v);
    },
  });
  // tools that exist only after brew install
  const fromBrew = (name, run) => L().register(name, { profiles: ["mac"], which: (s) => (s.pkgs[name] ? "/opt/homebrew/bin/" + name : ""), run(s, a, x) { if (!s.pkgs[name]) return x.err("zsh: command not found: " + name + "\n\x1b[2m(Install it first: brew install " + (Object.keys(BREW).find((k) => (BREW[k].bin || k) === name) || name) + ")\x1b[0m", 127); return run(s, a, x); } });
  fromBrew("wget", (s, a) => "--2026-11-29 09:20:11--  " + (a[a.length - 1] || "") + "\nHTTP request sent, awaiting response... 200 OK\nSaving to: 'index.html'\n\n2026-11-29 09:20:12 (2.1 MB/s) - 'index.html' saved");
  fromBrew("jq", (s, a, x) => { try { const o = JSON.parse(x.stdin || ""); const path = (a[0] || ".").replace(/^\./, "").split(".").filter(Boolean); let v = o; for (const k of path) v = v == null ? null : v[k]; return JSON.stringify(v, null, 2); } catch (e) { return x.err("jq: error: input is not valid JSON"); } });
  fromBrew("az", (s, a) => (a[0] === "--version" ? "azure-cli                         2.67.0" : a[0] === "login" ? "\x1b[2m(A browser window opens so you can sign in to Azure. This lab stops here.)\x1b[0m" : "\x1b[2m(The Azure CLI is installed. Real az commands need an Azure account.)\x1b[0m"));
  fromBrew("nmap", (s, a) => "Starting Nmap 7.95\nNmap scan report for " + (a[a.length - 1] || "localhost") + "\nHost is up (0.0021s latency).\nPORT    STATE SERVICE\n22/tcp  open  ssh\n80/tcp  open  http\n\x1b[2m(Only scan networks you own or have written permission to scan.)\x1b[0m");
  fromBrew("terraform", (s, a) => (a[0] === "version" || a[0] === "-version" ? "Terraform v1.10.2\non darwin_arm64" : "Usage: terraform [global options] <subcommand> [args]"));

  HTC.sim.macos = {
    create, BREW, CASKS,
    banner: "Last login: Sat Nov 29 08:58:10 on console\n\n\x1b[2mThis is a practice MacBook Pro (macOS 15, zsh). Nothing you do here can break anything.\nType \x1b[0m\x1b[1mhelp\x1b[0m\x1b[2m to see the commands, or \x1b[0m\x1b[1mman brew\x1b[0m\x1b[2m to read about one.\x1b[0m",
  };
})(window.HTC);
