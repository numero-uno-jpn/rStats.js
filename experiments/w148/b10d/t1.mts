import { ocsbTest } from "/Users/umetaninaoyuki/repos/EMUYN/rStats.js/.claude/worktrees/w148a/src/timeseries/stl.ts";
const full = Array.from({ length: 48 }, (_, i) => 10 + i * 0.1 + [0, 5, 2, -3][i % 4]! + ((i * 37) % 11) / 10);
for (let n = 9; n <= 22; n++) for (const m of ["AIC","BIC","AICc"] as const) {
  let s: string; try { const r = ocsbTest(full.slice(0, n), { frequency: 4, lagMethod: m, maxlag: 3 }); s = `stat ${r.statistic} lag ${r.lagOrder}`; } catch (e) { s = "ERROR " + (e as Error).message; }
  console.log("n", n, m, s);
}
