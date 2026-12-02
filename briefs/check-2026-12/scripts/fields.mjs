import fs from "fs"; import path from "path";
const files = process.argv.slice(2);
// global set of all property names and exported identifiers in src
const all = new Set();
for (const f of files) {
  const s = fs.readFileSync(f, "utf8");
  for (const m of s.matchAll(/^\s+(?:readonly\s+)?([A-Za-z_$][\w$]*)\??:/gm)) all.add(m[1]);
  for (const m of s.matchAll(/export (?:function|const|interface|type|class) ([\w$]+)/g)) all.add(m[1]);
  for (const m of s.matchAll(/\b([A-Za-z_$][\w$]*)\s*[:=]/g)) all.add(m[1]);
  for (const m of s.matchAll(/["']([A-Za-z_$][\w$]*)["']/g)) all.add(m[1]);
}
for (const f of files) {
  const L = fs.readFileSync(f, "utf8").split("\n");
  for (let i = 0; i < L.length; i++) {
    if (!/^\s*(\*|\/\*\*)/.test(L[i])) continue;
    const noCode = L[i].replace(/```.*$/, "");
    for (const m of noCode.matchAll(/`([a-z][a-z0-9]*[A-Z][A-Za-z0-9]*)`/g)) {
      if (!all.has(m[1])) console.log(`${path.relative(process.cwd(), f)}:${i + 1} \`${m[1]}\`  ${L[i].trim().slice(0, 140)}`);
    }
  }
}
