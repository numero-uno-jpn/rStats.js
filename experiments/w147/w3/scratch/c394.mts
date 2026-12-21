import { cases } from "/Users/umetaninaoyuki/repos/EMUYN/rStats.js/.claude/worktrees/w147num/experiments/w147/w3/fx.mts";
const cs = cases("fuzz1351-tests-Croc");
cs.forEach((c, i) => { if (c.fn === "cov.roc" && c.opts.method === "obuchowski") console.log(i, JSON.stringify(c.opts), JSON.stringify(c.r).slice(0, 200), JSON.stringify(c.axes)); });
