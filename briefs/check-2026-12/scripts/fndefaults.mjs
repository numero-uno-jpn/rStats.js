import fs from "fs"; import path from "path";
for (const f of process.argv.slice(2)) {
  const src = fs.readFileSync(f, "utf8"); const L = src.split("\n");
  for (let i = 0; i < L.length; i++) {
    if (!/^\s*(\*|\/\*\*)/.test(L[i])) continue;
    const line = L[i] + " " + (L[i + 1] ?? "").replace(/^\s*\*\s?/, "");
    for (const m of line.matchAll(/`([A-Za-z_$][\w$]*)(?::\s*|`\s*`)([^`]+)`\s*\((?:the |by )?default/g)) {
      const [ , name, val] = m; const v = val.replace(/\s+/g, "").replace(/^"|"$/g, "");
      const re = new RegExp(`\\b${name}\\s*\\?\\?\\s*([^,;)\\]}]+)`, "g");
      const found = [...src.matchAll(re)].map(x => x[1].trim().replace(/\s+/g, "").replace(/^"|"$/g, ""));
      if (found.length && !found.some(x => x === v || x.includes(v))) console.log(`${path.relative(process.cwd(), f)}:${i + 1} ${name}: doc=${v} code=${found.join(" | ").slice(0, 120)}`);
    }
  }
}
