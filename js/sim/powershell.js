// Windows PowerShell 7 on a company laptop (WS-LAB-042), for the Windows Terminal course.
// PowerShell passes objects, not text, down the pipeline, so this simulator does too:
// Get-Process / Get-Service / Get-ChildItem / Get-WinEvent return objects that
// Where-Object, Sort-Object, Select-Object, Measure-Object, Format-Table and Export-Csv work on.
// Same interface as the Linux simulator: create, run, prompt, title, complete, banner, saveEdit.
(function (HTC) {
  "use strict";
  const RED = "\x1b[31m", YEL = "\x1b[33m", GRN = "\x1b[32m", CYN = "\x1b[36m", B = "\x1b[1m", DIM = "\x1b[2m", OFF = "\x1b[0m";
  const HOME = "C:\\Users\\student";
  const dir = (children) => ({ type: "dir", children: children || {}, t: "11/28/2026  4:12 PM" });
  const file = (content, t) => ({ type: "file", content: content || "", t: t || "11/28/2026  4:12 PM" });

  // ---------- the machine ----------
  function freshFs() {
    const big = (mb) => "x".repeat(mb * 1048576);
    return dir({
      "C:": dir({
        Users: dir({
          student: dir({
            Desktop: dir({ "Q4 Report.docx": file("docx"), "VPN Instructions.pdf": file("%PDF vpn"), "todo.txt": file("- map the S: drive for Maria\n- update printer driver on floor 2\n") }),
            Documents: dir({ "notes.txt": file("Help desk notes\nPrinter on floor 2: HP-Floor2 (print01)\n"), "budget.xlsx": file("xlsx"), "Scripts": dir({}) }),
            Downloads: dir({ "ChromeSetup.exe": file(big(1)), "invoice-1042.pdf": file("%PDF"), "w2-2025.pdf": file("%PDF"), "IMG_2231.jpg": file("jpg"), "IMG_2232.jpg": file("jpg"), "old-driver-pack.zip": file(big(4)), "notes-old.txt": file("old\n") }),
            AppData: dir({ Local: dir({ Temp: dir({ "~tmp1.tmp": file(big(2)), "~tmp2.tmp": file(big(1)) }) }) }),
          }),
          Public: dir({}),
        }),
        Windows: dir({ System32: dir({ drivers: dir({ etc: dir({ hosts: file("# Copyright (c) 1993-2009 Microsoft Corp.\n#\n# localhost name resolution is handled within DNS itself.\n#\t127.0.0.1       localhost\n") }) }) }), Temp: dir({}) }),
        "Program Files": dir({ "Microsoft Office": dir({}), Google: dir({ Chrome: dir({}) }), "Windows Defender": dir({}) }),
        Logs: dir({ "backup.log": file("2026-11-27 23:00:01 Backup started\n2026-11-27 23:14:22 Backup completed OK\n2026-11-28 23:00:01 Backup started\n2026-11-28 23:02:45 ERROR Destination \\\\fs01\\backups not reachable\n2026-11-28 23:02:45 Backup FAILED\n") }),
        Temp: dir({}),
      }),
    });
  }
  const P = (Name, Id, CPU, WSmb, extra) => Object.assign({ __t: "Process", Name, Id, CPU, WS: Math.round(WSmb * 1048576), Handles: 200 + ((Id * 7) % 900), Responding: true }, extra || {});
  const SV = (Name, DisplayName, Status, StartType) => ({ __t: "Service", Name, DisplayName, Status, StartType });

  function create() {
    const s = {
      os: "windows", fs: freshFs(), cwd: HOME, host: "WS-LAB-042", user: "student", domain: "CORP", admin: false, vars: {}, history: [], last: null, edit: null,
      policy: { CurrentUser: "Undefined", LocalMachine: "Restricted" },
      procs: [P("System", 4, 412.6, 0.1), P("svchost", 1012, 31.2, 24), P("svchost", 1188, 8.4, 12), P("lsass", 760, 5.1, 18), P("winlogon", 688, 0.9, 6), P("explorer", 5120, 88.4, 142), P("chrome", 7440, 512.3, 410), P("chrome", 7468, 84.1, 160), P("ms-teams", 8020, 233.9, 380), P("OUTLOOK", 8312, 120.7, 290), P("MsMpEng", 3100, 640.2, 220), P("spoolsv", 2240, 2.3, 14), P("pwsh", 9120, 1.4, 88)],
      services: [SV("AudioSrv", "Windows Audio", "Running", "Automatic"), SV("BITS", "Background Intelligent Transfer Service", "Running", "Manual"), SV("Dhcp", "DHCP Client", "Running", "Automatic"), SV("Dnscache", "DNS Client", "Running", "Automatic"), SV("LanmanWorkstation", "Workstation", "Running", "Automatic"), SV("mpssvc", "Windows Defender Firewall", "Running", "Automatic"), SV("RemoteRegistry", "Remote Registry", "Stopped", "Disabled"), SV("Spooler", "Print Spooler", "Running", "Automatic"), SV("TermService", "Remote Desktop Services", "Running", "Manual"), SV("W32Time", "Windows Time", "Running", "Manual"), SV("WinDefend", "Microsoft Defender Antivirus Service", "Running", "Automatic"), SV("WinRM", "Windows Remote Management (WS-Management)", "Running", "Automatic"), SV("WSearch", "Windows Search", "Running", "Automatic"), SV("wuauserv", "Windows Update", "Running", "Manual")],
      users: [{ __t: "LocalUser", Name: "Administrator", Enabled: false, Description: "Built-in account for administering the computer/domain" }, { __t: "LocalUser", Name: "DefaultAccount", Enabled: false, Description: "A user account managed by the system." }, { __t: "LocalUser", Name: "Guest", Enabled: false, Description: "Built-in account for guest access to the computer/domain" }, { __t: "LocalUser", Name: "student", Enabled: true, Description: "" }],
      groups: { Administrators: ["Administrator", "student", "CORP\\Domain Admins"], Users: ["student", "CORP\\Domain Users"], "Remote Desktop Users": [], "Backup Operators": [] },
      net: { ip: "10.40.12.57", prefix: 24, gw: "10.40.12.1", dns: ["10.0.0.10", "10.0.0.11"], dhcp: true, apipa: false, dnsOk: true, fs01: true, cache: true },
      printers: [{ __t: "Printer", Name: "HP-Floor2", ComputerName: "print01", Type: "Connection", DriverName: "HP Universal Printing PCL 6", PortName: "IP_10.0.8.31", PrinterStatus: "Normal", jobs: [] }, { __t: "Printer", Name: "Microsoft Print to PDF", ComputerName: "", Type: "Local", DriverName: "Microsoft Print To PDF", PortName: "PORTPROMPT:", PrinterStatus: "Normal", jobs: [] }],
      winget: { installed: { "Google.Chrome": "131.0.6778.86", "Microsoft.Teams": "24295.605.3225", "Microsoft.Office": "16.0.18129" }, upgrades: { "Google.Chrome": "131.0.6778.109" } },
      events: [], disk: { size: 476.3, free: 23.8 },
    };
    const E = (log, Id, Level, Provider, Message, min) => s.events.push({ __t: "EventLogRecord", LogName: log, Id, LevelDisplayName: Level, ProviderName: Provider, Message, TimeCreated: "11/29/2026 " + (8 + Math.floor(min / 60)) + ":" + String(min % 60).padStart(2, "0") + ":" + String((min * 7) % 60).padStart(2, "0") + " AM" });
    E("Security", 4624, "Information", "Microsoft-Windows-Security-Auditing", "An account was successfully logged on. Account Name: student", 1);
    [5, 6, 6, 7, 7].forEach((m) => E("Security", 4625, "Information", "Microsoft-Windows-Security-Auditing", "An account failed to log on. Account Name: mgarcia Failure Reason: Unknown user name or bad password. Source Network Address: 10.40.12.88", m));
    E("Security", 4740, "Information", "Microsoft-Windows-Security-Auditing", "A user account was locked out. Account Name: mgarcia Caller Computer Name: WS-LAB-088", 8);
    E("System", 7036, "Information", "Service Control Manager", "The Windows Update service entered the running state.", 2);
    E("System", 41, "Critical", "Microsoft-Windows-Kernel-Power", "The system has rebooted without cleanly shutting down first.", 0);
    E("System", 1014, "Warning", "Microsoft-Windows-DNS-Client", "Name resolution for the name fs01.corp.local timed out after none of the configured DNS servers responded.", 9);
    E("System", 7031, "Error", "Service Control Manager", "The Print Spooler service terminated unexpectedly. It has done this 1 time(s).", 10);
    E("Application", 1000, "Error", "Application Error", "Faulting application name: OUTLOOK.EXE, version: 16.0.18129.20116, faulting module name: mso40uiwin32client.dll", 4);
    E("Application", 1026, "Error", ".NET Runtime", "Application: HPPrintScanDoctor.exe Framework Version: v4.0.30319 Description: The process was terminated due to an unhandled exception.", 11);
    return s;
  }

  // ---------- paths (case-insensitive, backslashes) ----------
  function norm(s, p) {
    if (p == null || p === "" || p === ".") return s.cwd;
    p = String(p).replace(/\//g, "\\").replace(/^~(?=\\|$)/, HOME).replace(/^\$HOME/i, HOME).replace(/^\$env:USERPROFILE/i, HOME).replace(/^\$env:TEMP/i, HOME + "\\AppData\\Local\\Temp");
    if (/^[a-z]:$/i.test(p)) p += "\\";
    const abs = /^[a-z]:\\/i.test(p) ? p : p.startsWith("\\") ? "C:" + p : s.cwd + "\\" + p;
    const out = [];
    abs.split("\\").forEach((part, i) => { if (i === 0) { out.push(part.toUpperCase()); return; } if (!part || part === ".") return; if (part === "..") { if (out.length > 1) out.pop(); } else out.push(part); });
    return out.length === 1 ? out[0] + "\\" : out.join("\\");
  }
  function stat(s, p) {
    const parts = norm(s, p).split("\\").filter(Boolean);
    let node = s.fs;
    for (const part of parts) {
      if (!node || node.type !== "dir") return null;
      const key = Object.keys(node.children).find((k) => k.toLowerCase() === part.toLowerCase());
      if (!key) return null;
      node = node.children[key];
    }
    return node;
  }
  const realPath = (s, p) => { const parts = norm(s, p).split("\\").filter(Boolean); let node = s.fs, out = []; for (const part of parts) { const key = node && node.children && Object.keys(node.children).find((k) => k.toLowerCase() === part.toLowerCase()); if (!key) return norm(s, p); out.push(key); node = node.children[key]; } return out.length === 1 ? out[0] + "\\" : out.join("\\"); };
  const parentOf = (s, p) => { const full = norm(s, p); const i = full.lastIndexOf("\\"); const par = full.slice(0, i) || full; return { parent: stat(s, par.length === 2 ? par + "\\" : par), name: full.slice(i + 1), dir: par }; };
  const protectedPath = (s, p) => /^C:\\(Windows|Program Files)/i.test(norm(s, p)) && !s.admin;
  function fileObj(s, full, node, name) {
    const isDir = node.type === "dir";
    const ext = !isDir && name.includes(".") ? name.slice(name.lastIndexOf(".")) : "";
    return { __t: isDir ? "DirectoryInfo" : "FileInfo", Mode: isDir ? "d----" : "-a---", LastWriteTime: node.t, Length: isDir ? null : node.content.length, Name: name, FullName: full, Extension: ext, BaseName: ext ? name.slice(0, -ext.length) : name, Directory: full.slice(0, full.lastIndexOf("\\")), PSIsContainer: isDir };
  }
  function writeFile(s, p, content, append) {
    const { parent, name } = parentOf(s, p);
    if (!parent || parent.type !== "dir") return "Could not find a part of the path '" + norm(s, p) + "'.";
    if (protectedPath(s, p)) return "Access to the path '" + norm(s, p) + "' is denied.";
    const key = Object.keys(parent.children).find((k) => k.toLowerCase() === name.toLowerCase());
    if (key && parent.children[key].type === "dir") return "Access to the path '" + norm(s, p) + "' is denied.";
    if (key) { parent.children[key].content = (append ? parent.children[key].content : "") + content; parent.children[key].t = "11/29/2026  9:41 AM"; }
    else parent.children[name] = file(content, "11/29/2026  9:41 AM");
    return "";
  }

  // ---------- tokenizing ----------
  // tokens: { v: text, q: quote char or "", sb: true for {scriptblock}, sub: true for (subexpression) }
  function tokenize(line) {
    const out = []; let i = 0;
    while (i < line.length) {
      const c = line[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === "#") break;
      if (c === "'" || c === '"') { let j = i + 1, v = ""; while (j < line.length) { if (line[j] === c) { if (line[j + 1] === c) { v += c; j += 2; continue; } break; } if (c === '"' && line[j] === "`" && j + 1 < line.length) { const e = line[j + 1]; v += e === "n" ? "\n" : e === "t" ? "\t" : e; j += 2; continue; } v += line[j++]; } out.push({ v, q: c }); i = j + 1; continue; }
      if (c === "{" || c === "(" || (c === "@" && (line[i + 1] === "(" || line[i + 1] === "{"))) {
        const open = c === "@" ? line[i + 1] : c, close = open === "{" ? "}" : ")";
        let depth = 0, j = c === "@" ? i + 1 : i, q = null;
        for (; j < line.length; j++) { const ch = line[j]; if (q) { if (ch === q) q = null; continue; } if (ch === "'" || ch === '"') q = ch; else if (ch === open) depth++; else if (ch === close) { depth--; if (!depth) break; } }
        out.push({ v: line.slice((c === "@" ? i + 2 : i + 1), j), sb: open === "{", sub: open === "(", at: c === "@" });
        i = j + 1; continue;
      }
      if (c === ",") { out.push({ v: ",", comma: true }); i++; continue; }
      let j = i, v = "";
      while (j < line.length && !/[\s,]/.test(line[j]) && !(line[j] === "(" && v && !/^\$/.test(v)) && line[j] !== "{" && line[j] !== "'" && line[j] !== '"') { if (line[j] === "$" && line[j + 1] === "(") { let d = 0, k = j + 1; for (; k < line.length; k++) { if (line[k] === "(") d++; if (line[k] === ")") { d--; if (!d) break; } } v += line.slice(j, k + 1); j = k + 1; continue; } v += line[j++]; }
      out.push({ v, q: "" }); i = j;
    }
    return out;
  }
  function splitTop(line, ch) {
    const out = []; let cur = "", q = null, depth = 0;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (q) { cur += c; if (c === q) q = null; continue; }
      if (c === "'" || c === '"') { q = c; cur += c; continue; }
      if (c === "{" || c === "(") depth++;
      if (c === "}" || c === ")") depth--;
      if (c === ch && depth === 0) { out.push(cur); cur = ""; continue; }
      cur += c;
    }
    out.push(cur);
    return out.map((x) => x.trim());
  }

  // ---------- values and expressions ----------
  function getVar(s, name, ctx) {
    const low = name.toLowerCase();
    if (low === "_" || low === "psitem") return ctx && ctx.item;
    if (low === "true") return true; if (low === "false") return false; if (low === "null") return null;
    if (low === "home") return HOME; if (low === "pwd") return s.cwd;
    if (low === "psversiontable") return { PSVersion: "7.4.6", PSEdition: "Core", OS: "Microsoft Windows 10.0.26100", Platform: "Win32NT" };
    if (low === "env:username") return s.user; if (low === "env:computername") return s.host; if (low === "env:userdomain") return s.domain;
    if (low === "env:userprofile") return HOME; if (low === "env:temp") return HOME + "\\AppData\\Local\\Temp"; if (low === "env:os") return "Windows_NT";
    if (low === "env:path") return "C:\\WINDOWS\\system32;C:\\WINDOWS;C:\\Program Files\\PowerShell\\7\\;C:\\Users\\student\\AppData\\Local\\Microsoft\\WindowsApps";
    if (ctx && ctx.locals && low in ctx.locals) return ctx.locals[low];
    return s.vars[low];
  }
  function prop(o, name) {
    if (o == null) return null;
    if (Array.isArray(o)) { if (name.toLowerCase() === "count" || name.toLowerCase() === "length") return o.length; return o.map((x) => prop(x, name)); }
    if (typeof o === "string" && name.toLowerCase() === "length") return o.length;
    if (typeof o !== "object") return null;
    const key = Object.keys(o).find((k) => k.toLowerCase() === name.toLowerCase());
    return key ? o[key] : name.toLowerCase() === "count" ? 1 : null;
  }
  function interp(s, str, ctx) {
    return str.replace(/\$\(([^()]*(?:\([^()]*\)[^()]*)*)\)|\$(\{?)([\w:]+)\}?(\.[A-Za-z]\w*)*/g, (m, sub, br, name) => {
      if (sub != null) { const r = evalExpr(s, sub, ctx); return Array.isArray(r) ? r.map(str1).join(" ") : str1(r); }
      let v = getVar(s, name, ctx);
      const props = m.slice(1 + br.length + name.length + (br ? 1 : 0));
      return v == null ? "" : props ? m.replace(/^\$\{?[\w:]+\}?/, String(v)) : Array.isArray(v) ? v.map(str1).join(" ") : str1(v);
    });
  }
  const str1 = (v) => (v == null ? "" : typeof v === "boolean" ? (v ? "True" : "False") : typeof v === "object" ? (v.Name != null ? String(v.Name) : JSON.stringify(v)) : String(v));
  /** The -f format operator: "{0:N1} GB" -f 23.8 */
  function fmtOp(fmt, args) {
    return String(fmt).replace(/\{(\d+)(?::([A-Za-z])(\d*))?\}/g, (m, i, t, d) => {
      const v = args[Number(i)];
      if (!t) return str1(v);
      const n = Number(v), dp = d === "" ? 2 : Number(d);
      if (/[Nn]/.test(t)) return n.toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp });
      if (/[Ff]/.test(t)) return n.toFixed(dp);
      if (/[Pp]/.test(t)) return (n * 100).toFixed(dp) + " %";
      return str1(v);
    });
  }
  /** Evaluate a value: literal, variable, property access, array, subexpression or a pipeline in (). */
  function value(s, tok, ctx) {
    if (!tok) return null;
    if (tok.q === "'") return tok.v;
    if (tok.q === '"') return interp(s, tok.v, ctx);
    if (tok.sb) return { __sb: tok.v };
    if (tok.sub) { const r = tok.at ? runPipeline(s, tok.v, ctx) : evalExpr(s, tok.v, ctx); return r; }
    let v = tok.v;
    if (/^-?\d+(\.\d+)?(kb|mb|gb)?$/i.test(v)) { const n = parseFloat(v); const u = (v.match(/(kb|mb|gb)$/i) || [""])[0].toLowerCase(); return n * (u === "kb" ? 1024 : u === "mb" ? 1048576 : u === "gb" ? 1073741824 : 1); }
    const m = v.match(/^\$([\w:]+)((?:\.\w+|\[\d+\])*)$/);
    if (m) { let o = getVar(s, m[1], ctx); (m[2].match(/\.\w+|\[\d+\]/g) || []).forEach((p) => { o = p.startsWith(".") ? prop(o, p.slice(1)) : Array.isArray(o) ? o[Number(p.slice(1, -1))] : o; }); return o; }
    return v;
  }
  /** A small expression evaluator: comparisons, -and/-or/-not, + - * /, properties. */
  function evalExpr(s, src, ctx) {
    src = String(src).trim();
    if (!src) return null;
    if (/^[A-Za-z]+-[A-Za-z]+/.test(src) || /^(ls|dir|cd|cat|gci|gsv|gps|ps)\b/.test(src)) return runPipeline(s, src, ctx);
    { const parts = splitOp(src, "-f"); if (parts.length === 2) return fmtOp(evalExpr(s, parts[0], ctx), asList(evalExpr(s, parts[1], ctx))); }
    for (const op of ["-or", "-and"]) { const parts = splitOp(src, op); if (parts.length > 1) return op === "-or" ? parts.some((p) => truthy(evalExpr(s, p, ctx))) : parts.every((p) => truthy(evalExpr(s, p, ctx))); }
    if (/^(-not\s+|!)/i.test(src)) return !truthy(evalExpr(s, src.replace(/^(-not\s+|!)/i, ""), ctx));
    const toks = tokenize(src);
    const opIdx = toks.findIndex((t) => !t.q && /^-(eq|ne|gt|ge|lt|le|like|notlike|match|notmatch|contains|notcontains|in|ceq|ieq)$/i.test(t.v));
    if (opIdx > 0) {
      const a = valueOf(s, toks.slice(0, opIdx), ctx), b = valueOf(s, toks.slice(opIdx + 1), ctx), op = toks[opIdx].v.toLowerCase().replace(/^-[ci]/, "-");
      const cmp = (x, y) => { const nx = Number(x), ny = Number(y); return !isNaN(nx) && !isNaN(ny) && x !== "" && y !== "" ? nx - ny : String(x).toLowerCase().localeCompare(String(y).toLowerCase()); };
      const like = (x, pat) => new RegExp("^" + String(pat).replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$", "i").test(String(x));
      const test = (x) => ({ "-eq": () => cmp(x, b) === 0, "-ne": () => cmp(x, b) !== 0, "-gt": () => cmp(x, b) > 0, "-ge": () => cmp(x, b) >= 0, "-lt": () => cmp(x, b) < 0, "-le": () => cmp(x, b) <= 0, "-like": () => like(x, b), "-notlike": () => !like(x, b), "-match": () => new RegExp(b, "i").test(String(x)), "-notmatch": () => !new RegExp(b, "i").test(String(x)), "-contains": () => [].concat(x).some((y) => cmp(y, b) === 0), "-notcontains": () => ![].concat(x).some((y) => cmp(y, b) === 0), "-in": () => [].concat(b).some((y) => cmp(x, y) === 0) }[op] || (() => false))();
      if (Array.isArray(a) && !["-contains", "-notcontains"].includes(op)) return a.filter(test);
      return test(a);
    }
    return valueOf(s, toks, ctx);
  }
  function splitOp(src, op) { const out = []; let cur = "", q = null, d = 0; const re = new RegExp("^\\s" + op + "\\s", "i"); for (let i = 0; i < src.length; i++) { const c = src[i]; if (q) { cur += c; if (c === q) q = null; continue; } if (c === "'" || c === '"') { q = c; cur += c; continue; } if (c === "(" || c === "{") d++; if (c === ")" || c === "}") d--; if (!d && re.test(src.slice(i, i + op.length + 2))) { out.push(cur); cur = ""; i += op.length; continue; } cur += c; } out.push(cur); return out.map((x) => x.trim()); }
  const truthy = (v) => (Array.isArray(v) ? v.length > 0 : !!v && v !== "0");
  function valueOf(s, toks, ctx) {
    toks = toks.filter((t) => t);
    if (!toks.length) return null;
    // arrays a, b, c
    if (toks.some((t) => t.comma)) { const items = []; let cur = []; toks.forEach((t) => { if (t.comma) { items.push(valueOf(s, cur, ctx)); cur = []; } else cur.push(t); }); items.push(valueOf(s, cur, ctx)); return items; }
    if (toks.length === 3 && !toks[1].q && /^[+\-*/]$/.test(toks[1].v)) { const a = value(s, toks[0], ctx), b = value(s, toks[2], ctx); return toks[1].v === "+" ? (typeof a === "number" && typeof b === "number" ? a + b : Array.isArray(a) ? a.concat(b) : String(a) + String(b)) : toks[1].v === "-" ? a - b : toks[1].v === "*" ? a * b : a / b; }
    if (toks.length === 1 && !toks[0].q && /^\d+\.\.\d+$/.test(toks[0].v)) { const [a, b] = toks[0].v.split("..").map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); }
    if (toks.length === 1 && toks[0].sub && /^[\d\s.+\-*/()]+$/.test(toks[0].v)) { try { return Function("return (" + toks[0].v + ")")(); } catch (e) { return null; } }
    if (toks.length === 1 && !toks[0].q && /^[\d\s.+\-*/()]+$/.test(toks[0].v) && /[+\-*/]/.test(toks[0].v.slice(1))) { try { return Function("return (" + toks[0].v + ")")(); } catch (e) { return null; } }
    if (toks.length === 2 && toks[0].sub && /^\.\w+$/.test(toks[1].v)) return prop(value(s, toks[0], ctx), toks[1].v.slice(1));
    return value(s, toks[0], ctx);
  }

  // ---------- formatting ----------
  const DEFAULTS = {
    Process: ["Handles", "WS(M)", "CPU(s)", "Id", "ProcessName"], Service: ["Status", "Name", "DisplayName"], LocalUser: ["Name", "Enabled", "Description"], LocalGroup: ["Name", "Description"],
    LocalGroupMember: ["ObjectClass", "Name", "PrincipalSource"], EventLogRecord: ["TimeCreated", "Id", "LevelDisplayName", "Message"], NetIPAddress: ["IPAddress", "InterfaceAlias", "PrefixLength", "PrefixOrigin"],
    Printer: ["Name", "ComputerName", "Type", "DriverName", "PortName"], PrintJob: ["Id", "ComputerName", "PrinterName", "DocumentName", "SubmittedTime", "JobStatus"], DnsRecord: ["Name", "Type", "TTL", "Section", "IPAddress"],
    Volume: ["DriveLetter", "FriendlyName", "FileSystemType", "HealthStatus", "SizeRemaining", "Size"], Command: ["CommandType", "Name", "Version", "Source"], Alias: ["CommandType", "Name"], HotFix: ["Source", "Description", "HotFixID", "InstalledBy", "InstalledOn"],
  };
  const LIST_TYPES = ["Measure", "TestNet", "OS", "ComputerSystem", "Ping"];
  function cell(o, col) {
    if (col === "WS(M)") return (o.WS / 1048576).toFixed(2);
    if (col === "CPU(s)") return o.CPU == null ? "" : Number(o.CPU).toFixed(2);
    if (col === "ProcessName") return o.Name;
    const v = prop(o, col);
    if (v == null) return "";
    if (typeof v === "boolean") return v ? "True" : "False";
    if (Array.isArray(v)) return "{" + v.join(", ") + "}";
    if (typeof v === "number" && !Number.isInteger(v)) return String(Math.round(v * 100) / 100);
    return String(v);
  }
  function fmtTable(items, cols, autosize) {
    if (!items.length) return "";
    cols = cols || DEFAULTS[items[0].__t] || Object.keys(items[0]).filter((k) => !k.startsWith("__") && k !== "jobs");
    const rows = items.map((o) => cols.map((c) => cell(o, c)));
    const w = cols.map((c, i) => Math.min(autosize ? 200 : 60, Math.max(c.length, ...rows.map((r) => r[i].length))));
    const num = cols.map((c, i) => rows.every((r) => r[i] === "" || /^-?[\d.]+$/.test(r[i])));
    const pad = (v, i) => (v.length > w[i] ? v.slice(0, w[i] - 1) + "…" : num[i] ? v.padStart(w[i]) : v.padEnd(w[i]));
    return "\n" + B + CYN + cols.map((c, i) => (num[i] ? c.padStart(w[i]) : c.padEnd(w[i]))).join(" ") + OFF + "\n" + B + CYN + cols.map((c, i) => (num[i] ? "-".repeat(c.length).padStart(w[i]) : "-".repeat(c.length).padEnd(w[i]))).join(" ") + OFF + "\n" + rows.map((r) => r.map(pad).join(" ").replace(/\s+$/, "")).join("\n") + "\n";
  }
  function fmtList(items, cols) {
    return "\n" + items.map((o) => { const cs = cols && cols[0] !== "*" ? cols : Object.keys(o).filter((k) => !k.startsWith("__") && k !== "jobs"); const w = Math.max(...cs.map((c) => c.length)); return cs.map((c) => B + CYN + c.padEnd(w) + OFF + " : " + cell(o, c)).join("\n"); }).join("\n\n") + "\n";
  }
  function render(items) {
    if (!items.length) return "";
    const text = items.filter((o) => o == null || typeof o !== "object" || o.__fmt);
    if (text.length === items.length) return items.map((o) => (o && o.__fmt ? o.__fmt : o == null ? "" : typeof o === "boolean" ? (o ? "True" : "False") : String(o))).join("\n");
    const out = []; let group = [];
    const flush = () => { if (!group.length) return; const t = group[0].__t; if (t === "FileInfo" || t === "DirectoryInfo") out.push(fmtDir(group)); else if (t === "EventLogRecord") out.push(fmtEvents(group)); else if (LIST_TYPES.includes(t) || (!DEFAULTS[t] && Object.keys(group[0]).filter((k) => !k.startsWith("__")).length > 5)) out.push(fmtList(group)); else out.push(fmtTable(group)); group = []; };
    items.forEach((o) => { if (o == null || typeof o !== "object" || o.__fmt) { flush(); out.push(o && o.__fmt ? o.__fmt : o == null ? "" : String(o)); return; } if (group.length && group[0].__t !== o.__t) flush(); group.push(o); });
    flush();
    return out.join("\n").replace(/\n+$/, "");
  }
  function fmtDir(items) {
    const byDir = {};
    items.forEach((o) => (byDir[o.Directory] = byDir[o.Directory] || []).push(o));
    return Object.entries(byDir).map(([d, list]) => "\n    " + B + "Directory: " + OFF + d + "\n\n" + B + CYN + "Mode                 LastWriteTime         Length Name" + OFF + "\n" + B + CYN + "----                 -------------         ------ ----" + OFF + "\n" + list.map((o) => o.Mode.padEnd(15) + o.LastWriteTime.padStart(20) + String(o.Length == null ? "" : o.Length).padStart(15) + " " + (o.PSIsContainer ? "\x1b[44;1m" + o.Name + OFF : /\.(exe|ps1|bat|cmd)$/i.test(o.Name) ? GRN + o.Name + OFF : o.Name)).join("\n")).join("\n") + "\n";
  }
  function fmtEvents(items) {
    return "\n   " + B + "ProviderName: " + OFF + items[0].ProviderName + "\n\n" + B + CYN + "TimeCreated                     Id LevelDisplayName Message" + OFF + "\n" + B + CYN + "-----------                     -- ---------------- -------" + OFF + "\n" + items.map((e) => e.TimeCreated.padEnd(26) + String(e.Id).padStart(7) + " " + e.LevelDisplayName.padEnd(16) + " " + e.Message.slice(0, 60) + (e.Message.length > 60 ? "…" : "")).join("\n") + "\n";
  }
  const fmtLine = (t) => ({ __fmt: t });

  // ---------- commands ----------
  const ALIAS = { ls: "Get-ChildItem", dir: "Get-ChildItem", gci: "Get-ChildItem", cd: "Set-Location", sl: "Set-Location", chdir: "Set-Location", pwd: "Get-Location", gl: "Get-Location", cat: "Get-Content", gc: "Get-Content", type: "Get-Content", mkdir: "New-Item -ItemType Directory", md: "New-Item -ItemType Directory", ni: "New-Item", rm: "Remove-Item", del: "Remove-Item", erase: "Remove-Item", rmdir: "Remove-Item", ri: "Remove-Item", cp: "Copy-Item", copy: "Copy-Item", cpi: "Copy-Item", mv: "Move-Item", move: "Move-Item", mi: "Move-Item", ren: "Rename-Item", rni: "Rename-Item", cls: "Clear-Host", clear: "Clear-Host", echo: "Write-Output", write: "Write-Output", ps: "Get-Process", gps: "Get-Process", kill: "Stop-Process", spps: "Stop-Process", gsv: "Get-Service", sasv: "Start-Service", spsv: "Stop-Service", where: "Where-Object", "?": "Where-Object", "%": "ForEach-Object", foreach: "ForEach-Object", select: "Select-Object", sort: "Sort-Object", measure: "Measure-Object", ft: "Format-Table", fl: "Format-List", gm: "Get-Member", group: "Group-Object", tnc: "Test-NetConnection", gcm: "Get-Command", man: "Get-Help", help: "Get-Help", sc: "Set-Content", ac: "Add-Content", iex: "Invoke-Expression", h: "Get-History", history: "Get-History", sls: "Select-String", gal: "Get-Alias", "start": "Start-Process", saps: "Start-Process", epcsv: "Export-Csv", ipcsv: "Import-Csv", gwmi: "Get-CimInstance", gcim: "Get-CimInstance", tee: "Tee-Object" };
  const NEEDS_ADMIN = ["Start-Service", "Stop-Service", "Restart-Service", "Set-Service", "New-LocalUser", "Add-LocalGroupMember", "Remove-LocalGroupMember", "Disable-LocalUser", "Enable-LocalUser", "Remove-LocalUser", "Clear-DnsClientCache", "Remove-PrintJob", "Set-NetIPInterface", "Set-DnsClientServerAddress", "Restart-Computer"];
  const HELP = {
    "Get-ChildItem": "Lists the items (files and folders) in a location. Aliases: ls, dir, gci.\n    Get-ChildItem [-Path] PATH [-Filter *.txt] [-Recurse] [-File] [-Directory] [-Force]",
    "Set-Location": "Changes the current folder. Aliases: cd, sl.\n    Set-Location [-Path] PATH",
    "Get-Process": "Gets the processes running on this computer. Aliases: ps, gps.\n    Get-Process [[-Name] NAME]",
    "Get-Service": "Gets the services on this computer. Alias: gsv.\n    Get-Service [[-Name] NAME]",
    "Where-Object": "Keeps only the objects that match a condition. Aliases: where, ?\n    ... | Where-Object { $_.Status -eq 'Running' }\n    ... | Where-Object Status -eq Running",
    "Select-Object": "Picks properties or the first/last few objects. Alias: select.\n    ... | Select-Object Name, CPU\n    ... | Select-Object -First 5",
    "Sort-Object": "Sorts objects by a property. Alias: sort.\n    ... | Sort-Object CPU -Descending",
    "Get-WinEvent": "Gets events from the Windows event logs.\n    Get-WinEvent -LogName System -MaxEvents 10\n    Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4625}",
    "Test-NetConnection": "Tests a network connection: ping, and optionally a TCP port. Alias: tnc.\n    Test-NetConnection fs01 -Port 445",
    "Restart-Service": "Stops and starts a service. Needs an Administrator window.\n    Restart-Service -Name Spooler",
  };

  function bindArgs(toks, s, ctx) {
    const named = {}, pos = [];
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      if (!t.q && !t.sb && !t.sub && /^-[A-Za-z][\w]*:?$/.test(t.v) && !/^-\d/.test(t.v)) {
        const name = t.v.replace(/^-/, "").replace(/:$/, "").toLowerCase();
        const nxt = toks[i + 1];
        if (nxt && (nxt.q || nxt.sb || nxt.sub || !/^-[A-Za-z]/.test(nxt.v)) && !SWITCHES.includes(name)) {
          // gather a comma list
          const vals = [value(s, nxt, ctx)]; i++;
          while (toks[i + 1] && toks[i + 1].comma && toks[i + 2]) { vals.push(value(s, toks[i + 2], ctx)); i += 2; }
          named[name] = vals.length > 1 ? vals : vals[0];
        } else named[name] = true;
      } else if (t.comma) { if (pos.length) { const last = pos.pop(); pos.push([].concat(last, value(s, toks[++i], ctx))); } }
      else pos.push(value(s, t, ctx));
    }
    return { named, pos };
  }
  const SWITCHES = ["recurse", "force", "file", "directory", "descending", "unique", "notypeinformation", "append", "sum", "average", "maximum", "minimum", "line", "word", "autosize", "examples", "full", "detailed", "noprofile", "passthru", "wait", "confirm", "whatif", "informationlevel", "quiet", "all", "simplematch", "casesensitive", "nopassword", "erroraction", "raw", "asstring", "ascending", "noenumerate", "online"];
  const arg = (b, names, posIdx) => { for (const n of [].concat(names)) if (b.named[n.toLowerCase()] !== undefined) return b.named[n.toLowerCase()]; return posIdx != null ? b.pos[posIdx] : undefined; };
  const sw = (b, n) => !!b.named[n.toLowerCase()];
  const err = (cmd, msg) => ({ err: cmd + ": " + msg });
  const asList = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
  const likeRx = (p) => new RegExp("^" + String(p).replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$", "i");
  const runSb = (s, sb, item, ctx) => { const c2 = Object.assign({}, ctx, { item }); return evalBlock(s, sb.__sb, c2); };

  function cmdRun(s, name, toks, input, ctx) {
    const b = bindArgs(toks, s, ctx);
    const N = name.toLowerCase();
    const canon = Object.keys(COMMANDS).find((k) => k.toLowerCase() === N);
    if (!canon) {
      if (/^\.\\|^\.\/|\.ps1$/i.test(name)) return runScript(s, name, b, ctx);
      return { err: name + ": The term '" + name + "' is not recognized as a name of a cmdlet, function, script file, or executable program.\nCheck the spelling of the name, or if a path was included, verify that the path is correct and try again." };
    }
    if (NEEDS_ADMIN.includes(canon) && !s.admin) return { err: canon + ": " + (canon.includes("Service") ? "Service '" + (arg(b, "name", 0) || "") + "' cannot be " + (canon.startsWith("Stop") ? "stopped" : canon.startsWith("Start") ? "started" : "changed") + " due to the following error: Cannot open " + (arg(b, "name", 0) || "") + " service on computer '.'." : "Access denied.") + "\n" + DIM + "(This needs an Administrator window. Open one with: Start-Process pwsh -Verb RunAs)" + OFF };
    return COMMANDS[canon](s, b, input, ctx, canon);
  }

  const procs = (s) => s.procs.map((p) => Object.assign({}, p));
  const svc = (s, n) => s.services.find((x) => x.Name.toLowerCase() === String(n).toLowerCase() || x.DisplayName.toLowerCase() === String(n).toLowerCase());
  const resolveHost = (s, h) => {
    h = String(h || "").toLowerCase();
    const corp = { dc01: "10.0.0.10", "dc01.corp.local": "10.0.0.10", fs01: "10.0.8.21", "fs01.corp.local": "10.0.8.21", print01: "10.0.8.30", "print01.corp.local": "10.0.8.30", "intranet.corp.local": "10.0.8.40", intranet: "10.0.8.40" };
    const pub = { "google.com": "142.250.190.78", "www.google.com": "142.250.190.78", "microsoft.com": "20.70.246.20", "portal.azure.com": "13.107.246.71", "login.microsoftonline.com": "20.190.151.6" };
    if (/^\d+\.\d+\.\d+\.\d+$/.test(h)) return h;
    if (h === "localhost") return "127.0.0.1";
    if (s.net.apipa) return null;
    if (corp[h]) return s.net.dnsOk ? corp[h] : null;
    return pub[h] || null;
  };
  const reachable = (s, ip) => { if (!ip) return false; if (ip === "127.0.0.1") return true; if (s.net.apipa) return false; if (ip === "10.0.8.21" && !s.net.fs01) return false; return true; };

  const COMMANDS = {
    "Get-Help": (s, b) => { const t = arg(b, "name", 0); if (!t) return [fmtLine("Get-Help shows how a command works. Try: Get-Help Get-Service -Examples\nFind commands with Get-Command, e.g. Get-Command -Noun Service\nCommands are Verb-Noun: Get-, Set-, New-, Remove-, Start-, Stop-, Test-")]; const canon = Object.keys(COMMANDS).find((k) => k.toLowerCase() === String(ALIAS[String(t).toLowerCase()] || t).toLowerCase()); if (!canon) return { err: "Get-Help: Get-Help could not find " + t + " in a help file in this session." }; return [fmtLine("\nNAME\n    " + canon + "\n\nSYNOPSIS\n    " + (HELP[canon] || "Run " + canon + " to try it. Pipe it to Get-Member to see its properties.") + "\n\nALIASES\n    " + (Object.entries(ALIAS).filter(([, v]) => v === canon).map(([k]) => k).join(", ") || "None"))]; },
    "Get-Command": (s, b) => { const verb = arg(b, "verb"), noun = arg(b, "noun"), name = arg(b, "name", 0); return Object.keys(COMMANDS).filter((k) => (!verb || likeRx(verb).test(k.split("-")[0])) && (!noun || likeRx(noun).test(k.split("-").slice(1).join("-"))) && (!name || likeRx(name).test(k))).sort().map((k) => ({ __t: "Command", CommandType: /^[a-z]+$/.test(k) ? "Application" : "Cmdlet", Name: k, Version: /^[a-z]+$/.test(k) ? "10.0.26100" : "7.0.0.0", Source: /^[a-z]+$/.test(k) ? "C:\\WINDOWS\\system32\\" + k + ".exe" : /Net|Dns/.test(k) ? "NetTCPIP" : /Local/.test(k) ? "Microsoft.PowerShell.LocalAccounts" : "Microsoft.PowerShell.Management" })); },
    "Get-Alias": (s, b) => { const n = arg(b, "name", 0); return Object.entries(ALIAS).filter(([k]) => !n || likeRx(n).test(k)).map(([k, v]) => ({ __t: "Alias", CommandType: "Alias", Name: k + " -> " + v })); },
    "Get-Member": (s, b, input) => { const o = input.find((x) => x && typeof x === "object"); if (!o) return [fmtLine("\n   TypeName: System.String\n\nName      MemberType Definition\n----      ---------- ----------\nLength    Property   int Length {get;}\nToUpper   Method     string ToUpper()\nSplit     Method     string[] Split(char separator)")]; const tn = { Process: "System.Diagnostics.Process", Service: "System.ServiceProcess.ServiceController", FileInfo: "System.IO.FileInfo", DirectoryInfo: "System.IO.DirectoryInfo", EventLogRecord: "System.Diagnostics.Eventing.Reader.EventLogRecord", LocalUser: "Microsoft.PowerShell.Commands.LocalUser" }[o.__t] || "System.Management.Automation.PSCustomObject"; const methods = { Process: ["Kill", "Refresh", "WaitForExit"], Service: ["Start", "Stop", "Refresh"], FileInfo: ["CopyTo", "Delete", "MoveTo"] }[o.__t] || []; return [fmtLine("\n   TypeName: " + tn + "\n\n" + B + CYN + "Name".padEnd(18) + "MemberType Definition" + OFF + "\n" + B + CYN + "----".padEnd(18) + "---------- ----------" + OFF + "\n" + methods.map((m) => m.padEnd(18) + "Method     void " + m + "()").concat(Object.keys(o).filter((k) => !k.startsWith("__") && k !== "jobs").sort().map((k) => k.padEnd(18) + "Property   " + (typeof o[k] === "number" ? "int" : typeof o[k] === "boolean" ? "bool" : "string") + " " + k + " {get;}")).join("\n"))]; },
    "Get-Location": (s) => [fmtLine("\n" + B + CYN + "Path" + OFF + "\n" + B + CYN + "----" + OFF + "\n" + realPath(s, s.cwd) + "\n")],
    "Set-Location": (s, b) => { const p = arg(b, "path", 0); const target = p == null ? HOME : norm(s, p); const n = stat(s, target); if (!n) return err("Set-Location", "Cannot find path '" + target + "' because it does not exist."); if (n.type !== "dir") return err("Set-Location", "Cannot find path '" + target + "' because it is a file."); s.cwd = realPath(s, target); return []; },
    "Get-ChildItem": (s, b) => {
      let p = arg(b, ["path", "literalpath"], 0); let filter = arg(b, ["filter", "include"]);
      if (p && /[*?]/.test(String(p).split("\\").pop()) && !filter) { [p, filter] = splitGlob(p); }
      const base = norm(s, p || "."), n = stat(s, base);
      if (!n) return err("Get-ChildItem", "Cannot find path '" + base + "' because it does not exist.");
      if (n.type === "file") return [fileObj(s, realPath(s, base), n, realPath(s, base).split("\\").pop())];
      const out = [], rx = filter ? likeRx(filter) : null;
      const walk = (node, path, depth) => { Object.keys(node.children).sort((a, c) => (node.children[c].type === "dir") - (node.children[a].type === "dir") || a.localeCompare(c)).forEach((k) => { const c = node.children[k]; if (k.startsWith(".") && !sw(b, "force")) return; if (k === "AppData" && !sw(b, "force") && depth === 0 && !p) return; const full = (path.endsWith("\\") ? path : path + "\\") + k; const okType = sw(b, "file") ? c.type === "file" : sw(b, "directory") ? c.type === "dir" : true; if (okType && (!rx || rx.test(k))) out.push(fileObj(s, full, c, k)); if (c.type === "dir" && sw(b, "recurse")) walk(c, full, depth + 1); }); };
      walk(n, realPath(s, base), 0);
      return out;
    },
    "New-Item": (s, b) => {
      const type = String(arg(b, "itemtype") || "File").toLowerCase();
      let p = arg(b, "path", 0); const nm = arg(b, "name");
      if (nm) p = (p ? p : ".") + "\\" + nm;
      if (!p) return err("New-Item", "Cannot bind argument to parameter 'Path' because it is null.");
      const full = norm(s, p);
      if (stat(s, full) && !sw(b, "force")) return err("New-Item", "An item with the specified name " + full + " already exists.");
      const { parent, name } = parentOf(s, full);
      if (!parent) return err("New-Item", "Could not find a part of the path '" + full + "'.");
      if (protectedPath(s, full)) return err("New-Item", "Access to the path '" + full + "' is denied.");
      parent.children[name] = type.startsWith("dir") ? dir({}) : file(arg(b, "value") != null ? String(arg(b, "value")) + "\n" : "", "11/29/2026  9:41 AM");
      parent.children[name].t = "11/29/2026  9:41 AM";
      return [fileObj(s, realPath(s, full), parent.children[name], name)];
    },
    "Remove-Item": (s, b) => {
      const paths = asList(arg(b, ["path", "literalpath"], 0));
      if (!paths.length) return err("Remove-Item", "Cannot bind argument to parameter 'Path' because it is null.");
      for (const p of paths) {
        const last = String(p).split("\\").pop();
        if (/[*?]/.test(last)) { const dirP = splitGlob(p)[0]; const d = stat(s, dirP); if (!d) return err("Remove-Item", "Cannot find path '" + norm(s, dirP) + "' because it does not exist."); Object.keys(d.children).filter((k) => likeRx(last).test(k)).forEach((k) => { if (d.children[k].type === "file" || sw(b, "recurse")) delete d.children[k]; }); continue; }
        const full = norm(s, p), n = stat(s, full);
        if (!n) return err("Remove-Item", "Cannot find path '" + full + "' because it does not exist.");
        if (protectedPath(s, full)) return err("Remove-Item", "Access to the path '" + full + "' is denied.");
        if (n.type === "dir" && Object.keys(n.children).length && !sw(b, "recurse")) return err("Remove-Item", "The item at " + full + " has children and the Recurse parameter was not specified. " + DIM + "(Add -Recurse to delete the folder and everything in it.)" + OFF);
        const { parent, name } = parentOf(s, full);
        delete parent.children[Object.keys(parent.children).find((k) => k.toLowerCase() === name.toLowerCase())];
      }
      return [];
    },
    "Copy-Item": (s, b) => moveCopy(s, b, false),
    "Move-Item": (s, b) => moveCopy(s, b, true),
    "Rename-Item": (s, b) => { const p = arg(b, "path", 0), nn = arg(b, "newname", 1); const n = stat(s, p); if (!n) return err("Rename-Item", "Cannot rename because item at '" + norm(s, p) + "' does not exist."); const { parent, name } = parentOf(s, p); const key = Object.keys(parent.children).find((k) => k.toLowerCase() === name.toLowerCase()); parent.children[nn] = n; delete parent.children[key]; return []; },
    "Get-Content": (s, b, input) => {
      const p = arg(b, "path", 0);
      const n = stat(s, p);
      if (!n) return err("Get-Content", "Cannot find path '" + norm(s, p) + "' because it does not exist.");
      if (n.type === "dir") return err("Get-Content", "Unable to get content because it is a directory: '" + norm(s, p) + "'. Please use 'Get-ChildItem' instead.");
      s.lastRead = norm(s, p).toLowerCase();
      if (sw(b, "raw")) return [n.content];
      let lines = n.content.replace(/\n$/, "").split("\n");
      const tail = arg(b, "tail"), first = arg(b, ["totalcount", "head", "first"]);
      if (tail != null) lines = lines.slice(-Number(tail)); if (first != null) lines = lines.slice(0, Number(first));
      return lines;
    },
    "Set-Content": (s, b, input) => { const v = arg(b, "value", 1); const text = asList(v != null ? v : input).map(str1).join("\n") + "\n"; const e = writeFile(s, arg(b, "path", 0), text); return e ? err("Set-Content", e) : []; },
    "Add-Content": (s, b, input) => { const v = arg(b, "value", 1); const text = asList(v != null ? v : input).map(str1).join("\n") + "\n"; const e = writeFile(s, arg(b, "path", 0), text, true); return e ? err("Add-Content", e) : []; },
    "Out-File": (s, b, input) => { const text = plain(render(input)) + "\n"; const e = writeFile(s, arg(b, ["filepath", "path"], 0), text.replace(/^\n/, ""), sw(b, "append")); return e ? err("Out-File", e) : []; },
    "Out-String": (s, b, input) => [plain(render(input))],
    "Out-Null": () => [],
    "Tee-Object": (s, b, input) => { writeFile(s, arg(b, ["filepath", "path"], 0), plain(render(input)) + "\n"); return input; },
    "Test-Path": (s, b) => [!!stat(s, arg(b, "path", 0))],
    "Clear-Host": () => ({ clear: true }),
    "Write-Output": (s, b, input) => (b.pos.length ? b.pos.flat() : input),
    "Write-Host": (s, b) => [fmtLine((arg(b, "foregroundcolor") ? ({ green: GRN, red: RED, yellow: YEL, cyan: CYN }[String(arg(b, "foregroundcolor")).toLowerCase()] || "") : "") + asList(arg(b, "object", 0)).map(str1).join(" ") + OFF)],
    "Write-Warning": (s, b) => [fmtLine(YEL + "WARNING: " + arg(b, "message", 0) + OFF)],
    "Get-Date": (s, b) => { const f = arg(b, "format"); const d = new Date(); if (f === "yyyy-MM-dd") return [d.toISOString().slice(0, 10)]; return [d.toLocaleString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit", second: "2-digit" })]; },
    "Get-History": (s) => s.history.map((h, i) => fmtLine(String(i + 1).padStart(4) + " " + h)),
    "Get-Process": (s, b) => { const n = arg(b, "name", 0), id = arg(b, "id"); let list = procs(s); if (n) list = list.filter((p) => asList(n).some((x) => likeRx(x).test(p.Name))); if (id != null) list = list.filter((p) => p.Id === Number(id)); if (!list.length) return err("Get-Process", n ? "Cannot find a process with the name \"" + n + "\". Verify the process name and call the cmdlet again." : "Cannot find a process with the process identifier " + id + "."); return list; },
    "Stop-Process": (s, b, input) => {
      const n = arg(b, "name"), id = arg(b, "id", 0);
      let targets = input.filter((o) => o && o.__t === "Process").map((o) => o.Id);
      if (n) targets = s.procs.filter((p) => asList(n).some((x) => likeRx(x).test(p.Name))).map((p) => p.Id);
      if (id != null && !n) targets = asList(id).map(Number);
      if (!targets.length) return err("Stop-Process", "Cannot find a process with the name \"" + (n || id) + "\".");
      for (const t of targets) { const p = s.procs.find((x) => x.Id === t); if (!p) return err("Stop-Process", "Cannot find a process with the process identifier " + t + "."); if ((p.Id < 1000 || ["lsass", "winlogon", "MsMpEng", "System"].includes(p.Name)) && !s.admin) return err("Stop-Process", "Cannot stop process \"" + p.Name + " (" + p.Id + ")\" because of the following error: Access is denied."); }
      s.procs = s.procs.filter((p) => !targets.includes(p.Id));
      return [];
    },
    "Get-Service": (s, b) => { const n = arg(b, ["name", "displayname"], 0); let list = s.services.map((x) => Object.assign({}, x)); if (n) { list = list.filter((x) => asList(n).some((y) => likeRx(y).test(x.Name) || likeRx(y).test(x.DisplayName))); if (!list.length) return err("Get-Service", "Cannot find any service with service name '" + n + "'."); } return list; },
    "Start-Service": (s, b, input) => svcChange(s, b, input, "Running"),
    "Stop-Service": (s, b, input) => svcChange(s, b, input, "Stopped"),
    "Restart-Service": (s, b, input) => svcChange(s, b, input, "Restart"),
    "Set-Service": (s, b) => { const x = svc(s, arg(b, "name", 0)); if (!x) return err("Set-Service", "Service " + arg(b, "name", 0) + " was not found on computer '.'."); const st = arg(b, "startuptype"); if (st) x.StartType = String(st)[0].toUpperCase() + String(st).slice(1); const status = arg(b, "status"); if (status) x.Status = status; return []; },
    "Get-LocalUser": (s, b) => { const n = arg(b, "name", 0); const list = s.users.filter((u) => !n || likeRx(n).test(u.Name)); return list.length ? list.map((u) => Object.assign({}, u)) : err("Get-LocalUser", "User " + n + " was not found."); },
    "New-LocalUser": (s, b) => { const n = arg(b, "name", 0); if (!n) return err("New-LocalUser", "Cannot bind argument to parameter 'Name' because it is null."); if (s.users.some((u) => u.Name.toLowerCase() === String(n).toLowerCase())) return err("New-LocalUser", "User " + n + " already exists."); if (!sw(b, "nopassword") && arg(b, "password") == null) return err("New-LocalUser", "A password is required: use -Password (Read-Host -AsSecureString) or -NoPassword. " + DIM + "(In this lab: New-LocalUser -Name " + n + " -NoPassword)" + OFF); const u = { __t: "LocalUser", Name: n, Enabled: true, Description: arg(b, "description") || "", FullName: arg(b, "fullname") || "" }; s.users.push(u); s.groups.Users.push(n); return [Object.assign({}, u)]; },
    "Disable-LocalUser": (s, b) => { const u = s.users.find((x) => x.Name.toLowerCase() === String(arg(b, "name", 0)).toLowerCase()); if (!u) return err("Disable-LocalUser", "User " + arg(b, "name", 0) + " was not found."); u.Enabled = false; return []; },
    "Enable-LocalUser": (s, b) => { const u = s.users.find((x) => x.Name.toLowerCase() === String(arg(b, "name", 0)).toLowerCase()); if (!u) return err("Enable-LocalUser", "User " + arg(b, "name", 0) + " was not found."); u.Enabled = true; return []; },
    "Remove-LocalUser": (s, b) => { const n = String(arg(b, "name", 0)).toLowerCase(); if (!s.users.some((x) => x.Name.toLowerCase() === n)) return err("Remove-LocalUser", "User " + arg(b, "name", 0) + " was not found."); s.users = s.users.filter((x) => x.Name.toLowerCase() !== n); Object.keys(s.groups).forEach((g) => (s.groups[g] = s.groups[g].filter((m) => m.toLowerCase() !== n))); return []; },
    "Get-LocalGroup": (s, b) => Object.keys(s.groups).filter((g) => !arg(b, "name", 0) || likeRx(arg(b, "name", 0)).test(g)).map((g) => ({ __t: "LocalGroup", Name: g, Description: { Administrators: "Administrators have complete and unrestricted access to the computer/domain", Users: "Users are prevented from making accidental or intentional system-wide changes", "Remote Desktop Users": "Members in this group are granted the right to logon remotely", "Backup Operators": "Backup Operators can override security restrictions for the sole purpose of backing up or restoring files" }[g] || "" })),
    "Get-LocalGroupMember": (s, b) => { const g = Object.keys(s.groups).find((x) => x.toLowerCase() === String(arg(b, ["group", "name"], 0)).toLowerCase()); if (!g) return err("Get-LocalGroupMember", "Group " + arg(b, ["group", "name"], 0) + " was not found."); return s.groups[g].map((m) => ({ __t: "LocalGroupMember", ObjectClass: m.includes("Admins") || m.includes("Users") ? "Group" : "User", Name: m.includes("\\") ? m : s.host + "\\" + m, PrincipalSource: m.includes("\\") ? "ActiveDirectory" : "Local" })); },
    "Add-LocalGroupMember": (s, b) => { const g = Object.keys(s.groups).find((x) => x.toLowerCase() === String(arg(b, ["group", "name"], 0)).toLowerCase()); const m = arg(b, "member", 1); if (!g) return err("Add-LocalGroupMember", "Group " + arg(b, ["group", "name"], 0) + " was not found."); for (const x of asList(m)) { if (!s.users.some((u) => u.Name.toLowerCase() === String(x).toLowerCase()) && !String(x).includes("\\")) return err("Add-LocalGroupMember", "Principal " + x + " was not found."); if (s.groups[g].some((y) => y.toLowerCase() === String(x).toLowerCase())) return err("Add-LocalGroupMember", s.host + "\\" + x + " is already a member of group " + g + "."); s.groups[g].push(String(x)); } return []; },
    "Remove-LocalGroupMember": (s, b) => { const g = Object.keys(s.groups).find((x) => x.toLowerCase() === String(arg(b, ["group", "name"], 0)).toLowerCase()); if (!g) return err("Remove-LocalGroupMember", "Group not found."); const m = String(arg(b, "member", 1)).toLowerCase(); s.groups[g] = s.groups[g].filter((y) => y.toLowerCase() !== m); return []; },
    "Get-WinEvent": (s, b) => {
      let log = arg(b, "logname", 0), id = null, level = null;
      const fh = arg(b, "filterhashtable");
      if (fh && fh.__sb != null) { const kv = {}; fh.__sb.split(";").forEach((p) => { const m = p.match(/(\w+)\s*=\s*['"]?([^'"]+)['"]?/); if (m) kv[m[1].toLowerCase()] = m[2].trim(); }); log = kv.logname; id = kv.id ? Number(kv.id) : null; level = kv.level ? Number(kv.level) : null; }
      if (!log) return err("Get-WinEvent", "Specify -LogName (System, Application, Security) or -FilterHashtable @{LogName='System'}");
      const L = String(log).toLowerCase();
      if (L === "security" && !s.admin) return err("Get-WinEvent", "Could not retrieve information about the Security log. Error: Attempted to perform an unauthorized operation.\n" + DIM + "(Reading the Security log needs an Administrator window.)" + OFF);
      let list = s.events.filter((e) => e.LogName.toLowerCase() === L).slice().reverse();
      if (!list.length && !["system", "application", "security"].includes(L)) return err("Get-WinEvent", "There is not an event log on the localhost computer that matches \"" + log + "\".");
      if (id != null) list = list.filter((e) => e.Id === id);
      if (level != null) list = list.filter((e) => ({ 1: "Critical", 2: "Error", 3: "Warning", 4: "Information" }[level] === e.LevelDisplayName));
      const max = arg(b, "maxevents"); if (max != null) list = list.slice(0, Number(max));
      if (!list.length) return err("Get-WinEvent", "No events were found that match the specified selection criteria.");
      return list.map((e) => Object.assign({}, e));
    },
    "Get-EventLog": (s, b) => { const log = arg(b, "logname", 0); let list = s.events.filter((e) => e.LogName.toLowerCase() === String(log).toLowerCase()).slice().reverse(); const et = arg(b, "entrytype"); if (et) list = list.filter((e) => e.LevelDisplayName.toLowerCase() === String(et).toLowerCase() || (String(et).toLowerCase() === "error" && e.LevelDisplayName === "Critical")); const n = arg(b, "newest"); if (n) list = list.slice(0, Number(n)); return list.map((e) => ({ __t: "EventLogEntry", Index: 9000 + e.Id, Time: e.TimeCreated, EntryType: e.LevelDisplayName, Source: e.ProviderName, InstanceID: e.Id, Message: e.Message })); },
    "Get-NetIPAddress": (s, b) => { const fam = String(arg(b, "addressfamily") || "").toLowerCase(); const v4 = [{ __t: "NetIPAddress", IPAddress: s.net.apipa ? "169.254.48.211" : s.net.ip, InterfaceAlias: "Ethernet", PrefixLength: s.net.apipa ? 16 : s.net.prefix, PrefixOrigin: s.net.apipa ? "WellKnown" : s.net.dhcp ? "Dhcp" : "Manual", AddressFamily: "IPv4" }, { __t: "NetIPAddress", IPAddress: "127.0.0.1", InterfaceAlias: "Loopback Pseudo-Interface 1", PrefixLength: 8, PrefixOrigin: "WellKnown", AddressFamily: "IPv4" }]; const v6 = [{ __t: "NetIPAddress", IPAddress: "fe80::8d2b:41c7:2e19:5a11%12", InterfaceAlias: "Ethernet", PrefixLength: 64, PrefixOrigin: "WellKnown", AddressFamily: "IPv6" }]; return fam === "ipv4" ? v4 : fam === "ipv6" ? v6 : v4.concat(v6); },
    "Get-NetAdapter": (s) => [{ __t: "NetAdapter", Name: "Ethernet", InterfaceDescription: "Intel(R) Ethernet Connection (17) I219-LM", ifIndex: 12, Status: "Up", MacAddress: "3C-52-82-4A-1B-2C", LinkSpeed: "1 Gbps" }, { __t: "NetAdapter", Name: "Wi-Fi", InterfaceDescription: "Intel(R) Wi-Fi 6E AX211 160MHz", ifIndex: 18, Status: "Disconnected", MacAddress: "A4-C3-F0-11-22-33", LinkSpeed: "0 bps" }],
    "Get-NetIPConfiguration": (s) => [fmtLine("\nInterfaceAlias       : Ethernet\nInterfaceIndex       : 12\nInterfaceDescription : Intel(R) Ethernet Connection (17) I219-LM\nIPv4Address          : " + (s.net.apipa ? "169.254.48.211" : s.net.ip) + "\nIPv4DefaultGateway   : " + (s.net.apipa ? "" : s.net.gw) + "\nDNSServer            : " + s.net.dns.join("\n                       ") + "\n")],
    "Get-DnsClientServerAddress": (s, b) => [{ __t: "DnsServer", InterfaceAlias: "Ethernet", AddressFamily: "IPv4", ServerAddresses: s.net.dns.slice() }],
    "Set-DnsClientServerAddress": (s, b) => { s.net.dns = asList(arg(b, "serveraddresses")); s.net.dnsOk = s.net.dns.includes("10.0.0.10") || s.net.dns.includes("10.0.0.11"); return []; },
    "Clear-DnsClientCache": (s) => { s.net.cache = false; return []; },
    "Resolve-DnsName": (s, b) => { const n = arg(b, "name", 0); const ip = resolveHost(s, n); if (!ip) return err("Resolve-DnsName", n + " : " + (s.net.dnsOk && !s.net.apipa ? "DNS name does not exist" : "This operation returned because the timeout period expired")); return [{ __t: "DnsRecord", Name: /\./.test(n) ? n : n + ".corp.local", Type: "A", TTL: 1200, Section: "Answer", IPAddress: ip }]; },
    "Test-Connection": (s, b) => { const t = arg(b, ["targetname", "computername"], 0); const ip = resolveHost(s, t); if (!ip) return err("Test-Connection", "Testing connection to computer '" + t + "' failed: No such host is known."); const ok = reachable(s, ip); const n = Number(arg(b, "count") || 4); if (sw(b, "quiet")) return [ok]; return Array.from({ length: n }, (_, i) => ({ __t: "Ping", Ping: i + 1, Source: s.host, Address: ip, Latency: ok ? (ip.startsWith("10.") ? 1 : 14) : 0, BufferSize: 32, Status: ok ? "Success" : "TimedOut" })); },
    "Test-NetConnection": (s, b) => {
      const t = arg(b, ["computername"], 0) || "internetbeacon.msedge.net", port = arg(b, "port");
      const ip = resolveHost(s, t);
      if (!ip) return [fmtLine(YEL + "WARNING: Name resolution of " + t + " failed" + OFF + "\n\nComputerName   : " + t + "\nRemoteAddress  :\nInterfaceAlias :\nSourceAddress  :\nPingSucceeded  : False")];
      const ok = reachable(s, ip);
      const lines = ["", "ComputerName     : " + t, "RemoteAddress    : " + ip];
      if (port != null) lines.push("RemotePort       : " + port);
      lines.push("InterfaceAlias   : Ethernet", "SourceAddress    : " + (s.net.apipa ? "169.254.48.211" : s.net.ip));
      if (port != null) { const open = ok && ![23, 3389].includes(Number(port)) || (ok && Number(port) === 3389 && ip.startsWith("10.")); if (!open) lines.unshift(YEL + "WARNING: TCP connect to (" + ip + " : " + port + ") failed" + OFF); lines.push("TcpTestSucceeded : " + (open ? "True" : "False")); }
      else { lines.push("PingSucceeded    : " + (ok ? "True" : "False")); if (ok) lines.push("PingReplyDetails (RTT) : " + (ip.startsWith("10.") ? 1 : 14) + " ms"); }
      return [fmtLine(lines.join("\n") + "\n")];
    },
    "Get-ComputerInfo": (s, b) => [{ __t: "ComputerSystem", CsName: s.host, CsDomain: "corp.local", CsManufacturer: "Dell Inc.", CsModel: "Latitude 7450", OsName: "Microsoft Windows 11 Enterprise", OsVersion: "10.0.26100", OsBuildNumber: "26100", OsLastBootUpTime: "11/26/2026 7:58:12 AM", CsTotalPhysicalMemory: 34359738368, BiosSerialNumber: "LAB4R2X" }],
    "Get-CimInstance": (s, b) => { const c = String(arg(b, "classname", 0) || "").toLowerCase(); if (c === "win32_operatingsystem") return [{ __t: "OS", Caption: "Microsoft Windows 11 Enterprise", Version: "10.0.26100", BuildNumber: "26100", LastBootUpTime: "11/26/2026 7:58:12 AM", FreePhysicalMemory: 9384512, TotalVisibleMemorySize: 33335296 }]; if (c === "win32_logicaldisk") return [{ __t: "LogicalDisk", DeviceID: "C:", DriveType: 3, ProviderName: "", FreeSpace: Math.round(s.disk.free * 1073741824), Size: Math.round(s.disk.size * 1073741824), VolumeName: "Windows" }]; if (c === "win32_computersystem") return [{ __t: "ComputerSystem", Name: s.host, Domain: "corp.local", Manufacturer: "Dell Inc.", Model: "Latitude 7450", TotalPhysicalMemory: 34359738368, UserName: s.domain + "\\" + s.user }]; if (c === "win32_bios") return [{ __t: "OS", SMBIOSBIOSVersion: "1.9.0", Manufacturer: "Dell Inc.", SerialNumber: "LAB4R2X" }]; return err("Get-CimInstance", "Invalid class \"" + c + "\""); },
    "Get-Volume": (s) => [{ __t: "Volume", DriveLetter: "C", FriendlyName: "Windows", FileSystemType: "NTFS", HealthStatus: "Healthy", SizeRemaining: s.disk.free.toFixed(1) + " GB", Size: s.disk.size + " GB" }],
    "Get-PSDrive": (s, b) => [{ __t: "PSDrive", Name: "C", "Used (GB)": (s.disk.size - s.disk.free).toFixed(2), "Free (GB)": s.disk.free.toFixed(2), Provider: "FileSystem", Root: "C:\\" }].filter((d) => !arg(b, "name", 0) || String(arg(b, "name", 0)).toUpperCase() === "C"),
    "Get-HotFix": () => [{ __t: "HotFix", Source: "WS-LAB-042", Description: "Update", HotFixID: "KB5046617", InstalledBy: "NT AUTHORITY\\SYSTEM", InstalledOn: "11/13/2026" }, { __t: "HotFix", Source: "WS-LAB-042", Description: "Security Update", HotFixID: "KB5046740", InstalledBy: "NT AUTHORITY\\SYSTEM", InstalledOn: "11/13/2026" }],
    "Get-Printer": (s) => s.printers.map((p) => Object.assign({}, p)),
    "Get-PrintJob": (s, b) => { const n = arg(b, "printername", 0); const p = s.printers.find((x) => x.Name.toLowerCase() === String(n).toLowerCase()); if (!p) return err("Get-PrintJob", "The specified printer was not found."); return p.jobs.map((j) => Object.assign({ __t: "PrintJob", ComputerName: p.ComputerName, PrinterName: p.Name }, j)); },
    "Remove-PrintJob": (s, b, input) => { const ids = input.filter((o) => o && o.__t === "PrintJob"); ids.forEach((j) => { const p = s.printers.find((x) => x.Name === j.PrinterName); p.jobs = p.jobs.filter((x) => x.Id !== j.Id); }); return []; },
    "Get-ExecutionPolicy": (s, b) => { if (sw(b, "list")) return [fmtLine("\n" + B + CYN + "        Scope ExecutionPolicy\n        ----- ---------------" + OFF + "\nMachinePolicy       Undefined\n   UserPolicy       Undefined\n      Process       Undefined\n  CurrentUser " + s.policy.CurrentUser.padStart(15) + "\n LocalMachine " + s.policy.LocalMachine.padStart(15))]; return [s.policy.CurrentUser !== "Undefined" ? s.policy.CurrentUser : s.policy.LocalMachine]; },
    "Set-ExecutionPolicy": (s, b) => { const p = arg(b, "executionpolicy", 0), scope = String(arg(b, "scope") || "LocalMachine"); const val = ["Restricted", "AllSigned", "RemoteSigned", "Unrestricted", "Bypass", "Undefined"].find((x) => x.toLowerCase() === String(p).toLowerCase()); if (!val) return err("Set-ExecutionPolicy", "Cannot bind parameter 'ExecutionPolicy'. Valid values: Restricted, AllSigned, RemoteSigned, Unrestricted, Bypass."); const sc = scope.toLowerCase() === "currentuser" ? "CurrentUser" : "LocalMachine"; if (sc === "LocalMachine" && !s.admin) return err("Set-ExecutionPolicy", "Access to the registry key 'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\PowerShell\\1\\ShellIds\\Microsoft.PowerShell' is denied. To change the execution policy for the default (LocalMachine) scope, start PowerShell with the \"Run as administrator\" option. To change the execution policy for the current user, run \"Set-ExecutionPolicy -Scope CurrentUser\"."); s.policy[sc] = val; return []; },
    "Start-Process": (s, b) => { const f = String(arg(b, "filepath", 0) || ""); if (/^(pwsh|powershell)(\.exe)?$/i.test(f) && String(arg(b, "verb") || "").toLowerCase() === "runas") { if (s.admin) return [fmtLine("(You're already in an Administrator window.)")]; s.admin = true; return [fmtLine(DIM + "User Account Control: \"Do you want to allow this app to make changes to your device?\" → Yes\nA new window opened as Administrator. The lab switches you into it." + OFF)]; } if (/^notepad/i.test(f)) return { edit: { path: norm(s, b.pos[1] || arg(b, "argumentlist") || "Untitled.txt"), content: "" } }; return [fmtLine(DIM + "(" + f + " opens.)" + OFF)]; },
    "Restart-Computer": () => ({ err: "Restart-Computer: " + DIM + "(The lab won't restart this PC. In real life, check with the user first and save their work.)" + OFF }),
    "Get-ScheduledTask": () => [{ __t: "Task", TaskPath: "\\Microsoft\\Windows\\WindowsUpdate\\", TaskName: "Scheduled Start", State: "Ready" }, { __t: "Task", TaskPath: "\\", TaskName: "Nightly Backup", State: "Ready" }],
    "Where-Object": (s, b, input, ctx) => {
      const sb = b.pos.find((x) => x && x.__sb != null) || arg(b, "filterscript");
      if (sb && sb.__sb != null) return input.filter((o) => truthy(runSb(s, sb, o, ctx)));
      const p = arg(b, "property", 0);
      const opName = Object.keys(b.named).find((k) => /^(eq|ne|gt|ge|lt|le|like|notlike|match|contains)$/.test(k));
      if (!p) return err("Where-Object", "Give a condition, e.g. Where-Object { $_.Status -eq 'Running' }");
      if (!opName) return input.filter((o) => truthy(prop(o, p)));
      let v = b.named[opName] === true ? b.pos[1] : b.named[opName];
      return input.filter((o) => truthy(evalExpr(s, "$_." + p + " -" + opName + " '" + String(v).replace(/'/g, "''") + "'", Object.assign({}, ctx, { item: o }))));
    },
    "ForEach-Object": (s, b, input, ctx) => { const sb = b.pos.find((x) => x && x.__sb != null) || arg(b, "process"); if (sb && sb.__sb != null) return input.flatMap((o) => asList(runSb(s, sb, o, ctx))); const p = b.pos[0]; return input.map((o) => prop(o, p)); },
    "Select-Object": (s, b, input) => {
      let list = input;
      if (sw(b, "unique")) list = list.filter((x, i) => list.findIndex((y) => JSON.stringify(y) === JSON.stringify(x)) === i);
      const first = arg(b, "first"), last = arg(b, "last"), skip = arg(b, "skip");
      if (skip != null) list = list.slice(Number(skip));
      if (first != null) list = list.slice(0, Number(first));
      if (last != null) list = list.slice(-Number(last));
      const ex = arg(b, "expandproperty");
      if (ex) return list.map((o) => prop(o, ex));
      const props = asList(arg(b, "property", 0)).filter((x) => typeof x === "string");
      if (!props.length || props[0] === "*") return list;
      return list.map((o) => { const r = { __t: "PSCustomObject:" + props.join(",") }; props.forEach((p) => { const k = Object.keys(o).find((kk) => kk.toLowerCase() === p.toLowerCase()) || p; r[k] = p === "WS(M)" ? cell(o, p) : prop(o, p); }); return r; });
    },
    "Sort-Object": (s, b, input) => { const p = asList(arg(b, "property", 0))[0]; const desc = sw(b, "descending"); const key = (o) => (p ? prop(o, p) : o); const list = input.slice().sort((x, y) => { const a = key(x), c = key(y); const r = typeof a === "number" && typeof c === "number" ? a - c : String(a).toLowerCase().localeCompare(String(c).toLowerCase()); return desc ? -r : r; }); return sw(b, "unique") ? list.filter((x, i) => i === 0 || key(list[i - 1]) !== key(x)) : list; },
    "Measure-Object": (s, b, input) => {
      if (sw(b, "line") || sw(b, "word")) { const text = input.map(str1); return [{ __t: "Measure", Lines: text.length, Words: text.join(" ").split(/\s+/).filter(Boolean).length, Characters: text.join("\n").length, Property: "" }]; }
      const p = arg(b, "property", 0);
      const vals = p ? input.map((o) => Number(prop(o, p))).filter((x) => !isNaN(x)) : input.map(Number).filter((x) => !isNaN(x));
      const r = { __t: "Measure", Count: input.length, Average: null, Sum: null, Maximum: null, Minimum: null, Property: p || "" };
      if (sw(b, "sum")) r.Sum = Math.round(vals.reduce((t, x) => t + x, 0) * 100) / 100;
      if (sw(b, "average")) r.Average = vals.length ? Math.round((vals.reduce((t, x) => t + x, 0) / vals.length) * 100) / 100 : null;
      if (sw(b, "maximum")) r.Maximum = vals.length ? Math.max(...vals) : null;
      if (sw(b, "minimum")) r.Minimum = vals.length ? Math.min(...vals) : null;
      return [r];
    },
    "Group-Object": (s, b, input) => { const p = arg(b, "property", 0); const g = {}; input.forEach((o) => { const k = str1(prop(o, p)); (g[k] = g[k] || []).push(o); }); return Object.entries(g).sort((a, c) => c[1].length - a[1].length).map(([k, v]) => ({ __t: "Group", Count: v.length, Name: k, Group: "{" + v.slice(0, 3).map(str1).join(", ") + (v.length > 3 ? "…" : "") + "}" })); },
    "Format-Table": (s, b, input) => { const props = asList(arg(b, "property", 0)).filter((x) => typeof x === "string"); return [fmtLine(fmtTable(input.filter((o) => o && typeof o === "object"), props.length ? props : null, sw(b, "autosize")))]; },
    "Format-List": (s, b, input) => { const props = asList(arg(b, "property", 0)).filter((x) => typeof x === "string"); return [fmtLine(fmtList(input.filter((o) => o && typeof o === "object"), props.length ? props : null))]; },
    "Export-Csv": (s, b, input) => { const p = arg(b, "path", 0); const objs = input.filter((o) => o && typeof o === "object"); if (!objs.length) return []; const cols = Object.keys(objs[0]).filter((k) => !k.startsWith("__") && k !== "jobs"); const q = (v) => '"' + String(v == null ? "" : typeof v === "boolean" ? (v ? "True" : "False") : v).replace(/"/g, '""') + '"'; const text = cols.map(q).join(",") + "\n" + objs.map((o) => cols.map((c) => q(o[c])).join(",")).join("\n") + "\n"; const e = writeFile(s, p, text, sw(b, "append")); return e ? err("Export-Csv", e) : []; },
    "Import-Csv": (s, b) => { const n = stat(s, arg(b, "path", 0)); if (!n) return err("Import-Csv", "Could not find file '" + norm(s, arg(b, "path", 0)) + "'."); const rows = n.content.replace(/\n$/, "").split("\n").map((l) => (l.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || []).map((c) => c.replace(/,$/, "").replace(/^"|"$/g, "").replace(/""/g, '"'))).map((r) => r.slice(0, -0 || undefined)); const head = rows[0].filter((x, i) => i < rows[0].length && x !== ""); return rows.slice(1).map((r) => { const o = { __t: "PSCustomObject:" + head.join(",") }; head.forEach((h, i) => (o[h] = r[i])); return o; }); },
    "ConvertTo-Json": (s, b, input) => { const clean = (o) => (o && typeof o === "object" ? Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith("__") && k !== "jobs")) : o); const v = input.map(clean); return [JSON.stringify(v.length === 1 ? v[0] : v, null, 2)]; },
    "ConvertTo-Csv": (s, b, input) => { const objs = input.filter((o) => o && typeof o === "object"); if (!objs.length) return []; const cols = Object.keys(objs[0]).filter((k) => !k.startsWith("__")); return [cols.map((c) => '"' + c + '"').join(",")].concat(objs.map((o) => cols.map((c) => '"' + str1(o[c]) + '"').join(","))); },
    "Select-String": (s, b, input) => { const pat = arg(b, "pattern", 0); const p = arg(b, "path", 1); const rx = new RegExp(sw(b, "simplematch") ? String(pat).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : pat, sw(b, "casesensitive") ? "" : "i"); if (p) { const n = stat(s, p); if (!n) return err("Select-String", "Cannot find path '" + norm(s, p) + "' because it does not exist."); return n.content.replace(/\n$/, "").split("\n").map((l, i) => [l, i]).filter(([l]) => rx.test(l)).map(([l, i]) => fmtLine(realPath(s, p).split("\\").pop() + ":" + (i + 1) + ":" + l.replace(rx, (m) => "\x1b[7m" + m + OFF))); } return input.map(str1).filter((l) => rx.test(l)).map((l) => fmtLine(l)); },
    "Invoke-Expression": (s, b, input, ctx) => runPipeline(s, String(b.pos[0] || ""), ctx),
    // native programs
    ipconfig: (s, b) => {
      const flags = b.pos.map((x) => String(x).toLowerCase());
      if (flags.includes("/flushdns")) { if (!s.admin) { /* flushdns works without admin on Windows */ } s.net.cache = false; return [fmtLine("\nWindows IP Configuration\n\nSuccessfully flushed the DNS Resolver Cache.")]; }
      if (flags.includes("/release")) { s.net.released = true; return [fmtLine("\nWindows IP Configuration\n\nEthernet adapter Ethernet:\n\n   Connection-specific DNS Suffix  . :\n   IPv4 Address. . . . . . . . . . . : 0.0.0.0")]; }
      if (flags.includes("/renew")) { s.net.released = false; s.net.apipa = false; s.net.ip = "10.40.12.57"; return [fmtLine("\nWindows IP Configuration\n\nEthernet adapter Ethernet:\n\n   Connection-specific DNS Suffix  . : corp.local\n   IPv4 Address. . . . . . . . . . . : 10.40.12.57\n   Subnet Mask . . . . . . . . . . . : 255.255.255.0\n   Default Gateway . . . . . . . . . : 10.40.12.1")]; }
      const ip = s.net.released ? "0.0.0.0" : s.net.apipa ? "169.254.48.211" : s.net.ip;
      const all = flags.includes("/all");
      return [fmtLine("\nWindows IP Configuration\n" + (all ? "\n   Host Name . . . . . . . . . . . . : " + s.host + "\n   Primary Dns Suffix  . . . . . . . : corp.local\n" : "") + "\nEthernet adapter Ethernet:\n\n   Connection-specific DNS Suffix  . : " + (s.net.apipa ? "" : "corp.local") + (all ? "\n   Description . . . . . . . . . . . : Intel(R) Ethernet Connection (17) I219-LM\n   Physical Address. . . . . . . . . : 3C-52-82-4A-1B-2C\n   DHCP Enabled. . . . . . . . . . . : " + (s.net.dhcp ? "Yes" : "No") : "") + "\n   " + (s.net.apipa ? "Autoconfiguration IPv4 Address" : "IPv4 Address") + ". . . . . . . . . . . : " + ip + "\n   Subnet Mask . . . . . . . . . . . : " + (s.net.apipa ? "255.255.0.0" : "255.255.255.0") + "\n   Default Gateway . . . . . . . . . : " + (s.net.apipa ? "" : s.net.gw) + (all ? (s.net.apipa ? "" : "\n   DHCP Server . . . . . . . . . . . : 10.0.0.10") + "\n   DNS Servers . . . . . . . . . . . : " + s.net.dns.join("\n                                       ") : "") + "\n\nWireless LAN adapter Wi-Fi:\n\n   Media State . . . . . . . . . . . : Media disconnected")];
    },
    ping: (s, b) => { const t = b.pos.find((x) => !/^[-/]/.test(String(x))); if (!t) return [fmtLine("Usage: ping [-n count] target_name")]; const ip = resolveHost(s, t); if (!ip) return [fmtLine("Ping request could not find host " + t + ". Please check the name and try again.")]; const ok = reachable(s, ip); return [fmtLine("\nPinging " + t + (t !== ip ? " [" + ip + "]" : "") + " with 32 bytes of data:\n" + Array.from({ length: 4 }, () => (ok ? "Reply from " + ip + ": bytes=32 time" + (ip.startsWith("10.") ? "<1ms" : "=14ms") + " TTL=" + (ip.startsWith("10.") ? 127 : 117) : "Request timed out.")).join("\n") + "\n\nPing statistics for " + ip + ":\n    Packets: Sent = 4, Received = " + (ok ? 4 : 0) + ", Lost = " + (ok ? 0 : 4) + " (" + (ok ? 0 : 100) + "% loss),")]; },
    nslookup: (s, b) => { const n = b.pos[0]; const ip = resolveHost(s, n); return [fmtLine("Server:  dc01.corp.local\nAddress:  " + s.net.dns[0] + "\n\n" + (ip ? "Name:    " + (String(n).includes(".") ? n : n + ".corp.local") + "\nAddress:  " + ip : "*** dc01.corp.local can't find " + n + ": Non-existent domain"))]; },
    whoami: (s, b) => { const f = b.pos.map((x) => String(x).toLowerCase()); if (f.includes("/groups")) return [fmtLine("\nGROUP INFORMATION\n-----------------\n\nGroup Name                             Type             Attributes\n====================================== ================ ==================================================\nEveryone                               Well-known group Mandatory group, Enabled by default, Enabled group\nBUILTIN\\Administrators                  Alias            " + (s.admin ? "Mandatory group, Enabled by default, Enabled group, Group owner" : "Group used for deny only") + "\nBUILTIN\\Users                          Alias            Mandatory group, Enabled by default, Enabled group\nCORP\\Domain Users                      Group            Mandatory group, Enabled by default, Enabled group\nMandatory Label\\" + (s.admin ? "High" : "Medium") + " Mandatory Level Label")]; return [s.domain.toLowerCase() + "\\" + s.user]; },
    hostname: (s) => [s.host],
    gpupdate: (s, b) => [fmtLine("Updating policy...\n\nComputer Policy update has completed successfully.\nUser Policy update has completed successfully.")],
    gpresult: (s, b) => [fmtLine("\nUSER SETTINGS\n--------------\n    CN=Student,OU=IT,DC=corp,DC=local\n    Last time Group Policy was applied: 11/29/2026 at 8:58:10 AM\n    Group Policy was applied from:      dc01.corp.local\n\n    Applied Group Policy Objects\n    -----------------------------\n        Map Drives - Helpdesk\n        Default Domain Policy\n        Printers - Floor 2")],
    sfc: (s, b) => (s.admin ? [fmtLine("\nBeginning system scan.  This process will take some time.\n\nBeginning verification phase of system scan.\nVerification 100% complete.\n\nWindows Resource Protection did not find any integrity violations.")] : { err: "You must be an administrator running a console session in order to\nuse the sfc utility." }),
    notepad: (s, b) => ({ edit: { path: norm(s, b.pos[0] || "Untitled.txt"), content: (stat(s, b.pos[0] || "") || {}).content || "" } }),
    winget: (s, b) => {
      const [v, ...r] = b.pos.map(String);
      const id = arg(b, "id") || r[0];
      const CAT = { "Google.Chrome": "131.0.6778.109", "Mozilla.Firefox": "133.0", "Microsoft.VisualStudioCode": "1.95.3", "Microsoft.PowerShell": "7.4.6", "Git.Git": "2.47.1", "Python.Python.3.12": "3.12.8", "7zip.7zip": "24.08", "Notepad++.Notepad++": "8.7.4", "Microsoft.Teams": "24295.605.3225", "Zoom.Zoom": "6.3.0" };
      if (v === "search") { const q = String(r[0] || "").toLowerCase(); const hits = Object.keys(CAT).filter((k) => k.toLowerCase().includes(q)); return [fmtLine("Name" + " ".repeat(26) + "Id" + " ".repeat(28) + "Version\n" + "-".repeat(70) + "\n" + hits.map((k) => k.split(".").pop().padEnd(30) + k.padEnd(30) + CAT[k]).join("\n"))]; }
      if (v === "list") return [fmtLine("Name" + " ".repeat(26) + "Id" + " ".repeat(28) + "Version" + " ".repeat(10) + "Available\n" + "-".repeat(90) + "\n" + Object.entries(s.winget.installed).map(([k, ver]) => k.split(".").pop().padEnd(30) + k.padEnd(30) + ver.padEnd(17) + (s.winget.upgrades[k] || "")).join("\n"))];
      if (v === "upgrade") { if (!r.length && !sw(b, "all")) return [fmtLine("Name    Id             Version         Available\n-------------------------------------------------\n" + Object.entries(s.winget.upgrades).map(([k, ver]) => k.split(".").pop().padEnd(8) + k.padEnd(15) + s.winget.installed[k].padEnd(16) + ver).join("\n") + "\n" + Object.keys(s.winget.upgrades).length + " upgrades available.")]; Object.entries(s.winget.upgrades).forEach(([k, ver]) => { s.winget.installed[k] = ver; }); s.winget.upgrades = {}; return [fmtLine("Found Chrome [Google.Chrome] Version 131.0.6778.109\nDownloading https://dl.google.com/chrome/install/GoogleChromeStandaloneEnterprise64.msi\n  ██████████████████████████████  118 MB / 118 MB\nSuccessfully verified installer hash\nStarting package install...\nSuccessfully installed")]; }
      if (v === "install") { if (!CAT[id]) return [fmtLine("No package found matching input criteria.")]; if (s.winget.installed[id]) return [fmtLine("Found an existing package already installed. Trying to upgrade the installed package...\nNo available upgrade found.")]; s.winget.installed[id] = CAT[id]; return [fmtLine("Found " + id.split(".").pop() + " [" + id + "] Version " + CAT[id] + "\nThis application is licensed to you by its owner.\nDownloading...\n  ██████████████████████████████  100%\nSuccessfully verified installer hash\nStarting package install...\nSuccessfully installed")]; }
      if (v === "uninstall") { if (!s.winget.installed[id]) return [fmtLine("No installed package found matching input criteria.")]; delete s.winget.installed[id]; return [fmtLine("Found " + id.split(".").pop() + " [" + id + "]\nStarting package uninstall...\nSuccessfully uninstalled")]; }
      return [fmtLine("Windows Package Manager v1.9.25200\nusage: winget [<command>] [<options>]\n\n  install    Installs the given package\n  search     Find and show basic info of packages\n  list       Display installed packages\n  upgrade    Shows and performs available upgrades\n  uninstall  Uninstalls the given package")];
    },
    exit: (s) => { if (s.admin) { s.admin = false; return [fmtLine(DIM + "(The Administrator window closed. You're back in your normal window.)" + OFF)]; } return [fmtLine(DIM + "(This would close the window. The lab keeps it open.)" + OFF)]; },
  };
  function moveCopy(s, b, move) {
    const cmd = move ? "Move-Item" : "Copy-Item";
    const src = arg(b, ["path", "literalpath"], 0), dst = arg(b, "destination", 1);
    if (src == null || dst == null) return err(cmd, "Specify -Path and -Destination.");
    const last = String(src).split("\\").pop();
    let sources;
    if (/[*?]/.test(last)) { const dp = splitGlob(src)[0]; const d = stat(s, dp); if (!d) return err(cmd, "Cannot find path '" + norm(s, dp) + "' because it does not exist."); sources = Object.keys(d.children).filter((k) => likeRx(last).test(k)).map((k) => norm(s, dp) + "\\" + k); }
    else sources = [norm(s, src)];
    for (const sp of sources) {
      const n = stat(s, sp);
      if (!n) return err(cmd, "Cannot find path '" + sp + "' because it does not exist.");
      if (n.type === "dir" && !move && !sw(b, "recurse") && Object.keys(n.children).length) return err(cmd, "Container cannot be copied onto existing leaf item. " + DIM + "(Add -Recurse to copy a folder and its contents.)" + OFF);
      let target = norm(s, dst);
      const tn = stat(s, target);
      if (tn && tn.type === "dir") target = target + "\\" + realPath(s, sp).split("\\").pop();
      else if (sources.length > 1) return err(cmd, "Could not find a part of the path '" + target + "'.");
      if (stat(s, target) && !sw(b, "force") && move) return err(cmd, "Cannot create a file when that file already exists.");
      const { parent, name } = parentOf(s, target);
      if (!parent) return err(cmd, "Could not find a part of the path '" + target + "'.");
      if (protectedPath(s, target) || (move && protectedPath(s, sp))) return err(cmd, "Access to the path '" + target + "' is denied.");
      parent.children[name] = JSON.parse(JSON.stringify(n));
      if (move) { const pp = parentOf(s, sp); delete pp.parent.children[Object.keys(pp.parent.children).find((k) => k.toLowerCase() === pp.name.toLowerCase())]; }
    }
    return [];
  }
  function svcChange(s, b, input, to) {
    const names = input.filter((o) => o && o.__t === "Service").map((o) => o.Name).concat(asList(arg(b, ["name", "displayname"], 0)).filter(Boolean));
    if (!names.length) return err(to === "Restart" ? "Restart-Service" : to === "Running" ? "Start-Service" : "Stop-Service", "Specify a service: -Name NAME");
    for (const n of names) {
      const x = svc(s, n);
      if (!x) return err("Restart-Service", "Cannot find any service with service name '" + n + "'.");
      if (x.StartType === "Disabled" && to !== "Stopped") return err("Start-Service", "Service '" + x.DisplayName + " (" + x.Name + ")' cannot be started due to the following error: Cannot start service " + x.Name + " on computer '.'. " + DIM + "(It's Disabled. Set-Service -Name " + x.Name + " -StartupType Manual first, if it should run.)" + OFF);
      x.Status = to === "Restart" ? "Running" : to;
      if (x.Name === "Spooler") { if (x.Status === "Running") { s.printers.forEach((p) => { p.jobs = p.jobs.filter((j) => j.JobStatus !== "Error, Printing"); if (p.PrinterStatus === "Error") p.PrinterStatus = "Normal"; }); if (!s.procs.some((p) => p.Name === "spoolsv")) s.procs.push(P("spoolsv", 2290, 0.1, 12)); } else s.procs = s.procs.filter((p) => p.Name !== "spoolsv"); }
    }
    return sw(b, "passthru") ? names.map((n) => Object.assign({}, svc(s, n))) : to === "Restart" ? [fmtLine(YEL + "WARNING: Waiting for service '" + svc(s, names[0]).DisplayName + " (" + svc(s, names[0]).Name + ")' to start..." + OFF)] : [];
  }

  // ---------- statements, pipelines, scripts ----------
  function runPipeline(s, line, ctx) {
    ctx = ctx || {};
    let redirect = null;
    const red = line.match(/^(.*?)\s*(>>?)\s*([^>|]+)$/);
    if (red && !/['"][^'"]*>[^'"]*['"]/.test(line) && !/-(gt|lt|ge|le)\b/.test(red[3])) { line = red[1]; redirect = { append: red[2] === ">>", path: red[3].trim().replace(/^["']|["']$/g, "") }; }
    const stages = splitTop(line, "|").filter((x) => x !== "");
    let data = [];
    for (let i = 0; i < stages.length; i++) {
      const toks = tokenize(stages[i]);
      if (!toks.length) continue;
      const head = toks[0];
      // a value at the start of a pipeline: $x, "text", 1..5, (expr)
      if (i === 0 && (head.q || head.sub || /^\$/.test(head.v) || /^-?\d/.test(head.v) || head.at || /^(-not|!)$/i.test(head.v))) { const v = evalExpr(s, stages[i], ctx); if (v && v.err) return v; data = asList(v); continue; }
      let name = head.v;
      let rest = toks.slice(1);
      const al = ALIAS[name.toLowerCase()];
      if (al) { const extra = tokenize(al); name = extra[0].v; rest = extra.slice(1).concat(rest); }
      const r = cmdRun(s, name, rest, data, ctx);
      if (r && r.err) return r;
      if (r && (r.clear || r.edit)) return r;
      data = asList(r);
    }
    if (redirect) { const e = writeFile(s, redirect.path, plain(render(data)).replace(/^\n/, "") + "\n", redirect.append); if (e) return { err: "Out-File: " + e }; return []; }
    return data;
  }
  const splitGlob = (p) => { p = String(p).replace(/\//g, "\\"); const i = p.lastIndexOf("\\"); return i < 0 ? [".", p] : [p.slice(0, i) || "\\", p.slice(i + 1)]; };
  const plain = (t) => String(t).replace(/\x1b\[[\d;]*m/g, "");
  /** Run a block of statements (script file, scriptblock or one line). Returns output objects. */
  function evalBlock(s, src, ctx) {
    const stmts = splitStatements(src);
    let out = [];
    for (const st of stmts) {
      const r = statement(s, st, ctx);
      if (r && r.err) { if (ctx && ctx.script) { out.push(fmtLine(RED + r.err + OFF)); continue; } return r; }
      if (r && (r.clear || r.edit)) return r;
      if (r && r.ret) { out = out.concat(asList(r.value)); break; }
      out = out.concat(asList(r));
    }
    return ctx && ctx.item !== undefined && out.length === 1 ? out[0] : out;
  }
  function splitStatements(src) {
    const out = []; let cur = "", q = null, d = 0;
    const s2 = String(src).replace(/\r/g, "");
    for (let i = 0; i < s2.length; i++) {
      const c = s2[i];
      if (q) { cur += c; if (c === q) q = null; continue; }
      if (c === "#" && d === 0 && (i === 0 || /\s/.test(s2[i - 1]))) { while (i < s2.length && s2[i] !== "\n") i++; i--; continue; }
      if (c === "'" || c === '"') { q = c; cur += c; continue; }
      if (c === "{" || c === "(") d++;
      if (c === "}" || c === ")") d--;
      if ((c === "\n" || c === ";") && d === 0) {
        // keep "} else {" / "} elseif" together with the if
        const nxt = s2.slice(i + 1).match(/^\s*(else|elseif)\b/i);
        if (nxt && /}\s*$/.test(cur)) { cur += " "; continue; }
        if (cur.trim()) out.push(cur.trim()); cur = ""; continue;
      }
      cur += c;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  function statement(s, st, ctx) {
    let m;
    if ((m = st.match(/^foreach\s*\(\s*\$(\w+)\s+in\s+([\s\S]+?)\)\s*\{([\s\S]*)\}$/i))) {
      const list = asList(evalExpr(s, m[2], ctx));
      let out = [];
      const c2 = Object.assign({}, ctx, { locals: Object.assign({}, (ctx && ctx.locals) || {}) });
      for (const it of list) { s.vars[m[1].toLowerCase()] = it; c2.locals[m[1].toLowerCase()] = it; const r = evalBlock(s, m[3], Object.assign({}, c2, { item: undefined })); if (r && r.err) return r; out = out.concat(asList(r)); }
      return out;
    }
    if (/^if\s*\(/i.test(st)) {
      const parts = []; let rest = st;
      while (rest) {
        const mm = rest.match(/^(if|elseif)\s*\(/i) ? rest.match(/^(if|elseif)\s*/i) : rest.match(/^else\s*/i);
        if (!mm) break;
        rest = rest.slice(mm[0].length);
        let cond = null;
        if (/^(if|elseif)/i.test(mm[0])) { let d = 0, j = 0; for (; j < rest.length; j++) { if (rest[j] === "(") d++; if (rest[j] === ")") { d--; if (!d) break; } } cond = rest.slice(1, j); rest = rest.slice(j + 1).trim(); }
        let d = 0, j = 0; for (; j < rest.length; j++) { if (rest[j] === "{") d++; if (rest[j] === "}") { d--; if (!d) break; } }
        parts.push({ cond, body: rest.slice(1, j) });
        rest = rest.slice(j + 1).trim();
      }
      for (const p of parts) if (p.cond == null || truthy(evalExpr(s, p.cond, ctx))) return evalBlock(s, p.body, Object.assign({}, ctx, { item: ctx && ctx.item }));
      return [];
    }
    if ((m = st.match(/^return\b\s*([\s\S]*)$/i))) return { ret: true, value: m[1] ? evalExpr(s, m[1], ctx) : null };
    if ((m = st.match(/^\$([\w:]+)\s*(\+?=)\s*([\s\S]+)$/)) && !/^\$[\w:]+\s*=\s*=/.test(st)) {
      let v = /^[A-Za-z]+-[A-Za-z]+|^(ls|dir|gci|gsv|ps)\b/.test(m[3].trim()) || /\|/.test(m[3]) ? runPipeline(s, m[3], ctx) : evalExpr(s, m[3], ctx);
      if (v && v.err) return v;
      if (Array.isArray(v) && v.length === 1 && !/^@/.test(m[3].trim())) v = v[0];
      const key = m[1].toLowerCase();
      if (m[2] === "+=") { const cur = s.vars[key]; v = Array.isArray(cur) ? cur.concat(v) : typeof cur === "number" ? cur + Number(v) : cur == null ? v : String(cur) + v; }
      s.vars[key] = v;
      return [];
    }
    if (/^param\s*\(/i.test(st)) return [];
    return runPipeline(s, st, ctx);
  }
  function runScript(s, name, b, ctx) {
    const p = norm(s, name);
    const n = stat(s, p);
    if (!n) return { err: name + ": The term '" + name + "' is not recognized as a name of a cmdlet, function, script file, or executable program." };
    const pol = s.policy.CurrentUser !== "Undefined" ? s.policy.CurrentUser : s.policy.LocalMachine;
    if (pol === "Restricted") return { err: name + ": File " + realPath(s, p) + " cannot be loaded because running scripts is disabled on this system. For more information, see about_Execution_Policies at https://go.microsoft.com/fwlink/?LinkID=135170.\n" + DIM + "(Allow your own scripts: Set-ExecutionPolicy RemoteSigned -Scope CurrentUser)" + OFF };
    if (!/^\.\\|^\.\/|^[a-z]:\\/i.test(name)) return { err: name + ": The term '" + name + "' is not recognized... " + DIM + "(PowerShell doesn't run scripts from the current folder by name alone. Use .\\" + name + ")" + OFF };
    const args = b.pos;
    const c2 = Object.assign({}, ctx, { script: true, locals: { args } });
    const pm = n.content.match(/param\s*\(([^)]*)\)/i);
    if (pm) pm[1].split(",").map((x) => x.replace(/\[[^\]]*\]/g, "").trim().replace(/^\$/, "").split("=")).forEach(([k, d], i) => { const named = arg(b, k); s.vars[k.toLowerCase()] = named != null ? named : args[i] != null ? args[i] : d != null ? evalExpr(s, d, c2) : null; });
    return evalBlock(s, n.content, c2);
  }

  // ---------- entry points ----------
  function run(s, line) {
    const raw = line.trim();
    s.last = { cmd: raw };
    if (!raw) return "";
    s.history.push(raw);
    let r;
    try { r = evalBlock(s, raw, {}); } catch (e) { r = { err: "ParserError: " + e.message }; }
    if (r && r.err) { s.last.out = plain(r.err); s.last.status = 1; s.lastOk = false; return { err: r.err }; }
    if (r && r.clear) return r;
    if (r && r.edit) { s.edit = r.edit; return r; }
    s.lastOk = true;
    const text = render(asList(r));
    s.last.out = plain(text);
    s.last.data = asList(r);
    s.last.status = 0;
    return text;
  }
  function saveEdit(s, path, content) {
    const e = writeFile(s, path, content.endsWith("\n") || !content ? content : content + "\n");
    if (e) return { err: e + (s.admin ? "" : " (Files under C:\\Windows need an Administrator window.)") };
    s.edit = null;
    return { ok: DIM + "(Notepad saved " + realPath(s, path) + ")" + OFF };
  }
  function complete(s, line) {
    const parts = line.split(/\s+/), word = parts[parts.length - 1];
    if (parts.length === 1 || /\|\s*\S*$/.test(line) && !/\s-\S*$/.test(line)) { const w = word.toLowerCase(); return Object.keys(COMMANDS).concat(Object.keys(ALIAS)).filter((c) => c.toLowerCase().startsWith(w)).sort().slice(0, 30); }
    if (word.startsWith("-")) { const names = ["-Path", "-Name", "-Recurse", "-Filter", "-Force", "-Descending", "-Property", "-First", "-Last", "-ItemType", "-Destination", "-LogName", "-MaxEvents", "-Port", "-Scope", "-Verb", "-NoTypeInformation", "-Member", "-Group", "-Id", "-Value", "-Tail"]; return names.filter((n) => n.toLowerCase().startsWith(word.toLowerCase())); }
    const slash = word.lastIndexOf("\\"), base = slash >= 0 ? word.slice(0, slash + 1) : "", frag = word.slice(slash + 1).toLowerCase();
    const d = stat(s, base || ".");
    if (!d || d.type !== "dir") return [];
    return Object.keys(d.children).filter((k) => k.toLowerCase().startsWith(frag)).map((k) => { const full = base + k + (d.children[k].type === "dir" ? "\\" : ""); return /\s/.test(full) ? "'" + full + "'" : full; });
  }
  const prompt = (s) => (s.admin ? RED + "PS " + OFF : "PS ") + realPath(s, s.cwd) + "> ";
  const title = (s) => (s.admin ? "Administrator: " : "") + "PowerShell 7.4 — " + realPath(s, s.cwd);
  const banner = () => "PowerShell 7.4.6\n" + DIM + "This is a practice Windows 11 laptop (WS-LAB-042) on the CORP domain. Nothing you do here can break anything.\nType Get-Help or Get-Command to look around. Tab completes commands and paths." + OFF;

  HTC.sim.ps = { create, run, stat, norm, realPath, prompt, title, complete, banner, saveEdit, svc, writeFile, putFile: (s, p, c) => writeFile(s, p, c) };
})(window.HTC);
