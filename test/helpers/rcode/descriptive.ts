// The cases of the summaries and the tests of normality (src/rcode/descriptive.ts).
//
// Written for rStats.js.

import type { AreaCase } from "./area.js";
import { ref } from "./area.js";

const x = [2.1, 3.4, 1.9, 5.6, 4.4, 3.3, 2.8, 6.9, 3.1, 4.0, 2.5, 3.8, 7.7, 3.6, 2.9, 4.8, 3.0, 5.2, 2.2, 3.5];
const missing = [...x, null];
const frames = { data: { x: missing } };
const NUMBERS = { r: "function(x) as.vector(x)", js: (r: unknown) => r };
const TEST = { r: "function(x) c(x$statistic, x$p.value)", js: (r: { statistic: unknown; pValue: number }) => [r.statistic, r.pValue] };
const one = (fn: string, id: string, options?: Record<string, unknown>, more: Partial<AreaCase> = {}): AreaCase =>
  ({ id: `${fn}-${id}`, fn, args: options === undefined ? [x] : [missing, options], ...NUMBERS, ...more });
const TABLE = { r: "function(x) c(as.numeric(names(x)), x)", js: (r: { values: number[]; counts: number[] }) => [r.values, r.counts] };

export const descriptiveCases: AreaCase[] = [
  ...["mean", "sd", "variance", "median", "IQR", "mad"].flatMap((fn) => [
    one(fn, "plain"),
    one(fn, "missing", { naRm: true }),
    one(fn, "kept", { naRm: false }, fn === "IQR" ? { args: [x, { naRm: false }] } : {}),
    { id: `${fn}-ref`, fn, args: [ref("data$x"), { naRm: true }], frames, ...NUMBERS },
  ]),
  one("mean", "trim", { trim: 0.12, naRm: true }),
  one("mad", "options", { center: 3, constant: 1.2, low: true, naRm: true }),
  one("mad", "high", { high: true, naRm: true }),
  one("quantile", "plain"),
  { id: "quantile-one", fn: "quantile", args: [x, 0.3], ...NUMBERS },
  { id: "quantile-some", fn: "quantile", args: [missing, [0.1, 0.33, 0.95], { naRm: true }], ...NUMBERS },
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((type) => [
    { id: `quantile-type${type}`, fn: "quantile", args: [x, [0.13, 0.5, 0.88], { type }], ...NUMBERS },
    one("IQR", `type${type}`, { type, naRm: true }),
  ]),
  ...["skewness", "kurtosis"].flatMap((fn) => [one(fn, "plain"), one(fn, "missing", {}), ...[1, 2, 3].map((type) => one(fn, `type${type}`, { type }))]),
  { id: "table-plain", fn: "table", args: [[3, 1, 3, 2.5, 1, 1]], ...TABLE },
  ...["no", "ifany", "always"].map((useNA) => ({ id: `table-${useNA}`, fn: "table", args: [[3, 1, 3, 2.5, null, 1], { useNA }], ...TABLE })),
  ...["shapiroTest", "lillieTest", "cvmTest", "sfTest", "adTest"].flatMap((fn) => [
    one(fn, "plain", undefined, TEST),
    { id: `${fn}-ref`, fn, args: [ref("data$x")], frames, ...TEST },
  ]),
  one("grubbsTest", "plain", undefined, TEST),
  one("grubbsTest", "opposite", { opposite: true, type: 10 }, TEST),
  one("grubbsTest", "two-sided", { twoSided: true }, { ...TEST, args: [[...x, 14], { twoSided: true }] }),
];
