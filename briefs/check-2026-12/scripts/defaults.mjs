// heuristic: documented defaults of option properties vs `x.prop ?? lit` / destructuring defaults in the same file
import fs from "fs"; import path from "path";
const files = process.argv.slice(2);
const norm = s => s.trim().replace(/^['"`]|['"`]$/g, "").replace(/\s+/g, "").replace(/;$/, "").replace(/\.$/,"");
let n = 0;
for (const f of files) {
  const src = fs.readFileSync(f, "utf8"); const L = src.split("\n");
  for (let i = 0; i < L.length; i++) {
    const m = L[i].match(/^\s*(?:readonly\s+)?([A-Za-z_$][\w$]*|"[^"]+")\?:/); if (!m) continue;
    // find the doc block above
    let j = i - 1; if (!L[j]?.includes("*/")) continue;
    let k = j; while (k >= 0 && !L[k].includes("/**")) k--;
    const doc = L.slice(k, j + 1).join(" ").replace(/\s*\*\s*/g, " ");
    const name = m[1].replace(/"/g, "");
    let dm = doc.match(/[Dd]efault(?:s to|:)?\s+(`[^`]+`|[-\w.+"']+)/) || doc.match(/(`[^`]+`|"[^"]+")\s*\((?:the )?default/);
    if (!dm) continue;
    const documented = norm(dm[1]);
    const esc = name.replace(/[$.]/g, "\\$&");
    const re = new RegExp(`(?:\\.${esc}|\\["${esc}"\\]|\\b${esc}\\b)\\s*\\?\\?\\s*([^,;)\\]}]+)`, "g");
    const re2 = new RegExp(`[{,]\\s*${esc}\\s*=\\s*([^,;}\\n]+)`, "g");
    const found = new Set();
    for (const r of [re, re2]) for (const mm of src.matchAll(r)) found.add(norm(mm[1]));
    if (found.size === 0) continue;
    if ([...found].some(v => v === documented || v.includes(documented) || documented.includes(v))) continue;
    n++;
    console.log(`${path.relative(process.cwd(), f)}:${i + 1} ${name}: doc=${documented} code=${[...found].join(" | ").slice(0, 160)}`);
  }
}
console.error(n, "candidates");
