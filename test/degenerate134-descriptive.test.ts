// Descriptive statistics on degenerate data against R (1.34.0, X3; experiments/degenerate134-descriptive.R,
// experiments/check134-X3-log.md): one value, two values, all values equal, an empty vector, weights all 0, a 0 or a
// negative value in a geometric mean, a mean of 0 in a coefficient of variation, control charts without spread. The
// functions that return a number have no warnings to compare (they are not tests, models or fits).
import { describe, it } from "vitest";
import {
  IQR,
  boxplotStats,
  bwNrd,
  bwNrd0,
  cor,
  cov,
  cusum,
  cv,
  density,
  ecdf,
  ewma,
  fivenum,
  geometricMean,
  hist,
  kurtosis,
  mad,
  mean,
  meanAD,
  median,
  processCapability,
  qcc,
  quantile,
  scale,
  sd,
  skewness,
  variance,
  weightedMean,
} from "../src/entries/descriptive.js";
import { checkDegenerate, type DegenerateCase, type Fields } from "./helpers/degenerate.js";

const EXP = "degenerate134-descriptive";
const DATA: Record<string, number[]> = { one: [4.2], two: [4.2, 5.1], const: [3, 3, 3, 3, 3, 3], empty: [] };
const cases: DegenerateCase[] = [];
const NO_WARN = { warnings: false } as const;
const add = (path: string, call: () => Fields, options: DegenerateCase["options"] = NO_WARN): void => {
  cases.push({ path, call, options });
};
/** a bare R vector (run() keeps it as an array): its elements as the fields "0", "1", ... */
const vec = (v: number | readonly number[]): Fields => ({ ...(typeof v === "number" ? [v] : v) }) as never;

for (const [nm, x] of Object.entries(DATA)) {
  const idx = x.map((_, i) => i + 1);
  add(`${nm}.mean`, () => vec(mean(x)));
  add(`${nm}.median`, () => vec(median(x)));
  add(`${nm}.sd`, () => vec(sd(x)));
  add(`${nm}.var`, () => vec(variance(x)));
  add(`${nm}.mad`, () => vec(mad(x)));
  add(`${nm}.iqr`, () => vec(IQR(x)));
  add(`${nm}.fivenum`, () => vec(fivenum(x)));
  add(`${nm}.quantile`, () => vec(quantile(x, [0.1, 0.5, 0.9])));
  add(`${nm}.quantile6`, () => vec(quantile(x, [0.1, 0.5, 0.9], { type: 6 })));
  add(`${nm}.skew`, () => vec(skewness(x, { type: 3 })));
  add(`${nm}.kurt`, () => vec(kurtosis(x, { type: 3 })));
  add(`${nm}.skew1`, () => vec(skewness(x, { type: 1 })));
  add(`${nm}.cv`, () => vec(cv(x)));
  add(`${nm}.meanad`, () => vec(meanAD(x)));
  add(`${nm}.gmean`, () => vec(geometricMean(x)));
  add(`${nm}.bwnrd0`, () => vec(bwNrd0(x)));
  add(`${nm}.bwnrd`, () => vec(bwNrd(x)));
  add(`${nm}.density`, () => {
    const d = density(x, { n: 8 });
    return { x: d.x, y: d.y, bw: d.bw, warnings: d.warnings };
  }, {});
  add(`${nm}.hist`, () => {
    const h = hist(x);
    return { breaks: h.breaks, counts: h.counts };
  });
  add(`${nm}.boxplot`, () => {
    const b = boxplotStats(x);
    return { stats: b.stats, n: b.n, conf: b.conf, out: b.out };
  });
  add(`${nm}.ecdf`, () => vec([3, 4.2, 5].map(ecdf(x))));
  add(`${nm}.scale`, () => {
    const s = scale(x.map((v, i) => [v, i + 1]));
    // R's as.vector of the scaled matrix: column-major
    return { scaled: [...s.scaled.map((r) => r[0]!), ...s.scaled.map((r) => r[1]!)], center: s.center, scale: s.scale };
  });
  add(`${nm}.cor`, () => vec(cor(x, idx)));
  add(`${nm}.cov`, () => vec(cov(x, idx)));
  add(`${nm}.spearman`, () => vec(cor(x, idx, { method: "spearman" })));
  add(`${nm}.kendall`, () => vec(cor(x, idx, { method: "kendall" })));
}
add("weights0", () => vec(weightedMean([1, 2, 3], [0, 0, 0])));
add("gmean0", () => vec(geometricMean([0, 2, 3])));
add("gmeanneg", () => vec(geometricMean([-1, 2, 3])));
add("cv_mean0", () => vec(cv([-1, 1])));

// control charts without spread
const GCONST = Array.from({ length: 5 }, () => [5, 5, 5]);
const GWITHIN = [4, 5, 6, 7, 8].map((v) => [v, v, v]);
const qv = (q: ReturnType<typeof qcc>): Fields => ({
  center: q.center, "std.dev": q.stdDev, lcl: q.limits.lcl, ucl: q.limits.ucl, statistics: q.statistics, warnings: q.warnings,
});
add("qcc.xbar_const", () => qv(qcc(GCONST, { type: "xbar" })), {});
add("qcc.xbar_within", () => qv(qcc(GWITHIN, { type: "xbar" })), {});
add("qcc.R_const", () => qv(qcc(GCONST, { type: "R" })), {});
add("qcc.S_within", () => qv(qcc(GWITHIN, { type: "S" })), {});
add("qcc.one_const", () => qv(qcc(new Array<number>(10).fill(5), { type: "xbar.one" })), {});
add("qcc.p_zero", () => qv(qcc(new Array<number>(6).fill(0), { type: "p", sizes: 20 })), {});
add("qcc.c_zero", () => qv(qcc(new Array<number>(6).fill(0), { type: "c" })), {});
add("qcc.cusum_const", () => {
  const q = cusum(new Array<number>(10).fill(5));
  return { pos: q.pos, neg: q.neg, "std.dev": q.stdDev, warnings: q.warnings };
}, {});
add("qcc.ewma_const", () => {
  const q = ewma(new Array<number>(10).fill(5));
  return { y: q.y, "std.dev": q.stdDev, lcl: q.limits.lcl, warnings: q.warnings };
}, {});
add("qcc.capability_const", () => {
  const p = processCapability(qcc(GCONST, { type: "xbar" }), [3, 7]);
  return { indices: p.indices.value, warnings: p.warnings };
}, {});

const KNOWN: Record<string, string> = {
  "empty.scale": "a matrix of no rows given as an array of rows has no columns: rStats.js returns no centres and scales, R one per column (NaN)",
  "qcc.capability_const": "Cpm with a standard deviation of 0 and the center on target: (USL - LSL) / (6 * 0) = Inf in rStats.js, R's form gives 0 / 0 = NaN (proposed entry, X3)",
};

describe("descriptive statistics on degenerate data against R (experiments/degenerate134-descriptive.R)", () => {
  it("every call: R's values (and the charts' warnings), an error where R errors, the listed differences", () => {
    checkDegenerate(EXP, cases, KNOWN);
  });
});
