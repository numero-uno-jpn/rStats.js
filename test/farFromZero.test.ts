// Data far from 0 against their spread: a statistic that does not depend on the origin is the same after an exact shift
// (1.50.0, claude-code-work #32; before, the means were rounded to doubles and then subtracted: 1e-8 at 1e9)
import { describe, expect, it } from "vitest";
import { scale } from "../src/entries/descriptive.js";
import { prcomp } from "../src/entries/linalg.js";
import { manova, manovaSummary, princomp } from "../src/entries/multivariate.js";
import { smoothSpline } from "../src/entries/smoothing.js";
import {
  cohensD, dunnettTest, gamesHowellTest, hedgesG, leveneTest, onewayTest, pairwiseTTest, scheffePostHoc, scheffeTest, tamhaneT2Test, tTest, tTOST, tukeyTest,
  TukeyHSD, williamsTest, zTest,
} from "../src/entries/tests.js";
import { ar } from "../src/entries/timeseries.js";
import { near } from "./helpers/farData.js";

const OFFSET = 2 ** 30;
// on a grid of 2^-10, so that the sum with the offset is exact
const groups = [[1.2, 0.7, 1.9, 1.4, 0.3], [2.1, 1.8, 2.6, 1.1, 2.4], [2.9, 2.2, 3.4, 1.7, 3.1]].map((g) => g.map((v) => Math.round(v * 1024) / 1024));
const far = groups.map((g) => g.map((v) => v + OFFSET));
const g = groups.flatMap((v, i) => v.map(() => i + 1));
const second = [0.5, 1.25, 0.75, 2, 1, 1.5, 0.25, 2.25, 1.75, 1, 3, 2.5, 1.5, 0.75, 2];
const x = second.map((_, i) => i + (i % 3) / 4);

/** Every number of a result, without the counts of dataUsage */
function numbers(v: unknown, out: number[] = []): number[] {
  if (typeof v === "number") out.push(v);
  else if (Array.isArray(v)) for (const w of v) numbers(w, out);
  else if (v !== null && typeof v === "object") for (const [k, w] of Object.entries(v)) if (k !== "dataUsage") numbers(w, out);
  return out;
}
const CALLS: Record<string, (d: number[][]) => unknown> = {
  "onewayTest (equal variances)": (d) => { const r = onewayTest(d, { varEqual: true }); return [r.statistic, r.pValue]; },
  "onewayTest (Welch)": (d) => { const r = onewayTest(d); return [r.statistic, r.pValue]; },
  "tTest (Welch)": (d) => { const r = tTest(d[0]!, d[1]!); return [r.statistic, r.pValue, r.confInt]; },
  "tTest (equal variances)": (d) => { const r = tTest(d[0]!, d[1]!, { varEqual: true }); return [r.statistic, r.pValue, r.confInt]; },
  "tTest (one sample)": (d) => { const r = tTest(d[0]!, { mu: 1 + (d === far ? OFFSET : 0) }); return [r.statistic, r.pValue]; },
  zTest: (d) => { const r = zTest(d[0]!, d[1]!, { sigmaX: 1, sigmaY: 2 }); return [r.statistic, r.pValue, r.confInt]; },
  tTOST: (d) => { const r = tTOST(d[0]!, d[1]!, { eqb: 1 }); return [r.tTest, r.lower, r.upper, r.raw, r.smd]; },
  TukeyHSD: (d) => { const r = TukeyHSD(d); return [r.diff, r.lwr, r.upr]; },
  pairwiseTTest: (d) => pairwiseTTest(d.flat(), g).pValue.flat().filter((v) => v !== null),
  tukeyTest: (d) => tukeyTest(d.flat(), g).statistic,
  gamesHowellTest: (d) => gamesHowellTest(d.flat(), g).statistic,
  tamhaneT2Test: (d) => tamhaneT2Test(d.flat(), g).statistic,
  scheffeTest: (d) => scheffeTest(d.flat(), g).statistic,
  dunnettTest: (d) => dunnettTest(d.flat(), g).statistic,
  williamsTest: (d) => williamsTest(d.flat(), g).statistic,
  "leveneTest (mean)": (d) => leveneTest(d.flat(), g, { center: "mean" }).table.flat().filter(Number.isFinite),
  scheffePostHoc: (d) => scheffePostHoc(d.flat(), g),
  cohensD: (d) => cohensD(d[0]!, d[1]!),
  hedgesG: (d) => hedgesG(d[0]!, d[1]!),
  manova: (d) => { const r = manovaSummary(manova("cbind(a, b) ~ g", { a: d.flat(), b: second, g: g.map(String) })); return [r.Pillai, r.Wilks]; },
  scale: (d) => scale(d.flat().map((v, i) => [v, second[i]!])).scaled,
  prcomp: (d) => { const r = prcomp(d.flat().map((v, i) => [v, second[i]!])); return [r.sdev, r.rotation, r.x]; },
  princomp: (d) => { const r = princomp(d.flat().map((v, i) => [v, second[i]!])); return [r.sdev, r.scores]; },
  ar: (d) => { const r = ar(d.flat()); return [r.ar, r.varPred, r.residuals]; },
  smoothSpline: (d) => { const r = smoothSpline(x, d.flat()); return [r.df, r.crit]; },
};

describe("data far from 0 against their spread", () => {
  it.each(Object.keys(CALLS))("%s does not depend on the origin", (name) => {
    const home = numbers(CALLS[name]!(groups)), there = numbers(CALLS[name]!(far));
    expect(home.length).toBeGreaterThan(0);
    expect(there.length).toBe(home.length);
    // (the spline's smoothing parameter is that of an optimiser)
    const tol = name === "smoothSpline" ? 1e-7 : 1e-12;
    expect(there.map((v, i) => [v, home[i]!]).filter(([a, b]) => !near(a!, b!, tol))).toEqual([]);
  });

  it("onewayTest gives the F of the example of claude-code-work #32", () => {
    const y = [[1.2, 0.7, 1.9, 1.4, 0.3], [2.1, 1.8, 2.6, 1.1, 2.4], [2.9, 2.2, 3.4, 1.7, 3.1]].map((r) => r.map((v) => v + 1e9));
    const z = y.map((r) => r.map((v) => v - 1e9));
    for (const varEqual of [true, false]) {
      const a = onewayTest(y, { varEqual }).statistic, b = onewayTest(z, { varEqual }).statistic;
      expect(Math.abs(a - b) / b).toBeLessThan(2e-15);
    }
  });
});
