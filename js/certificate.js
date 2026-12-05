// Certificates: one renderer for every certificate in the app (help desk, stages, courses).
// HTC.certificate({ title, kind, name, detail, date, tier }) opens it in a new tab, ready to print.
// Everything is drawn here (SVG guilloche border, seal, ribbon), so there are no images or web fonts.
(function (HTC) {
  "use strict";
  const { esc } = HTC;
  const TIERS = {
    bronze: { metal: ["#f3c08a", "#b06a32", "#6e3a17"], ink: "#5a3418" },
    silver: { metal: ["#ffffff", "#aeb7c2", "#5f6b78"], ink: "#33404d" },
    gold: { metal: ["#fff1b8", "#d4a531", "#7a5510"], ink: "#5c4108" },
    platinum: { metal: ["#ffffff", "#b9d4e6", "#4b6f8a"], ink: "#21445e" },
  };

  /** A rosette of overlapping sine rings, the security pattern on banknotes and diplomas. */
  function rosette(cx, cy, r, color) {
    let d = "";
    for (let k = 0; k < 18; k++) {
      const pts = [];
      for (let a = 0; a <= 360; a += 4) {
        const t = (a * Math.PI) / 180, rr = r * (0.82 + 0.18 * Math.sin(12 * t + k * 0.35));
        pts.push((cx + rr * Math.cos(t + k * 0.06)).toFixed(1) + "," + (cy + rr * Math.sin(t + k * 0.06)).toFixed(1));
      }
      d += "M" + pts.join("L") + "Z";
    }
    return `<path d="${d}" fill="none" stroke="${color}" stroke-width=".35" opacity=".55"/>`;
  }

  /** A wavy guilloche band along the frame. */
  function band(w, h, inset, color) {
    const line = (phase) => {
      const p = [];
      const per = 2 * (w + h - 4 * inset);
      for (let s = 0; s <= per; s += 6) {
        let x, y, nx, ny;
        if (s < w - 2 * inset) { x = inset + s; y = inset; nx = 0; ny = 1; }
        else if (s < w + h - 4 * inset) { x = w - inset; y = inset + s - (w - 2 * inset); nx = -1; ny = 0; }
        else if (s < 2 * w + h - 6 * inset) { x = w - inset - (s - (w + h - 4 * inset)); y = h - inset; nx = 0; ny = -1; }
        else { x = inset; y = h - inset - (s - (2 * w + h - 6 * inset)); nx = 1; ny = 0; }
        const o = 7 + 6 * Math.sin(s / 9 + phase);
        p.push((x + nx * o).toFixed(1) + "," + (y + ny * o).toFixed(1));
      }
      return `<polyline points="${p.join(" ")}" fill="none" stroke="${color}" stroke-width=".5" opacity=".7"/>`;
    };
    return [0, 1.05, 2.1, 3.15, 4.2, 5.25].map(line).join("");
  }

  /** Short, stable certificate number from its contents. */
  const certId = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return "HTC-" + h.toString(36).toUpperCase().padStart(7, "0").slice(0, 7); };

  HTC.certificate = ({ title, kind, name, detail, date, tier }) => {
    const T = TIERS[tier] || TIERS.gold, [m1, m2, m3] = T.metal;
    const who = name || HTC.state.name || "Name not set (add it in Settings)";
    const when = new Date(date || Date.now()).toLocaleDateString([], { year: "numeric", month: "long", day: "numeric" });
    const id = certId([title, who, when].join("|"));
    const W = 1100, H = 780;
    const w = window.open("", "_blank");
    if (!w) return HTC.toast("Allow pop-ups to view the certificate");
    w.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)} · ${esc(who)}</title>
