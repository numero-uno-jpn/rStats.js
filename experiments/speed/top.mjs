// node top.mjs <file.cpuprofile> [n]: the functions with the most time of their own
import { readFileSync } from "node:fs";
const p = JSON.parse(readFileSync(process.argv[2], "utf8")), self = new Map(), at = new Map(p.nodes.map((n) => [n.id, n]));
p.samples.forEach((id, i) => { const c = at.get(id).callFrame, k = `${c.functionName || "(anonymous)"}:${c.lineNumber + 1}`; self.set(k, (self.get(k) ?? 0) + p.timeDeltas[i]); });
const all = [...self.values()].reduce((a, b) => a + b, 0);
console.log([...self].sort((a, b) => b[1] - a[1]).slice(0, Number(process.argv[3] ?? 9)).map(([k, v]) => `${((100 * v) / all).toFixed(0)}% ${k}`).join("  "));
