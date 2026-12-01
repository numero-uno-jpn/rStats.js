import fs from "fs"; import path from "path";
const files = process.argv.slice(2);
const srcs = Object.fromEntries(files.map(f => [f, fs.readFileSync(f, "utf8")]));
const norm = s => s.trim().replace(/^['"`]|['"`]$/g, "").replace(/\s+/g, "").replace(/;$/, "").replace(/\.$/,"");
for (const f of files) {
  const src = srcs[f]; const L = src.split("\n");
  for (let i = 0; i < L.length; i++) {
    const m = L[i].match(/^\s*(?:readonly\s+)?([A-Za-z_$][\w$]*)\?:/); if (!m) continue;
    let j = i - 1; if (!L[j]?.includes("*/")) continue;
    let k = j; while (k >= 0 && !L[k].includes("/**")) k--;
    const doc = L.slice(k, j + 1).join(" ").replace(/\s*\*\s*/g, " ");
    const name = m[1];
    const dm = doc.match(/[Dd]efault(?:s to|:)?\s+(`[^`]+`|-?[\d.e+-]+\b|"[^"]+"|true|false)/) || doc.match(/(`[^`]+`|"[^"]+")\s*\((?:the )?default/);
    if (!dm) continue;
    const documented = norm(dm[1]);
    const re = new RegExp(`\\.${name}\\s*\\?\\?\\s*([^,;)\\]}]+)`, "g");
    const local = [...src.matchAll(re)];
    if (local.length) continue;
    const found = new Set();
    for (const [g, s] of Object.entries(srcs)) if (g !== f) for (const mm of s.matchAll(re)) found.add(norm(mm[1]));
    if (found.size === 0) { console.log(`UNVERIFIED ${path.relative(process.cwd(), f)}:${i + 1} ${name} doc=${documented}`); continue; }
    if ([...found].some(v => v === documented || v.includes(documented) || documented.includes(v))) continue;
    console.log(`ELSEWHERE ${path.relative(process.cwd(), f)}:${i + 1} ${name}: doc=${documented} code=${[...found].join(" | ").slice(0, 120)}`);
  }
}
