import { gamma } from "/Users/umetaninaoyuki/repos/EMUYN/rStats.js/.claude/worktrees/w147num/src/special/gamma.ts";
let s = 0; const t0 = performance.now();
for (let i = 0; i < 200000; i++) s += gamma(34 + (i % 1000) * 0.137);
console.log(((performance.now() - t0) / 200000 * 1e3).toFixed(3), "us per call", s > 0);
