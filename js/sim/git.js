// Git and a small GitHub, added to the shell simulator as the `git` and `gh` commands.
// The working tree is the simulator's real files; each repository keeps its commits,
// branches, staging area (index), remotes and any merge in progress. "GitHub" is a set of
// remote repositories in the same session, with pull requests and push protection for secrets.
(function (HTC) {
  "use strict";
  const L = () => HTC.sim.linux;
  const RED = "\x1b[31m", GRN = "\x1b[32m", YEL = "\x1b[33m", CYN = "\x1b[36m", B = "\x1b[1m", OFF = "\x1b[0m";
  const SECRET = /(ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|AccountKey=[A-Za-z0-9+/=]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|sk-[A-Za-z0-9_-]{20,}|(?:password|client_secret|api_key)\s*=\s*\S{6,})/i;

  const G = (s) => (s.git = s.git || { repos: {}, github: {}, global: {}, ghAuthed: false, ghUser: "student", n: 0 });
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, "0"); }
  const fullId = (id) => (id + hash(id + "a") + hash(id + "b") + hash(id + "c") + hash(id + "d")).slice(0, 40);
  const when = (n) => { const d = new Date(Date.UTC(2026, 10, 29, 15, 0) + n * 7 * 60000); return d.toUTCString().replace(/^(\w+), (\d+) (\w+) (\d+) ([\d:]+) GMT$/, "$1 $3 $2 $5 $4 -0600"); };

  // ---------- finding the repository ----------
  function findRoot(s, from) {
    let p = from || s.cwd;
    for (;;) {
      const g = L().stat(s, (p === "/" ? "" : p) + "/.git");
      if (g && g.type === "dir" && G(s).repos[p]) return p;
      if (p === "/" || !p) return null;
      p = p.slice(0, p.lastIndexOf("/")) || "/";
    }
  }
  const repoAt = (s, root) => G(s).repos[root];
  const rel = (root, abs) => (abs === root ? "" : abs.slice(root.length + (root === "/" ? 0 : 1)));
  const absOf = (root, r) => (root === "/" ? "" : root) + "/" + r;

  function workTree(s, root) {
    const out = {};
    L().walk(s, root, (p, n) => { const r = rel(root, p); if (n.type === "file" && r && !r.startsWith(".git/") && r !== ".git") out[r] = n.content; });
    return out;
  }
  function ignoreRules(s, root) {
    const f = L().stat(s, absOf(root, ".gitignore"));
    return f ? f.content.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#")) : [];
  }
  function ignored(rules, path) {
    const base = path.split("/").pop();
    return rules.some((r) => {
      const neg = r.startsWith("!"); if (neg) return false;
      const dirRule = r.endsWith("/"); const pat = r.replace(/\/$/, "").replace(/^\//, "");
      const rx = new RegExp("^" + pat.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*/g, "§").replace(/\*/g, "[^/]*").replace(/§/g, ".*").replace(/\?/g, ".") + "$");
      if (dirRule) return path.split("/").slice(0, -1).some((seg, i, a) => rx.test(seg) || rx.test(a.slice(0, i + 1).join("/")));
      return rx.test(base) || rx.test(path) || path.split("/").slice(0, -1).some((seg) => rx.test(seg));
    });
  }

  // ---------- commits and refs ----------
  const tip = (repo) => (repo.head.branch ? repo.branches[repo.head.branch] : repo.head.detached) || null;
  const treeOf = (repo, id) => (id && repo.commits[id] ? repo.commits[id].tree : {});
  function ancestors(commits, id) {
    const seen = new Set(), stack = id ? [id] : [];
    while (stack.length) { const c = stack.pop(); if (!c || seen.has(c) || !commits[c]) continue; seen.add(c); stack.push(...commits[c].parents); }
    return seen;
  }
  function mergeBase(commits, a, b) {
    const anc = ancestors(commits, b);
    const q = [a], seen = new Set();
    while (q.length) { const c = q.shift(); if (!c || seen.has(c)) continue; seen.add(c); if (anc.has(c)) return c; if (commits[c]) q.push(...commits[c].parents); }
    return null;
  }
  function resolve(repo, ref) {
    if (!ref || ref === "HEAD" || ref === "@") return tip(repo);
    let m = ref.match(/^(.*?)(~(\d*)|\^+)$/);
    if (m) {
      let id = resolve(repo, m[1] || "HEAD");
      const n = m[2].startsWith("~") ? Number(m[3] || 1) : m[2].length;
      for (let i = 0; i < n && id; i++) id = repo.commits[id].parents[0] || null;
      return id;
    }
    if (repo.branches[ref]) return repo.branches[ref];
    if (repo.remoteRefs[ref]) return repo.remoteRefs[ref];
    const hits = Object.keys(repo.commits).filter((c) => c.startsWith(ref) || fullId(c).startsWith(ref));
    return hits.length === 1 ? hits[0] : null;
  }
  function identity(s, repo) {
    const g = G(s).global;
    const name = repo.config["user.name"] || g["user.name"], email = repo.config["user.email"] || g["user.email"];
    return name && email ? { name, email } : null;
  }
  function makeCommit(s, repo, tree, msg, parents, who) {
    const n = ++G(s).n;
    const id = hash(n + msg + JSON.stringify(tree) + parents.join()).slice(0, 7);
    repo.commits[id] = { id, msg, parents, tree: Object.assign({}, tree), author: who.name, email: who.email, n };
    return id;
  }

  // ---------- diffs ----------
  function lineDiff(a, b) {
    const x = a === "" ? [] : a.replace(/\n$/, "").split("\n"), y = b === "" ? [] : b.replace(/\n$/, "").split("\n");
    const n = x.length, m = y.length, dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = x[i] === y[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const out = []; let i = 0, j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && x[i] === y[j]) { out.push(" " + x[i]); i++; j++; }
      else if (j < m && (i >= n || dp[i][j + 1] >= dp[i + 1][j])) { out.push("+" + y[j]); j++; }
      else { out.push("-" + x[i]); i++; }
    }
    return out;
  }
  function diffText(from, to, paths) {
    const all = Array.from(new Set(Object.keys(from).concat(Object.keys(to)))).sort().filter((p) => !paths || paths.some((q) => p === q || p.startsWith(q.replace(/\/$/, "") + "/")));
    const out = [];
    for (const p of all) {
      const a = from[p], b = to[p];
      if (a === b) continue;
      out.push(B + "diff --git a/" + p + " b/" + p + OFF);
      if (a == null) out.push(B + "new file mode 100644" + OFF);
      if (b == null) out.push(B + "deleted file mode 100644" + OFF);
      out.push(B + "--- " + (a == null ? "/dev/null" : "a/" + p) + OFF, B + "+++ " + (b == null ? "/dev/null" : "b/" + p) + OFF);
      const d = lineDiff(a || "", b || "");
      out.push(CYN + "@@ -1," + d.filter((l) => l[0] !== "+").length + " +1," + d.filter((l) => l[0] !== "-").length + " @@" + OFF);
      d.forEach((l) => out.push(l[0] === "+" ? GRN + l + OFF : l[0] === "-" ? RED + l + OFF : l));
    }
    return out.join("\n");
  }
  function stat(from, to) {
    let files = 0, ins = 0, del = 0; const created = [];
    for (const p of new Set(Object.keys(from).concat(Object.keys(to)))) {
      if (from[p] === to[p]) continue;
      files++; if (from[p] == null) created.push(p);
      lineDiff(from[p] || "", to[p] || "").forEach((l) => { if (l[0] === "+") ins++; if (l[0] === "-") del++; });
    }
    return " " + files + " file" + (files === 1 ? "" : "s") + " changed" + (ins ? ", " + ins + " insertion" + (ins === 1 ? "" : "s") + "(+)" : "") + (del ? ", " + del + " deletion" + (del === 1 ? "" : "s") + "(-)" : "") + created.map((p) => "\n create mode 100644 " + p).join("");
  }

  // ---------- working tree updates ----------
  function writeTree(s, root, oldTree, newTree) {
    for (const p of Object.keys(oldTree)) if (!(p in newTree)) { const { parent, name } = L().parentOf(s, absOf(root, p)); if (parent) delete parent.children[name]; }
    for (const [p, c] of Object.entries(newTree)) {
      const parts = p.split("/");
      let cur = absOf(root, "").replace(/\/$/, "") || "/";
      for (const d of parts.slice(0, -1)) { cur = (cur === "/" ? "" : cur) + "/" + d; if (!L().stat(s, cur)) { const pp = L().parentOf(s, cur); pp.parent.children[pp.name] = L().dir({}, "rwxr-xr-x", s.user, s.profile === "mac" ? "staff" : s.user); } }
      const ex = L().stat(s, absOf(root, p));
      if (ex) ex.content = c; else L().writeFile(s, absOf(root, p), c);
    }
  }
  function changes(s, root, repo) {
    const head = treeOf(repo, tip(repo)), idx = repo.index, work = workTree(s, root), rules = ignoreRules(s, root);
    const staged = [], unstaged = [], untracked = [];
    for (const p of new Set(Object.keys(head).concat(Object.keys(idx)))) if (head[p] !== idx[p]) staged.push([p, head[p] == null ? "new file" : idx[p] == null ? "deleted" : "modified"]);
    for (const p of Object.keys(idx)) if (work[p] !== idx[p]) unstaged.push([p, work[p] == null ? "deleted" : "modified"]);
    for (const p of Object.keys(work)) if (!(p in idx) && !ignored(rules, p)) untracked.push(p);
    return { head, idx, work, rules, staged: staged.sort(), unstaged: unstaged.sort(), untracked: untracked.sort() };
  }
  const short = (p, root) => p;

  // ---------- GitHub ----------
  function ghKey(url) {
    const m = String(url || "").match(/github\.com[:/]([\w.-]+)\/([\w.-]+?)(\.git)?\/?$/);
    return m ? m[1] + "/" + m[2] : null;
  }
  function ghRepo(s, key, create) {
    const gh = G(s).github;
    if (!gh[key] && create) gh[key] = { commits: {}, branches: {}, prs: [], defaultBranch: "main", private: true };
    return gh[key];
  }
  /** Add a commit to a GitHub repo as if a teammate pushed it (for lesson setups). */
  function remoteCommit(s, key, branch, files, msg, author) {
    const r = ghRepo(s, key, true);
    const parent = r.branches[branch] || null;
    const tree = Object.assign({}, parent ? r.commits[parent].tree : {});
    Object.entries(files).forEach(([p, c]) => { if (c == null) delete tree[p]; else tree[p] = c; });
    const fake = { commits: r.commits };
    const id = makeCommit(s, fake, tree, msg, parent ? [parent] : [], { name: author || "Sam Ortiz", email: (author || "sam").toLowerCase().split(" ")[0] + "@example.com" });
    r.branches[branch] = id;
    return id;
  }

  // ---------- the git command ----------
  function git(s, args, x) {
    const err = (m, st) => ({ err: m, status: st || 1 });
    const [sub, ...rest] = args;
    const has = (f) => rest.includes(f);
    const ops = rest.filter((a) => !a.startsWith("-"));
    const after = (f) => { const i = rest.indexOf(f); return i >= 0 ? rest[i + 1] : null; };
    if (!sub || sub === "help" || sub === "--help") return "usage: git <command>\n\nstart a working area:  init, clone\nwork on changes:       add, restore, rm, mv\nexamine:               status, diff, log, show\ngrow and merge:        branch, switch, merge, reset, revert\ncollaborate:           remote, fetch, pull, push\nsettings:              config";
    if (sub === "--version" || sub === "version") return "git version 2.47.1";
    if (sub === "config") {
      const g = G(s).global;
      if (has("--list") || has("-l")) { const root = findRoot(s); const r = root && repoAt(s, root); return Object.entries(g).map(([k, v]) => k + "=" + v).concat(r ? Object.entries(r.config).map(([k, v]) => k + "=" + v) : []).join("\n"); }
      const keys = rest.filter((a) => !a.startsWith("--"));
      const scope = has("--global") ? g : (repoAt(s, findRoot(s)) || {}).config;
      if (!scope) return err("fatal: not in a git directory");
      if (keys.length === 1) return scope[keys[0]] != null ? scope[keys[0]] : g[keys[0]] != null ? g[keys[0]] : err("", 1);
      if (keys.length >= 2) { scope[keys[0]] = keys.slice(1).join(" "); return ""; }
      return err("usage: git config [--global] NAME [VALUE]");
    }
    if (sub === "init") {
      const target = L().norm(s, ops[0] || ".");
      if (ops[0] && !L().stat(s, target)) L().runLine(s, "mkdir -p " + ops[0], null, { quiet: true });
      const root = target;
      if (G(s).repos[root] && L().stat(s, absOf(root, ".git"))) return "Reinitialized existing Git repository in " + absOf(root, ".git/");
      const gd = L().stat(s, root);
      if (!gd) return err("fatal: cannot mkdir " + ops[0]);
      const u = s.user, gr = s.profile === "mac" ? "staff" : s.user, D = (c) => L().dir(c, "rwxr-xr-x", u, gr), F = (c) => L().file(c, "rw-r--r--", u, gr);
      gd.children[".git"] = D({ HEAD: F("ref: refs/heads/main\n"), config: F("[core]\n\trepositoryformatversion = 0\n"), objects: D({}), refs: D({ heads: D({}) }) });
      G(s).repos[root] = { root, head: { branch: "main" }, branches: {}, commits: {}, index: {}, config: {}, remotes: {}, remoteRefs: {}, upstream: {}, merge: null };
      return "Initialized empty Git repository in " + absOf(root, ".git/");
    }
    if (sub === "clone") {
      const url = ops[0], key = ghKey(url);
      const r = key && ghRepo(s, key);
      if (!r) return err("Cloning into '" + (ops[1] || (url || "").split("/").pop().replace(/\.git$/, "")) + "'...\nremote: Repository not found.\nfatal: repository '" + url + "' not found", 128);
      if (r.private && !G(s).ghAuthed && key.split("/")[0] !== "public") return err("Cloning into '" + key.split("/")[1] + "'...\nremote: Repository not found (it's private: sign in first with gh auth login).\nfatal: Authentication failed for '" + url + "'", 128);
      const name = ops[1] || key.split("/")[1];
      const root = L().norm(s, name);
      if (L().stat(s, root)) return err("fatal: destination path '" + name + "' already exists and is not an empty directory.", 128);
      const mk = L().runLine(s, "mkdir " + name, null, { quiet: true });
      if (mk && mk.err) return err("fatal: could not create work tree dir '" + name + "': Permission denied", 128);
      const prevCwd = s.cwd; s.cwd = root; git(s, ["init"], x); s.cwd = prevCwd;
      const repo = repoAt(s, root);
      Object.assign(repo.commits, JSON.parse(JSON.stringify(r.commits)));
      Object.entries(r.branches).forEach(([b, id]) => (repo.remoteRefs["origin/" + b] = id));
      repo.remotes.origin = url;
      const def = r.defaultBranch;
      if (r.branches[def]) { repo.branches[def] = r.branches[def]; repo.head = { branch: def }; repo.upstream[def] = "origin/" + def; repo.index = Object.assign({}, treeOf(repo, r.branches[def])); writeTree(s, root, {}, repo.index); }
      return "Cloning into '" + name + "'...\nremote: Enumerating objects: " + (Object.keys(r.commits).length * 3 + 2) + ", done.\nReceiving objects: 100%, done." + (r.branches[def] ? "" : "\nwarning: You appear to have cloned an empty repository.");
    }

    const root = findRoot(s);
    if (!root) return err("fatal: not a git repository (or any of the parent directories): .git", 128);
    const repo = repoAt(s, root);
    const here = (p) => { const a = L().norm(s, p); return a === root ? "." : rel(root, a); };
    const branchLine = () => (repo.head.branch ? "On branch " + repo.head.branch : RED + "HEAD detached at " + repo.head.detached + OFF);
    const aheadBehind = () => {
      const b = repo.head.branch, up = b && repo.upstream[b];
      if (!up || !repo.remoteRefs[up]) return "";
      const mine = ancestors(repo.commits, tip(repo)), theirs = ancestors(repo.commits, repo.remoteRefs[up]);
      const ahead = [...mine].filter((c) => !theirs.has(c)).length, behind = [...theirs].filter((c) => !mine.has(c)).length;
      if (!ahead && !behind) return "\nYour branch is up to date with '" + up + "'.";
      if (ahead && !behind) return "\nYour branch is ahead of '" + up + "' by " + ahead + " commit" + (ahead === 1 ? "" : "s") + ".\n  (use \"git push\" to publish your local commits)";
      if (behind && !ahead) return "\nYour branch is behind '" + up + "' by " + behind + " commit" + (behind === 1 ? "" : "s") + ", and can be fast-forwarded.\n  (use \"git pull\" to update your local branch)";
      return "\nYour branch and '" + up + "' have diverged.\n  (use \"git pull\" to merge the remote branch into yours)";
    };

    switch (sub) {
      case "status": {
        const c = changes(s, root, repo);
        if (has("-s") || has("--short")) {
          const lines = [];
          const all = new Set(c.staged.map((x) => x[0]).concat(c.unstaged.map((x) => x[0])));
          for (const p of [...all].sort()) {
            const st = c.staged.find((x) => x[0] === p), un = c.unstaged.find((x) => x[0] === p);
            const conflict = repo.merge && repo.merge.conflicts.includes(p) && !repo.merge.resolved.includes(p);
            lines.push(conflict ? RED + "UU" + OFF + " " + p : (st ? GRN + (st[1] === "new file" ? "A" : st[1] === "deleted" ? "D" : "M") + OFF : " ") + (un ? RED + (un[1] === "deleted" ? "D" : "M") + OFF : " ") + " " + p);
          }
          c.untracked.forEach((p) => lines.push(RED + "??" + OFF + " " + p));
          return lines.join("\n");
        }
        const out = [branchLine() + aheadBehind()];
        if (!tip(repo)) out.push("\nNo commits yet");
        if (repo.merge) {
          const open = repo.merge.conflicts.filter((p) => !repo.merge.resolved.includes(p));
          out.push(open.length ? "\nYou have unmerged paths.\n  (fix conflicts and run \"git commit\")\n  (use \"git merge --abort\" to abort the merge)\n\nUnmerged paths:\n  (use \"git add <file>...\" to mark resolution)\n" + open.map((p) => "\t" + RED + "both modified:   " + p + OFF).join("\n") : "\nAll conflicts fixed but you are still merging.\n  (use \"git commit\" to conclude merge)");
        }
        const staged = c.staged.filter((x) => !(repo.merge && repo.merge.conflicts.includes(x[0]) && !repo.merge.resolved.includes(x[0])));
        if (staged.length) out.push("\nChanges to be committed:\n  (use \"git restore --staged <file>...\" to unstage)\n" + staged.map(([p, k]) => "\t" + GRN + (k + ":").padEnd(12) + p + OFF).join("\n"));
        const unstaged = c.unstaged.filter((x) => !(repo.merge && repo.merge.conflicts.includes(x[0]) && !repo.merge.resolved.includes(x[0])));
        if (unstaged.length) out.push("\nChanges not staged for commit:\n  (use \"git add <file>...\" to update what will be committed)\n  (use \"git restore <file>...\" to discard changes in working directory)\n" + unstaged.map(([p, k]) => "\t" + RED + (k + ":").padEnd(12) + p + OFF).join("\n"));
        if (c.untracked.length) out.push("\nUntracked files:\n  (use \"git add <file>...\" to include in what will be committed)\n" + c.untracked.map((p) => "\t" + RED + p + OFF).join("\n"));
        if (!staged.length && !unstaged.length && !c.untracked.length && !repo.merge) out.push(tip(repo) ? "\nnothing to commit, working tree clean" : "\nnothing to commit (create/copy files and use \"git add\" to track)");
        else if (!staged.length && !repo.merge) out.push("\nno changes added to commit (use \"git add\" and/or \"git commit -a\")");
        return out.join("\n");
      }
      case "add": {
        if (!ops.length && !has("-A") && !has("--all")) return err("Nothing specified, nothing added.\nhint: Maybe you wanted to say 'git add .'?");
        const c = changes(s, root, repo);
        const targets = has("-A") || has("--all") || ops.includes(".") && here(".") === "." ? [""] : ops.map((o) => (o === "." ? here(".") : here(o)));
        const force = has("-f") || has("--force");
        const blocked = [];
        let matched = 0;
        for (const t of targets) {
          const inT = (p) => t === "" || t === "." || p === t || p.startsWith(t + "/");
          const explicit = t !== "" && c.work[t] != null;
          if (explicit && ignored(c.rules, t) && !force && !(t in repo.index)) { blocked.push(t); continue; }
          for (const [p, content] of Object.entries(c.work)) if (inT(p) && (force && explicit ? true : !ignored(c.rules, p) || p in repo.index)) { repo.index[p] = content; matched++; if (repo.merge && repo.merge.conflicts.includes(p) && !repo.merge.resolved.includes(p)) repo.merge.resolved.push(p); }
          for (const p of Object.keys(repo.index)) if (inT(p) && c.work[p] == null) { delete repo.index[p]; matched++; }
          if (t && t !== "." && !Object.keys(c.work).some(inT) && !Object.keys(repo.index).some(inT) && !L().stat(s, absOf(root, t))) return err("fatal: pathspec '" + ops[targets.indexOf(t)] + "' did not match any files", 128);
        }
        if (blocked.length) return err("The following paths are ignored by one of your .gitignore files:\n" + blocked.join("\n") + "\nhint: Use -f if you really want to add them.");
        return "";
      }
      case "commit": {
        const who = identity(s, repo);
        if (!who) return err("Author identity unknown\n\n*** Please tell me who you are.\n\nRun\n\n  git config --global user.email \"you@example.com\"\n  git config --global user.name \"Your Name\"\n\nto set your account's default identity.", 128);
        const mi = rest.indexOf("-m") >= 0 ? rest.indexOf("-m") : rest.findIndex((a) => /^-\w*m$/.test(a));
        if (has("-a") || rest.some((a) => /^-a\w*m?$/.test(a))) { const c = changes(s, root, repo); c.unstaged.forEach(([p, k]) => { if (k === "deleted") delete repo.index[p]; else repo.index[p] = c.work[p]; }); }
        if (mi < 0 || rest[mi + 1] == null) return err("Aborting commit due to empty commit message.\n\x1b[2m(This lab needs the message on the command line: git commit -m \"what you changed\")\x1b[0m");
        const msg = rest[mi + 1];
        if (repo.merge) {
          const open = repo.merge.conflicts.filter((p) => !repo.merge.resolved.includes(p));
          if (open.length) return err("error: Committing is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use 'git add <file>'\nhint: as appropriate to mark resolution and make a commit.\nfatal: Exiting because of an unresolved conflict.", 128);
          const marked = repo.merge.conflicts.filter((p) => /^(<<<<<<<|=======|>>>>>>>)/m.test(repo.index[p] || ""));
          if (marked.length) return err("error: " + marked.join(", ") + " still contains conflict markers (<<<<<<<, =======, >>>>>>>).\nEdit the file so it has only the final text, then git add it again.");
        }
        const parent = tip(repo);
        const head = treeOf(repo, parent);
        if (JSON.stringify(head) === JSON.stringify(repo.index) && !repo.merge) {
          const c = changes(s, root, repo);
          return err(branchLine() + "\n" + (c.unstaged.length || c.untracked.length ? "Changes not staged for commit or untracked files present.\nno changes added to commit (use \"git add\" and/or \"git commit -a\")" : "nothing to commit, working tree clean"));
        }
        const parents = parent ? [parent] : [];
        if (repo.merge) parents.push(repo.merge.theirs);
        const id = makeCommit(s, repo, repo.index, msg, parents, who);
        if (repo.head.branch) repo.branches[repo.head.branch] = id; else repo.head.detached = id;
        repo.merge = null;
        return "[" + (repo.head.branch || "detached HEAD") + (parent ? "" : " (root-commit)") + " " + id + "] " + msg + "\n" + stat(head, repo.index);
      }
      case "log": {
        if (!tip(repo)) return err("fatal: your current branch '" + repo.head.branch + "' does not have any commits yet", 128);
        let n = Infinity; const ni = rest.findIndex((a) => /^-\d+$/.test(a)); if (ni >= 0) n = Number(rest[ni].slice(1)); if (after("-n")) n = Number(after("-n"));
        const start = ops[0] && resolve(repo, ops[0]) ? [resolve(repo, ops[0])] : has("--all") ? Object.values(repo.branches).concat(Object.values(repo.remoteRefs)) : [tip(repo)];
        const ids = new Set(); start.forEach((st) => ancestors(repo.commits, st).forEach((c) => ids.add(c)));
        const list = [...ids].map((c) => repo.commits[c]).sort((a, b) => b.n - a.n).slice(0, n);
        const deco = (id) => {
          const tags = [];
          if (tip(repo) === id) tags.push(repo.head.branch ? CYN + B + "HEAD -> " + OFF + GRN + B + repo.head.branch + OFF : CYN + B + "HEAD" + OFF);
          Object.entries(repo.branches).forEach(([b, c]) => { if (c === id && b !== repo.head.branch) tags.push(GRN + B + b + OFF); });
          Object.entries(repo.remoteRefs).forEach(([b, c]) => { if (c === id) tags.push(RED + B + b + OFF); });
          return tags.length ? " " + YEL + "(" + OFF + tags.join(YEL + ", " + OFF) + YEL + ")" + OFF : "";
        };
        const graph = has("--graph") ? "* " : "";
        if (has("--oneline")) return list.map((c) => graph + YEL + c.id + OFF + deco(c.id) + " " + c.msg).join("\n");
        return list.map((c) => graph + YEL + "commit " + fullId(c.id) + OFF + deco(c.id) + (c.parents.length > 1 ? "\nMerge: " + c.parents.join(" ") : "") + "\nAuthor: " + c.author + " <" + c.email + ">\nDate:   " + when(c.n) + "\n\n    " + c.msg + "\n").join("\n");
      }
      case "diff": {
        const c = changes(s, root, repo);
        const paths = ops.filter((o) => !resolve(repo, o)).map(here);
        const refs = ops.filter((o) => resolve(repo, o));
        if (has("--staged") || has("--cached")) return diffText(c.head, c.idx, paths.length ? paths : null);
        if (refs.length === 2) return diffText(treeOf(repo, resolve(repo, refs[0])), treeOf(repo, resolve(repo, refs[1])), paths.length ? paths : null);
        if (refs.length === 1) { const w = Object.assign({}, c.work); Object.keys(w).forEach((p) => { if (!(p in c.idx) && !(p in treeOf(repo, resolve(repo, refs[0])))) delete w[p]; }); return diffText(treeOf(repo, resolve(repo, refs[0])), w, paths.length ? paths : null); }
        const tracked = {}; Object.keys(c.idx).forEach((p) => { if (c.work[p] != null) tracked[p] = c.work[p]; });
        return diffText(c.idx, tracked, paths.length ? paths : null);
      }
      case "show": {
        const id = resolve(repo, ops[0] || "HEAD");
        if (!id) return err("fatal: bad revision '" + ops[0] + "'", 128);
        const cm = repo.commits[id];
        return YEL + "commit " + fullId(id) + OFF + "\nAuthor: " + cm.author + " <" + cm.email + ">\nDate:   " + when(cm.n) + "\n\n    " + cm.msg + "\n\n" + diffText(treeOf(repo, cm.parents[0]), cm.tree);
      }
      case "restore": {
        if (!ops.length) return err("fatal: you must specify path(s) to restore");
        const c = changes(s, root, repo);
        const staged = has("--staged") || has("-S");
        const src = after("--source") ? treeOf(repo, resolve(repo, after("--source"))) : null;
        for (const o of ops.filter((o) => o !== after("--source"))) {
          const t = here(o);
          const inT = (p) => t === "." || p === t || p.startsWith(t + "/");
          const pool = new Set(Object.keys(c.idx).concat(Object.keys(c.head), Object.keys(c.work)));
          const hits = [...pool].filter(inT);
          if (!hits.length) return err("error: pathspec '" + o + "' did not match any file(s) known to git");
          for (const p of hits) {
            if (staged) { if (c.head[p] == null) delete repo.index[p]; else repo.index[p] = c.head[p]; }
            else {
              const want = src ? src[p] : repo.index[p];
              if (want == null) { if (!(p in c.idx) && !src) continue; const pp = L().parentOf(s, absOf(root, p)); if (pp.parent) delete pp.parent.children[pp.name]; }
              else writeTree(s, root, {}, { [p]: want });
            }
          }
        }
        return "";
      }
      case "checkout": {
        if (rest[0] === "--" || (ops.length && !resolve(repo, ops[0]) && !has("-b") && L().stat(s, L().norm(s, ops[ops.length - 1])))) return git(s, ["restore"].concat(ops), x);
        if (has("-b")) return git(s, ["switch", "-c"].concat(ops), x);
        return git(s, ["switch"].concat(ops), x);
      }
      case "switch": {
        const create = has("-c") || has("-C") || has("--create");
        const name = ops[0];
        if (!name) return err("fatal: missing branch or commit argument", 128);
        if (repo.merge) return err("fatal: You are in the middle of a merge -- cannot switch branches.", 128);
        if (create) {
          if (repo.branches[name]) return err("fatal: a branch named '" + name + "' already exists", 128);
          if (!tip(repo)) { repo.head = { branch: name }; return "Switched to a new branch '" + name + "'"; }
          repo.branches[name] = tip(repo); repo.head = { branch: name };
          return "Switched to a new branch '" + name + "'";
        }
        let target = repo.branches[name];
        if (!target && repo.remoteRefs["origin/" + name]) { repo.branches[name] = repo.remoteRefs["origin/" + name]; repo.upstream[name] = "origin/" + name; target = repo.branches[name]; }
        if (!target) return err("fatal: invalid reference: " + name + (G(s).ghAuthed ? "" : "") + "\n\x1b[2m(To make a new branch: git switch -c " + name + ")\x1b[0m", 128);
        if (repo.head.branch === name) return "Already on '" + name + "'";
        const c = changes(s, root, repo), newTree = treeOf(repo, target);
        const dirty = c.staged.map((x) => x[0]).concat(c.unstaged.map((x) => x[0])).filter((p) => newTree[p] !== c.head[p]);
        if (dirty.length) return err("error: Your local changes to the following files would be overwritten by checkout:\n\t" + dirty.join("\n\t") + "\nPlease commit your changes or stash them before you switch branches.\nAborting");
        const keep = {}; c.staged.concat(c.unstaged).forEach(([p]) => (keep[p] = c.work[p]));
        writeTree(s, root, c.head, newTree);
        repo.index = Object.assign({}, newTree);
        repo.head = { branch: name };
        return "Switched to branch '" + name + "'" + aheadBehind();
      }
      case "branch": {
        if (has("-d") || has("-D")) {
          const name = ops[0];
          if (!repo.branches[name]) return err("error: branch '" + name + "' not found");
          if (repo.head.branch === name) return err("error: Cannot delete branch '" + name + "' checked out at '" + root + "'");
          if (has("-d") && !ancestors(repo.commits, tip(repo)).has(repo.branches[name])) return err("error: the branch '" + name + "' is not fully merged.\nIf you are sure you want to delete it, run 'git branch -D " + name + "'");
          const id = repo.branches[name]; delete repo.branches[name];
          return "Deleted branch " + name + " (was " + id + ").";
        }
        if (has("-m") || has("-M")) { const [a, b] = ops.length === 2 ? ops : [repo.head.branch, ops[0]]; if (!repo.branches[a] && repo.head.branch !== a) return err("error: refname refs/heads/" + a + " not found"); repo.branches[b] = repo.branches[a]; delete repo.branches[a]; if (repo.head.branch === a) repo.head.branch = b; return ""; }
        if (ops.length) {
          if (!tip(repo)) return err("fatal: not a valid object name: '" + repo.head.branch + "'", 128);
          if (repo.branches[ops[0]]) return err("fatal: a branch named '" + ops[0] + "' already exists", 128);
          repo.branches[ops[0]] = ops[1] ? resolve(repo, ops[1]) : tip(repo);
          return "";
        }
        const names = Object.keys(repo.branches).sort();
        const lines = names.map((b) => (b === repo.head.branch ? "* " + GRN + b + OFF : "  " + b) + (has("-v") ? " " + repo.branches[b] + " " + repo.commits[repo.branches[b]].msg : ""));
        if (has("-a") || has("--all")) Object.keys(repo.remoteRefs).sort().forEach((r) => lines.push("  " + RED + "remotes/" + r + OFF));
        return lines.join("\n");
      }
      case "merge": {
        if (has("--abort")) {
          if (!repo.merge) return err("fatal: There is no merge to abort (MERGE_HEAD missing).", 128);
          const head = treeOf(repo, tip(repo));
          writeTree(s, root, workTree(s, root), head);
          repo.index = Object.assign({}, head); repo.merge = null;
          return "";
        }
        if (repo.merge) return err("error: Merging is not possible because you have unmerged files.", 128);
        const name = ops[0];
        const theirs = resolve(repo, name);
        if (!theirs) return err("merge: " + name + " - not something we can merge", 1);
        const ours = tip(repo);
        const c = changes(s, root, repo);
        if (c.staged.length || c.unstaged.length) return err("error: Your local changes would be overwritten by merge.\nPlease commit your changes or stash them before you merge.\nAborting");
        if (ancestors(repo.commits, ours).has(theirs)) return "Already up to date.";
        if (!ours || ancestors(repo.commits, theirs).has(ours)) {
          const from = treeOf(repo, ours), to = treeOf(repo, theirs);
          writeTree(s, root, from, to); repo.index = Object.assign({}, to);
          repo.branches[repo.head.branch] = theirs;
          return "Updating " + (ours || "0000000") + ".." + theirs + "\nFast-forward\n" + stat(from, to);
        }
        const base = treeOf(repo, mergeBase(repo.commits, ours, theirs)), o = treeOf(repo, ours), t = treeOf(repo, theirs);
        const result = {}, conflicts = [], auto = [];
        for (const p of new Set(Object.keys(o).concat(Object.keys(t), Object.keys(base)))) {
          const b = base[p], a = o[p], z = t[p];
          if (a === z) { if (a != null) result[p] = a; continue; }
          if (a === b) { if (z != null) result[p] = z; auto.push(p); continue; }
          if (z === b) { if (a != null) result[p] = a; continue; }
          conflicts.push(p); auto.push(p);
          result[p] = conflictText(a || "", z || "", name);
        }
        writeTree(s, root, o, result);
        const lines = auto.map((p) => "Auto-merging " + p);
        if (conflicts.length) {
          repo.index = Object.assign({}, result); conflicts.forEach((p) => { if (o[p] != null) repo.index[p] = o[p]; else delete repo.index[p]; });
          repo.merge = { theirs, name, conflicts, resolved: [] };
          return { err: lines.concat(conflicts.map((p) => "CONFLICT (content): Merge conflict in " + p), ["Automatic merge failed; fix conflicts and then commit the result."]).join("\n"), status: 1 };
        }
        const who = identity(s, repo);
        if (!who) return err("Author identity unknown. Set user.name and user.email first.");
        repo.index = Object.assign({}, result);
        const id = makeCommit(s, repo, result, "Merge branch '" + name + "'" + (repo.head.branch !== "main" ? " into " + repo.head.branch : ""), [ours, theirs], who);
        repo.branches[repo.head.branch] = id;
        return lines.concat(["Merge made by the 'ort' strategy.", stat(o, result)]).join("\n");
      }
      case "reset": {
        const mode = has("--hard") ? "hard" : has("--soft") ? "soft" : "mixed";
        const ref = ops.find((o) => resolve(repo, o));
        const files = ops.filter((o) => o !== ref);
        if (files.length && mode === "mixed") { const head = treeOf(repo, tip(repo)); files.map(here).forEach((p) => { if (head[p] == null) delete repo.index[p]; else repo.index[p] = head[p]; }); return "Unstaged changes after reset:\n" + files.map((f) => "M\t" + f).join("\n"); }
        const target = ref ? resolve(repo, ref) : tip(repo);
        if (!target) return err("fatal: ambiguous argument '" + (ops[0] || "") + "': unknown revision or path not in the working tree.", 128);
        const oldWork = workTree(s, root), newTree = treeOf(repo, target), oldHead = treeOf(repo, tip(repo)), oldIdx = repo.index;
        if (repo.head.branch) repo.branches[repo.head.branch] = target; else repo.head.detached = target;
        repo.merge = null;
        if (mode !== "soft") repo.index = Object.assign({}, newTree);
        if (mode === "hard") { const tracked = {}; Object.keys(oldWork).forEach((p) => { if (p in newTree || p in oldHead || p in oldIdx) tracked[p] = oldWork[p]; }); writeTree(s, root, tracked, newTree); return "HEAD is now at " + target + " " + repo.commits[target].msg; }
        const changed = Object.keys(oldWork).filter((p) => oldWork[p] !== newTree[p] && (p in newTree || p in oldHead));
        return mode === "mixed" && changed.length ? "Unstaged changes after reset:\n" + changed.map((p) => "M\t" + p).join("\n") : "";
      }
      case "revert": {
        const id = resolve(repo, ops[0] || "HEAD");
        if (!id) return err("fatal: bad revision '" + ops[0] + "'", 128);
        const c = changes(s, root, repo);
        if (c.staged.length || c.unstaged.length) return err("error: your local changes would be overwritten by revert.\nhint: commit your changes or stash them to proceed.");
        const cm = repo.commits[id], before = treeOf(repo, cm.parents[0]), cur = treeOf(repo, tip(repo)), next = Object.assign({}, cur);
        for (const p of new Set(Object.keys(before).concat(Object.keys(cm.tree)))) if (cur[p] === cm.tree[p]) { if (before[p] == null) delete next[p]; else next[p] = before[p]; }
        const who = identity(s, repo);
        const nid = makeCommit(s, repo, next, "Revert \"" + cm.msg + "\"", [tip(repo)], who);
        repo.branches[repo.head.branch] = nid; writeTree(s, root, cur, next); repo.index = Object.assign({}, next);
        return "[" + repo.head.branch + " " + nid + "] Revert \"" + cm.msg + "\"\n" + stat(cur, next);
      }
      case "rm": {
        if (!ops.length) return err("usage: git rm [--cached] FILE");
        for (const o of ops) {
          const p = here(o);
          const hits = Object.keys(repo.index).filter((q) => q === p || (has("-r") && q.startsWith(p + "/")));
          if (!hits.length) return err("fatal: pathspec '" + o + "' did not match any files", 128);
          hits.forEach((q) => { delete repo.index[q]; if (!has("--cached")) { const pp = L().parentOf(s, absOf(root, q)); if (pp.parent) delete pp.parent.children[pp.name]; } });
          if (!has("--cached")) { /* folder left behind is fine */ }
        }
        return ops.map((o) => "rm '" + here(o) + "'").join("\n");
      }
      case "mv": {
        const [a, b] = ops.map(here);
        if (!(a in repo.index)) return err("fatal: not under version control, source=" + a + ", destination=" + b, 128);
        const r = L().runLine(s, "mv " + ops[0] + " " + ops[1], null, { quiet: true });
        if (r && r.err) return r;
        repo.index[b] = repo.index[a]; delete repo.index[a];
        return "";
      }
      case "remote": {
        if (ops[0] === "add") { if (repo.remotes[ops[1]]) return err("error: remote " + ops[1] + " already exists.", 3); repo.remotes[ops[1]] = ops[2]; return ""; }
        if (ops[0] === "remove" || ops[0] === "rm") { delete repo.remotes[ops[1]]; return ""; }
        if (ops[0] === "set-url") { repo.remotes[ops[1]] = ops[2]; return ""; }
        return Object.entries(repo.remotes).map(([n, u]) => (has("-v") ? n + "\t" + u + " (fetch)\n" + n + "\t" + u + " (push)" : n)).join("\n");
      }
      case "fetch":
      case "pull": {
        const remote = ops[0] || "origin";
        const url = repo.remotes[remote];
        if (!url) return err("fatal: '" + remote + "' does not appear to be a git repository\nfatal: Could not read from remote repository.\n\nPlease make sure you have the correct access rights\nand the repository exists.", 128);
        const r = ghRepo(s, ghKey(url));
        if (!r) return err("remote: Repository not found.\nfatal: repository '" + url + "' not found", 128);
        if (r.private && !G(s).ghAuthed) return err("remote: Support for password authentication was removed.\nfatal: Authentication failed for '" + url + "'\n\x1b[2m(Sign in first: gh auth login)\x1b[0m", 128);
        Object.assign(repo.commits, JSON.parse(JSON.stringify(r.commits)));
        const lines = ["From " + url.replace(/^https:\/\//, "")];
        Object.entries(r.branches).forEach(([b, id]) => { const old = repo.remoteRefs[remote + "/" + b]; if (old !== id) lines.push("   " + (old ? old + ".." + id : "* [new branch]     ") + "  " + b + " -> " + remote + "/" + b); repo.remoteRefs[remote + "/" + b] = id; });
        if (sub === "fetch") return lines.join("\n");
        const br = repo.head.branch, up = repo.upstream[br] || (ops[1] ? remote + "/" + ops[1] : remote + "/" + br);
        if (!repo.remoteRefs[up]) return lines.join("\n") + "\nThere is no tracking information for the current branch.";
        const m = git(s, ["merge", up], x);
        return typeof m === "object" && m.err ? { err: lines.join("\n") + "\n" + m.err, status: 1 } : lines.join("\n") + "\n" + (typeof m === "object" ? m.text : m);
      }
      case "push": {
        const remote = ops[0] || "origin";
        const url = repo.remotes[remote];
        if (!url) return err("fatal: No configured push destination.\nEither specify the URL from the command-line or configure a remote repository using\n\n    git remote add <name> <url>\n\nand then push using the remote name\n\n    git push <name>", 128);
        const key = ghKey(url), r = ghRepo(s, key);
        if (!r) return err("remote: Repository not found.\nfatal: repository '" + url + "' not found\n\x1b[2m(Create it on GitHub first, for example: gh repo create " + (key || "NAME").split("/").pop() + " --private)\x1b[0m", 128);
        if (!G(s).ghAuthed) return err("remote: Support for password authentication was removed on August 13, 2021.\nremote: Please see https://docs.github.com/get-started/getting-started-with-git/about-remote-repositories#cloning-with-https-urls for information on currently recommended modes of authentication.\nfatal: Authentication failed for '" + url + "'\n\x1b[2m(Sign in first: gh auth login)\x1b[0m", 128);
        const br = ops[1] ? ops[1].split(":")[0] : repo.head.branch;
        const id = repo.branches[br];
        if (!id) return err("error: src refspec " + br + " does not match any\nerror: failed to push some refs to '" + url + "'");
        const up = repo.upstream[br];
        if (!ops[1] && !up && !has("-u") && !has("--set-upstream")) return err("fatal: The current branch " + br + " has no upstream branch.\nTo push the current branch and set the remote as upstream, use\n\n    git push --set-upstream " + remote + " " + br + "\n\n\x1b[2m(Shorter: git push -u " + remote + " " + br + ")\x1b[0m", 128);
        const remoteTip = r.branches[br];
        const head = "To " + url.replace(/^https:\/\//, "");
        if (remoteTip === id) return "Everything up-to-date";
        if (remoteTip && !ancestors(repo.commits, id).has(remoteTip)) return err(head + "\n ! [rejected]        " + br + " -> " + br + " (fetch first)\nerror: failed to push some refs to '" + url + "'\nhint: Updates were rejected because the remote contains work that you do not\nhint: have locally. This is usually caused by another repository pushing to\nhint: the same ref. If you want to integrate the remote changes, use\nhint: 'git pull' before pushing again.", 1);
        const newIds = [...ancestors(repo.commits, id)].filter((c) => !r.commits[c]);
        const leak = newIds.map((c) => repo.commits[c]).flatMap((cm) => Object.entries(cm.tree).filter(([p, t]) => SECRET.test(t)).map(([p]) => ({ p, c: cm.id })));
        if (leak.length) return err("remote: error: GH013: Repository rule violations found for refs/heads/" + br + ".\nremote:\nremote: - GITHUB PUSH PROTECTION\nremote:   —————————————————————————————————————————\nremote:     Resolve the following violations before pushing again\nremote:\nremote:     - Push cannot contain secrets\nremote:\nremote:       —— Secret found ———————————————————————\nremote:        locations:\nremote:          - commit: " + leak[0].c + "\nremote:            path: " + leak[0].p + "\nremote:\nremote:     Remove the secret from your commits (and rotate it: anything pushed must be treated as leaked).\n ! [remote rejected] " + br + " -> " + br + " (push declined due to repository rule violations)\nerror: failed to push some refs to '" + url + "'", 1);
        newIds.forEach((c) => (r.commits[c] = JSON.parse(JSON.stringify(repo.commits[c]))));
        r.branches[br] = id;
        repo.remoteRefs[remote + "/" + br] = id;
        const lines = [head, remoteTip ? "   " + remoteTip + ".." + id + "  " + br + " -> " + br : " * [new branch]      " + br + " -> " + br];
        if (has("-u") || has("--set-upstream")) { repo.upstream[br] = remote + "/" + br; lines.push("branch '" + br + "' set up to track '" + remote + "/" + br + "'."); }
        if (!remoteTip && br !== r.defaultBranch) lines.splice(1, 0, "remote:\nremote: Create a pull request for '" + br + "' on GitHub by visiting:\nremote:      https://github.com/" + key + "/pull/new/" + br + "\nremote:");
        return lines.join("\n");
      }
      case "stash": return err("\x1b[2m(git stash isn't in this lab yet. Commit your work on a branch instead.)\x1b[0m");
      case "tag": {
        repo.tags = repo.tags || {};
        if (!ops.length) return Object.keys(repo.tags).sort().join("\n");
        repo.tags[ops[0]] = tip(repo); repo.remoteRefs = repo.remoteRefs; return "";
      }
    }
    return err("git: '" + sub + "' is not a git command. See 'git --help'.", 1);
  }

  /** Conflict markers around the part of the file that differs. */
  function conflictText(a, b, name) {
    const x = a.replace(/\n$/, "").split("\n"), y = b.replace(/\n$/, "").split("\n");
    let pre = 0; while (pre < x.length && pre < y.length && x[pre] === y[pre]) pre++;
    let suf = 0; while (suf < x.length - pre && suf < y.length - pre && x[x.length - 1 - suf] === y[y.length - 1 - suf]) suf++;
    return x.slice(0, pre).concat(["<<<<<<< HEAD"], x.slice(pre, x.length - suf), ["======="], y.slice(pre, y.length - suf), [">>>>>>> " + name], x.slice(x.length - suf)).join("\n") + "\n";
  }

  // ---------- the gh command ----------
  function gh(s, args, x) {
    const err = (m, st) => ({ err: m, status: st || 1 });
    const g = G(s);
    const [area, verb, ...rest] = args;
    const opt = (f) => { const i = rest.indexOf(f); if (i >= 0) return rest[i + 1]; const eq = rest.find((a) => a.startsWith(f + "=")); return eq ? eq.slice(f.length + 1) : null; };
    const flag = (f) => rest.includes(f) || rest.some((a) => a.startsWith(f + "="));
    if (!area || area === "help") return "Work seamlessly with GitHub from the command line.\n\n  gh auth login | status\n  gh repo create NAME --private|--public [--source=. --push]\n  gh repo view [OWNER/NAME]\n  gh pr create --title T --body B\n  gh pr list | view N | merge N [--merge|--squash] [--delete-branch]";
    if (area === "--version") return "gh version 2.63.2 (2024-12-05)";
    if (area === "auth") {
      if (verb === "login") { g.ghAuthed = true; return "? Where do you use GitHub? GitHub.com\n? What is your preferred protocol for Git operations on this host? HTTPS\n? How would you like to authenticate GitHub CLI? Login with a web browser\n\n! First copy your one-time code: 4F2A-9C1D\nPress Enter to open https://github.com/login/device in your browser...\n" + GRN + "✓" + OFF + " Authentication complete.\n- gh config set -h github.com git_protocol https\n" + GRN + "✓" + OFF + " Logged in as " + g.ghUser + "\n\x1b[2m(The lab skips the browser step.)\x1b[0m"; }
      if (verb === "status") return g.ghAuthed ? "github.com\n  " + GRN + "✓" + OFF + " Logged in to github.com account " + g.ghUser + " (keyring)\n  - Active account: true\n  - Git operations protocol: https\n  - Token scopes: 'gist', 'read:org', 'repo', 'workflow'" : err("You are not logged into any GitHub hosts. To log in, run: gh auth login");
      if (verb === "logout") { g.ghAuthed = false; return GRN + "✓" + OFF + " Logged out of github.com account " + g.ghUser; }
    }
    if (!g.ghAuthed) return err("To get started with GitHub CLI, please run:  gh auth login", 4);
    const root = findRoot(s), repo = root && repoAt(s, root);
    const curKey = () => repo && ghKey(repo.remotes.origin);
    if (area === "repo") {
      if (verb === "create") {
        const name = rest.find((a) => !a.startsWith("-") && rest[rest.indexOf(a) - 1] !== "--description" && rest[rest.indexOf(a) - 1] !== "-d") || (root ? root.split("/").pop() : null);
        if (!name) return err("must specify a name");
        const key = name.includes("/") ? name : g.ghUser + "/" + name;
        if (g.github[key]) return err("GraphQL: Name already exists on this account (createRepository)");
        if (!flag("--public") && !flag("--private") && !flag("--internal")) return err("--public, --private, or --internal required when not running interactively");
        const r = ghRepo(s, key, true); r.private = !flag("--public"); r.description = opt("--description") || opt("-d") || "";
        const out = [GRN + "✓" + OFF + " Created repository " + key + " on GitHub", "  https://github.com/" + key];
        if (flag("--source")) {
          if (!repo) return err("current directory is not a git repository. Run `git init` first.");
          repo.remotes.origin = "https://github.com/" + key + ".git";
          out.push(GRN + "✓" + OFF + " Added remote https://github.com/" + key + ".git");
          if (flag("--push")) { const p = git(s, ["push", "-u", "origin", repo.head.branch], x); if (p && p.err) return { err: out.join("\n") + "\n" + p.err, status: 1 }; out.push(GRN + "✓" + OFF + " Pushed commits to https://github.com/" + key + ".git"); }
        }
        return out.join("\n");
      }
      if (verb === "view") {
        const key = rest[0] && !rest[0].startsWith("-") ? rest[0] : curKey();
        const r = key && g.github[key];
        if (!r) return err("GraphQL: Could not resolve to a Repository with the name '" + key + "'.");
        const readme = r.branches[r.defaultBranch] && r.commits[r.branches[r.defaultBranch]].tree["README.md"];
        return B + key + OFF + "\n" + (r.description || "No description provided") + "\n" + (r.private ? "Private" : "Public") + " · " + Object.keys(r.branches).length + " branch(es) · " + r.prs.filter((p) => p.state === "OPEN").length + " open pull request(s)\n\n" + (readme ? readme.replace(/\n$/, "") : "This repository does not have a README");
      }
      if (verb === "list") return Object.keys(g.github).filter((k) => k.startsWith(g.ghUser + "/")).map((k) => k + "\t" + (g.github[k].private ? "private" : "public")).join("\n");
    }
    if (area === "pr") {
      const key = curKey(); const r = key && g.github[key];
      if (!r) return err("no git remotes found (add one with git remote add origin URL)");
      if (verb === "create") {
        const head = opt("--head") || repo.head.branch, base = opt("--base") || opt("-B") || r.defaultBranch;
        const title = opt("--title") || opt("-t"), body = opt("--body") || opt("-b") || "";
        if (!title) return err("must provide `--title` and `--body` when not running interactively");
        if (head === base) return err("head branch \"" + head + "\" is the same as base branch \"" + base + "\", cannot create a pull request");
        if (!r.branches[head] || r.branches[head] !== repo.branches[head]) return err("aborted: you must first push the current branch to a remote, or use the --head flag\n\x1b[2m(Try: git push -u origin " + head + ")\x1b[0m");
        if (r.prs.some((p) => p.head === head && p.state === "OPEN")) return err("a pull request for branch \"" + head + "\" into branch \"" + base + "\" already exists");
        const n = r.prs.length + 1;
        r.prs.push({ n, title, body, head, base, state: "OPEN", author: g.ghUser });
        return "\nCreating pull request for " + head + " into " + base + " in " + key + "\n\nhttps://github.com/" + key + "/pull/" + n;
      }
      if (verb === "list") { const open = r.prs.filter((p) => p.state === "OPEN"); return open.length ? "\nShowing " + open.length + " of " + open.length + " open pull request in " + key + "\n\n" + open.map((p) => "#" + p.n + "  " + p.title + "  " + p.head + "  OPEN").join("\n") : "no open pull requests in " + key; }
      const p = r.prs.find((q) => String(q.n) === String(rest[0] || "").replace("#", "")) || (rest[0] ? null : r.prs.filter((q) => q.state === "OPEN").slice(-1)[0]);
      if (verb === "view") { if (!p) return err("no pull requests found"); const ids = [...ancestors(r.commits, r.branches[p.head])].filter((c) => !ancestors(r.commits, r.branches[p.base]).has(c)); return B + p.title + " #" + p.n + OFF + "\n" + p.state + " · " + p.author + " wants to merge " + ids.length + " commit(s) into " + p.base + " from " + p.head + "\n\n" + (p.body || "No description provided") + "\n\nView this pull request on GitHub: https://github.com/" + key + "/pull/" + p.n; }
      if (verb === "merge") {
        if (!p) return err("no pull requests found");
        if (p.state !== "OPEN") return err("Pull request #" + p.n + " was already merged");
        const h = r.branches[p.head], b = r.branches[p.base];
        let id;
        if (ancestors(r.commits, h).has(b) && !flag("--squash")) id = h;
        else {
          const base = treeOf({ commits: r.commits }, mergeBase(r.commits, b, h)), bt = r.commits[b].tree, ht = r.commits[h].tree;
          const res = Object.assign({}, bt);
          for (const path of new Set(Object.keys(bt).concat(Object.keys(ht)))) { if (bt[path] === ht[path]) continue; if (bt[path] === base[path]) { if (ht[path] == null) delete res[path]; else res[path] = ht[path]; } else if (ht[path] !== base[path]) return err("X Pull request #" + p.n + " is not mergeable: the merge commit cannot be cleanly created.\nTo have the pull request merged after all the requirements have been met, merge " + p.base + " into " + p.head + " locally and push again."); }
          id = makeCommit(s, { commits: r.commits }, res, flag("--squash") ? p.title + " (#" + p.n + ")" : "Merge pull request #" + p.n + " from " + g.ghUser + "/" + p.head, flag("--squash") ? [b] : [b, h], { name: "Student", email: g.ghUser + "@users.noreply.github.com" });
        }
        r.branches[p.base] = id; p.state = "MERGED";
        const out = [GRN + "✓" + OFF + " " + (flag("--squash") ? "Squashed and merged" : "Merged") + " pull request " + key + "#" + p.n + " (" + p.title + ")"];
        if (flag("--delete-branch") || flag("-d")) { delete r.branches[p.head]; out.push(GRN + "✓" + OFF + " Deleted remote branch " + p.head); if (repo.branches[p.base] && repo.head.branch === p.head) { /* gh switches you to base */ } }
        out.push("\x1b[2m(Your computer doesn't have the merge yet: git switch " + p.base + " then git pull)\x1b[0m");
        return out.join("\n");
      }
    }
    return err("unknown command \"" + [area, verb].filter(Boolean).join(" ") + "\" for \"gh\"");
  }

  L().register("git", { man: "git COMMAND - version control. Try: git help", run: git, which: () => "/usr/bin/git" });
  L().register("gh", { man: "gh - GitHub from the command line. Try: gh help", run: gh, which: () => "/usr/bin/gh" });
  HTC.sim.git = { remoteCommit, ghRepo, repoAt: (s, p) => G(s).repos[p], findRoot, G, resolve, workTree, changes: (s, root) => changes(s, root, G(s).repos[root]) };
})(window.HTC);
