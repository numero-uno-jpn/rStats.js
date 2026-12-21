import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
const ROOT = "/Users/umetaninaoyuki/repos/EMUYN/rStats.js";
const exportsList = JSON.parse(readFileSync("exports.json", "utf8"));
const exportNames = new Set(exportsList.map((e) => e.name));
function walk(d) { let r = []; for (const f of readdirSync(d)) { const p = path.join(d, f); if (statSync(p).isDirectory()) { if (f !== "fixtures") r = r.concat(walk(p)); } else if (/\.ts$/.test(f)) r.push(p); } return r; }
const files = walk(path.join(ROOT, "test"));
function strip(s) {
  // remove block comments and line comments (not inside strings, rough)
  let out = "", i = 0, n = s.length;
  while (i < n) {
    const c = s[i];
    if (c === '"' || c === "'" || c === "`") { let j = i + 1; while (j < n && s[j] !== c) { j += s[j] === "\\" ? 2 : 1; } out += s.slice(i, j + 1); i = j + 1; continue; }
    if (c === "/" && s[i + 1] === "*") { const j = s.indexOf("*/", i + 2); i = j < 0 ? n : j + 2; continue; }
    if (c === "/" && s[i + 1] === "/") { const j = s.indexOf("\n", i); i = j < 0 ? n : j; continue; }
    out += c; i++;
  }
  return out;
}
const info = {};
for (const f of files) {
  const raw = readFileSync(f, "utf8");
  const code = strip(raw);
  const rel = path.relative(ROOT, f);
  const cat = new Set();
  if (/load[A-Za-z]*Fixture\(|htestSuite\(|fixtureSuite\(|randomSuite\(|checkFixture\(|hasFixture\(|fixtures\/(?![^"'`]*mpmath)|loadRandomFixture/.test(raw)) cat.add("FX");
  if (/experiments\/[^"'`]*\.json/.test(raw)) cat.add("EXP");
  if (/referenceSuite\(|loadReference\(|\.mpmath\.json/.test(raw)) cat.add("MP");
  if (/\bR (4\.\d|gives|returns|prints|says|reports|output|value)|\bRmpfr\b|\bmpmath\b|\bin R\b|\bby R\b|\bfrom R\b|\bR's (value|output|result|answer|numbers)|\bR:|Rscript|\bR 4/.test(raw)) cat.add("INL");
  // imports
  const used = new Set();
  const imp = /import\s+(type\s+)?(\{[^}]*\}|\*\s+as\s+(\w+)|\w+)\s+from\s+["']([^"']+)["']/g;
  let m; const locals = new Map(); const nss = [];
  while ((m = imp.exec(code))) {
    if (m[1]) continue;
    const from = m[4];
    if (!/src\//.test(from) && !from.startsWith("./helpers") && !from.startsWith("../helpers")) {}
    if (m[3]) { if (/src\//.test(from)) nss.push(m[3]); continue; }
    if (m[2].startsWith("{")) {
      for (let part of m[2].slice(1, -1).split(",")) {
        part = part.trim(); if (!part || part.startsWith("type ")) continue;
        const [orig, alias] = part.split(/\s+as\s+/);
        if (exportNames.has(orig) && /src\//.test(from)) locals.set(alias ?? orig, orig);
      }
    }
  }
  const body = code.replace(imp, "");
  for (const [loc, orig] of locals) if (new RegExp(`(?<![\\w$.])${loc.replace(/\$/g, "\\$")}(?![\\w$])`).test(body)) used.add(orig);
  for (const ns of nss) { const re = new RegExp(`\\b${ns}\\.(\\w+)`, "g"); let k; while ((k = re.exec(body))) if (exportNames.has(k[1])) used.add(k[1]); }
  const helperImports = [...raw.matchAll(/from\s+["']\.\.?\/(?:helpers\/)?([\w]+)\.js["']/g)].map((x) => x[1]);
  info[rel] = { cat: [...cat], used: [...used], helperImports, edge: /edge|extreme|Extreme|scale|Scale/.test(rel) };
}
// propagate categories to helpers
for (const [rel, v] of Object.entries(info)) {
  if (!rel.startsWith("test/helpers/")) continue;
  const name = path.basename(rel, ".ts");
  const users = Object.entries(info).filter(([r, w]) => !r.startsWith("test/helpers/") && w.helperImports.includes(name));
  v.users = users.map(([r]) => r);
  const c = new Set(v.cat); for (const [, w] of users) for (const x of w.cat) c.add(x); v.cat = [...c];
}
writeFileSync("testinfo.json", JSON.stringify(info, null, 1));
const table = exportsList.map((e) => {
  const fs_ = Object.entries(info).filter(([, v]) => v.used.includes(e.name));
  const ref = fs_.filter(([, v]) => v.cat.some((c) => c === "FX" || c === "EXP" || c === "MP"));
  const inl = fs_.filter(([, v]) => v.cat.includes("INL"));
  return { ...e, files: fs_.map(([r]) => r), refFiles: ref.map(([r]) => r), inlFiles: inl.map(([r]) => r) };
});
writeFileSync("table.json", JSON.stringify(table, null, 1));
const none = table.filter((t) => t.files.length === 0);
const noref = table.filter((t) => t.files.length > 0 && t.refFiles.length === 0);
console.log("exports", table.length, "unique", new Set(table.map(t=>t.name)).size, "untested", none.length, "no-ref", noref.length, "no-ref-no-inline", noref.filter(t=>t.inlFiles.length===0).length);
