// A small YAML reader for the Docker Compose and Kubernetes labs.
// Handles what those files use: nested maps, lists (of scalars or maps), quoted and plain
// scalars, numbers, booleans, comments, inline [a, b] lists, | blocks, and --- between documents.
// Errors name the line, like real tools do.
(function (HTC) {
  "use strict";

  function scalar(v) {
    v = v.trim();
    if (v === "" || v === "~" || v === "null") return null;
    if (/^".*"$/.test(v) || /^'.*'$/.test(v)) return v.slice(1, -1);
    if (v === "true" || v === "false") return v === "true";
    if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
    if (/^\[.*\]$/.test(v)) return v.slice(1, -1).split(",").map((x) => x.trim()).filter(Boolean).map(scalar);
    if (/^\{.*\}$/.test(v)) { const o = {}; v.slice(1, -1).split(",").forEach((kv) => { const i = kv.indexOf(":"); if (i > 0) o[kv.slice(0, i).trim()] = scalar(kv.slice(i + 1)); }); return o; }
    return v;
  }
  const stripComment = (l) => { let q = null; for (let i = 0; i < l.length; i++) { const c = l[i]; if (q) { if (c === q) q = null; continue; } if (c === '"' || c === "'") q = c; else if (c === "#" && (i === 0 || /\s/.test(l[i - 1]))) return l.slice(0, i); } return l; };

  function parseDoc(text, offset) {
    const raw = text.split("\n");
    const lines = [];
    raw.forEach((l, i) => {
      if (/^\t/.test(l)) throw new Error("line " + (i + 1 + offset) + ": found a tab; YAML indentation must use spaces");
      const t = stripComment(l).replace(/\s+$/, "");
      if (t.trim()) lines.push({ ind: t.match(/^ */)[0].length, text: t.trim(), n: i + 1 + offset, raw: l });
    });
    let i = 0;
    function block(ind) {
      if (i >= lines.length) return null;
      if (lines[i].text.startsWith("- ") || lines[i].text === "-") return list(lines[i].ind);
      return map(lines[i].ind);
    }
    function map(ind) {
      const o = {};
      while (i < lines.length && lines[i].ind === ind && !lines[i].text.startsWith("- ")) {
        const L = lines[i];
        const m = L.text.match(/^("[^"]*"|'[^']*'|[^:]+?):(\s+(.*))?$/);
        if (!m) throw new Error("line " + L.n + ": expected 'key: value' but found '" + L.text + "'");
        const key = scalar(m[1]);
        const rest = m[3];
        i++;
        if (rest === "|" || rest === ">") {
          const out = [];
          while (i < lines.length && lines[i].ind > ind) { out.push(lines[i].raw.slice(lines[i].ind)); i++; }
          o[key] = out.join(rest === "|" ? "\n" : " ") + "\n";
        } else if (rest != null && rest !== "") o[key] = scalar(rest);
        else if (i < lines.length && (lines[i].ind > ind || (lines[i].ind === ind && lines[i].text.startsWith("- ")))) o[key] = block(lines[i].ind);
        else o[key] = null;
      }
      if (i < lines.length && lines[i].ind > ind) throw new Error("line " + lines[i].n + ": bad indentation (this line is indented more than the lines above it expect)");
      return o;
    }
    function list(ind) {
      const arr = [];
      while (i < lines.length && lines[i].ind === ind && (lines[i].text.startsWith("- ") || lines[i].text === "-")) {
        const L = lines[i];
        const rest = L.text === "-" ? "" : L.text.slice(2);
        if (!rest) { i++; arr.push(block(lines[i] ? lines[i].ind : ind + 2)); continue; }
        if (/^("[^"]*"|'[^']*'|[^:\s][^:]*?):(\s|$)/.test(rest) && !/^\[/.test(rest)) {
          // "- key: value" starts a map; its other keys line up under "key"
          const childInd = ind + 2 + (L.text.slice(2).match(/^ */)[0].length);
          lines[i] = { ind: childInd, text: rest.trim(), n: L.n, raw: " ".repeat(childInd) + rest.trim() };
          arr.push(map(childInd));
        } else { arr.push(scalar(rest)); i++; }
      }
      return arr;
    }
    const v = block(0);
    if (i < lines.length) throw new Error("line " + lines[i].n + ": bad indentation near '" + lines[i].text + "'");
    return v;
  }

  /** Parse one or more YAML documents. Returns an array (one item per document). */
  function parseAll(text) {
    const docs = [];
    let buf = [], start = 0;
    String(text).split("\n").forEach((l, idx) => {
      if (/^---\s*$/.test(l)) { if (buf.join("").trim()) docs.push(parseDoc(buf.join("\n"), start)); buf = []; start = idx + 1; }
      else buf.push(l);
    });
    if (buf.join("").trim()) docs.push(parseDoc(buf.join("\n"), start));
    return docs;
  }

  HTC.yaml = { parse: (t) => parseAll(t)[0], parseAll };
})(window.HTC);
