// W3 batch 3: Ctd-2's five cases (SeSpPPVNPV 86, 97, 120; confint 198; plotAUCcurve 286): input, R, rStats.js
import { cases, nums } from "./fx.mts";
import { seSpPPVNPV, timeROC, timeROCAucCurve, timeROCConfint } from "../../../src/entries/tests.js";
const cs = cases("fuzz1351-tests-Ctdroc");
const want = (process.argv[2] ?? "86,97,120,198,286").split(",").map(Number);
for (const i of want) {
  const c = cs[i]!; const inp = c.input as any;
  console.log(i, c.fn, JSON.stringify(c.axes), JSON.stringify(c.opts));
  console.log("  T", JSON.stringify(nums(inp.T)), "delta", JSON.stringify(nums(inp.delta)), "marker", JSON.stringify(nums(inp.marker)), "cut", JSON.stringify(inp.cutpoint), "fitTimes", JSON.stringify(inp.fitTimes), "seed", JSON.stringify(inp.seed));
  console.log("  R", JSON.stringify(c.r).slice(0, 1600));
}
// rStats.js on 198 (confint) and 286 (plotAUCcurve), as the test calls them
import { setSeed } from "../../../src/entries/distributions.js";
for (const i of [198, 286]) {
  const c = cs[i]!; const inp = c.input as any;
  const fit = timeROC(nums(inp.T), nums(inp.delta), nums(inp.marker), { times: nums(inp.fitTimes), iid: true });
  console.log(i, "fit auc", JSON.stringify((fit as any).auc ?? [(fit as any).auc1, (fit as any).auc2]), "sd", JSON.stringify((fit as any).inference));
  setSeed(nums(inp.seed)[0]!);
  if (c.fn === "confint.timeROC") console.log("  ci", JSON.stringify(timeROCConfint(fit, { nSim: 300 } as any)));
  else console.log("  curve", JSON.stringify(timeROCAucCurve(fit, { level: 0.5 } as any)));
}
