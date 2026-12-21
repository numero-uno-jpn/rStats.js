import fs from "fs"; import path from "path";
// properties with the same name in several interfaces of one file whose stated defaults differ
for (const f of process.argv.slice(2)) {
  const L = fs.readFileSync(f, "utf8").split("\n");
  const props = {};
  let iface = null;
  for (let i = 0; i < L.length; i++) {
    const im = L[i].match(/^export interface (\w+)/); if (im) iface = im[1];
    if (/^}/.test(L[i])) iface = null;
    if (!iface) continue;
    const m = L[i].match(/^  (?:readonly\s+)?([A-Za-z_$][\w$]*)\??:/); if (!m) continue;
    let j = i - 1; if (!L[j]?.includes("*/")) continue;
    let k = j; while (k >= 0 && !L[k].includes("/**")) k--;
    const doc = L.slice(k, j + 1).join(" ").replace(/\s*\*\s*/g, " ").replace(/\/\s*/,"").trim();
    const d = doc.match(/[Dd]efault[^.;]*/)?.[0] ?? "";
    (props[m[1]] ??= []).push({ iface, line: i + 1, d, doc });
  }
  for (const [name, arr] of Object.entries(props)) {
    const ds = new Set(arr.map(a => a.d).filter(Boolean));
    if (arr.length > 1 && ds.size > 1) {
      console.log(`${path.relative(process.cwd(), f)} ${name}:`);
      for (const a of arr) console.log(`   ${a.line} ${a.iface}: ${a.d.slice(0, 140)}`);
    }
  }
}
