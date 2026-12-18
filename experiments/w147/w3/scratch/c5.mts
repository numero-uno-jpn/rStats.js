import { cases, nums } from "../fx.mts";
import { timeROC } from "../../../../src/entries/tests.js";
for (const i of [5, 36]) {
  const c = cases("fuzz1351-tests-Ctdroc")[i]!;
  const T = nums(c.input.T), d = nums(c.input.delta), m = nums(c.input.marker);
  const times = nums((c.opts as Record<string, unknown>).times);
  for (const weighting of ["marginal", "aalen"]) console.log(i, weighting, timeROC(T, d, m, { times, weighting } as never).survProb);
  const ok = m.map((v) => !Number.isNaN(v));
  const n = ok.filter(Boolean).length;
  console.log(i, "raw proportion alive at the last time", T.filter((t, j) => ok[j] && t > times[times.length - 1]!).length / n);
}
