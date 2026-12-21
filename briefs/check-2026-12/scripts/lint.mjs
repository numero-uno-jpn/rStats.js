import fs from "fs";
const txt = fs.readFileSync(process.argv[2], "utf8").split("\n");
// regroup blocks
let blocks = [], cur = null, file = "";
for (const l of txt) {
  if (l.startsWith("=== ")) { file = l.slice(4); continue; }
  const m = l.match(/^(\d+)([:>]) (.*)$/); if (!m) continue;
  if (m[2] === ">") { if (cur) { cur.decl = m[3]; blocks.push(cur); cur = null; } continue; }
  if (!cur) cur = { file, line: +m[1], lines: [] };
  cur.lines.push(m[3]);
  if (m[3].includes("*/")) { /* wait for decl */ }
}
for (const b of blocks) {
  let text = b.lines.map(s => s.replace(/^\/\*\*\s?|\*\/$|^\*\s?/g, "")).join("\n");
  const noFence = text.replace(/```[\s\S]*?```/g, "");
  const ticks = (noFence.match(/`/g) || []).length;
  if (ticks % 2) console.log(`TICKS ${b.file}:${b.line} ${b.decl.slice(0,80)}`);
  const flat = noFence.replace(/\n/g, " ");
  for (const m of flat.matchAll(/\b([A-Za-z]{2,})\s+\1\b/gi)) if (!/^(that|had|is)$/i.test(m[1])) console.log(`DUP ${b.file}:${b.line} "${m[0]}"  ...${flat.slice(Math.max(0,m.index-50), m.index+60)}`);
  const pars = (flat.match(/\(/g)||[]).length - (flat.match(/\)/g)||[]).length;
  if (pars !== 0 && !/[\[\]]/.test(flat.replace(/`[^`]*`/g,""))) console.log(`PARENS(${pars}) ${b.file}:${b.line} ${b.decl.slice(0,60)}`);
}
