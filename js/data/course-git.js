// Git and GitHub course: version control from a first commit to pull requests, conflicts
// and keeping secrets out of public repositories. Runs on the Ubuntu simulator with git and gh.
// Step fields: text, check(sim, last), hint, answer ("A   then   B" = two commands), why, file, after.
(function (HTC) {
  "use strict";
  const L = () => HTC.sim.linux, GT = () => HTC.sim.git;
  const H = "/home/student";
  const ran = (l, re) => !!l && re.test(l.cmd);
  const out = (l, re) => !!l && re.test(l.out || "");
  const okRun = (l, re) => ran(l, re) && l.status === 0;
  const ex = (lines) => `<div class="example">${lines}</div>`;
  const P = "<span class=\"g\">student@web01</span>:~$ ";
  const repo = (s, p) => GT().repoAt(s, p || H + "/home-lab");
  const tip = (r) => r && r.branches[r.head.branch];
  const commits = (r) => (r ? Object.keys(r.commits).length : 0);
  const tipMsg = (r) => (tip(r) ? r.commits[tip(r)].msg : "");
  const has = (s, p, re) => { const f = L().stat(s, p); return !!f && f.type === "file" && re.test(f.content); };
  const sh = (s, cmds) => { cmds.forEach((c) => L().run(s, c)); s.history = []; s.last = null; s.sudoUsed = false; };
  const ident = (s) => sh(s, ['git config --global user.name "Student"', "git config --global user.email student@users.noreply.github.com"]);
  /** Make a repository at path with a series of commits: [[message, {file: content}], ...]. */
  function mkrepo(s, path, history) {
    sh(s, ["mkdir -p " + path, "cd " + path, "git init"]);
    history.forEach(([msg, files]) => { Object.entries(files).forEach(([f, c]) => (c == null ? L().run(s, "rm -f " + f) : L().put(s, path + "/" + f, c))); sh(s, ["git add -A", 'git commit -m "' + msg + '"']); });
    s.history = []; s.last = null;
  }
  const LAB = [["Add README", { "README.md": "# Home lab\nMy IT home lab: notes, scripts and configs.\n" }], ["Add backup script", { "scripts/backup.sh": "#!/bin/bash\ntar -czf /var/backups/lab-$(date +%F).tar.gz /srv\n" }], ["Add server inventory", { "inventory.csv": "name,ip,role\nweb01,10.40.12.20,web server\ndb01,10.40.12.21,database\n" }]];
  const pushed = (s) => { mkrepo(s, H + "/home-lab", LAB); GT().G(s).ghAuthed = true; sh(s, ["gh repo create home-lab --private", "git remote add origin https://github.com/student/home-lab.git", "git push -u origin main"]); };

  HTC.data.courses.git = {
    id: "git", title: "Git and GitHub", sim: "linux",
    units: [
      {
        title: "Unit 1: Your first repository",
        items: [
          {
            id: "gt-01", kind: "lesson", title: "What is version control?", minutes: 7,
            obj: "GitHub Foundations 1 · AZ-400 source control",
            learn: `<p><strong>Version control</strong> keeps every saved version of your files, who changed what, and why. Git is the version control system almost everyone uses, and GitHub is the most popular website for sharing Git repositories.</p>
<p>It's not just for programmers. IT and cloud teams keep scripts, firewall rules, network configs and infrastructure-as-code (Bicep, Terraform) in Git, so a bad change can be found and undone in seconds.</p>
<h3>The words you'll use every day</h3>
<ul><li><strong>Repository (repo):</strong> a folder Git is tracking, plus its full history.</li><li><strong>Commit:</strong> a saved snapshot, with a message saying what changed.</li><li><strong>Branch:</strong> a separate line of work you can merge back later.</li><li><strong>Remote:</strong> a copy of the repo somewhere else, usually GitHub.</li></ul>
<h3>First, tell Git who you are</h3>
<p>Every commit is stamped with a name and email. Set them once per computer:</p>
${ex(P + 'git config --global user.name "Your Name"\n' + P + "git config --global user.email you@example.com")}
<div class="callout"><p style="margin:0"><strong>Privacy tip:</strong> public commits show this email forever. GitHub gives you a private address (Settings → Emails → <em>Keep my email addresses private</em>) like <code>12345+you@users.noreply.github.com</code>. Use that one.</p></div>`,
            steps: [
              { text: "Check that Git is installed.", check: (s, l) => ran(l, /^git\s+(--version|version)$/), answer: "git --version", hint: "git --version" },
              { text: "Set your name for commits.", check: (s) => !!GT().G(s).global["user.name"], answer: 'git config --global user.name "Student"', hint: 'git config --global user.name "Your Name" (quotes, because of the space)' },
              { text: "Set your commit email. Use a private noreply-style address.", check: (s) => /@/.test(GT().G(s).global["user.email"] || ""), answer: "git config --global user.email student@users.noreply.github.com", hint: "git config --global user.email ADDRESS" },
              { text: "List your Git settings to check them.", check: (s, l) => ran(l, /^git\s+config\s+(--list|-l)/) && out(l, /user\.name/), answer: "git config --list", hint: "git config --list" },
            ],
          },
          {
            id: "gt-02", kind: "lesson", title: "Making a repository", minutes: 7,
            obj: "GitHub Foundations 1",
            learn: `<p><code>git init</code> turns an ordinary folder into a repository. It creates a hidden <code>.git</code> folder where Git stores the whole history. Your files stay exactly where they are.</p>
${ex(P + "mkdir home-lab\n" + P + "cd home-lab\n" + P + "git init\nInitialized empty Git repository in /home/student/home-lab/.git/")}
<p><code>git status</code> is the command you'll run most. It tells you which branch you're on and what has changed. When in doubt, run <code>git status</code>.</p>
<div class="callout"><p style="margin:0">Never delete or edit the <code>.git</code> folder by hand: it <em>is</em> the history.</p></div>`,
            setup: ident,
            steps: [
              { text: "Make a folder called <code>home-lab</code>.", check: (s) => !!L().stat(s, H + "/home-lab"), answer: "mkdir home-lab", hint: "mkdir home-lab" },
              { text: "Go into it.", check: (s) => s.cwd === H + "/home-lab", answer: "cd home-lab", hint: "cd home-lab" },
              { text: "Turn it into a Git repository.", check: (s) => !!repo(s), answer: "git init", hint: "git init" },
              { text: "Show hidden files to find the new <code>.git</code> folder.", check: (s, l) => ran(l, /^ls\s+-\w*a/) && out(l, /\.git/), answer: "ls -a", hint: "ls -a" },
              { text: "Ask Git for the status.", check: (s, l) => ran(l, /^git\s+status/) && out(l, /No commits yet/), answer: "git status", hint: "git status", why: "No commits yet: the repo exists, but nothing has been saved in it." },
            ],
          },
          {
            id: "gt-03", kind: "lesson", title: "Staging and committing", minutes: 10,
            obj: "GitHub Foundations 1",
            learn: `<p>Saving a version takes two steps:</p>
<ol><li><code>git add FILE</code> puts a change in the <strong>staging area</strong>: "this goes in the next snapshot".</li><li><code>git commit -m "message"</code> saves everything staged as one commit.</li></ol>
${ex(P + "git add README.md\n" + P + 'git commit -m "Add README"\n[main (root-commit) 3fa1c2e] Add README\n 1 file changed, 2 insertions(+)')}
<p>Why two steps? So you can choose what goes together. Fixed a typo and changed a firewall rule? Commit them separately, and each can be undone on its own.</p>
<h3>Good commit messages</h3>
<p>Write what the commit does, in the present tense: <em>Add backup script</em>, <em>Fix DNS server for VLAN 30</em>. Not <em>stuff</em> or <em>changes</em>. Future you will search for these.</p>
<p>Shortcut: <code>git commit -am "message"</code> stages every <em>already tracked</em> file that changed and commits in one go. New files still need <code>git add</code>.</p>
<p>Editing: <code>nano FILE</code> opens the editor over the terminal.</p>`,
            setup: (s) => { ident(s); sh(s, ["mkdir home-lab", "cd home-lab", "git init"]); },
            steps: [
              { text: "Create <code>README.md</code> in nano with a title line <code># Home lab</code> and one line describing it.", file: { path: "README.md", content: "# Home lab\nMy IT home lab: notes, scripts and configs.\n" }, check: (s) => has(s, H + "/home-lab/README.md", /^#\s*\S/m), answer: "nano README.md", hint: "nano README.md, type, then Save." },
              { text: "Check the status. The file is <em>untracked</em>.", check: (s, l) => ran(l, /^git\s+status/) && out(l, /Untracked/), answer: "git status", hint: "git status" },
              { text: "Stage it.", check: (s) => repo(s) && repo(s).index["README.md"] != null, answer: "git add README.md", hint: "git add README.md" },
              { text: "Check the status again.", check: (s, l) => ran(l, /^git\s+status/) && out(l, /Changes to be committed/), answer: "git status", hint: "git status" },
              { text: "Commit it with the message <code>Add README</code>.", check: (s) => commits(repo(s)) >= 1, answer: 'git commit -m "Add README"', hint: 'git commit -m "Add README"' },
              { text: "Add a line to the README with <code>echo ... &gt;&gt;</code>, then stage and commit it in one command with <code>-am</code>.", check: (s) => commits(repo(s)) >= 2, answer: 'echo "Hardware: one mini PC, one switch" >> README.md   then   git commit -am "Describe the lab hardware"', hint: 'echo "..." >> README.md, then git commit -am "message"' },
            ],
          },
          {
            id: "gt-04", kind: "lesson", title: "Reading the history", minutes: 8,
            obj: "GitHub Foundations 1",
            learn: `<p>The history is where Git pays off. <code>git log</code> lists commits, newest first: the ID, author, date and message.</p>
${ex(P + "git log --oneline\n<span class=\"y\">9c41e2a</span> (HEAD -> main) Add server inventory\n<span class=\"y\">5b2d7f0</span> Add backup script\n<span class=\"y\">3fa1c2e</span> Add README")}
<ul><li><code>--oneline</code> shows one line per commit. <code>-n 2</code> (or <code>-2</code>) shows only the last two.</li><li><code>HEAD</code> means "the commit you're on now". <code>HEAD~1</code> is the one before it, <code>HEAD~2</code> two before.</li><li><code>git show ID</code> (or <code>git show HEAD</code>) shows exactly what that commit changed: <span class="g">+ added lines</span>, <span class="r">- removed lines</span>.</li></ul>
<p>When a server breaks after a change, this is how you find out what changed and who changed it.</p>`,
            setup: (s) => { ident(s); mkrepo(s, H + "/home-lab", LAB); },
            steps: [
              { text: "Show the full history.", check: (s, l) => ran(l, /^git\s+log$/), answer: "git log", hint: "git log" },
              { text: "Show it one line per commit.", check: (s, l) => ran(l, /^git\s+log\s+--oneline$/), answer: "git log --oneline", hint: "git log --oneline" },
              { text: "Show what the latest commit changed.", check: (s, l) => ran(l, /^git\s+show(\s+HEAD)?$/) && out(l, /inventory/), answer: "git show HEAD", hint: "git show HEAD" },
              { text: "Show what the commit <em>before</em> that changed.", check: (s, l) => ran(l, /^git\s+show\s+HEAD(~1|\^)$/) && out(l, /backup/), answer: "git show HEAD~1", hint: "HEAD~1 is one before HEAD." },
              { text: "Show only the last 2 commits, one line each.", check: (s, l) => ran(l, /^git\s+log\b/) && /--oneline/.test(l.cmd) && /(-n\s*2|-2\b)/.test(l.cmd), answer: "git log --oneline -n 2", hint: "Add -n 2 to the oneline log." },
            ],
          },
          {
            id: "gt-r1", kind: "recap", title: "Recap: your first repository", minutes: 4, obj: "Theory check for this unit",
            questions: [
              { q: "What does git add do?", a: ["Puts a change in the staging area for the next commit", "Saves a commit", "Uploads to GitHub", "Creates a repository"], c: 0, why: "add stages; commit saves what's staged." },
              { q: "Which command do you run when you're not sure what's going on?", a: ["git status", "git init", "git reset", "git push"], c: 0, why: "git status tells you the branch and what's changed or staged." },
              { q: "What is HEAD~1?", a: ["The commit before the current one", "The first commit ever", "The remote branch", "The next commit"], c: 0, why: "HEAD is where you are; ~1 goes back one." },
              { q: "Why use a GitHub noreply email in git config?", a: ["Commits are public forever and show the email", "Git refuses real emails", "It makes pushes faster", "GitHub requires it for private repos"], c: 0, why: "Anyone can read commit metadata in a public repo." },
            ],
          },
          {
            id: "gt-p1", kind: "project", title: "Project: Put your scripts under version control", minutes: 12, obj: "Uses lessons 1 to 4",
            brief: `<p>Your Linux scripts live in <code>~/scripts</code> with no history: if someone breaks <code>backup.sh</code>, nobody can tell what changed. Turn the folder into a repository, commit the scripts, then make and commit an improvement: delete backups older than 14 days.</p>`,
            setup: (s) => { ident(s); L().put(s, H + "/scripts/morning.sh", "#!/bin/bash\n# morning.sh - daily health check\nuptime\ndf -h | grep sda2\n", "rwxr-xr-x"); L().put(s, H + "/scripts/backup.sh", "#!/bin/bash\n# backup.sh - nightly backup\ntar -czf /var/backups/web01-$(date +%F).tar.gz /var/www/html\n", "rwxr-xr-x"); },
            steps: [
              { text: "Go to <code>~/scripts</code>.", check: (s) => s.cwd === H + "/scripts", answer: "cd ~/scripts", hint: "cd ~/scripts" },
              { text: "Make it a repository.", check: (s) => !!repo(s, H + "/scripts"), answer: "git init", hint: "git init" },
              { text: "Stage both scripts at once.", check: (s) => { const r = repo(s, H + "/scripts"); return r && r.index["backup.sh"] != null && r.index["morning.sh"] != null; }, answer: "git add .", hint: "git add . stages everything in this folder." },
              { text: "Commit them with a clear message.", check: (s) => commits(repo(s, H + "/scripts")) >= 1, answer: 'git commit -m "Add morning check and backup scripts"', hint: 'git commit -m "..."' },
              { text: "Edit <code>backup.sh</code>: add a line that deletes backups older than 14 days.", file: { path: "backup.sh", content: "#!/bin/bash\n# backup.sh - nightly backup\ntar -czf /var/backups/web01-$(date +%F).tar.gz /var/www/html\n# keep two weeks of backups\nfind /var/backups -name '*.tar.gz' -mtime +14 -delete\n" }, check: (s) => has(s, H + "/scripts/backup.sh", /find .*-mtime/), answer: "nano backup.sh", hint: "Add: find /var/backups -name '*.tar.gz' -mtime +14 -delete" },
              { text: "Check the status: Git noticed the change.", check: (s, l) => ran(l, /^git\s+status/) && out(l, /modified/), answer: "git status", hint: "git status" },
              { text: "Stage and commit the change in one command.", check: (s) => commits(repo(s, H + "/scripts")) >= 2 && /find/.test(repo(s, H + "/scripts").commits[tip(repo(s, H + "/scripts"))].tree["backup.sh"] || ""), answer: 'git commit -am "Delete backups older than 14 days"', hint: 'git commit -am "..."' },
              { text: "Show the history, one line per commit.", check: (s, l) => ran(l, /^git\s+log\s+--oneline/), answer: "git log --oneline", hint: "git log --oneline" },
            ],
          },
        ],
      },
      {
        title: "Unit 2: Changes and undo",
        items: [
          {
            id: "gt-05", kind: "lesson", title: "Seeing changes with diff", minutes: 8, obj: "GitHub Foundations 1",
            learn: `<p><code>git diff</code> shows exactly what you changed since the last commit, line by line. Lines starting with <span class="g">+</span> were added and <span class="r">-</span> were removed.</p>
${ex(P + "git diff\n<b>--- a/inventory.csv</b>\n<b>+++ b/inventory.csv</b>\n web01,10.40.12.20,web server\n<span class=\"g\">+fs01,10.0.8.21,file server</span>")}
<ul><li><code>git diff</code>: changes <em>not yet staged</em>.</li><li><code>git diff --staged</code>: changes staged for the next commit.</li></ul>
<p>Make it a habit to read the diff before every commit. It's how you catch the debug line, the password or the typo before anyone else sees it.</p>`,
            setup: (s) => { ident(s); mkrepo(s, H + "/home-lab", LAB); },
            steps: [
              { text: "Edit <code>inventory.csv</code> and add the file server: <code>fs01,10.0.8.21,file server</code>.", file: { path: "inventory.csv", content: "name,ip,role\nweb01,10.40.12.20,web server\ndb01,10.40.12.21,database\nfs01,10.0.8.21,file server\n" }, check: (s) => has(s, H + "/home-lab/inventory.csv", /fs01/), answer: "nano inventory.csv", hint: "Add the line at the bottom and save." },
              { text: "See your unstaged change.", check: (s, l) => ran(l, /^git\s+diff$/) && out(l, /\+fs01/), answer: "git diff", hint: "git diff" },
              { text: "Stage the file.", check: (s) => /fs01/.test(repo(s).index["inventory.csv"] || ""), answer: "git add inventory.csv", hint: "git add inventory.csv" },
              { text: "Now <code>git diff</code> shows nothing. See what's <em>staged</em> instead.", check: (s, l) => ran(l, /^git\s+diff\s+--(staged|cached)$/) && out(l, /\+fs01/), answer: "git diff --staged", hint: "git diff --staged" },
              { text: "Commit it.", check: (s) => /fs01/.test(repo(s).commits[tip(repo(s))].tree["inventory.csv"] || ""), answer: 'git commit -m "Add fs01 to inventory"', hint: 'git commit -m "..."' },
            ],
          },
          {
            id: "gt-06", kind: "lesson", title: "Undo before you commit", minutes: 9, obj: "GitHub Foundations 1",
            learn: `<p>Changed a file and regret it? As long as you haven't committed, Git can put it back:</p>
${ex(P + "git restore dns.conf            <span class=\"d\">← throw away my edits (back to the last commit)</span>\n" + P + "git restore --staged hosts.txt  <span class=\"d\">← unstage, but keep my edits</span>")}
<div class="callout"><p style="margin:0"><code>git restore FILE</code> really throws your edits away; there's no undo for the undo. Read <code>git diff</code> first so you know what you're losing.</p></div>
<p>Older tutorials use <code>git checkout -- FILE</code> and <code>git reset HEAD FILE</code> for the same jobs. They still work; <code>restore</code> is clearer.</p>`,
            setup: (s) => { ident(s); mkrepo(s, H + "/home-lab", LAB.concat([["Add DNS and hosts files", { "dns.conf": "nameserver 10.0.0.10\nnameserver 10.0.0.11\nsearch corp.local\n", "hosts.txt": "10.0.0.10 dc01\n10.0.8.21 fs01\n" }]])); L().put(s, H + "/home-lab/dns.conf", "nameserver 8.8.8.8\nsearch corp.local\n"); },
            steps: [
              { text: "Someone edited <code>dns.conf</code>. Check the status.", check: (s, l) => ran(l, /^git\s+status/) && out(l, /dns\.conf/), answer: "git status", hint: "git status" },
              { text: "See what they changed.", check: (s, l) => ran(l, /^git\s+diff/) && out(l, /8\.8\.8\.8/), answer: "git diff", hint: "git diff", why: "They swapped the company DNS servers for Google's. Internal names like fs01.corp.local would stop resolving." },
              { text: "Throw that change away.", check: (s) => has(s, H + "/home-lab/dns.conf", /10\.0\.0\.10/), answer: "git restore dns.conf", hint: "git restore dns.conf" },
              { text: "Now make a mistake of your own: add a bad line to <code>hosts.txt</code> and stage it.", check: (s) => { const r = repo(s); return r.index["hosts.txt"] !== r.commits[tip(r)].tree["hosts.txt"]; }, answer: 'echo "1.2.3.4 fs01" >> hosts.txt   then   git add hosts.txt', hint: 'echo "1.2.3.4 fs01" >> hosts.txt, then git add hosts.txt' },
              { text: "Unstage it (your edit stays in the file).", check: (s) => { const r = repo(s); return r.index["hosts.txt"] === r.commits[tip(r)].tree["hosts.txt"]; }, answer: "git restore --staged hosts.txt", hint: "git restore --staged hosts.txt" },
              { text: "Now throw the edit away too.", check: (s) => !has(s, H + "/home-lab/hosts.txt", /1\.2\.3\.4/), answer: "git restore hosts.txt", hint: "git restore hosts.txt" },
            ],
          },
          {
            id: "gt-07", kind: "lesson", title: ".gitignore: keeping secrets and junk out", minutes: 9, obj: "Security+ secrets management · GitHub Foundations 5",
            learn: `<p>Some files should never be committed: passwords and API tokens (<code>.env</code> files), log files, downloads, build output. A file called <code>.gitignore</code> lists patterns Git should pretend it can't see:</p>
${ex("# .gitignore\n.env\n*.log\n*.pfx\nnode_modules/")}
<ul><li><code>*.log</code> matches every file ending in <code>.log</code>.</li><li>A name ending in <code>/</code> ignores a whole folder.</li><li>Commit the <code>.gitignore</code> itself, so everyone on the team gets it.</li></ul>
<div class="callout"><p style="margin:0"><strong>.gitignore only stops new files.</strong> If a secret was already committed, ignoring it now doesn't remove it from history. And if it was ever pushed to GitHub, treat it as stolen: rotate (replace) the password or token immediately.</p></div>`,
            setup: (s) => { ident(s); mkrepo(s, H + "/home-lab", LAB); L().put(s, H + "/home-lab/.env", "API_TOKEN=gh" + "p_FAKEexample0000000000000000000000\n"); L().put(s, H + "/home-lab/app.log", "INFO started\n"); L().put(s, H + "/home-lab/notes.txt", "Lab notes\n"); },
            steps: [
              { text: "Check the status. Spot the files that should never be committed.", check: (s, l) => ran(l, /^git\s+status/) && out(l, /\.env/), answer: "git status", hint: "git status" },
              { text: "Create <code>.gitignore</code> that ignores <code>.env</code> and every <code>.log</code> file.", file: { path: ".gitignore", content: "# secrets and noise\n.env\n*.log\n" }, check: (s) => has(s, H + "/home-lab/.gitignore", /^\.env/m) && has(s, H + "/home-lab/.gitignore", /\*\.log/), answer: "nano .gitignore", hint: "Two lines: .env and *.log" },
              { text: "Check the status again: <code>.env</code> and <code>app.log</code> are gone from the list.", check: (s, l) => ran(l, /^git\s+status/) && !out(l, /\.env\b(?!.)/m) && !out(l, /app\.log/), answer: "git status", hint: "git status" },
              { text: "Stage everything that's left.", check: (s) => { const r = repo(s); return r.index[".gitignore"] != null && r.index[".env"] == null; }, answer: "git add .", hint: "git add ." },
              { text: "Commit.", check: (s) => repo(s).commits[tip(repo(s))].tree[".gitignore"] != null, answer: 'git commit -m "Ignore secrets and logs"', hint: 'git commit -m "..."' },
              { text: "Try to add <code>.env</code> on purpose. Git should refuse.", check: (s, l) => ran(l, /^git\s+add\s+\.env$/) && out(l, /ignored/), answer: "git add .env", hint: "git add .env", why: "Git warns you. Only -f forces it, and there's almost never a good reason to." },
            ],
          },
          {
            id: "gt-08", kind: "lesson", title: "Undo a commit: revert and reset", minutes: 10, obj: "GitHub Foundations 1 · change management",
            learn: `<p>Two ways to undo a commit, for two situations:</p>
<table><tr><td><code>git revert ID</code></td><td>Makes a <em>new</em> commit that undoes an old one. History stays intact. <strong>Use this for anything already shared</strong> (pushed).</td></tr>
<tr><td><code>git reset --soft HEAD~1</code></td><td>Takes back your last commit but keeps its changes staged, so you can recommit them. <strong>Only for commits you haven't pushed.</strong></td></tr></table>
${ex(P + "git revert HEAD\n[main 7d1e9b2] Revert \"Open port 23 for testing\"")}
<p>Why the rule? Reset rewrites history. If teammates already have the commit, their copies no longer match yours, and things get messy. Revert just adds to history, like a change ticket that rolls back an earlier change.</p>
<p>(<code>git reset --hard</code> also exists. It deletes uncommitted work too. Avoid it until you're sure.)</p>`,
            setup: (s) => { ident(s); mkrepo(s, H + "/home-lab", LAB.concat([["Add firewall script", { "firewall.sh": "#!/bin/bash\nufw allow 22/tcp\nufw allow 80/tcp\nufw enable\n" }], ["Open port 23 for testing", { "firewall.sh": "#!/bin/bash\nufw allow 22/tcp\nufw allow 80/tcp\nufw allow 23/tcp\nufw enable\n" }]])); L().put(s, H + "/home-lab/notes.txt", "Lab notes\n"); sh(s, ["git add notes.txt", 'git commit -m "Add notes"', "git reset --soft HEAD~1", "git commit -m \"Add notes\""]); },
            steps: [
              { text: "Look at the recent history.", check: (s, l) => ran(l, /^git\s+log/), answer: "git log --oneline", hint: "git log --oneline" },
              { text: "Show the commit before the latest one (the telnet change).", check: (s, l) => ran(l, /^git\s+show\s+HEAD(~1|\^)$/) && out(l, /23/), answer: "git show HEAD~1", hint: "git show HEAD~1", why: "Port 23 is telnet: unencrypted remote logins. It should never have been opened." },
              { text: "Revert that commit with a new commit.", check: (s) => !has(s, H + "/home-lab/firewall.sh", /23/) && /^Revert/.test(tipMsg(repo(s))), answer: "git revert HEAD~1", hint: "git revert HEAD~1" },
              { text: "Now make a sloppy commit: add a line to <code>notes.txt</code> and commit it with the message <code>wip</code>.", check: (s) => tipMsg(repo(s)) === "wip", answer: 'echo "check UPS battery" >> notes.txt   then   git commit -am "wip"', hint: 'echo ... >> notes.txt, then git commit -am "wip"' },
              { text: "It isn't pushed, so take the commit back but keep the change.", check: (s) => { const r = repo(s); return tipMsg(r) !== "wip" && /UPS/.test(r.index["notes.txt"] || ""); }, answer: "git reset --soft HEAD~1", hint: "git reset --soft HEAD~1" },
              { text: "Commit it again with a real message.", check: (s) => /UPS|todo|note|battery/i.test(tipMsg(repo(s))) && tipMsg(repo(s)) !== "wip", answer: 'git commit -m "Add UPS battery check to notes"', hint: 'git commit -m "Something descriptive"' },
            ],
          },
          {
            id: "gt-r2", kind: "recap", title: "Recap: changes and undo", minutes: 4, obj: "Theory check for this unit",
            questions: [
              { q: "You staged a file by mistake. Which command unstages it but keeps your edits?", a: ["git restore --staged FILE", "git restore FILE", "git reset --hard", "git rm FILE"], c: 0, why: "--staged only touches the staging area." },
              { q: "A bad commit was pushed and teammates pulled it. How do you undo it?", a: ["git revert ID", "git reset --hard HEAD~1", "Delete the .git folder", "git restore ID"], c: 0, why: "Revert adds an undo commit; it doesn't rewrite shared history." },
              { q: "An API token was pushed to GitHub yesterday. What's most important?", a: ["Rotate (replace) the token", "Add it to .gitignore", "Make a new commit deleting it", "Rename the file"], c: 0, why: "Assume anything pushed was copied. Removing it from the repo doesn't un-leak it." },
              { q: "What does *.log in .gitignore do?", a: ["Git ignores every file ending in .log", "Deletes log files", "Commits only log files", "Encrypts log files"], c: 0, why: "It's a pattern of untracked files Git should skip." },
            ],
          },
          {
            id: "gt-p2", kind: "project", title: "Project: Find and undo a bad firewall change", minutes: 14, obj: "Uses lessons 5 to 8 · change management",
            brief: `<p><strong>Incident INC-5120:</strong> a vulnerability scan found telnet (port 23) open on web01. The firewall rules live in the <code>~/firewall</code> repository.</p>
<p>Find the commit that opened it, undo it the safe way (it's already been deployed), and tidy up the repo: someone's debug log keeps showing up as untracked.</p>`,
            setup: (s) => { ident(s); mkrepo(s, H + "/firewall", [["Base rules: SSH and HTTP", { "rules.sh": "#!/bin/bash\nufw default deny incoming\nufw allow 22/tcp\nufw allow 80/tcp\n" }], ["Allow HTTPS", { "rules.sh": "#!/bin/bash\nufw default deny incoming\nufw allow 22/tcp\nufw allow 80/tcp\nufw allow 443/tcp\n" }], ["Temp: allow telnet for vendor", { "rules.sh": "#!/bin/bash\nufw default deny incoming\nufw allow 22/tcp\nufw allow 80/tcp\nufw allow 443/tcp\nufw allow 23/tcp\n" }], ["Add README", { "README.md": "# Firewall rules for web01\nApply with: sudo bash rules.sh\n" }]]); L().put(s, H + "/firewall/debug.log", "applied rules at 02:10\n"); sh(s, ["cd ~"]); },
            steps: [
              { text: "Go to the firewall repository.", check: (s) => s.cwd === H + "/firewall", answer: "cd ~/firewall", hint: "cd ~/firewall" },
              { text: "List the history.", check: (s, l) => ran(l, /^git\s+log/), answer: "git log --oneline", hint: "git log --oneline" },
              { text: "Show the commit that opened telnet. It's the one before the latest.", check: (s, l) => ran(l, /^git\s+show\s+\S+/) && out(l, /\+ufw allow 23/), answer: "git show HEAD~1", hint: "git show HEAD~1 (or its ID from the log)" },
              { text: "It's already deployed, so undo it with a new commit.", check: (s) => !has(s, H + "/firewall/rules.sh", /23/) && has(s, H + "/firewall/rules.sh", /443/), answer: "git revert HEAD~1", hint: "git revert, not reset." },
              { text: "Check the status: there's an untracked log file.", check: (s, l) => ran(l, /^git\s+status/) && out(l, /debug\.log/), answer: "git status", hint: "git status" },
              { text: "Ignore all log files.", file: { path: ".gitignore", content: "*.log\n" }, check: (s) => has(s, H + "/firewall/.gitignore", /\*\.log/), answer: "nano .gitignore", hint: "One line: *.log" },
              { text: "Stage and commit the <code>.gitignore</code>.", check: (s) => { const r = repo(s, H + "/firewall"); return r.commits[tip(r)].tree[".gitignore"] != null; }, answer: 'git add .gitignore   then   git commit -m "Ignore log files"', hint: "git add .gitignore, then commit." },
              { text: "Show the final history.", check: (s, l) => ran(l, /^git\s+log/) && out(l, /Revert/), answer: "git log --oneline", hint: "git log --oneline" },
            ],
          },
        ],
      },
      {
        title: "Unit 3: Branches and merging",
        items: [
          {
            id: "gt-09", kind: "lesson", title: "Branches", minutes: 9, obj: "GitHub Foundations 2",
            learn: `<p>A <strong>branch</strong> is a separate line of work. <code>main</code> holds the version that's in use; you make a branch to try something without touching it.</p>
${ex(P + "git switch -c add-docs   <span class=\"d\">← create a branch and move to it</span>\n" + P + "git branch               <span class=\"d\">← list branches; * marks the current one</span>\n  main\n* add-docs\n" + P + "git switch main          <span class=\"d\">← go back</span>")}
<p>When you switch branches, Git changes the files in your folder to match that branch. A file you committed only on <code>add-docs</code> disappears when you switch to <code>main</code>, and comes back when you switch again. Nothing is lost.</p>
<p>(<code>git checkout -b NAME</code> is the older way to create and switch.)</p>`,
            setup: (s) => { ident(s); mkrepo(s, H + "/home-lab", LAB); },
            steps: [
              { text: "List the branches.", check: (s, l) => ran(l, /^git\s+branch$/) && out(l, /\* main/), answer: "git branch", hint: "git branch" },
              { text: "Create a branch called <code>add-docs</code> and switch to it.", check: (s) => repo(s).head.branch === "add-docs", answer: "git switch -c add-docs", hint: "git switch -c add-docs" },
              { text: "Make a <code>docs</code> folder.", check: (s) => !!L().stat(s, H + "/home-lab/docs"), answer: "mkdir docs", hint: "mkdir docs" },
              { text: "Create <code>docs/setup.md</code> with a short setup note.", file: { path: "docs/setup.md", content: "# Setup\n1. Flash Ubuntu 24.04 onto the mini PC.\n2. Give it the static IP 10.40.12.20.\n" }, check: (s) => !!L().stat(s, H + "/home-lab/docs/setup.md"), answer: "nano docs/setup.md", hint: "nano docs/setup.md" },
              { text: "Stage the <code>docs</code> folder and commit it.", check: (s) => { const r = repo(s); return r.branches["add-docs"] && r.commits[r.branches["add-docs"]].tree["docs/setup.md"] != null; }, answer: 'git add docs   then   git commit -m "Add setup docs"', hint: "git add docs, then git commit -m ..." },
              { text: "Show every branch's history together.", check: (s, l) => ran(l, /^git\s+log\b.*--all/), answer: "git log --oneline --all", hint: "git log --oneline --all" },
              { text: "Switch back to <code>main</code>.", check: (s) => repo(s).head.branch === "main", answer: "git switch main", hint: "git switch main" },
              { text: "List the files. Where did <code>docs</code> go?", check: (s, l) => ran(l, /^ls/) && repo(s).head.branch === "main", answer: "ls", hint: "ls", why: "docs only exists on add-docs so far. Merging (next lesson) brings it into main." },
            ],
          },
          {
            id: "gt-10", kind: "lesson", title: "Merging", minutes: 8, obj: "GitHub Foundations 2",
            learn: `<p>When work on a branch is done, you <strong>merge</strong> it into <code>main</code>. Switch to the branch that should receive the changes, then merge the other one in:</p>
${ex(P + "git switch main\n" + P + "git merge add-docs\nUpdating 9c41e2a..4e7b1d3\nFast-forward\n docs/setup.md | 3 +++")}
<p><strong>Fast-forward</strong> means <code>main</code> hadn't changed since the branch started, so Git just moved <code>main</code> forward. If both had new commits, Git makes a <strong>merge commit</strong> that joins them.</p>
<p>Then delete the finished branch with <code>git branch -d NAME</code>. (Git refuses if the branch isn't merged yet, so you can't lose work by accident.)</p>`,
            setup: (s) => { ident(s); mkrepo(s, H + "/home-lab", LAB); sh(s, ["git switch -c add-docs"]); L().put(s, H + "/home-lab/docs/setup.md", "# Setup\n1. Flash Ubuntu 24.04.\n"); sh(s, ["git add docs", 'git commit -m "Add setup docs"', "git switch main"]); },
            steps: [
              { text: "List the branches.", check: (s, l) => ran(l, /^git\s+branch/) && out(l, /add-docs/), answer: "git branch", hint: "git branch" },
              { text: "Show the history of <code>add-docs</code>.", check: (s, l) => ran(l, /^git\s+log\b.*add-docs/), answer: "git log --oneline add-docs", hint: "git log --oneline add-docs" },
              { text: "You're on <code>main</code>. Merge <code>add-docs</code> into it.", check: (s) => { const r = repo(s); return r.head.branch === "main" && r.commits[tip(r)].tree["docs/setup.md"] != null; }, answer: "git merge add-docs", hint: "git merge add-docs" },
              { text: "Delete the merged branch.", check: (s) => !repo(s).branches["add-docs"], answer: "git branch -d add-docs", hint: "git branch -d add-docs" },
              { text: "Show the history on <code>main</code>.", check: (s, l) => ran(l, /^git\s+log/) && out(l, /setup docs/), answer: "git log --oneline", hint: "git log --oneline" },
            ],
          },
          {
            id: "gt-11", kind: "lesson", title: "Merge conflicts", minutes: 12, obj: "GitHub Foundations 2",
            learn: `<p>If two branches change <em>the same lines</em> differently, Git can't guess which is right. It stops and marks the <strong>conflict</strong> in the file:</p>
${ex("&lt;&lt;&lt;&lt;&lt;&lt;&lt; HEAD\nnameserver 10.0.0.10\n=======\nnameserver 10.0.0.11\n&gt;&gt;&gt;&gt;&gt;&gt;&gt; sam-dns")}
<ul><li>Between <code>&lt;&lt;&lt;&lt;&lt;&lt;&lt; HEAD</code> and <code>=======</code>: your branch's version.</li><li>Between <code>=======</code> and <code>&gt;&gt;&gt;&gt;&gt;&gt;&gt;</code>: the other branch's version.</li></ul>
<p>To fix it: edit the file so it says what it <em>should</em> say (often a mix of both), delete all three marker lines, then <code>git add</code> the file and <code>git commit</code>.</p>
<p>Conflicts aren't errors; they're Git asking a human to decide. Don't panic, read both versions, and talk to whoever made the other change if you're unsure. <code>git merge --abort</code> backs out completely.</p>`,
            setup: (s) => { ident(s); mkrepo(s, H + "/home-lab", LAB.concat([["Add DNS config", { "dns.conf": "nameserver 10.0.0.10\nsearch corp.local\n" }]])); sh(s, ["git switch -c sam-dns"]); L().put(s, H + "/home-lab/dns.conf", "nameserver 10.0.0.11\nsearch corp.local\n"); sh(s, ['git commit -am "Use the secondary DNS server"', "git switch main"]); L().put(s, H + "/home-lab/dns.conf", "nameserver 10.0.0.10\nsearch corp.local lab.local\n"); sh(s, ['git commit -am "Add lab.local search domain"']); L().put(s, H + "/home-lab/dns.conf", "nameserver 10.0.0.10 \nsearch corp.local lab.local\n"); sh(s, ['git commit -am "Tidy DNS config"']); },
            steps: [
              { text: "Merge Sam's branch <code>sam-dns</code> into <code>main</code>.", check: (s) => !!repo(s).merge, answer: "git merge sam-dns", hint: "git merge sam-dns", why: "CONFLICT: both branches changed the nameserver line." },
              { text: "Check the status.", check: (s, l) => ran(l, /^git\s+status/) && out(l, /both modified/), answer: "git status", hint: "git status" },
              { text: "Look at the conflict markers in <code>dns.conf</code>.", check: (s, l) => ran(l, /^cat\s+dns\.conf/) && out(l, /<<<<<<</), answer: "cat dns.conf", hint: "cat dns.conf" },
              { text: "Edit <code>dns.conf</code> to keep <em>both</em> DNS servers on separate lines, plus the search line. Remove every marker.", file: { path: "dns.conf", content: "nameserver 10.0.0.10\nnameserver 10.0.0.11\nsearch corp.local lab.local\n" }, check: (s) => has(s, H + "/home-lab/dns.conf", /10\.0\.0\.10/) && has(s, H + "/home-lab/dns.conf", /10\.0\.0\.11/) && !has(s, H + "/home-lab/dns.conf", /^(<<<<<<<|=======|>>>>>>>)/m), answer: "nano dns.conf", hint: "Final file: two nameserver lines and the search line, no <<<, === or >>> lines." },
              { text: "Mark it resolved by staging it.", check: (s) => repo(s).merge && repo(s).merge.resolved.includes("dns.conf"), answer: "git add dns.conf", hint: "git add dns.conf" },
              { text: "Finish the merge with a commit.", check: (s) => { const r = repo(s); return !r.merge && r.commits[tip(r)].parents.length === 2; }, answer: 'git commit -m "Merge sam-dns: use both DNS servers"', hint: 'git commit -m "..."' },
              { text: "Show the history as a graph.", check: (s, l) => ran(l, /^git\s+log\b.*--graph/), answer: "git log --oneline --graph", hint: "git log --oneline --graph" },
            ],
          },
          {
            id: "gt-r3", kind: "recap", title: "Recap: branches and merging", minutes: 4, obj: "Theory check for this unit",
            questions: [
              { q: "Which command creates a branch and switches to it?", a: ["git switch -c NAME", "git branch -d NAME", "git merge NAME", "git switch NAME"], c: 0, why: "-c creates. Without it, switch only moves to an existing branch." },
              { q: "To merge feature into main, you first…", a: ["Switch to main", "Switch to feature", "Delete feature", "Push main"], c: 0, why: "You merge INTO the branch you're on." },
              { q: "What does the ======= line in a conflict separate?", a: ["Your version from the other branch's version", "Two commits", "Staged and unstaged changes", "Two files"], c: 0, why: "Top half is HEAD (you), bottom half is the incoming branch." },
              { q: "git branch -d refuses to delete a branch. Why?", a: ["It has commits that aren't merged yet", "You're offline", "It's too old", "Branches can't be deleted"], c: 0, why: "Git protects unmerged work; -D forces it." },
            ],
          },
          {
            id: "gt-p3", kind: "project", title: "Project: Two admins, one config", minutes: 16, obj: "Uses lessons 9 to 11",
            brief: `<p>The network team keeps <code>hosts.txt</code> in the <code>~/netconfig</code> repo. Sam already pushed a branch, <code>sam-printers</code>, moving print01 to a new address.</p>
<p>Your ticket: print01 moved to <code>10.0.8.31</code> and a new printer, print02 (<code>10.0.8.32</code>), was added. Do your work on a branch, merge Sam's branch, then merge yours and sort out the conflict so the file is right.</p>`,
            setup: (s) => { ident(s); mkrepo(s, H + "/netconfig", [["Add hosts list", { "hosts.txt": "10.0.0.10   dc01\n10.0.8.21   fs01\n10.0.8.30   print01\n" }]]); sh(s, ["git switch -c sam-printers"]); L().put(s, H + "/netconfig/hosts.txt", "10.0.0.10   dc01\n10.0.8.21   fs01\n10.0.8.31   print01\n"); sh(s, ['git commit -am "Move print01 to new address"', "git switch main", "cd ~"]); },
            steps: [
              { text: "Go to <code>~/netconfig</code>.", check: (s) => s.cwd === H + "/netconfig", answer: "cd ~/netconfig", hint: "cd ~/netconfig" },
              { text: "Make your own branch, <code>fix-printers</code>.", check: (s) => repo(s, H + "/netconfig").head.branch === "fix-printers", answer: "git switch -c fix-printers", hint: "git switch -c fix-printers" },
              { text: "Edit <code>hosts.txt</code>: print01 is now <code>10.0.8.31</code>, and add <code>10.0.8.32   print02</code>.", file: { path: "hosts.txt", content: "10.0.0.10   dc01\n10.0.8.21   fs01\n10.0.8.31   print01   # moved 2026-11\n10.0.8.32   print02\n" }, check: (s) => has(s, H + "/netconfig/hosts.txt", /print02/), answer: "nano hosts.txt", hint: "Change the print01 line and add a print02 line." },
              { text: "Commit your change.", check: (s) => { const r = repo(s, H + "/netconfig"); return /print02/.test(r.commits[r.branches["fix-printers"]].tree["hosts.txt"]); }, answer: 'git commit -am "Move print01 and add print02"', hint: 'git commit -am "..."' },
              { text: "Switch to <code>main</code>.", check: (s) => repo(s, H + "/netconfig").head.branch === "main", answer: "git switch main", hint: "git switch main" },
              { text: "Merge Sam's branch first.", check: (s) => { const r = repo(s, H + "/netconfig"); return /10\.0\.8\.31/.test(r.commits[tip(r)].tree["hosts.txt"]); }, answer: "git merge sam-printers", hint: "git merge sam-printers" },
              { text: "Now merge yours. Expect a conflict.", check: (s) => !!repo(s, H + "/netconfig").merge, answer: "git merge fix-printers", hint: "git merge fix-printers" },
              { text: "Fix <code>hosts.txt</code>: print01 at <code>10.0.8.31</code> once, plus print02. No markers.", file: { path: "hosts.txt", content: "10.0.0.10   dc01\n10.0.8.21   fs01\n10.0.8.31   print01   # moved 2026-11\n10.0.8.32   print02\n" }, check: (s) => has(s, H + "/netconfig/hosts.txt", /print02/) && !has(s, H + "/netconfig/hosts.txt", /^(<<<<<<<|=======|>>>>>>>)/m) && (L().stat(s, H + "/netconfig/hosts.txt").content.match(/print01/g) || []).length === 1, answer: "nano hosts.txt", hint: "Keep one print01 line (10.0.8.31) and the print02 line." },
              { text: "Stage the fixed file and finish the merge.", check: (s) => { const r = repo(s, H + "/netconfig"); return !r.merge && r.commits[tip(r)].parents.length === 2; }, answer: 'git add hosts.txt   then   git commit -m "Merge fix-printers"', hint: "git add hosts.txt, then git commit -m ..." },
              { text: "Delete both merged branches.", check: (s) => { const r = repo(s, H + "/netconfig"); return !r.branches["fix-printers"] && !r.branches["sam-printers"]; }, answer: "git branch -d fix-printers   then   git branch -d sam-printers", hint: "git branch -d NAME, twice." },
              { text: "Show the history as a graph.", check: (s, l) => ran(l, /^git\s+log\b.*--graph/), answer: "git log --oneline --graph", hint: "git log --oneline --graph" },
            ],
          },
        ],
      },
      {
        title: "Unit 4: GitHub and teamwork",
        items: [
          {
            id: "gt-12", kind: "lesson", title: "GitHub and remotes", minutes: 10, obj: "GitHub Foundations 3",
            learn: `<p>So far your repo lives on one computer. A <strong>remote</strong> is a copy elsewhere, usually on GitHub, so the team can share it and it survives a dead laptop.</p>
<p>The GitHub CLI, <code>gh</code>, signs you in and creates repos from the terminal:</p>
${ex(P + "gh auth login\n" + P + "gh repo create home-lab --private\n" + P + "git remote add origin https://github.com/student/home-lab.git\n" + P + "git push -u origin main")}
<ul><li><code>origin</code> is the usual name for "the main remote".</li><li><code>push</code> uploads your commits. <code>-u</code> remembers where to push this branch, so next time plain <code>git push</code> works.</li><li>GitHub stopped accepting account passwords for Git in 2021. You sign in with <code>gh auth login</code>, a token, or an SSH key.</li></ul>
<p>Make repos <strong>private</strong> unless you mean to share them with the world.</p>`,
            setup: (s) => { ident(s); mkrepo(s, H + "/home-lab", LAB); },
            steps: [
              { text: "Sign in to GitHub from the terminal.", check: (s) => GT().G(s).ghAuthed, answer: "gh auth login", hint: "gh auth login" },
              { text: "Check that you're signed in.", check: (s, l) => ran(l, /^gh\s+auth\s+status/), answer: "gh auth status", hint: "gh auth status" },
              { text: "Create a <strong>private</strong> GitHub repository called <code>home-lab</code>.", check: (s) => { const r = GT().G(s).github["student/home-lab"]; return !!r && r.private; }, answer: "gh repo create home-lab --private", hint: "gh repo create home-lab --private" },
              { text: "Add it as the remote called <code>origin</code>.", check: (s) => /student\/home-lab/.test(repo(s).remotes.origin || ""), answer: "git remote add origin https://github.com/student/home-lab.git", hint: "git remote add origin https://github.com/student/home-lab.git" },
              { text: "List your remotes.", check: (s, l) => ran(l, /^git\s+remote\s+-v/), answer: "git remote -v", hint: "git remote -v" },
              { text: "Push <code>main</code> and set it to track the remote.", check: (s) => { const r = repo(s), g = GT().G(s).github["student/home-lab"]; return g && g.branches.main === tip(r) && r.upstream.main === "origin/main"; }, answer: "git push -u origin main", hint: "git push -u origin main" },
              { text: "View the repo on GitHub from the terminal.", check: (s, l) => ran(l, /^gh\s+repo\s+view/), answer: "gh repo view", hint: "gh repo view" },
            ],
          },
          {
            id: "gt-13", kind: "lesson", title: "Clone, fetch and pull", minutes: 9, obj: "GitHub Foundations 3",
            learn: `<p>To get a copy of an existing repo, <strong>clone</strong> it. You get every file and the whole history, already linked to <code>origin</code>.</p>
${ex(P + "git clone https://github.com/student/runbooks.git\n" + P + "cd runbooks")}
<p>Your copy doesn't update by itself when teammates push. Two commands:</p>
<ul><li><code>git fetch</code> downloads new commits but doesn't change your files. Then <code>git status</code> can tell you you're <em>behind</em>.</li><li><code>git pull</code> fetches <em>and</em> merges them into your branch.</li></ul>
<p>Pull before you start work each day, and before you push.</p>`,
            setup: (s) => { ident(s); GT().G(s).ghAuthed = true; GT().remoteCommit(s, "student/runbooks", "main", { "README.md": "# Help desk runbooks\n", "printer.md": "# Printer jams\n1. Restart the Print Spooler.\n" }, "Add printer runbook", "Sam Ortiz"); GT().remoteCommit(s, "student/runbooks", "main", { "vpn.md": "# VPN\nServer: vpn.corp.local\n" }, "Add VPN runbook", "Sam Ortiz"); },
            steps: [
              { text: "Clone the team's <code>runbooks</code> repository.", check: (s) => !!repo(s, H + "/runbooks"), answer: "git clone https://github.com/student/runbooks.git", hint: "git clone https://github.com/student/runbooks.git" },
              { text: "Go into it.", check: (s) => s.cwd === H + "/runbooks", answer: "cd runbooks", hint: "cd runbooks" },
              { text: "Look at its history.", check: (s, l) => ran(l, /^git\s+log/), answer: "git log --oneline", hint: "git log --oneline", after: (s) => GT().remoteCommit(s, "student/runbooks", "main", { "password-reset.md": "# Password resets\n1. Verify identity: employee ID, manager, one-time code.\n" }, "Add password reset runbook", "Sam Ortiz") },
              { text: "Sam just pushed a new runbook. Download it without changing your files.", check: (s) => { const r = repo(s, H + "/runbooks"); return r.remoteRefs["origin/main"] !== r.branches.main; }, answer: "git fetch", hint: "git fetch" },
              { text: "Check the status.", check: (s, l) => ran(l, /^git\s+status/) && out(l, /behind/), answer: "git status", hint: "git status" },
              { text: "Bring Sam's commit into your branch.", check: (s) => !!L().stat(s, H + "/runbooks/password-reset.md"), answer: "git pull", hint: "git pull" },
            ],
          },
          {
            id: "gt-14", kind: "lesson", title: "Pull requests", minutes: 11, obj: "GitHub Foundations 3 · AZ-400 branch policies",
            learn: `<p>On a team, nobody pushes straight to <code>main</code>. You push a branch and open a <strong>pull request (PR)</strong>: "please review my change and merge it". Teammates comment, automated checks run, and it's merged when approved.</p>
${ex(P + "git switch -c add-network-notes\n<span class=\"d\">… edit, commit …</span>\n" + P + "git push -u origin add-network-notes\n" + P + 'gh pr create --title "Add network notes" --body "Documents the lab VLANs."\n' + P + "gh pr merge 1 --merge --delete-branch")}
<p>After the PR merges on GitHub, your computer doesn't have it yet: switch to <code>main</code> and <code>git pull</code>.</p>
<p>This is the same review-before-production idea as a change advisory board, just for code and config.</p>`,
            setup: (s) => { ident(s); pushed(s); },
            steps: [
              { text: "Create a branch <code>add-network-notes</code>.", check: (s) => repo(s).head.branch === "add-network-notes", answer: "git switch -c add-network-notes", hint: "git switch -c add-network-notes" },
              { text: "Write <code>network.md</code> with the lab's VLANs.", file: { path: "network.md", content: "# Lab network\n- VLAN 10 STAFF 192.168.10.0/24\n- VLAN 30 GUEST 192.168.30.0/24\n" }, check: (s) => !!L().stat(s, H + "/home-lab/network.md"), answer: "nano network.md", hint: "nano network.md" },
              { text: "Stage and commit it.", check: (s) => { const r = repo(s); return r.commits[tip(r)].tree["network.md"] != null; }, answer: 'git add network.md   then   git commit -m "Add network notes"', hint: "git add, then git commit." },
              { text: "Push the branch to GitHub.", check: (s) => { const g = GT().G(s).github["student/home-lab"]; return !!g.branches["add-network-notes"]; }, answer: "git push -u origin add-network-notes", hint: "git push -u origin add-network-notes" },
              { text: "Open a pull request with a title and a description.", check: (s) => GT().G(s).github["student/home-lab"].prs.length >= 1, answer: 'gh pr create --title "Add network notes" --body "Documents the lab VLANs and IP plan."', hint: 'gh pr create --title "..." --body "..."' },
              { text: "List open pull requests.", check: (s, l) => ran(l, /^gh\s+pr\s+list/), answer: "gh pr list", hint: "gh pr list" },
              { text: "It's approved. Merge it and delete the remote branch.", check: (s) => GT().G(s).github["student/home-lab"].prs.some((p) => p.state === "MERGED"), answer: "gh pr merge 1 --merge --delete-branch", hint: "gh pr merge 1 --merge --delete-branch" },
              { text: "Update your local <code>main</code>.", check: (s) => { const r = repo(s); return r.head.branch === "main" && r.commits[tip(r)].tree["network.md"] != null; }, answer: "git switch main   then   git pull", hint: "git switch main, then git pull." },
            ],
          },
          {
            id: "gt-15", kind: "lesson", title: "Push protection and leaked secrets", minutes: 10, obj: "Security+ 2.x secrets · GitHub Advanced Security",
            learn: `<p>Bots scan public GitHub for passwords and keys within minutes of a push. GitHub's <strong>push protection</strong> checks your commits for known secret formats (GitHub tokens, Azure storage keys, AWS keys…) and rejects the push.</p>
${ex(P + "git push\nremote: - GITHUB PUSH PROTECTION\nremote:     - Push cannot contain secrets\n ! [remote rejected] main -> main (push declined due to repository rule violations)")}
<p>If the commit hasn't been pushed, take it back and remove the file from it:</p>
<ol><li><code>git reset --soft HEAD~1</code>: undo the commit, keep the changes staged.</li><li><code>git restore --staged FILE</code>: unstage the secret file.</li><li>Add it to <code>.gitignore</code>, commit the rest, push.</li></ol>
<div class="callout"><p style="margin:0">Push protection is a safety net, not a plan. Keep secrets in a vault (Azure Key Vault), environment variables or GitHub Actions secrets, and rotate any secret that was ever pushed.</p></div>`,
            setup: (s) => { ident(s); pushed(s); L().put(s, H + "/home-lab/deploy.env", "GITHUB_TOKEN=gh" + "p_FAKEexampleTOKEN0000000000000000000\n"); L().put(s, H + "/home-lab/deploy.sh", "#!/bin/bash\nsource deploy.env\necho deploying\n"); sh(s, ["git add .", 'git commit -m "Add deploy script and config"']); },
            steps: [
              { text: "Push your latest commit.", check: (s, l) => ran(l, /^git\s+push/) && out(l, /secrets/), answer: "git push", hint: "git push", why: "Rejected: deploy.env contains a GitHub token." },
              { text: "Show what the commit contains.", check: (s, l) => ran(l, /^git\s+show/) && out(l, /deploy\.env/), answer: "git show HEAD", hint: "git show HEAD" },
              { text: "Take the commit back, keeping the changes staged.", check: (s) => { const r = repo(s); return tip(r) === r.remoteRefs["origin/main"] && r.index["deploy.env"] != null; }, answer: "git reset --soft HEAD~1", hint: "git reset --soft HEAD~1" },
              { text: "Unstage <code>deploy.env</code>.", check: (s) => repo(s).index["deploy.env"] == null, answer: "git restore --staged deploy.env", hint: "git restore --staged deploy.env" },
              { text: "Make a <code>.gitignore</code> that ignores <code>.env</code> files.", file: { path: ".gitignore", content: "# never commit secrets\n*.env\n.env\n" }, check: (s) => has(s, H + "/home-lab/.gitignore", /\.env/), answer: "nano .gitignore", hint: "Add *.env" },
              { text: "Stage the <code>.gitignore</code> and commit it with <code>deploy.sh</code>.", check: (s) => { const r = repo(s), t = r.commits[tip(r)].tree; return t[".gitignore"] != null && t["deploy.sh"] != null && t["deploy.env"] == null; }, answer: 'git add .gitignore   then   git commit -m "Add deploy script; keep secrets out of git"', hint: "git add .gitignore, then commit." },
              { text: "Push again.", check: (s) => { const r = repo(s); return GT().G(s).github["student/home-lab"].branches.main === tip(r); }, answer: "git push", hint: "git push" },
            ],
          },
          {
            id: "gt-r4", kind: "recap", title: "Recap: GitHub and teamwork", minutes: 4, obj: "Theory check for this unit",
            questions: [
              { q: "What's the difference between git fetch and git pull?", a: ["fetch downloads only; pull downloads and merges", "They're the same", "pull uploads; fetch downloads", "fetch deletes local changes"], c: 0, why: "fetch updates origin/main; pull also merges it into your branch." },
              { q: "Your push is rejected with 'fetch first'. What happened?", a: ["Someone pushed new commits you don't have", "Your password expired", "The repo is private", "You have a merge conflict"], c: 0, why: "Pull, fix any conflicts, then push." },
              { q: "Why open a pull request instead of pushing to main?", a: ["So changes are reviewed and checked before they reach main", "Pushing to main is impossible", "PRs are faster", "To delete the branch"], c: 0, why: "Review before production, like change management." },
              { q: "Push protection blocked a token. After cleaning the commit, what else?", a: ["Rotate the token anyway", "Nothing; it never left your PC", "Make the repo public", "Turn push protection off"], c: 0, why: "It's on disk and in your shell history. Treat secrets that left a vault as exposed." },
            ],
          },
          {
            id: "gt-p4", kind: "project", title: "Project: Your push was rejected", minutes: 14, obj: "Uses lessons 12 to 15",
            brief: `<p>You're updating the VPN runbook in the team's <code>~/runbooks</code> repo. While you worked, Sam pushed a change to the same line. Commit your change, deal with the rejected push, resolve the conflict, and get your work onto GitHub.</p>`,
            setup: (s) => { ident(s); GT().G(s).ghAuthed = true; GT().remoteCommit(s, "student/runbooks", "main", { "README.md": "# Help desk runbooks\n", "vpn.md": "# VPN\nServer: vpn.corp.local\nClient: GlobalProtect\n" }, "Add VPN runbook", "Sam Ortiz"); sh(s, ["git clone https://github.com/student/runbooks.git"]); GT().remoteCommit(s, "student/runbooks", "main", { "vpn.md": "# VPN\nServer: vpn2.corp.local (old one retired)\nClient: GlobalProtect\n" }, "Point VPN runbook at vpn2", "Sam Ortiz"); },
            steps: [
              { text: "Go to <code>~/runbooks</code>.", check: (s) => s.cwd === H + "/runbooks", answer: "cd ~/runbooks", hint: "cd ~/runbooks" },
              { text: "Edit <code>vpn.md</code>: the server is now <code>vpn.corp.local:4443</code>.", file: { path: "vpn.md", content: "# VPN\nServer: vpn.corp.local:4443\nClient: GlobalProtect\n" }, check: (s) => has(s, H + "/runbooks/vpn.md", /4443/), answer: "nano vpn.md", hint: "Change the Server line." },
              { text: "Commit it.", check: (s) => /4443/.test(repo(s, H + "/runbooks").commits[tip(repo(s, H + "/runbooks"))].tree["vpn.md"] || ""), answer: 'git commit -am "Update VPN port"', hint: 'git commit -am "..."' },
              { text: "Push.", check: (s, l) => ran(l, /^git\s+push/) && out(l, /rejected/), answer: "git push", hint: "git push", why: "Rejected: Sam's commit is on GitHub and you don't have it." },
              { text: "Pull Sam's change. Expect a conflict.", check: (s) => !!repo(s, H + "/runbooks").merge, answer: "git pull", hint: "git pull" },
              { text: "Resolve <code>vpn.md</code>: Sam's new server name with your port, <code>vpn2.corp.local:4443</code>.", file: { path: "vpn.md", content: "# VPN\nServer: vpn2.corp.local:4443\nClient: GlobalProtect\n" }, check: (s) => has(s, H + "/runbooks/vpn.md", /vpn2\.corp\.local:4443/) && !has(s, H + "/runbooks/vpn.md", /^(<<<<<<<|=======|>>>>>>>)/m), answer: "nano vpn.md", hint: "One Server line: vpn2.corp.local:4443. No markers." },
              { text: "Stage it and commit the merge.", check: (s) => !repo(s, H + "/runbooks").merge, answer: 'git add vpn.md   then   git commit -m "Merge Sam\'s VPN update"', hint: "git add vpn.md, then git commit -m ..." },
              { text: "Push.", check: (s) => { const r = repo(s, H + "/runbooks"); return GT().G(s).github["student/runbooks"].branches.main === tip(r); }, answer: "git push", hint: "git push" },
              { text: "Show the history as a graph.", check: (s, l) => ran(l, /^git\s+log\b.*--graph/), answer: "git log --oneline --graph", hint: "git log --oneline --graph" },
            ],
          },
        ],
      },
      {
        title: "Capstone",
        items: [
          {
            id: "gt-c1", kind: "project", capstone: true, title: "Capstone: Publish your home lab the right way", minutes: 30, obj: "Whole course · GitHub Foundations · AZ-400 basics",
            brief: `<p>This is the workflow you'll use for your real home lab repo.</p>
<p>On a brand-new machine, <code>~/home-lab</code> has your notes and scripts, plus a <code>.env</code> with a password and a log file. Set up Git, keep the secret and the log out, publish to a <strong>private</strong> GitHub repo, then add a VLAN plan through a branch and pull request.</p>
<p><strong>Plan of attack:</strong> identity → repo → ignore → first commit → sign in → create and push → branch → PR → merge → pull. Turn on step-by-step hints if you get stuck; the AI coach can explain any error.</p>`,
            setup: (s) => { L().put(s, H + "/home-lab/README.md", "# Home lab\nScripts and notes from my IT lab.\n"); L().put(s, H + "/home-lab/scripts/backup.sh", "#!/bin/bash\ntar -czf /var/backups/lab-$(date +%F).tar.gz /srv\n", "rwxr-xr-x"); L().put(s, H + "/home-lab/scripts/morning.sh", "#!/bin/bash\nuptime\ndf -h\n", "rwxr-xr-x"); L().put(s, H + "/home-lab/.env", "LAB_ADMIN_PASSWORD=Hunter2-not-real\n"); L().put(s, H + "/home-lab/lab.log", "INFO lab started\n"); },
            steps: [
              { text: "Set your Git name and a private email.", check: (s) => !!GT().G(s).global["user.name"] && /@/.test(GT().G(s).global["user.email"] || ""), answer: 'git config --global user.name "Student"   then   git config --global user.email student@users.noreply.github.com', hint: "Two git config --global commands." },
              { text: "Go into <code>~/home-lab</code> and make it a repository.", check: (s) => !!repo(s), answer: "cd ~/home-lab   then   git init", hint: "cd, then git init." },
              { text: "Write a <code>.gitignore</code> that keeps <code>.env</code> and log files out.", file: { path: ".gitignore", content: ".env\n*.env\n*.log\n" }, check: (s) => has(s, H + "/home-lab/.gitignore", /\.env/) && has(s, H + "/home-lab/.gitignore", /\*\.log/), answer: "nano .gitignore", hint: ".env and *.log" },
              { text: "Check the status: no <code>.env</code>, no <code>lab.log</code>.", check: (s, l) => ran(l, /^git\s+status/) && !out(l, /lab\.log/), answer: "git status", hint: "git status" },
              { text: "Stage everything and make the first commit.", check: (s) => { const r = repo(s); const t = tip(r) && r.commits[tip(r)].tree; return t && t["README.md"] != null && t[".env"] == null && t["lab.log"] == null; }, answer: 'git add .   then   git commit -m "Initial commit: home lab scripts and notes"', hint: "git add ., then commit." },
              { text: "Sign in to GitHub.", check: (s) => GT().G(s).ghAuthed, answer: "gh auth login", hint: "gh auth login" },
              { text: "Create a private repo from this folder and push in one command.", check: (s) => { const g = GT().G(s).github["student/home-lab"]; return g && g.private && g.branches.main === tip(repo(s)); }, answer: "gh repo create home-lab --private --source=. --push", hint: "gh repo create home-lab --private --source=. --push" },
              { text: "Start a branch <code>add-vlan-plan</code>.", check: (s) => repo(s).head.branch === "add-vlan-plan", answer: "git switch -c add-vlan-plan", hint: "git switch -c add-vlan-plan" },
              { text: "Make a <code>docs</code> folder.", check: (s) => !!L().stat(s, H + "/home-lab/docs"), answer: "mkdir docs", hint: "mkdir docs" },
              { text: "Write <code>docs/vlan-plan.md</code>.", file: { path: "docs/vlan-plan.md", content: "# VLAN plan\n| VLAN | Name | Subnet |\n| 10 | STAFF | 192.168.10.0/24 |\n| 20 | SERVERS | 192.168.20.0/24 |\n| 30 | GUEST | 192.168.30.0/24 |\n" }, check: (s) => !!L().stat(s, H + "/home-lab/docs/vlan-plan.md"), answer: "nano docs/vlan-plan.md", hint: "nano docs/vlan-plan.md" },
              { text: "Stage and commit it.", check: (s) => { const r = repo(s); return r.commits[tip(r)].tree["docs/vlan-plan.md"] != null; }, answer: 'git add docs   then   git commit -m "Add VLAN plan"', hint: "git add docs, then commit." },
              { text: "Push the branch.", check: (s) => !!GT().G(s).github["student/home-lab"].branches["add-vlan-plan"], answer: "git push -u origin add-vlan-plan", hint: "git push -u origin add-vlan-plan" },
              { text: "Open a pull request.", check: (s) => GT().G(s).github["student/home-lab"].prs.length >= 1, answer: 'gh pr create --title "Add VLAN plan" --body "Plan for STAFF, SERVERS and GUEST VLANs."', hint: 'gh pr create --title "..." --body "..."' },
              { text: "Squash-merge it and delete the branch.", check: (s) => GT().G(s).github["student/home-lab"].prs.some((p) => p.state === "MERGED"), answer: "gh pr merge 1 --squash --delete-branch", hint: "gh pr merge 1 --squash --delete-branch" },
              { text: "Bring <code>main</code> up to date locally.", check: (s) => { const r = repo(s); return r.head.branch === "main" && r.commits[tip(r)].tree["docs/vlan-plan.md"] != null; }, answer: "git switch main   then   git pull", hint: "git switch main, then git pull." },
              { text: "Show the history.", check: (s, l) => ran(l, /^git\s+log/) && out(l, /VLAN/), answer: "git log --oneline", hint: "git log --oneline" },
            ],
          },
        ],
      },
    ],
  };
})(window.HTC);
