import fs from "fs"; import path from "path";
const files = process.argv.slice(2);
const props = new Set(), exps = new Set();
for (const f of files) {
  const s = fs.readFileSync(f, "utf8");
  for (const m of s.matchAll(/^\s+(?:readonly\s+)?["']?([A-Za-z_$][\w$.]*)["']?\??:/gm)) props.add(m[1]);
  for (const m of s.matchAll(/[{;,]\s*(?:readonly\s+)?["']?([A-Za-z_$][\w$]*)["']?\??:\s/g)) props.add(m[1]);
  for (const m of s.matchAll(/export (?:function|const|interface|type|class|let) ([\w$]+)/g)) exps.add(m[1]);
  for (const m of s.matchAll(/export \{([^}]*)\}/g)) for (const n of m[1].split(",")) exps.add(n.replace(/type\s+/, "").trim().split(/\s+as\s+/).pop());
  for (const m of s.matchAll(/function\s+\w+\s*(?:<[^>]*>)?\(([^)]*)\)/g)) for (const p of m[1].matchAll(/([A-Za-z_$][\w$]*)\??\s*[:=]/g)) props.add(p[1]);
}
for (const f of files) {
  const L = fs.readFileSync(f, "utf8").split("\n");
  let inFence = false;
  for (let i = 0; i < L.length; i++) {
    if (!/^\s*(\*|\/\*\*)/.test(L[i])) continue;
    if (L[i].includes("```")) { inFence = !inFence; continue; }
    if (inFence) continue;
    for (const m of L[i].matchAll(/`([a-z][a-z0-9]*[A-Z][A-Za-z0-9]*)`/g)) {
      if (!props.has(m[1]) && !exps.has(m[1])) console.log(`${path.relative(process.cwd(), f)}:${i + 1} \`${m[1]}\`  ${L[i].trim().slice(0, 150)}`);
    }
  }
}
