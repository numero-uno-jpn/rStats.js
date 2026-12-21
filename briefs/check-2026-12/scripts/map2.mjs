import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
const ROOT = "/Users/umetaninaoyuki/repos/EMUYN/rStats.js";
const exportsList = JSON.parse(readFileSync("exports.json", "utf8"));
const exportNames = new Set(exportsList.map((e) => e.name));
function walk(d) { let r = []; for (const f of readdirSync(d)) { const p = path.join(d, f); if (statSync(p).isDirectory()) { if (f !== "fixtures" && f !== "browser") r = r.concat(walk(p)); } else if (/\.ts$/.test(f)) r.push(p); } return r; }
const files = walk(path.join(ROOT, "test"));
function strip(s) {
  let out = "", i = 0, n = s.length;
  while (i < n) {
    const c = s[i];
    if (c === '"' || c === "'" || c === "`") { let j = i + 1; while (j < n && s[j] !== c) { j += s[j] === "\\" ? 2 : 1; } out += s.slice(i, j + 1); i = j + 1; continue; }
    if (c === "/" && s[i + 1] === "*") { const j = s.indexOf("*/", i + 2); const e = j < 0 ? n : j + 2; out += s.slice(i, e).replace(/[^\n]/g, " "); i = e; continue; }
    if (c === "/" && s[i + 1] === "/") { const j = s.indexOf("\n", i); const e = j < 0 ? n : j; out += " ".repeat(e - i); i = e; continue; }
    out += c; i++;
  }
  return out;
}
function statements(code) {
  const out = []; let cur = "", depth = 0, i = 0, n = code.length; let start = 0; const starts = []; const push = (t) => { out.push(t); starts.push(start); start = i; };
  while (i < n) {
    const c = code[i];
    if (c === '"' || c === "'" || c === "`") { let j = i + 1; while (j < n && code[j] !== c) j += code[j] === "\\" ? 2 : 1; cur += code.slice(i, j + 1); i = j + 1; continue; }
    if ("([{".includes(c)) depth++;
    if (")]}".includes(c)) depth--;
    cur += c; i++;
    if (depth === 0 && (c === ";" || (c === "}" && /^\s*(function|class|describe|it|test|for|if)\b|^\s*(export\s+)?(async\s+)?function/.test(cur)))) {
      // for "}" only end if next non-space is newline-start of new statement
      if (c === "}") { const rest = code.slice(i).match(/^[ \t]*\n/); if (!rest) continue; }
      if (cur.trim()) push(cur); else start = i; cur = "";
    } else if (depth === 0 && c === "\n") {
      const t = cur.trim(); const next = code.slice(i).match(/^\s*(\S)/);
      if (t && /[)}\]]$/.test(t) && next && !/[.)\]?:+\-*/|&=,]/.test(next[1])) { push(cur); cur = ""; }
    }
  }
  if (cur.trim()) push(cur);
  return out.map((t, k) => ({ t, start: starts[k] }));
}
const FIXRE = /load[A-Za-z]*Fixture\(|htestSuite\(|fixtureSuite\(|randomSuite\(|checkFixture\(|referenceSuite\(|loadReference\(|readFileSync\([^;]*(fixtures|experiments)|fixtures\/|experiments\/[^"'`]*\.json|fixturePath|readJson\(|fixture\(/;
function analyze(rel, raw, helperReach) {
  const code = strip(raw);
  const imp = /import\s+(type\s+)?(\{[^}]*\}|\*\s+as\s+(\w+)|\w+)\s+from\s+["']([^"']+)["']\s*;?/g;
  let m; const locals = new Map(); const nss = []; const helperLocals = new Map(); const fxImports = new Set();
  while ((m = imp.exec(code))) {
    if (m[1]) continue; const from = m[4];
    if (/(fixtures|experiments)\/.*\.json$/.test(from)) { if (!m[2].startsWith("{") && !m[3]) fxImports.add(m[2].trim()); continue; }
    if (m[3]) { if (/src\//.test(from)) nss.push(m[3]); continue; }
    if (!m[2].startsWith("{")) continue;
    for (let part of m[2].slice(1, -1).split(",")) {
      part = part.trim(); if (!part || part.startsWith("type ")) continue;
      const [orig, alias] = part.split(/\s+as\s+/);
      if (/src\//.test(from) && exportNames.has(orig)) locals.set(alias ?? orig, orig);
      const hm = from.match(/helpers\/(\w+)\.js$|^\.\/(\w+)\.js$/);
      if (hm) { const hf = hm[1] ?? hm[2]; const reach = helperReach[hf]?.[orig]; if (reach) helperLocals.set(alias ?? orig, reach); }
    }
  }
  const body = code.replace(imp, (x) => x.replace(/[^\n]/g, " "));
  const stmts = statements(body).map(({ t: text, start }) => {
    const decl = new Set();
    const dm = text.match(/^\s*(?:export\s+)?(?:async\s+)?(?:const|let|var|function\*?|class)\s+(\w+)/); if (dm) decl.add(dm[1]);
    if (/^\s*(?:export\s+)?(?:const|let|var)\s/.test(text)) { let d = 0, seg = ""; for (const ch of text) { if ("([{".includes(ch)) d++; else if (")]}".includes(ch)) d--; if (d === 0 && ch === ",") { const mm = seg.match(/^\s*,?\s*(\w+)\s*(?::[^=]*)?=/); if (mm) decl.add(mm[1]); seg = ""; } seg += ch; } const mm = seg.match(/^\s*,\s*(\w+)\s*(?::[^=]*)?=/); if (mm) decl.add(mm[1]); }
    const dd = text.match(/^\s*(?:export\s+)?(?:const|let|var)\s+[{[]([^=]*)[}\]]\s*=/); if (dd) for (const x of dd[1].split(/[,\s:]+/)) if (/^\w+$/.test(x)) decl.add(x);
    const ids = new Set(text.match(/[A-Za-z_$][\w$]*/g) ?? []);
    const ex = new Set(); for (const [l, o] of locals) if (ids.has(l)) ex.add(o);
    for (const ns of nss) { const re = new RegExp(`\\b${ns}\\.(\\w+)`, "g"); let k; while ((k = re.exec(text))) if (exportNames.has(k[1])) ex.add(k[1]); }
    for (const [l, reach] of helperLocals) if (ids.has(l)) for (const e of reach.all) ex.add(e);
    const usesHelperRef = [...helperLocals].some(([l, r]) => ids.has(l) && r.ref);
    const l0 = body.slice(0, start).split("\n").length; const l1 = l0 + text.split("\n").length - 1;
    return { text, decl, ids, ex, ref: FIXRE.test(text) || usesHelperRef, l0, l1 };
  });
  // declared-name index
  const byName = new Map(); stmts.forEach((s, i) => { for (const d of s.decl) byName.set(d, i); });
  // fixture-derived propagation
  let changed = true; const fxNames = new Set(fxImports);
  while (changed) { changed = false; for (const s of stmts) { if (!s.ref && [...s.ids].some((x) => fxNames.has(x) && !s.decl.has(x))) { s.ref = true; changed = true; } if (s.ref) for (const d of s.decl) if (!fxNames.has(d)) { fxNames.add(d); changed = true; } } }
  // reach: exports reachable from statement through top-level helper names
  const reachCache = new Map();
  function reach(i, seen = new Set()) {
    if (seen.has(i)) return new Set(); seen.add(i);
    const s = stmts[i]; const r = new Set(s.ex);
    for (const id of s.ids) { const j = byName.get(id); if (j !== undefined && j !== i && !s.decl.has(id)) for (const e of reach(j, seen)) r.add(e); }
    return r;
  }
  const all = new Set(), refEx = new Set(), edgeEx = new Set(), degEx = new Set();
  const EDGE = /1e[+]?(2\d\d|30\d)\b|1e-(2\d\d|30\d|32\d)\b|\b2 \*\* -?\d{3,4}\b|MAX_VALUE|MIN_VALUE|5e-324|SCALES|expectScaleInvariant|scaleInvarian|1e\+?15\d\b|1e-15\d\b|1e\+?1[0-9]{2}\b|1e-1[0-9]{2}\b/;
  const DEG = /degenerate|constant|all (equal|tied)|ties|tied|single (value|observation|row|group)|one (value|observation|group|row)|n = [12]\b|empty|zero variance|separat|singular|collinear|rank[- ]deficien|NaN|missing/i;
  const fxText = (t) => { const names = new Set(); for (const m of t.matchAll(/(?:name:\s*|Fixture\(\s*|hasFixture\(\s*|fixtures\/|experiments\/|load\(\s*)["'`]?([\w.\-]+?)(?:\.json)?["'`]/g)) names.add(m[1]); for (const m of t.matchAll(/["'`]([\w\-]+)["'`]/g)) names.add(m[1]); let ext = false; for (const n of names) { const c = fxCache(n); if (c) { ext = true; break; } } return ext; };
  stmts.forEach((s, i) => { const r = reach(i); for (const e of r) all.add(e); if (s.ref) for (const e of r) refEx.add(e); if (s.ref && fxText(s.text)) for (const e of r) edgeEx.add(e); if (EDGE.test(s.text)) for (const e of s.ex) edgeEx.add(e); if (DEG.test(s.text)) for (const e of s.ex) degEx.add(e); });
  // per declared top-level name reach (for helpers)
  const named = {}; for (const [nm, i] of byName) named[nm] = { all: [...reach(i)], ref: stmts[i].ref };
  return { all, refEx, edgeEx, degEx, named, nstmt: stmts.length, refRanges: stmts.filter((s) => s.ref).map((s) => [s.l0, s.l1]) };
}
const fxMemo = new Map();
function fxCache(n) {
  if (fxMemo.has(n)) return fxMemo.get(n);
  let v = false;
  for (const f of [`test/fixtures/${n}.json`, `experiments/${n}.json`]) { try { const t = readFileSync(path.join(ROOT, f), "utf8"); if (/\de[+]?(2\d\d|30\d)\b|\de-(2\d\d|3[0-2]\d)\b|"Inf"|5e-324|1.797\d*e\+?308/.test(t)) v = true; } catch {} }
  fxMemo.set(n, v); return v;
}
// helpers first (two passes for helper->helper)
let helperReach = {};
for (let pass = 0; pass < 2; pass++) {
  const hr = {};
  for (const f of files.filter((f) => f.includes("/helpers/"))) { const a = analyze(f, readFileSync(f, "utf8"), helperReach); hr[path.basename(f, ".ts")] = a.named; }
  helperReach = hr;
}
const info = {};
for (const f of files.filter((f) => !f.includes("/helpers/"))) {
  const a = analyze(f, readFileSync(f, "utf8"), helperReach);
  info[path.relative(ROOT, f)] = { all: [...a.all], ref: [...a.refEx], edge: [...a.edgeEx], deg: [...a.degEx], nstmt: a.nstmt, refRanges: a.refRanges };
}
writeFileSync("testinfo2.json", JSON.stringify(info));
const table = exportsList.map((e) => {
  const fs_ = Object.entries(info).filter(([, v]) => v.all.includes(e.name)).map(([r]) => r);
  const ref = Object.entries(info).filter(([, v]) => v.ref.includes(e.name)).map(([r]) => r);
  const edge = Object.entries(info).filter(([, v]) => v.edge.includes(e.name)).map(([r]) => r);
  const deg = Object.entries(info).filter(([, v]) => v.deg.includes(e.name)).map(([r]) => r);
  return { ...e, files: fs_, refFiles: ref, edgeFiles: edge, degFiles: deg };
});
writeFileSync("table2.json", JSON.stringify(table, null, 1));
console.log("no-edge-scale", table.filter((t) => t.files.length && !t.edgeFiles.length).length, "no-degenerate", table.filter((t) => t.files.length && !t.degFiles.length).length, "neither", table.filter((t) => t.files.length && !t.edgeFiles.length && !t.degFiles.length).length);
console.log("exports", table.length, "untested", table.filter((t) => !t.files.length).length, "no-ref", table.filter((t) => t.files.length && !t.refFiles.length).length);