<style>
  @page { size: landscape; margin: 0 }
  html, body { margin: 0; background: #2b2f36; font-family: "Iowan Old Style", "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif; }
  .bar { display: flex; gap: 10px; justify-content: center; padding: 14px; font: 14px system-ui, sans-serif }
  .bar button { padding: 8px 16px; border-radius: 6px; border: 0; cursor: pointer; font: inherit }
  .bar .p { background: #fff; color: #111 } .bar .c { background: transparent; color: #fff; border: 1px solid #fff6 }
  .sheet { width: min(96vw, ${W}px); margin: 0 auto 30px; box-shadow: 0 20px 60px #0008 }
  svg { display: block; width: 100%; height: auto }
  @media print { .bar { display: none } body { background: #fff } .sheet { width: 100%; margin: 0; box-shadow: none } }
</style></head><body>
<div class="bar"><button class="p">Print or save as PDF</button><button class="c">Close</button></div>
<div class="sheet"><svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(title)} awarded to ${esc(who)}">
  <defs>
    <linearGradient id="paper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdfbf6"/><stop offset=".6" stop-color="#f7f2e7"/><stop offset="1" stop-color="#efe6d3"/></linearGradient>
    <radialGradient id="metal" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${m1}"/><stop offset=".55" stop-color="${m2}"/><stop offset="1" stop-color="${m3}"/></radialGradient>
    <linearGradient id="rib" x1="0" x2="1"><stop offset="0" stop-color="#14233a"/><stop offset=".5" stop-color="#25406a"/><stop offset="1" stop-color="#14233a"/></linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#paper)"/>
  ${rosette(W / 2, H / 2, 300, T.ink)}
  <rect x="22" y="22" width="${W - 44}" height="${H - 44}" fill="none" stroke="#14233a" stroke-width="10"/>
  <rect x="36" y="36" width="${W - 72}" height="${H - 72}" fill="none" stroke="${m2}" stroke-width="2"/>
  ${band(W, H, 50, T.ink)}
  <rect x="72" y="72" width="${W - 144}" height="${H - 144}" fill="none" stroke="#14233a" stroke-width=".8"/>
  ${[[72, 72], [W - 72, 72], [72, H - 72], [W - 72, H - 72]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="url(#metal)" stroke="#14233a" stroke-width=".8"/>`).join("")}

  <text x="${W / 2}" y="150" text-anchor="middle" font-size="15" letter-spacing="7" fill="#14233a">HELPDESK TO CLOUD</text>
  <text x="${W / 2}" y="174" text-anchor="middle" font-size="12" letter-spacing="4" fill="${T.ink}">${esc((kind || "Certificate of achievement").toUpperCase())}</text>
  <text x="${W / 2}" y="250" text-anchor="middle" font-size="50" fill="#14233a" font-style="italic">${esc(title)}</text>
  <line x1="${W / 2 - 120}" y1="275" x2="${W / 2 + 120}" y2="275" stroke="${m2}" stroke-width="1.5"/>
  <text x="${W / 2}" y="320" text-anchor="middle" font-size="16" fill="#3b4655">This certifies that</text>
  <text x="${W / 2}" y="385" text-anchor="middle" font-size="44" fill="#0e1a2b">${esc(who)}</text>
  <line x1="${W / 2 - 260}" y1="402" x2="${W / 2 + 260}" y2="402" stroke="#14233a" stroke-width=".8"/>
  <foreignObject x="${W / 2 - 330}" y="420" width="660" height="80"><div xmlns="http://www.w3.org/1999/xhtml" style="text-align:center;font-size:17px;line-height:1.45;color:#2a3442">${esc(detail || "")}</div></foreignObject>

  <g transform="translate(${W / 2},${H - 215})">
    <path d="M-38 30 L-54 96 L-38 86 L-26 104 L-10 40 Z" fill="url(#rib)"/><path d="M38 30 L54 96 L38 86 L26 104 L10 40 Z" fill="url(#rib)"/>
    <circle r="62" fill="url(#metal)" stroke="${m3}" stroke-width="2"/>
    ${Array.from({ length: 36 }, (_, i) => { const a = (i * Math.PI) / 18; return `<line x1="${(54 * Math.cos(a)).toFixed(1)}" y1="${(54 * Math.sin(a)).toFixed(1)}" x2="${(61 * Math.cos(a)).toFixed(1)}" y2="${(61 * Math.sin(a)).toFixed(1)}" stroke="${m3}" stroke-width="1.2" opacity=".6"/>`; }).join("")}
    <circle r="46" fill="none" stroke="${m3}" stroke-width="1" opacity=".7"/>
    <text y="-12" text-anchor="middle" font-size="10" letter-spacing="2.5" fill="${T.ink}">${esc((tier || "gold").toUpperCase())}</text>
    <text y="12" text-anchor="middle" font-size="22" fill="${T.ink}">HTC</text>
    <text y="30" text-anchor="middle" font-size="8" letter-spacing="1.5" fill="${T.ink}">${new Date(date || Date.now()).getFullYear()}</text>
  </g>

  <line x1="150" y1="${H - 140}" x2="390" y2="${H - 140}" stroke="#14233a" stroke-width=".8"/>
  <text x="270" y="${H - 118}" text-anchor="middle" font-size="13" fill="#3b4655">Date awarded</text>
  <text x="270" y="${H - 148}" text-anchor="middle" font-size="18" fill="#0e1a2b">${esc(when)}</text>
  <line x1="${W - 390}" y1="${H - 140}" x2="${W - 150}" y2="${H - 140}" stroke="#14233a" stroke-width=".8"/>
  <text x="${W - 270}" y="${H - 118}" text-anchor="middle" font-size="13" fill="#3b4655">Certificate number</text>
  <text x="${W - 270}" y="${H - 148}" text-anchor="middle" font-size="18" fill="#0e1a2b" letter-spacing="1">${id}</text>
  <text x="${W / 2}" y="${H - 84}" text-anchor="middle" font-size="10.5" fill="#6b7280">A practice certificate from a free training simulator. It is not an industry certification.</text>
</svg></div></body></html>`);
    w.document.close();
    // Handlers from here, not inline: the page's content security policy blocks inline scripts.
    w.document.querySelector(".p").addEventListener("click", () => w.print());
    w.document.querySelector(".c").addEventListener("click", () => w.close());
  };
})(window.HTC);
