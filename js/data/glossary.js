// Command glossary and explainer.
// Every lesson lists the commands its challenge uses, broken down word by word, so the challenge
// only ever asks for things the lesson taught. During the challenge a "Recall" panel names the
// commands and what they do, without giving away the full answer.
(function (HTC) {
  "use strict";
  const esc = HTC.esc || ((s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])));

  // d = what the command does; f = options/flags; a = what the other words (arguments) are.
  const SH = {
    sudo: { d: "Run the rest of the line as the administrator (root). Asks for your password." },
    pwd: { d: "Print working directory: shows the folder you're in right now." },
    ls: { d: "List what's in a folder (the current one if you don't name one).", f: { "-l": "long format: permissions, owner, size, date", "-a": "all: include hidden files (names starting with .)", "-h": "human sizes (K, M, G) with -l", "-R": "recursive: folders inside folders", "-t": "sort by time, newest first", "-1": "one name per line" }, a: "a folder or file to list" },
    ll: { d: "A shortcut (alias) for ls -l: the long listing." },
    cd: { d: "Change directory: move into another folder.", a: "the folder to go to. .. = up one level, ~ = your home folder, / = the top of the disk, - = the folder you were just in" },
    cat: { d: "Print a file's contents to the screen (short for concatenate).", a: "the file(s) to show" },
    less: { d: "Show a long file one screen at a time. Space = next page, q = quit, / = search." },
    head: { d: "Show the first lines of a file (10 by default).", f: { "-n": "how many lines", "-5": "the first 5 lines" } },
    tail: { d: "Show the last lines of a file (10 by default).", f: { "-n": "how many lines", "-f": "follow: keep showing new lines as they're written" } },
    clear: { d: "Clear the screen. Your files and history aren't touched." },
    echo: { d: "Print text. With > it writes the text into a file; >> adds to the end of a file.", a: "the text to print, usually in quotes" },
    mkdir: { d: "Make a new folder (directory).", f: { "-p": "make any missing parent folders too, and don't complain if it exists" }, a: "the folder name(s)" },
    touch: { d: "Create an empty file (or update its date if it exists).", a: "the file name" },
    cp: { d: "Copy a file. The original stays.", f: { "-r": "recursive: copy a whole folder" }, a: "first the source, then where the copy goes" },
    mv: { d: "Move or rename a file or folder.", a: "first what to move, then where (or the new name)" },
    rm: { d: "Remove (delete) files. There's no recycle bin.", f: { "-r": "recursive: delete a folder and everything in it", "-f": "force: don't ask, don't complain", "-i": "ask before each file" }, a: "what to delete" },
    rmdir: { d: "Remove an empty folder." },
    nano: { d: "Open a simple text editor. Save with Ctrl+O, exit with Ctrl+X.", a: "the file to edit (it's created if it doesn't exist)" },
    whoami: { d: "Show the username you're logged in as." },
    hostname: { d: "Show this computer's name." },
    date: { d: "Show the current date and time." },
    history: { d: "List the commands you've typed. !! repeats the last one." },
    man: { d: "Open the manual page for a command. q quits.", a: "the command to read about" },
    which: { d: "Show which file runs when you type a command.", a: "a command name" },
    grep: { d: "Search for lines that contain some text.", f: { "-i": "ignore upper/lower case", "-r": "search every file in a folder", "-n": "show line numbers", "-c": "count matching lines", "-v": "show lines that don't match" }, a: "the text to find, then the file(s) to search" },
    wc: { d: "Count lines, words and characters.", f: { "-l": "lines only" } },
    sort: { d: "Sort lines alphabetically.", f: { "-n": "sort as numbers", "-r": "reverse order" } },
    uniq: { d: "Remove repeated lines that are next to each other (sort first).", f: { "-c": "count how many times each line appeared" } },
    awk: { d: "Pick out columns from text. '{print $1}' prints the first column.", f: { "-F": "the separator between columns, like -F: for a colon" } },
    sed: { d: "Find and replace text as it streams by. 's/old/new/' replaces." },
    find: { d: "Search for files by name, size or date.", f: { "-name": "match a file name pattern", "-type": "f = files, d = folders", "-size": "match by size, like +100M" }, a: "where to start looking" },
    chmod: { d: "Change who can read, write or run a file.", f: { "+x": "add execute permission (lets you run a script)" }, a: "the permission (like 755, 600 or +x), then the file" },
    chown: { d: "Change a file's owner (and group with owner:group).", f: { "-R": "everything inside a folder too" } },
    useradd: { d: "Create a user account.", f: { "-m": "make a home folder", "-s": "the login shell, like /bin/bash", "-G": "extra groups" } },
    usermod: { d: "Change a user account.", f: { "-aG": "append (-a) to group(s) (-G). Without -a they're removed from other groups!", "-L": "lock the account", "-U": "unlock" } },
    passwd: { d: "Set or change a password.", f: { "-l": "lock", "-u": "unlock" } },
    groupadd: { d: "Create a group." },
    groups: { d: "Show which groups a user is in." },
    id: { d: "Show a user's ID numbers and groups." },
    ps: { d: "List running processes.", f: { "aux": "every process, with owner and CPU/memory use" } },
    top: { d: "Live view of the busiest processes. q quits." },
    kill: { d: "Ask a process to stop, by its ID number (PID).", f: { "-9": "force it to stop immediately" } },
    killall: { d: "Stop every process with a given name." },
    df: { d: "Show free disk space per drive.", f: { "-h": "human sizes (G, M)" } },
    du: { d: "Show how much space folders use.", f: { "-s": "one total per folder", "-h": "human sizes" } },
    tar: { d: "Bundle files into one archive (and unpack them).", f: { "-c": "create", "-x": "extract", "-z": "gzip compression", "-v": "list files as it goes", "-f": "the archive file name (comes right before it)", "-t": "list what's inside", "-czf": "create a gzipped archive called…", "-xzf": "extract a gzipped archive called…", "-tzf": "list a gzipped archive called…" } },
    crontab: { d: "Your schedule of automatic jobs.", f: { "-e": "edit the schedule", "-l": "list it" } },
    apt: { d: "Ubuntu's package manager: install and update software." },
    "apt update": { d: "Download the latest list of available packages (doesn't install anything)." },
    "apt upgrade": { d: "Install newer versions of the packages you have.", f: { "-y": "answer yes automatically" } },
    "apt install": { d: "Install a package.", f: { "-y": "answer yes automatically" }, a: "the package name" },
    "apt remove": { d: "Uninstall a package." },
    systemctl: { d: "Control background services (systemd)." },
    "systemctl status": { d: "Is the service running? Shows recent log lines too." },
    "systemctl start": { d: "Start a service now." },
    "systemctl stop": { d: "Stop a service now." },
    "systemctl restart": { d: "Stop and start a service (to pick up a config change)." },
    "systemctl enable": { d: "Start a service automatically at boot.", f: { "--now": "and start it right now too" } },
    "systemctl disable": { d: "Don't start a service at boot." },
    "systemctl is-active": { d: "Print active or inactive. Handy in scripts." },
    journalctl: { d: "Read the system log.", f: { "-u": "only one service's messages", "-n": "how many lines", "-f": "follow new messages" } },
    ufw: { d: "Uncomplicated Firewall." },
    "ufw allow": { d: "Let traffic in on a port or service.", a: "like ssh, 80/tcp or 443" },
    "ufw deny": { d: "Block traffic on a port." },
    "ufw enable": { d: "Turn the firewall on." },
    "ufw status": { d: "Show whether the firewall is on and its rules.", f: { "verbose": "more detail" } },
    ip: { d: "Show and change network settings.", f: { "a": "addresses on every interface (short for addr)", "addr": "addresses", "route": "the routing table", "r": "the routing table" } },
    ping: { d: "Send small test packets to see if another computer answers.", f: { "-c": "how many to send (Linux/Mac)" }, a: "an IP address or name" },
    curl: { d: "Fetch a web page or API from the command line.", f: { "-I": "headers only", "-s": "silent", "-o": "save to a file" }, a: "the address (URL)" },
    ss: { d: "Show network connections and listening ports.", f: { "-tlnp": "TCP, listening, numbers not names, with the program" } },
    ssh: { d: "Log in to another computer securely.", a: "user@host" },
    source: { d: "Run a file's commands in this shell (used to reload ~/.zshrc or ~/.bashrc)." },
    open: { d: "Mac: open a file, folder, app or website the way double-clicking would.", f: { "-a": "with a particular app", ".": "this folder, in Finder" } },
    pbcopy: { d: "Mac: copy whatever is piped into it to the clipboard." },
    pbpaste: { d: "Mac: print what's on the clipboard." },
    sw_vers: { d: "Mac: show the macOS version.", f: { "-productVersion": "just the version number" } },
    system_profiler: { d: "Mac: full hardware and software report.", a: "a section like SPHardwareDataType" },
    tree: { d: "Show folders and files as a tree." },
    ifconfig: { d: "Show network interfaces and their addresses (Mac; older Linux)." },
    ipconfig: { d: "Windows: show your IP address, mask and gateway. Mac: ipconfig getifaddr en0 prints one address.", f: { "/all": "full details: MAC address, DNS servers, DHCP", "/release": "give up the DHCP address", "/renew": "ask DHCP for a new address", "/flushdns": "empty the DNS cache", "getifaddr": "Mac: just the IPv4 address of an interface" } },
    networksetup: { d: "Mac: read and change network settings.", f: { "-getairportnetwork": "which Wi-Fi network you're on", "-getdnsservers": "the DNS servers set for a service", "-setdnsservers": "set DNS servers", "-listallnetworkservices": "Wi-Fi, Ethernet and so on" } },
    scutil: { d: "Mac: system configuration. --dns shows DNS, --get ComputerName shows the name." },
    diskutil: { d: "Mac: disks and volumes.", f: { "list": "every disk and partition", "info": "details about one" } },
    defaults: { d: "Mac: read and write app and system preferences." },
    "defaults read": { d: "Show a preference.", a: "the domain (app) and key" },
    "defaults write": { d: "Change a preference.", a: "domain, key, then the value (with a type like -bool)" },
    softwareupdate: { d: "Mac: check for and install macOS updates.", f: { "-l": "list available updates", "-i": "install", "-a": "all of them" } },
    brew: { d: "Homebrew, the Mac package manager." },
    "brew --version": { d: "Show Homebrew's version (proves it's installed)." },
    "brew update": { d: "Download the latest list of packages." },
    "brew search": { d: "Look for a package by name." },
    "brew info": { d: "Details about a package." },
    "brew install": { d: "Install a package.", f: { "--cask": "a Mac app (like Firefox) rather than a command-line tool" } },
    "brew list": { d: "What you've installed with Homebrew." },
    "brew upgrade": { d: "Update what you've installed." },
    newgrp: { d: "Start using a group you were just added to, without logging out." },
    az: { d: "The Azure command-line tool." },
    "az login": { d: "Sign in to Azure." },
    "az acr": { d: "Azure Container Registry commands. acr login signs Docker in to your registry." },
    "az aks": { d: "Azure Kubernetes Service. get-credentials adds the cluster to kubectl." },
    gh: { d: "GitHub's command-line tool." },
    "gh auth": { d: "Sign in to GitHub (login) or check who you are (status)." },
    "gh repo": { d: "Create, view or list GitHub repositories." },
    "gh pr": { d: "Pull requests: create, list, view, merge." },
    git: { d: "Git, the version-control tool. The word after git is what you want it to do." },
    "git --version": { d: "Show Git's version (proves it's installed)." },
    "git config": { d: "Set Git settings.", f: { "--global": "for every repo on this computer", "--list": "show all settings", "user.name": "the name stamped on your commits", "user.email": "the email stamped on your commits (use GitHub's no-reply address)" } },
    "git init": { d: "Turn the current folder into a Git repository (creates a hidden .git folder)." },
    "git status": { d: "What changed, what's staged for the next commit, and which branch you're on.", f: { "-s": "short one-line-per-file version" } },
    "git add": { d: "Stage changes: choose what goes in the next commit.", a: "the file(s). A dot (.) means everything in this folder" },
    "git commit": { d: "Save a snapshot of everything staged, with a message.", f: { "-m": "the message comes next, in quotes", "--amend": "fix the last commit instead of making a new one" } },
    "git log": { d: "List past commits, newest first.", f: { "--oneline": "one short line per commit", "--graph": "draw branches", "--all": "every branch", "-n": "only this many" } },
    "git diff": { d: "Show exactly what changed, line by line.", f: { "--staged": "changes that are staged for the next commit" } },
    "git show": { d: "Show one commit's details and changes.", a: "a commit ID (or HEAD for the latest)" },
    "git restore": { d: "Undo changes to a file.", f: { "--staged": "unstage it (keep your edits)" } },
    "git reset": { d: "Move the branch back to an earlier commit.", f: { "--soft": "keep changes staged", "--mixed": "keep changes, unstaged (default)", "--hard": "throw changes away. Careful!" } },
    "git revert": { d: "Make a new commit that undoes an old one (safe for shared history)." },
    "git branch": { d: "List, create or delete branches.", f: { "-d": "delete a merged branch", "-D": "force-delete", "-m": "rename" } },
    "git switch": { d: "Move to another branch.", f: { "-c": "create the branch first" } },
    "git checkout": { d: "Older way to switch branches or restore files." },
    "git merge": { d: "Bring another branch's commits into the current branch.", f: { "--abort": "give up on a merge with conflicts" } },
    "git remote": { d: "Manage links to copies elsewhere (like GitHub).", f: { "-v": "list them with addresses", "add": "add one: a name (usually origin) and a URL" } },
    "git push": { d: "Upload your commits to the remote.", f: { "-u": "remember this remote/branch, so later just git push" } },
    "git pull": { d: "Download new commits and merge them into your branch." },
    "git fetch": { d: "Download new commits but don't merge yet." },
    "git clone": { d: "Copy a whole repository (with history) to a new folder." },
    "git rm": { d: "Delete a file and stage the deletion.", f: { "--cached": "stop tracking it but keep the file" } },
    docker: { d: "Docker: run software in containers." },
    "docker --version": { d: "Show Docker's version (proves it's installed)." },
    "docker version": { d: "Client and engine versions." },
    "docker run": { d: "Create and start a container from an image.", f: { "-d": "detached: run in the background", "-p": "publish a port: host:container, like 8080:80", "--name": "give the container a name", "-e": "set an environment variable", "-v": "mount a volume or folder: source:path-inside", "--rm": "delete the container when it stops", "-it": "interactive with a terminal", "--network": "which network to join" }, a: "the image (name:tag), optionally followed by a command to run" },
    "docker ps": { d: "List running containers.", f: { "-a": "all, including stopped ones" } },
    "docker images": { d: "List images downloaded or built on this machine." },
    "docker pull": { d: "Download an image from a registry without running it.", a: "name:tag (latest if no tag)" },
    "docker logs": { d: "Show what a container printed.", f: { "-f": "follow new output", "--tail": "only the last N lines" } },
    "docker stop": { d: "Stop a running container (gracefully)." },
    "docker start": { d: "Start a stopped container again." },
    "docker restart": { d: "Stop then start a container." },
    "docker rm": { d: "Delete a stopped container.", f: { "-f": "force: stop it first" } },
    "docker rmi": { d: "Delete an image." },
    "docker exec": { d: "Run a command inside a running container.", f: { "-it": "interactive with a terminal (for a shell)" } },
    "docker build": { d: "Build an image from a Dockerfile.", f: { "-t": "tag: name:version for the new image", ".": "use the Dockerfile in this folder" } },
    "docker tag": { d: "Give an image another name (needed before pushing to a registry)." },
    "docker push": { d: "Upload an image to a registry." },
    "docker login": { d: "Sign in to a registry." },
    "docker inspect": { d: "Full details about a container or image, as JSON." },
    "docker network": { d: "Create and list networks containers use to talk to each other." },
    "docker volume": { d: "Create and list volumes: storage that outlives containers." },
    "docker compose": { d: "Run a multi-container app from compose.yaml.", f: { "up": "create and start everything", "-d": "in the background", "down": "stop and remove everything", "ps": "list the app's containers", "logs": "show their output" } },
    kubectl: { d: "The Kubernetes command-line tool. The word after kubectl is the action." },
    "kubectl version": { d: "Show versions.", f: { "--client": "just the kubectl tool" } },
    "kubectl cluster-info": { d: "Where the cluster's control plane is." },
    "kubectl get": { d: "List objects of a type.", f: { "-o": "output format: wide (more columns) or yaml", "-w": "watch for changes", "-n": "in a namespace", "-A": "in all namespaces", "-l": "only objects with a label" }, a: "a type: nodes, pods, deployments (deploy), services (svc), all" },
    "kubectl describe": { d: "Detailed info and recent events for an object. The first place to look when something's wrong." },
    "kubectl run": { d: "Start a single pod.", f: { "--image": "which container image" } },
    "kubectl create": { d: "Create an object from the command line (deployment, namespace, secret…).", f: { "--image": "which container image", "--replicas": "how many copies" } },
    "kubectl apply": { d: "Create or update objects from a YAML file.", f: { "-f": "the file" } },
    "kubectl delete": { d: "Delete objects.", f: { "-f": "the ones in a file", "-l": "the ones with a label" } },
    "kubectl expose": { d: "Create a Service in front of a deployment.", f: { "--port": "the Service's port", "--target-port": "the container's port", "--type": "ClusterIP, NodePort or LoadBalancer" } },
    "kubectl scale": { d: "Change how many replicas run.", f: { "--replicas": "the new count" } },
    "kubectl set": { d: "Change one setting, like image or env, which starts a rollout." },
    "kubectl rollout": { d: "Watch, check history of, or undo a deployment update.", f: { "status": "wait and report progress", "history": "list revisions", "undo": "go back one revision", "restart": "replace every pod" } },
    "kubectl logs": { d: "Show what a pod printed.", f: { "-f": "follow", "--previous": "the last crashed container" } },
    "kubectl exec": { d: "Run a command in a pod.", f: { "-it": "interactive terminal" } },
    "kubectl port-forward": { d: "Reach a pod or service from your machine for testing.", a: "the object, then local:remote ports" },
    "kubectl top": { d: "CPU and memory use (nodes or pods)." },
    "kubectl config": { d: "Which cluster and user kubectl talks to.", f: { "get-contexts": "list them", "use-context": "switch" } },
    "kubectl label": { d: "Add or change labels." },
    "kubectl events": { d: "Recent cluster events." },
    k: { d: "A common shortcut (alias) for kubectl." },
  };

  // PowerShell: Verb-Noun cmdlets. Parameters start with a dash and can be shortened.
  const PS = {
    "get-location": { d: "Show the folder you're in (alias: pwd)." },
    "set-location": { d: "Move to another folder (aliases: cd, chdir).", a: "the folder. .. = up one, ~ = your profile folder, C:\\ = the top of the drive" },
    "get-childitem": { d: "List files and folders (aliases: dir, ls, gci).", f: { "-path": "which folder", "-filter": "only names that match, like *.pdf", "-recurse": "include subfolders", "-force": "include hidden files", "-file": "files only", "-directory": "folders only" } },
    "get-content": { d: "Show what's in a text file (aliases: cat, type, gc).", f: { "-tail": "only the last N lines", "-totalcount": "only the first N lines" } },
    "set-content": { d: "Replace a file's contents with new text." },
    "add-content": { d: "Add text to the end of a file.", f: { "-path": "the file", "-value": "the text" } },
    "new-item": { d: "Create a file or folder (mkdir is a shortcut for folders).", f: { "-itemtype": "File or Directory", "-path": "where", "-name": "what to call it", "-value": "starting text for a file" } },
    "copy-item": { d: "Copy (alias: copy, cp).", f: { "-recurse": "a whole folder", "-destination": "where the copy goes" } },
    "move-item": { d: "Move or rename (alias: move, mv).", f: { "-destination": "where it goes" } },
    "remove-item": { d: "Delete (aliases: del, rm). It skips the Recycle Bin.", f: { "-recurse": "a folder and everything in it", "-whatif": "show what would happen, change nothing" } },
    "rename-item": { d: "Rename a file or folder." },
    "clear-host": { d: "Clear the screen (alias: cls, clear)." },
    "get-help": { d: "Read the help for a cmdlet.", f: { "-examples": "just the examples", "-full": "everything", "-online": "open the web page" } },
    "get-command": { d: "Find cmdlets.", f: { "-verb": "by verb, like Get", "-noun": "by noun, like *Service*" } },
    "get-alias": { d: "Show what a short name (alias) really runs." },
    "get-member": { d: "Show an object's properties and methods (what you can select or filter on). Alias: gm." },
    "get-service": { d: "List Windows services and whether they're running.", f: { "-name": "one service, like Spooler" } },
    "start-service": { d: "Start a service (needs an admin window)." },
    "stop-service": { d: "Stop a service (needs an admin window)." },
    "restart-service": { d: "Restart a service (needs an admin window)." },
    "get-process": { d: "List running programs (alias: ps).", f: { "-name": "only one program" } },
    "stop-process": { d: "End a program.", f: { "-name": "by name", "-id": "by process ID" } },
    "where-object": { d: "Keep only objects that match a test (alias: where, ?). $_ is the current object.", f: { "-eq": "equals", "-ne": "not equal", "-gt": "greater than", "-lt": "less than", "-like": "matches a wildcard pattern" } },
    "select-object": { d: "Keep only certain properties, or the first/last few (alias: select).", f: { "-property": "which columns", "-first": "the first N", "-last": "the last N" } },
    "sort-object": { d: "Sort (alias: sort).", f: { "-property": "what to sort by", "-descending": "biggest first" } },
    "measure-object": { d: "Count, add up or average (alias: measure).", f: { "-sum": "total", "-average": "average", "-property": "which number" } },
    "group-object": { d: "Group objects by a property and count each group." },
    "format-list": { d: "Show every property as a list (alias: fl). Use it last on a line." },
    "format-table": { d: "Show as a table (alias: ft).", f: { "-autosize": "fit columns to the data" } },
    "export-csv": { d: "Save objects to a CSV file Excel can open.", f: { "-path": "the file", "-notypeinformation": "skip the type header line" } },
    "import-csv": { d: "Read a CSV file into objects you can filter." },
    "get-localuser": { d: "List local accounts on this PC." },
    "new-localuser": { d: "Create a local account.", f: { "-name": "the username", "-password": "a secure-string password" } },
    "disable-localuser": { d: "Disable a local account." },
    "enable-localuser": { d: "Enable a local account." },
    "get-localgroupmember": { d: "Who is in a local group, like Administrators." },
    "add-localgroupmember": { d: "Add someone to a local group.", f: { "-group": "the group", "-member": "the account" } },
    "get-winevent": { d: "Read the Windows event logs.", f: { "-logname": "System, Application or Security", "-maxevents": "only the newest N", "-filterhashtable": "filter by log, ID and level in @{ }" } },
    "test-connection": { d: "PowerShell's ping.", f: { "-count": "how many" } },
    "test-netconnection": { d: "Ping and test a TCP port (alias: tnc).", f: { "-port": "the port, like 443" } },
    "resolve-dnsname": { d: "Look up a name in DNS (like nslookup)." },
    "get-netipaddress": { d: "IP addresses on each network adapter.", f: { "-addressfamily": "IPv4 or IPv6" } },
    "get-dnsclientserveraddress": { d: "Which DNS servers each adapter uses." },
    "set-dnsclientserveraddress": { d: "Set DNS servers for an adapter.", f: { "-interfacealias": "the adapter, like Ethernet", "-serveraddresses": "the server IPs" } },
    "clear-dnsclientcache": { d: "Empty the DNS cache (like ipconfig /flushdns)." },
    "get-printer": { d: "List printers." },
    "get-printjob": { d: "List jobs in a printer's queue.", f: { "-printername": "which printer" } },
    "get-psdrive": { d: "Drives and how much space is free." },
    "get-executionpolicy": { d: "Which scripts are allowed to run." },
    "set-executionpolicy": { d: "Change which scripts may run.", f: { "-scope": "CurrentUser only affects you" } },
    "start-process": { d: "Start a program.", f: { "-verb": "RunAs = as administrator (UAC prompt)" } },
    winget: { d: "Windows Package Manager: search, install and upgrade apps.", f: { "search": "find an app", "install": "install one", "upgrade": "update apps", "list": "installed apps", "--id": "the exact app ID" } },
    whoami: { d: "Show who you're signed in as.", f: { "/groups": "and your groups" } },
    notepad: { d: "Open Notepad to edit a file. Save and close to come back." },
    foreach: { d: "Repeat the code in { } once for each item." },
    if: { d: "Run the code in { } only when the test in ( ) is true." },
    "$psversiontable": { d: "A built-in variable: details of this PowerShell version." },
  };

  // Cisco IOS phrases, longest match wins. Short forms (conf t, int, sh) are expanded first.
  const IOS = {
    "?": "List the commands you can type here.",
    enable: "Enter privileged EXEC mode (the prompt changes from > to #).",
    disable: "Back to user mode (>).",
    "configure terminal": "Enter global configuration mode: (config)#.",
    exit: "Go up one mode.",
    end: "Leave configuration mode entirely, back to #.",
    hostname: "Name the device; the prompt changes to match.",
    "enable secret": "Password for enable mode, stored as a hash.",
    "service password-encryption": "Hide plain-text passwords in the config.",
    "banner motd": "Message shown when someone connects. The first character starts and ends it.",
    interface: "Enter interface configuration for one port, like g0/0 or fa0/1.",
    description: "A label for the interface. It doesn't change how it works.",
    "ip address": "Set the interface's IPv4 address and subnet mask.",
    "no shutdown": "Turn the interface on (router ports start off).",
    shutdown: "Turn the interface off.",
    "ip route": "Add a static route: network, mask, next-hop address.",
    "ip domain-name": "Set the domain name (needed for SSH keys).",
    "crypto key generate rsa": "Create the SSH encryption keys.",
    username: "Create a local login account.",
    "ip ssh version 2": "Allow only SSH version 2.",
    "line vty": "Configure the remote-login lines (0 4 = the first five).",
    "line console": "Configure the console port line.",
    "login local": "Use the local usernames for logins on this line.",
    login: "Ask for the line password at login.",
    password: "Set the password for this line.",
    "transport input ssh": "Allow only SSH on these lines (no Telnet).",
    vlan: "Create a VLAN (or enter its settings).",
    name: "Give the VLAN a name.",
    "switchport mode access": "This port belongs to one VLAN (for a PC or printer).",
    "switchport access vlan": "Which VLAN this access port is in.",
    "switchport mode trunk": "This port carries many VLANs (to another switch or a router).",
    "switchport trunk allowed vlan": "Which VLANs the trunk may carry.",
    "encapsulation dot1q": "Tag this subinterface with a VLAN number (router on a stick).",
    "show running-config": "The configuration in use right now.",
    "show startup-config": "The saved configuration used at boot.",
    "show ip interface brief": "One line per interface: address and up/down status. The command you'll use most.",
    "show interfaces": "Full detail and counters for each interface.",
    "show ip route": "The routing table: where the router sends each network.",
    "show vlan brief": "VLANs and which ports are in each.",
    "show interfaces trunk": "Which ports are trunks and their VLANs.",
    "show mac address-table": "Which MAC addresses the switch has learned on which ports.",
    "show version": "Model, software version and uptime.",
    "show history": "Commands you typed recently.",
    "show users": "Who is connected.",
    "copy running-config startup-config": "Save: copy the live config into the one used at boot.",
    do: "Run an EXEC command (like show) without leaving configuration mode.",
    ping: "Send test packets to an address.",
    ipconfig: "On a PC: show (or set) its address, mask and gateway.",
    traceroute: "Show each router on the way to an address.",
  };
  const IOS_SHORT = [[/^conf t\b/, "configure terminal"], [/^en\b/, "enable"], [/^int\b/, "interface"], [/^sh\b/, "show"], [/^show run\b/, "show running-config"], [/^show ip int br(ief)?\b/, "show ip interface brief"], [/^no shut\b/, "no shutdown"], [/^sw\b/, "switchport"], [/^switchport mode acc(ess)?\b/, "switchport mode access"], [/^encap dot1q\b/i, "encapsulation dot1q"], [/^ip add\b/, "ip address"], [/^copy run start\b/, "copy running-config startup-config"], [/^wr\b/, "copy running-config startup-config"]];

  // Options that take a value: the word after them is that option's value.
  const VALUE_FLAGS = { "docker run": ["-p", "--name", "-e", "-v", "--network"], "git commit": ["-m"], "git config": ["user.name", "user.email"], "kubectl get": ["-o", "-n", "-l"], "kubectl create": ["--image", "--replicas"], "kubectl run": ["--image"], "kubectl expose": ["--port", "--target-port", "--type"], "kubectl scale": ["--replicas"], "kubectl apply": ["-f"], "kubectl delete": ["-f", "-l"], "kubectl logs": ["-l"], "docker build": ["-t"], "docker logs": ["--tail"], useradd: ["-s", "-G"], usermod: ["-aG", "-G"], head: ["-n"], tail: ["-n"], awk: ["-F"], ping: ["-c"], curl: ["-o"], journalctl: ["-u", "-n"], tar: ["-f", "-czf", "-xzf", "-tzf", "-cvzf"], find: ["-name", "-type", "-size"], "git log": ["-n"], "git remote": ["add"], "brew install": [], open: ["-a"], chown: [], "git switch": ["-c"] };
  const words = (cmd) => (cmd.match(/"[^"]*"|'[^']*'|\S+/g) || []);
  /** Split an answer string into separate commands. */
  const commands = (ans) => String(ans || "").split(/\s{3,}|&&|;\s/).map((c) => c.trim()).filter((c) => c && /[a-z?]/i.test(c) && !/^\(/.test(c) && !/^(then|keep|press)\b/i.test(c));

  function explainShell(cmd) {
    const rows = [];
    let w = words(cmd);
    if (w[0] === "sudo") { rows.push(["sudo", SH.sudo.d]); w = w.slice(1); }
    if (!w.length) return rows;
    let key = w[0], rest = w.slice(1), ent = null;
    if (SH[w[0] + " " + w[1]]) { key = w[0] + " " + w[1]; rest = w.slice(2); }
    ent = SH[key] || (/^(\.\/|~\/|\.\\)/.test(w[0]) ? { d: "Run a script file. ./ means \"in this folder\"; the file must be executable." } : null);
    rows.push([key, ent ? ent.d : "A command."]);
    let argNoted = false, valueFor = null;
    const takes = VALUE_FLAGS[key] || [];
    rest.forEach((t) => {
      if (valueFor) { const v = valueFor; valueFor = null; return rows.push([t, "The value for " + v + "."]); }
      if (/^[|>]{1,2}$/.test(t)) return rows.push([t, t === "|" ? "Pipe: send this command's output into the next command." : t === ">" ? "Write the output into a file (replacing it)." : "Add the output to the end of a file."]);
      const f = ent && ent.f;
      if (/^-/.test(t) || (f && f[t])) {
        if (takes.includes(t)) valueFor = t;
        if (f && f[t]) return rows.push([t, f[t]]);
        if (f && /^-[a-zA-Z]{2,}$/.test(t) && t.slice(1).split("").every((ch) => f["-" + ch])) return rows.push([t, t.slice(1).split("").map((ch) => "-" + ch + " " + f["-" + ch]).join("; ")]);
        if (f && /=/.test(t) && f[t.split("=")[0]]) return rows.push([t, f[t.split("=")[0]]]);
        return rows.push([t, "An option that changes how the command behaves."]);
      }
      if (!argNoted) { rows.push([t, ent && ent.a ? ent.a[0].toUpperCase() + ent.a.slice(1) + "." : /^["']/.test(t) ? "Text in quotes, kept together as one argument." : /\//.test(t) ? "A path: where a file or folder is." : "An argument: what the command acts on."]); argNoted = true; }
      else rows.push([t, /^["']/.test(t) ? "Text in quotes, kept together." : "Another argument."]);
    });
    return rows;
  }
  function explainPs(cmd) {
    const rows = [];
    const segs = cmd.split(/\s\|\s/);
    segs.forEach((seg, si) => {
      if (si) rows.push(["|", "Pipeline: pass the objects on the left to the cmdlet on the right."]);
      const raw = words(seg.trim()), w = [];
      for (let i = 0; i < raw.length; i++) {
        if (raw[i].startsWith("{") && !raw[i].endsWith("}")) { let j = i; while (j < raw.length - 1 && !raw[j].endsWith("}")) j++; w.push(raw.slice(i, j + 1).join(" ")); i = j; } else w.push(raw[i]);
      }
      if (!w.length) return;
      const k = w[0].toLowerCase();
      const alias = { pwd: "get-location", cd: "set-location", ls: "get-childitem", dir: "get-childitem", cat: "get-content", type: "get-content", cls: "clear-host", clear: "clear-host", mkdir: "new-item", rm: "remove-item", del: "remove-item", copy: "copy-item", cp: "copy-item", move: "move-item", mv: "move-item", where: "where-object", "?": "where-object", select: "select-object", sort: "sort-object", measure: "measure-object", fl: "format-list", ft: "format-table", gci: "get-childitem", gc: "get-content", ps: "get-process", gm: "get-member", tnc: "test-netconnection" }[k];
      const ent = PS[k] || (alias && PS[alias]);
      rows.push([w[0], ent ? (alias && !PS[k] ? "Alias for " + alias.replace(/(^|-)([a-z])/g, (m, a, b) => a + b.toUpperCase()) + ". " : "") + ent.d : /^\.\\/.test(w[0]) ? "Run a script in this folder. .\\ means \"here\"." : /^\$/.test(w[0]) ? "A variable: a named box holding a value." : "A command."]);
      const SWITCHES = ["-recurse", "-force", "-file", "-directory", "-descending", "-whatif", "-full", "-examples", "-online", "-notypeinformation", "-autosize", "-sum", "-average", "-unique"];
      let valueFor = null;
      w.slice(1).forEach((t) => {
        const tl = t.toLowerCase();
        if (valueFor && !/^-/.test(t)) { rows.push([t, "The value for " + valueFor + "."]); valueFor = null; return; }
        valueFor = null;
        if (/^-/.test(t) && !/^-(eq|ne|gt|lt|ge|le|like|match)$/i.test(t)) { if (!SWITCHES.includes(tl)) valueFor = t; rows.push([t, (ent && ent.f && ent.f[tl]) || (SWITCHES.includes(tl) ? "A switch: turns a feature on." : "A parameter: names the value that comes next.")]); }
        else if (/^-/.test(t)) rows.push([t, (ent && ent.f && ent.f[tl]) || "A comparison operator."]);
        else if (/^\{/.test(t)) { const ops = { "-eq": "equals", "-ne": "not equal", "-gt": "greater than", "-lt": "less than", "-ge": "at least", "-le": "at most", "-like": "matches a wildcard", "-match": "matches a pattern", "-and": "and", "-or": "or" }; const used = Object.keys(ops).filter((o) => t.toLowerCase().includes(o)); rows.push([t, "A script block: code in { } that runs for each object. $_ is the current object; $_.Name is its Name property." + (used.length ? " " + used.map((o) => o + " means " + ops[o]).join(", ") + "." : "")]); }
        else if (ent && ent.f && ent.f[tl]) rows.push([t, ent.f[tl]]);
        else rows.push([t, ent && ent.a ? ent.a : "A value for the cmdlet."]);
      });
    });
    return rows;
  }
  function explainIos(cmd) {
    let c = cmd.trim().replace(/\s+/g, " ");
    let pre = "";
    if (/^do /.test(c)) { pre = "do"; c = c.slice(3); }
    const orig = c;
    for (let i = 0; i < 3; i++) IOS_SHORT.forEach(([re, full]) => { c = c.replace(re, full); });
    const lower = c.toLowerCase();
    const key = Object.keys(IOS).filter((k) => lower === k || lower.startsWith(k + " ")).sort((a, b) => b.length - a.length)[0];
    const rows = [];
    if (pre) rows.push(["do", IOS.do]);
    if (key) { rows.push([c.slice(0, key.length), IOS[key]]); const rest = c.slice(key.length).trim(); if (rest) rows.push([rest, "The value(s) for this command (" + (key === "ip address" ? "address, then mask" : key === "ip route" ? "network, mask, next hop" : key === "interface" ? "the port" : "what it applies to") + ")."]); }
    else rows.push([c, "A command."]);
    if (c !== orig) rows.splice(pre ? 1 : 0, 0, [orig, "Short form of: " + c]);
    return rows;
  }
  const explainOne = (cmd, sim) => (sim === "powershell" ? explainPs(cmd) : sim === "ios" ? explainIos(cmd) : explainShell(cmd));

  const uniqCmds = (answers) => { const seen = new Set(), out = []; answers.forEach((a) => commands(a).forEach((c) => { if (!seen.has(c)) { seen.add(c); out.push(c); } })); return out; };

  HTC.explain = {
    commands,
    rows: explainOne,
    /** Lesson tab: every command the challenge uses, word by word. */
    lessonHtml(answers, sim) {
      const cmds = uniqCmds(answers);
      if (!cmds.length) return "";
      return `<details class="cmd-explain" open><summary>Every command in this lesson, word by word (${cmds.length})</summary>
<p class="small muted" style="margin:6px 0 8px">The challenge uses exactly these. Read each line, then try it on the right.</p>
${cmds.map((c) => `<div class="cmd-card"><code class="cmd-line">${esc(c)}</code><table class="cmd-table"><tbody>${explainOne(c, sim).map(([t, d]) => `<tr><th><code>${esc(t)}</code></th><td>${esc(d)}</td></tr>`).join("")}</tbody></table></div>`).join("")}</details>`;
    },
    /** Challenge: recall the commands by name and purpose, without the full answer. */
    recallHtml(answers, sim) {
      const cmds = uniqCmds(answers);
      if (!cmds.length) return "";
      const names = [];
      cmds.forEach((c) => { const r = explainOne(c, sim).filter(([t]) => t !== "sudo" && t !== "do")[0]; if (r && !names.some((n) => n[0] === r[0])) names.push(r); });
      return `<details class="recall"><summary>Recall: the commands from the lesson</summary><p class="small muted" style="margin:6px 0">Names and what they do, not the full answer. Opening this doesn't count as a hint.</p><ul class="small">${names.map(([t, d]) => `<li><code>${esc(t)}</code> · ${esc(d)}</li>`).join("")}</ul></details>`;
    },
    wire() {},
  };
})(window.HTC);
