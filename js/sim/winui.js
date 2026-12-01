// Windows 11 look for the Remote Desktop: an icon set for every app, settings page and file type,
// and a File Explorer with a navigation pane, address bar, search, folders and network drives.
// The Explorer changes the same world state the tickets grade (pc.drives, w.log), nothing else.
(function (HTC) {
  "use strict";
  const { esc, $, $$ } = HTC;

  // ---------- Icons (24x24 SVG) ----------
  const I = {
    explorer: '<path d="M2.5 6.5a1.5 1.5 0 0 1 1.5-1.5h5l2 2h9a1.5 1.5 0 0 1 1.5 1.5V9H2.5z" fill="#e8a91c"/><rect x="2.5" y="8" width="19" height="11.5" rx="1.5" fill="#f8c83c"/><rect x="2.5" y="8" width="19" height="2" fill="#fbd86a"/>',
    settings: '<circle cx="12" cy="12" r="9.5" fill="#4a5563"/><path d="M12 5.5l1.3 1.9 2.2-.6.4 2.2 2.1.9-.9 2.1.9 2.1-2.1.9-.4 2.2-2.2-.6L12 18.5l-1.3-1.9-2.2.6-.4-2.2-2.1-.9.9-2.1-.9-2.1 2.1-.9.4-2.2 2.2.6z" fill="#c9d2dc"/><circle cx="12" cy="12" r="2.6" fill="#4a5563"/>',
    cmd: '<rect x="2.5" y="4" width="19" height="16" rx="2" fill="#1e1e1e"/><rect x="2.5" y="4" width="19" height="3" rx="1.5" fill="#3a3a3a"/><path d="M6.5 10.5l3 2.5-3 2.5" stroke="#e6e6e6" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.5 16h6" stroke="#e6e6e6" stroke-width="1.6" stroke-linecap="round"/>',
    software: '<rect x="3" y="3" width="18" height="18" rx="4" fill="#0f6cbd"/><path d="M7 9.5h10l-1.2 7.5H8.2z" fill="#fff"/><path d="M9.5 9.5V8a2.5 2.5 0 0 1 5 0v1.5" stroke="#fff" stroke-width="1.5" fill="none"/>',
    recycle: '<path d="M7 7.5h10l-1 12.5H8z" fill="#cfdbe8" stroke="#7f95ab"/><path d="M5.5 7h13" stroke="#7f95ab" stroke-width="1.6" stroke-linecap="round"/><path d="M10 4.5h4" stroke="#7f95ab" stroke-width="1.6" stroke-linecap="round"/><path d="M10 10.5v6.5M14 10.5v6.5" stroke="#9fb3c8" stroke-width="1.2"/>',
    start: '<path d="M3 3h8.5v8.5H3zM12.5 3H21v8.5h-8.5zM3 12.5h8.5V21H3zM12.5 12.5H21V21h-8.5z" fill="#3aa0ff"/>',
    // Settings pages
    system: '<rect x="2.5" y="4" width="19" height="12.5" rx="1.5" fill="#2b88d8"/><rect x="4" y="5.5" width="16" height="9.5" fill="#cfe6fb"/><path d="M9 20h6M12 16.5V20" stroke="#5c6b7a" stroke-width="1.6" stroke-linecap="round"/>',
    display: '<rect x="2.5" y="4.5" width="19" height="12" rx="1.5" fill="#5c6b7a"/><rect x="4" y="6" width="16" height="9" fill="#9bd0ff"/><circle cx="16" cy="8.8" r="1.4" fill="#ffd54a"/><path d="M4 15l4.5-4 3 2.5 2.5-2 6 3.5z" fill="#3c9b5b"/><path d="M8.5 19.5h7" stroke="#5c6b7a" stroke-width="1.6" stroke-linecap="round"/>',
    network: '<circle cx="12" cy="12" r="9" fill="#0f6cbd"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" stroke="#cfe6fb" stroke-width="1.2" fill="none"/>',
    printers: '<rect x="6.5" y="3" width="11" height="6" fill="#fff" stroke="#7f8c99"/><rect x="2.5" y="8.5" width="19" height="8" rx="1.5" fill="#5c6b7a"/><rect x="6.5" y="14" width="11" height="6.5" fill="#fff" stroke="#7f8c99"/><circle cx="18" cy="11" r=".9" fill="#7fe07f"/>',
    storage: '<rect x="3" y="6" width="18" height="12" rx="2" fill="#7f8c99"/><rect x="4.5" y="7.5" width="15" height="6" rx="1" fill="#aab6c2"/><circle cx="17.5" cy="16" r=".9" fill="#4fd06f"/><path d="M5 16h7" stroke="#cfd6dd" stroke-width="1.2"/>',
    // Explorer places and file types
    home: '<path d="M3.5 11L12 4l8.5 7v9H14.5v-5.5h-5V20H3.5z" fill="#2b88d8"/>',
    desktop: '<rect x="2.5" y="4.5" width="19" height="12" rx="1.5" fill="#2b88d8"/><rect x="4" y="6" width="16" height="9" fill="#5fb2f5"/><path d="M8.5 19.5h7" stroke="#5c6b7a" stroke-width="1.6" stroke-linecap="round"/>',
    documents: '<path d="M6 2.5h8l4.5 4.5v14.5H6z" fill="#fff" stroke="#7f95ab"/><path d="M14 2.5V7h4.5" fill="#dfe8f1" stroke="#7f95ab"/><path d="M8.5 11h7.5M8.5 14h7.5M8.5 17h5" stroke="#2b88d8" stroke-width="1.3"/>',
    downloads: '<circle cx="12" cy="12" r="9" fill="#13a10e"/><path d="M12 6.5v8M8.5 11.5l3.5 3.5 3.5-3.5M8 17.5h8" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    pictures: '<rect x="2.5" y="4.5" width="19" height="15" rx="2" fill="#2b88d8"/><circle cx="8.5" cy="9.5" r="1.8" fill="#ffd54a"/><path d="M2.5 17l6-5.5 4 3.5 3-2.5 6 4.5v.5a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2z" fill="#9bd0ff"/>',
    music: '<circle cx="12" cy="12" r="9" fill="#e3008c"/><path d="M10 15.5V7.5l6-1.5v8" stroke="#fff" stroke-width="1.6" fill="none"/><circle cx="8.8" cy="15.6" r="1.6" fill="#fff"/><circle cx="14.8" cy="14.1" r="1.6" fill="#fff"/>',
    videos: '<rect x="2.5" y="5" width="19" height="14" rx="2" fill="#8764b8"/><path d="M10 9l5 3-5 3z" fill="#fff"/>',
    thispc: '<rect x="2.5" y="4" width="19" height="12.5" rx="1.5" fill="#5c6b7a"/><rect x="4" y="5.5" width="16" height="9.5" fill="#5fb2f5"/><path d="M8 20h8M12 16.5V20" stroke="#5c6b7a" stroke-width="1.6" stroke-linecap="round"/>',
    disk: '<rect x="2.5" y="7" width="19" height="10" rx="2" fill="#aab6c2" stroke="#7f8c99"/><rect x="4.5" y="9" width="5" height="3" rx=".5" fill="#3aa0ff"/><circle cx="18" cy="14.5" r=".9" fill="#4fd06f"/>',
    netdrive: '<rect x="2.5" y="5" width="19" height="9" rx="2" fill="#aab6c2" stroke="#7f8c99"/><circle cx="18" cy="11.5" r=".9" fill="#4fd06f"/><path d="M12 14v3.5M6 19.5h12" stroke="#4a5563" stroke-width="1.6" stroke-linecap="round"/><rect x="10" y="16.5" width="4" height="3" fill="#4a5563"/>',
    netdriveoff: '<rect x="2.5" y="5" width="19" height="9" rx="2" fill="#cfd6dd" stroke="#9aa5b1"/><path d="M12 14v3.5M6 19.5h12" stroke="#9aa5b1" stroke-width="1.6" stroke-linecap="round"/><circle cx="18" cy="17.5" r="4" fill="#c42b1c"/><path d="M16.3 15.8l3.4 3.4M19.7 15.8l-3.4 3.4" stroke="#fff" stroke-width="1.4"/>',
    networkplace: '<rect x="3" y="3" width="8" height="6" rx="1" fill="#5c6b7a"/><rect x="13" y="3" width="8" height="6" rx="1" fill="#5c6b7a"/><rect x="8" y="15" width="8" height="6" rx="1" fill="#2b88d8"/><path d="M7 9v3h10V9M12 12v3" stroke="#7f8c99" stroke-width="1.4" fill="none"/>',
    folder: '<path d="M2.5 6.5a1.5 1.5 0 0 1 1.5-1.5h5l2 2h9a1.5 1.5 0 0 1 1.5 1.5V9H2.5z" fill="#e8a91c"/><rect x="2.5" y="8" width="19" height="11.5" rx="1.5" fill="#f8c83c"/>',
    docx: '<path d="M6 2.5h8l4.5 4.5v14.5H6z" fill="#fff" stroke="#8aa1b8"/><rect x="3" y="9" width="9" height="9" rx="1.5" fill="#185abd"/><path d="M4.7 11l1 5 1.3-3.6 1.3 3.6 1-5" stroke="#fff" stroke-width="1" fill="none"/>',
    xlsx: '<path d="M6 2.5h8l4.5 4.5v14.5H6z" fill="#fff" stroke="#8aa1b8"/><rect x="3" y="9" width="9" height="9" rx="1.5" fill="#107c41"/><path d="M5.3 11l4.4 5M9.7 11l-4.4 5" stroke="#fff" stroke-width="1.2"/>',
    pptx: '<path d="M6 2.5h8l4.5 4.5v14.5H6z" fill="#fff" stroke="#8aa1b8"/><rect x="3" y="9" width="9" height="9" rx="1.5" fill="#c43e1c"/><path d="M6 16v-5h2a1.5 1.5 0 0 1 0 3H6" stroke="#fff" stroke-width="1.1" fill="none"/>',
    pdf: '<path d="M6 2.5h8l4.5 4.5v14.5H6z" fill="#fff" stroke="#8aa1b8"/><rect x="3" y="9" width="10" height="7" rx="1.5" fill="#d13438"/><text x="8" y="14.4" font-size="4.2" font-family="Segoe UI,Arial" font-weight="700" fill="#fff" text-anchor="middle">PDF</text>',
    txt: '<path d="M6 2.5h8l4.5 4.5v14.5H6z" fill="#fff" stroke="#8aa1b8"/><path d="M14 2.5V7h4.5" fill="#e6ecf2" stroke="#8aa1b8"/><path d="M8.5 11h7M8.5 13.5h7M8.5 16h5" stroke="#8aa1b8" stroke-width="1.1"/>',
    image: '<path d="M6 2.5h8l4.5 4.5v14.5H6z" fill="#fff" stroke="#8aa1b8"/><rect x="7.5" y="9.5" width="9.5" height="8" rx="1" fill="#9bd0ff"/><path d="M7.5 17l3-3 2 2 1.5-1.5 3 2.5" fill="#3c9b5b"/>',
    zip: '<path d="M2.5 6.5a1.5 1.5 0 0 1 1.5-1.5h5l2 2h9a1.5 1.5 0 0 1 1.5 1.5V9H2.5z" fill="#e8a91c"/><rect x="2.5" y="8" width="19" height="11.5" rx="1.5" fill="#f8c83c"/><path d="M12 8v11.5" stroke="#5c6b7a" stroke-width="2" stroke-dasharray="1.4 1.2"/>',
    exe: '<rect x="3.5" y="4" width="17" height="16" rx="2" fill="#e6ecf2" stroke="#8aa1b8"/><rect x="3.5" y="4" width="17" height="3.5" rx="1.5" fill="#2b88d8"/><rect x="7" y="10" width="10" height="6.5" rx="1" fill="#fff" stroke="#8aa1b8"/>',
    shortcut: '<path d="M6 2.5h8l4.5 4.5v14.5H6z" fill="#fff" stroke="#8aa1b8"/><rect x="4" y="13.5" width="7" height="7" fill="#fff" stroke="#5c6b7a"/><path d="M6 18.5l3-3M7 15.5h2v2" stroke="#2b88d8" stroke-width="1.1" fill="none"/>',
    // Command bar
    back: '<path d="M14.5 6l-6 6 6 6" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    fwd: '<path d="M9.5 6l6 6-6 6" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    up: '<path d="M6 14.5l6-6 6 6" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    refresh: '<path d="M18.5 12a6.5 6.5 0 1 1-2-4.7M18.5 4.5v3.5H15" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    mapdrive: '<rect x="2.5" y="5" width="15" height="8" rx="1.5" fill="#aab6c2" stroke="#7f8c99"/><path d="M10 13v3M5 18h10" stroke="#4a5563" stroke-width="1.5"/><circle cx="18" cy="17" r="4.5" fill="#13a10e"/><path d="M18 14.5v5M15.5 17h5" stroke="#fff" stroke-width="1.5"/>',
    unmap: '<rect x="2.5" y="5" width="15" height="8" rx="1.5" fill="#aab6c2" stroke="#7f8c99"/><path d="M10 13v3M5 18h10" stroke="#4a5563" stroke-width="1.5"/><circle cx="18" cy="17" r="4.5" fill="#c42b1c"/><path d="M15.5 17h5" stroke="#fff" stroke-width="1.5"/>',
    newfolder: '<path d="M2.5 6.5a1.5 1.5 0 0 1 1.5-1.5h5l2 2h9a1.5 1.5 0 0 1 1.5 1.5V9H2.5z" fill="#e8a91c"/><rect x="2.5" y="8" width="19" height="11.5" rx="1.5" fill="#f8c83c"/><path d="M12 11v6M9 14h6" stroke="#fff" stroke-width="1.6"/>',
    search: '<circle cx="10.5" cy="10.5" r="5.5" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M15 15l5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  };
  /** An inline SVG icon by name. Unknown names fall back to a plain file. */
  HTC.winIcon = (name, size) => `<svg class="wico" width="${size || 20}" height="${size || 20}" viewBox="0 0 24 24" aria-hidden="true">${I[name] || I.txt}</svg>`;

  // ---------- Sample files (made up per user so every PC looks lived-in) ----------
  const KNOWN = ["Desktop", "Documents", "Downloads", "Pictures", "Music", "Videos"];
  const typeOf = (n) => { const e = (n.split(".").pop() || "").toLowerCase(); return { docx: ["docx", "Microsoft Word Document"], xlsx: ["xlsx", "Microsoft Excel Worksheet"], pptx: ["pptx", "Microsoft PowerPoint Presentation"], pdf: ["pdf", "PDF Document"], txt: ["txt", "Text Document"], png: ["image", "PNG File"], jpg: ["image", "JPG File"], zip: ["zip", "Compressed (zipped) Folder"], exe: ["exe", "Application"], lnk: ["shortcut", "Shortcut"], msi: ["exe", "Windows Installer Package"] }[e] || ["txt", e.toUpperCase() + " File"]; };
  function seed(str) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) % 1000) / 1000; }
  function filesFor(place, owner, pc) {
    const r = seed(pc.host + place), dept = owner.dept || "Team", first = owner.name.split(" ")[0];
    const day = (n) => { const d = new Date(Date.now() - n * 864e5); return d.toLocaleDateString([], { month: "numeric", day: "numeric", year: "numeric" }) + " " + d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); };
    const f = (name, kb, ago) => ({ name, kb, when: day(ago == null ? 1 + Math.floor(r() * 90) : ago), dir: !/\.\w{2,4}$/.test(name) });
    const lists = {
      Desktop: [f("Microsoft Edge.lnk", 2, 120), f("Teams.lnk", 2, 120), f(dept + " notes.txt", 4, 3), f("Screenshot " + new Date().getFullYear() + "-10-14.png", 412, 40)],
      Documents: [f(dept), f("Templates"), f("Expense report Q3.xlsx", 38, 12), f(first + " - performance goals.docx", 46, 30), f("Benefits enrollment.pdf", 812, 60), f("Meeting notes.docx", 22, 2)],
      Downloads: [f("TeamsSetup_x64.msi", 158200, 90), f("Invoice-30417.pdf", 96, 6), f("photos-" + dept.toLowerCase() + ".zip", 24100, 18), f("printer-driver.exe", 61400, 45)],
      Pictures: [f("Screenshots"), f("Team lunch.jpg", 2310, 22), f("Whiteboard.jpg", 1880, 9)],
      Music: [], Videos: [f("Captures"), f("Onboarding walkthrough.mp4", 184000, 200)],
      [dept]: [f(dept + " budget " + new Date().getFullYear() + ".xlsx", 64, 8), f("Process checklist.docx", 31, 15), f("Org chart.pptx", 1420, 55)],
      Templates: [f("Letterhead.docx", 41, 300), f("Status report.docx", 29, 140)],
      Screenshots: [f("Screenshot (1).png", 380, 33), f("Screenshot (2).png", 412, 31)],
      Captures: [], shared: [f("Accounting"), f("Human Resources"), f("Marketing"), f("Operations"), f("Company forms"), f("Quarterly numbers.xlsx", 220, 4), f("Office floor plan.pdf", 1340, 70)],
      home: [f("Archive"), f("Notes.txt", 6, 11), f("Old projects.zip", 52000, 400)],
    };
    return (lists[place] || [f("Read me.txt", 1, 30)]).slice();
  }

  // ---------- File Explorer ----------
  /** Where a mapped drive points and whether this PC can reach it right now. */
  function shareInfo(w, owner, d) {
    const m = /^\\\\([^\\]+)\\(.+?)\\?$/.exec(d.path || "");
    if (!m) return { ok: false, why: "The path isn't a valid network path." };
    const host = m[1].toLowerCase(), share = m[2].toLowerCase();
    const srv = (w.servers || []).find((s) => s.name.toLowerCase() === host);
    if (!srv) return { ok: false, why: "Windows can't find \\\\" + m[1] + ". Check the spelling of the name." };
    if (srv.status && srv.status !== "Online") return { ok: false, why: "\\\\" + m[1] + " isn't responding. The server may be down." };
    if (host !== "fs01" || !(share === "shared" || share === "home\\" + owner.username.toLowerCase())) return { ok: false, why: "The network name cannot be found: " + d.path };
    return { ok: true, kind: share === "shared" ? "shared" : "home", host: m[1], share: m[2] };
  }

  /**
   * Render File Explorer into `el`. ctx = { pc, w, tk, owner, again, changed }.
   * ui fields used: exLoc, exBack, exFwd, exSel, exQ, exMap, exView.
   */
  HTC.renderExplorer = (el, ctx) => {
    const { pc, w, tk, owner } = ctx, ui = tk.ui;
    const loc = ui.exLoc || "thispc";
    const drives = pc.drives.slice().sort((a, b) => a.letter.localeCompare(b.letter));
    const used = pc.disk.total - pc.disk.free;
    const crumbs = locCrumbs(loc, drives);
    const q = (ui.exQ || "").toLowerCase();

    let body = "", count = 0;
    if (loc === "thispc") {
      const dev = `<div class="ex-tile ${ui.exSel === "C:" ? "sel" : ""}" data-sel="C:" data-open="loc:C:" tabindex="0">${HTC.winIcon("disk", 36)}<div><strong>Local Disk (C:)</strong><div class="ex-bar ${pc.disk.free / pc.disk.total < 0.1 ? "low" : ""}"><i style="width:${Math.round((used / pc.disk.total) * 100)}%"></i></div><span class="ex-sub">${pc.disk.free} GB free of ${pc.disk.total} GB</span></div></div>`;
      const net = drives.map((d) => {
        const s = shareInfo(w, owner, d), label = (d.path.split("\\").filter(Boolean).pop() || d.path) + " (\\\\" + (d.path.split("\\")[2] || "?") + ") (" + d.letter + ")";
        return `<div class="ex-tile ${ui.exSel === d.letter ? "sel" : ""}" data-sel="${esc(d.letter)}" data-open="drive:${esc(d.letter)}" tabindex="0" title="${esc(d.path)}">${HTC.winIcon(s.ok ? "netdrive" : "netdriveoff", 36)}<div><strong>${esc(label)}</strong><span class="ex-sub">${s.ok ? "Network drive" : "Disconnected"}</span></div></div>`;
      }).filter(() => !q).join("");
      const folders = KNOWN.filter((k) => !q || k.toLowerCase().includes(q)).map((k) => `<div class="ex-tile small" data-open="loc:${k}" tabindex="0">${HTC.winIcon(k.toLowerCase(), 28)}<strong>${k}</strong></div>`).join("");
      count = KNOWN.length + 1 + drives.length;
      body = `<details class="ex-group" open><summary>Folders (${KNOWN.length})</summary><div class="ex-tiles folders">${folders}</div></details>
<details class="ex-group" open><summary>Devices and drives (1)</summary><div class="ex-tiles">${dev}</div></details>
<details class="ex-group" open><summary>Network locations (${drives.length})</summary><div class="ex-tiles">${net || `<p class="ex-empty">No network drives are mapped. Use <strong>Map network drive</strong> in the toolbar.</p>`}</div></details>`;
    } else {
      let files = [], err = "";
      if (loc.startsWith("drive:")) {
        const d = drives.find((x) => x.letter === loc.slice(6));
        const s = d ? shareInfo(w, owner, d) : { ok: false, why: "This drive was disconnected." };
        if (s.ok) files = filesFor(s.kind, owner, pc); else err = s.why;
      } else if (loc === "loc:C:") files = ["PerfLogs", "Program Files", "Program Files (x86)", "Users", "Windows"].map((n) => ({ name: n, dir: true, when: "", kb: 0 }));
      else if (loc === "network") files = (w.servers || []).map((s) => ({ name: s.name.toUpperCase(), dir: true, net: true, when: "", kb: 0 }));
      else files = filesFor(loc.replace(/^loc:/, ""), owner, pc);
      files = files.filter((x) => !q || x.name.toLowerCase().includes(q));
      count = files.length;
      body = err ? `<div class="ex-error">${HTC.winIcon("netdriveoff", 40)}<div><strong>Location is not available</strong><p>${esc(err)}</p><p class="ex-sub">Check the path with the user, or disconnect the drive and map it again.</p></div></div>`
        : files.length ? `<table class="ex-list"><thead><tr><th>Name</th><th>Date modified</th><th>Type</th><th class="num">Size</th></tr></thead><tbody>
${files.map((x) => { const [ic, ty] = x.net ? ["thispc", "Computer"] : x.dir ? ["folder", "File folder"] : typeOf(x.name); return `<tr ${x.dir && !x.net ? `data-open="loc:${esc(x.name)}"` : ""} tabindex="0"><td>${HTC.winIcon(ic, 18)} ${esc(x.name)}</td><td>${esc(x.when)}</td><td>${esc(ty)}</td><td class="num">${x.dir ? "" : x.kb >= 1024 ? Math.round(x.kb / 1024).toLocaleString() + " MB" : x.kb + " KB"}</td></tr>`; }).join("")}
</tbody></table>` : `<p class="ex-empty">${q ? "No items match your search." : "This folder is empty."}</p>`;
    }

    const selDrive = drives.find((d) => d.letter === ui.exSel);
    el.innerHTML = `
<div class="explorer">
  <div class="ex-toolbar">
    <button data-nav="back" aria-label="Back" ${(ui.exBack || []).length ? "" : "disabled"}>${HTC.winIcon("back", 16)}</button>
    <button data-nav="fwd" aria-label="Forward" ${(ui.exFwd || []).length ? "" : "disabled"}>${HTC.winIcon("fwd", 16)}</button>
    <button data-nav="up" aria-label="Up" ${loc === "thispc" ? "disabled" : ""}>${HTC.winIcon("up", 16)}</button>
    <button data-nav="refresh" aria-label="Refresh">${HTC.winIcon("refresh", 16)}</button>
    <div class="ex-address" aria-label="Address">${HTC.winIcon(crumbs.icon, 16)}${crumbs.parts.map((p, i) => `<span class="ex-crumb">${i ? "›" : ""}</span><button data-go="${esc(p.loc)}">${esc(p.name)}</button>`).join("")}</div>
    <label class="ex-search">${HTC.winIcon("search", 14)}<input id="exQ" type="search" value="${esc(ui.exQ || "")}" placeholder="Search ${esc(crumbs.parts[crumbs.parts.length - 1].name)}" aria-label="Search this folder"></label>
  </div>
  <div class="ex-cmdbar">
    <button disabled>${HTC.winIcon("newfolder", 16)} New</button>
    <span class="ex-sep"></span>
    <button data-cmd="map">${HTC.winIcon("mapdrive", 16)} Map network drive</button>
    <button data-cmd="unmap" ${selDrive ? "" : "disabled"} title="${selDrive ? "Disconnect " + esc(selDrive.letter) : "Select a network drive first"}">${HTC.winIcon("unmap", 16)} Disconnect network drive</button>
  </div>
  <div class="ex-main">
    <nav class="ex-nav" aria-label="Navigation pane">
      <button data-go="loc:Desktop" class="${loc === "loc:Desktop" ? "on" : ""}">${HTC.winIcon("home", 16)} Home</button>
      <hr>
      ${KNOWN.slice(0, 4).map((k) => `<button data-go="loc:${k}" class="${loc === "loc:" + k ? "on" : ""}">${HTC.winIcon(k.toLowerCase(), 16)} ${k}</button>`).join("")}
      <hr>
      <button data-go="thispc" class="${loc === "thispc" ? "on" : ""}">${HTC.winIcon("thispc", 16)} This PC</button>
      <button data-go="loc:C:" class="in ${loc === "loc:C:" ? "on" : ""}">${HTC.winIcon("disk", 16)} Local Disk (C:)</button>
      ${drives.map((d) => `<button data-go="drive:${esc(d.letter)}" class="in ${loc === "drive:" + d.letter ? "on" : ""}" title="${esc(d.path)}">${HTC.winIcon(shareInfo(w, owner, d).ok ? "netdrive" : "netdriveoff", 16)} ${esc((d.path.split("\\").filter(Boolean).pop() || "") + " (" + d.letter + ")")}</button>`).join("")}
      <button data-go="network" class="${loc === "network" ? "on" : ""}">${HTC.winIcon("networkplace", 16)} Network</button>
    </nav>
    <div class="ex-body">${body}</div>
  </div>
  <div class="ex-status">${count} item${count === 1 ? "" : "s"}${ui.exSel ? " · 1 item selected" : ""}</div>
  ${ui.exMap ? mapDialog(drives) : ""}
</div>`;

    const go = (to) => { if (to === loc) return; ui.exBack = (ui.exBack || []).concat(loc).slice(-20); ui.exFwd = []; ui.exLoc = to; ui.exSel = null; ui.exQ = ""; ctx.again(); };
    $$("[data-go]", el).forEach((b) => b.addEventListener("click", () => go(b.dataset.go)));
    $$("[data-open]", el).forEach((b) => {
      b.addEventListener("dblclick", () => go(b.dataset.open));
      b.addEventListener("keydown", (e) => { if (e.key === "Enter") go(b.dataset.open); });
      if (!b.dataset.sel) b.addEventListener("click", () => go(b.dataset.open));
    });
    $$("[data-sel]", el).forEach((b) => b.addEventListener("click", () => { ui.exSel = b.dataset.sel; ctx.again(); }));
    $$("[data-nav]", el).forEach((b) => b.addEventListener("click", () => {
      const k = b.dataset.nav;
      if (k === "back" && (ui.exBack || []).length) { ui.exFwd = [loc].concat(ui.exFwd || []); ui.exLoc = ui.exBack.pop(); }
      else if (k === "fwd" && (ui.exFwd || []).length) { ui.exBack = (ui.exBack || []).concat(loc); ui.exLoc = ui.exFwd.shift(); }
      else if (k === "up") { return go(crumbs.parts.length > 1 ? crumbs.parts[crumbs.parts.length - 2].loc : "thispc"); }
      ui.exSel = null; ctx.again();
    }));
    const qi = $("#exQ", el);
    qi.addEventListener("input", () => { ui.exQ = qi.value; ctx.again(); const n = $("#exQ", el); n.focus(); n.setSelectionRange(n.value.length, n.value.length); });
    $("[data-cmd=map]", el).addEventListener("click", () => { ui.exMap = true; ctx.again(); const p = $("#dp", el); if (p) p.focus(); });
    $("[data-cmd=unmap]", el).addEventListener("click", () => {
      if (!selDrive) return;
      pc.drives = pc.drives.filter((d) => d.letter !== selDrive.letter);
      w.log.push({ tk: tk.id, t: "unmap", host: pc.host, letter: selDrive.letter });
      HTC.toast(selDrive.letter + " disconnected");
      if (ui.exLoc === "drive:" + selDrive.letter) ui.exLoc = "thispc";
      ui.exSel = null; ctx.changed();
    });
    if (ui.exMap) wireMap(el, ctx);
  };

  function locCrumbs(loc, drives) {
    if (loc === "thispc") return { icon: "thispc", parts: [{ name: "This PC", loc }] };
    if (loc === "network") return { icon: "networkplace", parts: [{ name: "Network", loc }] };
    if (loc === "loc:C:") return { icon: "disk", parts: [{ name: "This PC", loc: "thispc" }, { name: "Local Disk (C:)", loc }] };
    if (loc.startsWith("drive:")) { const d = drives.find((x) => x.letter === loc.slice(6)); return { icon: "netdrive", parts: [{ name: "This PC", loc: "thispc" }, { name: d ? (d.path.split("\\").filter(Boolean).pop() || "") + " (" + d.letter + ")" : loc.slice(6), loc }] }; }
    const name = loc.replace(/^loc:/, "");
    if (KNOWN.includes(name)) return { icon: name.toLowerCase(), parts: [{ name: "This PC", loc: "thispc" }, { name, loc }] };
    return { icon: "folder", parts: [{ name: "This PC", loc: "thispc" }, { name: "Documents", loc: "loc:Documents" }, { name, loc }] };
  }

  function mapDialog(drives) {
    const taken = drives.map((d) => d.letter);
    const letters = "ZYXWVUTSRQPONMLKJIHG".split("").map((l) => l + ":").filter((l) => !taken.includes(l));
    const pick = letters.includes("S:") ? "S:" : letters[0];
    return `<div class="ex-modal" role="dialog" aria-modal="true" aria-labelledby="mapTitle">
  <div class="ex-dialog">
    <header>${HTC.winIcon("mapdrive", 16)}<span id="mapTitle">Map Network Drive</span><button data-m="cancel" aria-label="Close" class="x">✕</button></header>
    <div class="ex-dbody">
      <h4>What network folder would you like to map?</h4>
      <p>Specify the drive letter for the connection and the folder that you want to connect to:</p>
      <div class="ex-form">
        <label for="dl">Drive:</label><select id="dl">${letters.map((l) => `<option ${l === pick ? "selected" : ""}>${l}</option>`).join("")}</select>
        <label for="dp">Folder:</label><input id="dp" type="text" spellcheck="false" autocomplete="off" placeholder="\\\\server\\share">
        <span></span><span class="ex-sub">Example: \\\\server\\share</span>
        <span></span><label class="ex-check"><input type="checkbox" id="dr" checked> Reconnect at sign-in</label>
        <span></span><label class="ex-check"><input type="checkbox" id="dc"> Connect using different credentials</label>
      </div>
      <p class="ex-err" id="mapErr" role="alert" hidden></p>
    </div>
    <footer><button class="ex-btn primary" data-m="finish">Finish</button><button class="ex-btn" data-m="cancel">Cancel</button></footer>
  </div>
</div>`;
  }

  function wireMap(el, ctx) {
    const { pc, w, tk } = ctx, ui = tk.ui;
    $$("[data-m=cancel]", el).forEach((b) => b.addEventListener("click", () => { ui.exMap = false; ctx.again(); }));
    const finish = () => {
      const letter = $("#dl", el).value, path = $("#dp", el).value.trim();
      const err = $("#mapErr", el);
      if (!/^\\\\[\w.-]+\\[\w$.-]+/.test(path)) { err.hidden = false; err.textContent = "The folder must be a network path like \\\\fs01\\shared."; return; }
      pc.drives = pc.drives.filter((d) => d.letter !== letter).concat([{ letter, path, reconnect: $("#dr", el).checked }]);
      w.log.push({ tk: tk.id, t: "map", host: pc.host });
      HTC.toast(letter + " mapped");
      ui.exMap = false; ui.exLoc = "drive:" + letter; ui.exSel = null;
      ctx.changed();
    };
    $("[data-m=finish]", el).addEventListener("click", finish);
    $("#dp", el).addEventListener("keydown", (e) => { if (e.key === "Enter") finish(); if (e.key === "Escape") { ui.exMap = false; ctx.again(); } });
  }
})(window.HTC);
