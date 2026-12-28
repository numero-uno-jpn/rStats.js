// The cases of the other functions of rstats-js/descriptive (src/rcode/dataTools.ts).
//
// Written for rStats.js.

import type { AreaCase, Columns } from "./area.js";
import { ref } from "./area.js";

type M = number[][];
type Case = Partial<AreaCase>;
const x = [2.1, 3.4, 1.9, 5.6, 4.4, 3.3, 2.8, 6.9, 3.1, 4.0, 2.5, 3.8];
const y = [1.0, 2.2, 1.7, 3.6, 3.1, 2.0, 2.4, 4.9, 1.1, 2.7, 2.6, 2.3];
const gap = [...x.slice(0, 11), null];
const NUMBERS: Pick<AreaCase, "r" | "js"> = { r: "function(x) if (is.null(dim(x))) as.vector(x) else as.vector(t(x))", js: (r: unknown) => r };
const it = (fn: string, id: string, args: unknown[], more: Case = {}): AreaCase => ({ id: `${fn}-${id}`, fn, args, ...NUMBERS, ...more });
const pick = (r: string, js: (r: never) => unknown): Case => ({ r: `function(x) ${r}`, js });
/** Strings as numbers both sides can compare: their code points added up by place */
const HASH = "h <- function(v) if (is.numeric(v) || is.logical(v)) as.numeric(v) else vapply(as.character(v), function(s) if (is.na(s)) NA_real_ else sum(utf8ToInt(s) * seq_len(nchar(s))), 0, USE.NAMES = FALSE)";
const hash = (v: unknown): unknown => (typeof v === "string" ? Array.from(v).reduce((s, c, i) => s + c.codePointAt(0)! * (i + 1), 0) : v);
const FRAME = pick(`{ ${HASH}; c(h(names(x)), unlist(lapply(x, h), use.names = FALSE)) }`, (r: Columns) => [Object.keys(r).map(hash), Object.values(r).map((c) => c.map(hash))]);
const TABLE = pick(`{ ${HASH}; c(dim(x), as.vector(x), unlist(lapply(dimnames(x), function(l) h(ifelse(is.na(l), "NA", l))), use.names = FALSE)) }`, (r: { counts: number[]; dim: number[]; levels: string[][] }) => [r.dim, r.counts, r.levels.map((l) => l.map(hash))]);

const W: Columns = { a: [1, 2, 4, 3, 7], b: [2, 1, 5, 4, 4.5], c: [0.3, 1.2, 0.8, 2, 1.1] };
const holes: Columns = { a: [1, 2, 4, 3, 7], b: [2, 1, null, 4, 4.5] };
const rows = (d: Columns): (number | null)[][] => Object.values(d)[0]!.map((_, i) => Object.values(d).map((c) => c[i] as number | null));
const MATRIX = pick("as.vector(t(x))", (r: { values: M } | M | number) => (typeof r === "object" && !Array.isArray(r) ? r.values : r));
const USES = ["everything", "all.obs", "complete.obs", "na.or.complete", "pairwise.complete.obs"];

const D: Columns = {
  g: ["b", "a", "b", "c", "a", "b", null, "c"], h: ["u", "u", "v", "v", "u", "v", "u", "v"], n: [3, 1, 2, 5, 4, 2, 7, 1], w: [1, 0.5, 2, 1.5, 1, 1, 2, 0.5],
};
const T2 = { counts: [3, 1, 4, 2, 5, 9], dim: [2, 3], names: ["r", "k"], levels: [["p", "q"], ["x", "y", "z"]] };
const T3 = { counts: [3, 1, 4, 2, 5, 9, 2, 6], dim: [2, 2, 2] };
const sum = (v: number[]): number => v.reduce((s, w) => s + w, 0);
const high = (v: number[]): number => Math.max(...v);
const SUM = ref("function(v) sum(v)");
const HIGH = ref("function(v) max(v)");
const FTABLE = pick("c(dim(as.matrix(x)), as.vector(t(as.matrix(x))))", (r: { values: M }) => [r.values.length, r.values[0]!.length, r.values]);
const SPLIT = pick(`{ ${HASH}; c(h(names(x)), lengths(x, use.names = FALSE), unlist(x, use.names = FALSE)) }`, (r: Map<string, number[]>) => [[...r.keys()].map(hash), [...r.values()].map((v) => v.length), [...r.values()]]);
const TAPPLY = pick(`{ ${HASH}; c(dim(x), as.vector(x), h(unlist(dimnames(x), use.names = FALSE))) }`, (r: { dim: number[]; values: (number | null)[]; dimnames: string[][] }) => [r.dim, r.values, r.dimnames.map((l) => l.map(hash))]);

const groups = [[10.2, 9.8, 10.1, 10.4], [9.9, 10.3, 10, 9.7], [10.5, 10.6, 10.2, 10.4], [9.6, 9.9, 10.1, 9.8], [10, 10.2, 9.9, 10.1], [11.2, 11, 11.4, 10.9], [10.1, 9.7, 10, 10.2], [9.8, 10, 10.3, 9.9]];
const more = [[10.1, 10.6, 9.9, 10.2], [9.2, 9.4, 9.9, 9.5]];
const single = groups.flat().slice(0, 14);
const defects = [3, 5, 2, 8, 4, 6, 3, 2, 5, 4];
const sizes = [50, 55, 48, 60, 52, 50, 49, 51, 58, 50];
interface Chart { statistics: number[]; newstatistics: number[]; center: number; stdDev: number; limits: { lcl: number[]; ucl: number[] }; violations: { beyondLimits: number[]; violatingRuns: number[] } }
const each = (a: number[], b: number[]): number[] => a.flatMap((v, i) => [v, b[i]!]);
const CHART = pick("c(x$statistics, x$newstats, x$center, x$std.dev, as.vector(t(unclass(x$limits))), sort(x$violations$beyond.limits), sort(x$violations$violating.runs))",
  (r: Chart) => [r.statistics, r.newstatistics, r.center, r.stdDev, each(r.limits.lcl, r.limits.ucl), [...r.violations.beyondLimits].sort((a, b) => a - b), [...r.violations.violatingRuns].sort((a, b) => a - b)]);
const CUSUM = pick("c(x$center, x$std.dev, x$pos, x$neg, x$violations$lower, x$violations$upper)", (r: { center: number; stdDev: number; pos: number[]; neg: number[]; violations: { lower: number[]; upper: number[] } }) => [r.center, r.stdDev, r.pos, r.neg, r.violations.lower, r.violations.upper]);
const EWMA = pick("c(x$center, x$std.dev, x$y, x$sigma, as.vector(t(unclass(x$limits))), x$violations)", (r: { center: number; stdDev: number; y: number[]; sigma: number[]; limits: { lcl: number[]; ucl: number[] }; violations: number[] }) => [r.center, r.stdDev, r.y, r.sigma, each(r.limits.lcl, r.limits.ucl), r.violations]);
const MQCC = pick('unlist(lapply(x[c("statistics", "newstats", "center", "cov", "limits", "pred.limits")], as.numeric), use.names = FALSE)', (r: { statistics: number[]; newstatistics: number[]; center: number[]; cov: M; limits: { lcl: number; ucl: number }; predLimits: { lcl: number; ucl: number } | null }) =>
  [r.statistics, r.newstatistics, r.center, r.cov, r.limits.lcl, r.limits.ucl, r.predLimits === null ? [] : [r.predLimits.lcl, r.predLimits.ucl]]);
const X2 = [[1.2, 3.1], [0.8, 2.7], [1.5, 3.6], [1.1, 2.9], [0.9, 3.3], [1.4, 3.0], [1.0, 2.6], [2.4, 3.2], [1.3, 3.4], [0.7, 2.8], [1.1, 3.1], [1.2, 2.9]];
const lists = [groups, groups.map((r, i) => r.map((v, j) => v * 2 + ((i * 3 + j * 5) % 7) / 5))];
const chart = (type: string, data: unknown = groups, o: Record<string, unknown> = {}): NonNullable<AreaCase["made"]> => ({ q: { fn: "qcc", args: [data, { type, ...o }] } });
const BETA = pick("as.vector(t(x))", (r: { beta: number[] | M }) => r.beta);
const CAPABILITY = pick("c(x$nobs, x$center, x$std.dev, x$target, as.vector(x$indices[1:4, ]), x$indices[5, 1], x$exp, x$obs)",
  (r: { nobs: number; center: number; stdDev: number; target: number; indices: { value: number[]; lower: number[]; upper: number[] }; exp: number[]; obs: number[] }) =>
    [r.nobs, r.center, r.stdDev, r.target, r.indices.value.slice(0, 4), r.indices.lower.slice(0, 4), r.indices.upper.slice(0, 4), r.indices.value[4], r.exp, r.obs]);

const wide: Columns = { id: ["p1", "p2", "p3"], a_1: [21, 25, 18], a_2: [18, null, 17], b_1: [1, 2, 3], b_2: [4, 5, 6] };
const long: Columns = { id: [1, 1, 2, 2, 3, 3], k: ["t2", "t1", "t2", "t1", "t1", "t1"], v: [3, 4, 5, 6, 7, 8], z: [1, 2, 3, 4, 5, 6] };
const cells: Columns = { id: [1, 1, 2, 3], k: ["t2", "t1", "t2", "t1"], s: ["m", "m", "n", "n"], v: [3, 4, 5, 6], z: [1, 2, 3, 4] };
const left: Columns = { k: [2, 1, 3, 3], a: [3, 4, 5, 6], c: [1, 1, 2, 2] };
const right: Columns = { k: [3, 2, 4], b: [7, 8, 9], c: [5, 6, 7] };

export const dataToolsCases: AreaCase[] = [
  it("addmargins", "plain", [T2], TABLE), it("addmargins", "three", [T3], pick("as.vector(x)", (r: { counts: number[] }) => r.counts)),
  it("addmargins", "margin", [T2, { margin: 1 }], TABLE), it("addmargins", "margins", [T2, { margin: [2, 1], fun: high, name: "top" }], { codeArgs: [T2, { margin: [2, 1], fun: HIGH, name: "top" }], ...TABLE }),
  it("addmargins", "name", [T2, { name: "all" }], TABLE),
  it("aggregate", "formula", ["n ~ g + h", D, sum], { codeArgs: ["n ~ g + h", D, SUM], ...FRAME }), it("aggregate", "levels", ["cbind(n, w) ~ g", D, sum, { levels: { g: ["c", "b", "a"] } }], { codeArgs: ["cbind(n, w) ~ g", D, SUM, { levels: { g: ["c", "b", "a"] } }], ...FRAME }),
  it("aggregate", "by", [{ n: D.n!, w: D.w! }, { g: D.g!, h: D.h! }, sum, { levels: { h: ["v", "u"] } }], { codeArgs: [{ n: D.n!, w: D.w! }, { g: D.g!, h: D.h! }, SUM, { levels: { h: ["v", "u"] } }], ...FRAME }),
  it("boxplotStats", "plain", [[...x, 30]], pick("c(x$stats, x$n, x$conf, x$out)", (r: { stats: number[]; n: number; conf: number[]; out: number[] }) => [r.stats, r.n, r.conf, r.out])),
  it("boxplotStats", "options", [[...x, 30], { coef: 0.8, doConf: true, doOut: true }], pick("c(x$stats, x$n, x$conf, x$out)", (r: { stats: number[]; n: number; conf: number[]; out: number[] }) => [r.stats, r.n, r.conf, r.out])),
  ...["bwNrd", "bwNrd0", "cv", "cummax", "cummin", "cumprod", "cumsum", "diff", "fivenum", "geometricMean", "meanAD", "prod", "range", "rank", "sum", "unique"].map((fn) => it(fn, "plain", [x])),
  ...["cv", "geometricMean", "prod", "range", "sum"].map((fn) => it(fn, "missing", [gap, { naRm: true }])), it("cv", "unbiased", [x, { unbiased: true }]),
  it("completeCases", "plain", [gap, [null, ...y.slice(1)]]), it("completeCases", "frame", [D]),
  ...["cor", "cov"].flatMap((fn) => [
    it(fn, "vectors", [x, y], MATRIX), it(fn, "matrix", [rows(W)], MATRIX), it(fn, "frame", [W], MATRIX), it(fn, "frames", [W, { d: [3, 1, 2, 2, 6] }], MATRIX), it(fn, "matrices", [rows(W), rows(W).map((r) => [r[1]! + r[2]! ** 2])], MATRIX),
    it(fn, "ref", [ref("W")], { frames: { W }, ...MATRIX }),
    ...["pearson", "kendall", "spearman"].map((method) => it(fn, method, [W, { method }], MATRIX)), it(fn, "vectors-method", [x, y, { method: "kendall" }], MATRIX),
    ...USES.map((use) => it(fn, use, [use === "all.obs" || use === "everything" ? W : holes, { use }], MATRIX)),
  ]),
  it("cut", "breaks", [x, [1, 3, 5, 7]]), it("cut", "number", [x, 4]), it("cut", "options", [[1, 3, 5, 7, 9], [1, 3, 7], { right: false, includeLowest: true }]),
  ...([["plain"], ["options", { bw: 0.5, adjust: 1.3, n: 40, from: 0, to: 9, cut: 2 }], ["rule", { bw: "nrd", kernel: "epanechnikov", cut: 2, n: 100 }], ...["rectangular", "triangular", "biweight", "cosine", "optcosine", "gaussian"].map((kernel) => [kernel, { kernel, n: 32 }])] as [string, Record<string, unknown>?][])
    .map(([id, o]) => it("density", id, [x, ...(o === undefined ? [] : [o])], { ...pick("c(x$x, x$y, x$bw)", (r: { x: number[]; y: number[]; bw: number }) => [r.x, r.y, r.bw]), absolute: 1e-11 })),
  it("density", "weights", [gap, { weights: [...Array.from({ length: 11 }, () => 0.08), 0.12], naRm: true, bw: 0.6, n: 32 }], { ...pick("c(x$x, x$y, x$bw)", (r: { x: number[]; y: number[]; bw: number }) => [r.x, r.y, r.bw]), absolute: 1e-11 }),
  it("diff", "options", [x, { lag: 2, differences: 2 }]),
  it("ecdf", "plain", [x], pick("x(c(0, 2.5, 3.4, 8))", (f: (v: number) => number) => [0, 2.5, 3.4, 8].map((v) => f(v)))),
  it("ewmaSmooth", "plain", [[1, 3, 2, 4], [2, 4, 1, 5]], pick("c(x$x, x$y)", (r: { x: number[]; y: number[] }) => [r.x, r.y])), it("ewmaSmooth", "options", [[1, 3, 2, 4], [2, 4, 1, 5], { lambda: 0.4, start: 3 }], pick("c(x$x, x$y)", (r: { x: number[]; y: number[] }) => [r.x, r.y])),
  it("findInterval", "plain", [x, [2, 3, 5]]), it("findInterval", "options", [[1, 2, 3, 5, 6], [2, 3, 5], { rightmostClosed: true, allInside: true, leftOpen: true }]),
  it("ftable", "plain", [T3], FTABLE), it("ftable", "two", [T2], FTABLE), it("ftable", "vars", [T3, { rowVars: [3], colVars: [1, 2] }], FTABLE),
  ...([["plain"], ["breaks", { breaks: [1, 3, 5, 8] }], ["number", { breaks: 3 }], ["fd", { breaks: "FD" }], ["scott", { breaks: "Scott" }], ["closed", { breaks: [1.9, 3.4, 6.9], right: false, includeLowest: true }]] as [string, Record<string, unknown>?][])
    .map(([id, o]) => it("hist", id, [x, ...(o === undefined ? [] : [o])], pick("c(x$breaks, x$counts, x$density, x$mids)", (r: { breaks: number[]; counts: number[]; density: number[]; mids: number[] }) => [r.breaks, r.counts, r.density, r.mids]))),
  it("lowess", "plain", [x, y], pick("c(x$x, x$y)", (r: { x: number[]; y: number[] }) => [r.x, r.y])), it("lowess", "options", [x, y, { f: 0.5, iter: 1, delta: 0.1 }], pick("c(x$x, x$y)", (r: { x: number[]; y: number[] }) => [r.x, r.y])),
  it("marginTable", "all", [T2], pick("as.vector(x)", (r: { counts: number[] }) => r.counts)), it("marginTable", "one", [T2, 2], pick("as.vector(x)", (r: { counts: number[] }) => r.counts)), it("marginTable", "name", [T2, "r"], pick("as.vector(x)", (r: { counts: number[] }) => r.counts)), it("marginTable", "two", [T3, [1, 3]], pick("as.vector(x)", (r: { counts: number[] }) => r.counts)),
  it("propTable", "all", [T2], TABLE), it("propTable", "one", [T2, 1], TABLE), it("propTable", "names", [T2, ["k"]], TABLE),
  ...["mean", "median", 3].map((center) => it("meanAD", String(center), [x, { center }])),
  it("medpolish", "plain", [rows(W)], pick("c(x$overall, x$row, x$col, as.vector(t(x$residuals)))", (r: { overall: number; row: number[]; col: number[]; residuals: M }) => [r.overall, r.row, r.col, r.residuals])),
  it("medpolish", "options", [rows(holes), { eps: 0.001, maxiter: 20, naRm: true }], pick("c(x$overall, x$row, x$col, as.vector(t(x$residuals)))", (r: { overall: number; row: number[]; col: number[]; residuals: M }) => [r.overall, r.row, r.col, r.residuals])),
  it("merge", "plain", [left, right, { by: "k" }], FRAME), it("merge", "common", [{ k: left.k!, a: left.a! }, { k: right.k!, b: right.b! }], FRAME), it("merge", "all", [left, right, { by: ["k"], all: true, suffixes: ["_l", "_r"] }], FRAME),
  it("merge", "sides", [left, right, { byX: "k", byY: "c", allX: true, allY: false, sort: true }], FRAME), it("merge", "unsorted", [left, right, { by: "k", sort: false }], FRAME),
  it("modes", "plain", [[1, 2, 2, 3, 3, 4]], pick('c(x, attr(x, "freq"))', (r: { value: number[]; frequency: number }) => [r.value, r.frequency])),
  it("naOmit", "vector", [gap]), it("naOmit", "frame", [holes], FRAME),
  it("pivotLonger", "plain", [wide, { cols: ["a_1", "a_2"] }], FRAME), it("pivotLonger", "names", [wide, { cols: ["a_1", "a_2"], namesTo: "t", namesPrefix: "a_", valuesTo: "score", valuesDropNa: true, colsVary: "slowest", onWarning: () => undefined }], FRAME),
  it("pivotLonger", "parts", [wide, { cols: ["a_1", "a_2", "b_1", "b_2"], namesTo: [".value", "t"], namesSep: "_" }], FRAME), it("pivotLonger", "none", [wide, { cols: ["a_1", "a_2"], namesTo: [] }], FRAME),
  it("pivotLonger", "pattern", [wide, { cols: ["a_1", "b_1"], namesTo: ["p", "t"], namesPattern: "([a-z])_(\\d)", namesTransform: { t: (s: string) => Number(s) } }], { codeArgs: [wide, { cols: ["a_1", "b_1"], namesTo: ["p", "t"], namesPattern: "([a-z])_(\\d)", namesTransform: { t: ref("as.numeric") } }], ...FRAME }),
  it("pivotWider", "plain", [cells, { namesFrom: "k", valuesFrom: "v", idCols: "id" }], FRAME), it("pivotWider", "summary", [long, { namesFrom: "k", valuesFrom: "v", idCols: ["id"], valuesFn: sum, valuesFill: 0, namesSort: true, namesPrefix: "n" }], { codeArgs: [long, { namesFrom: "k", valuesFrom: "v", idCols: ["id"], valuesFn: SUM, valuesFill: 0, namesSort: true, namesPrefix: "n" }], ...FRAME }),
  it("pivotWider", "several", [cells, { namesFrom: ["k", "s"], valuesFrom: ["v", "z"], idCols: "id", namesSep: ".", namesVary: "slowest", valuesFill: { v: 0, z: -1 } }], FRAME),
  it("powerTransform", "plain", [x], { ...pick("c(x$lambda, sqrt(x$invHess), -x$value)", (r: { lambda: number; se: number; logLik: number }) => [r.lambda, r.se]), r: "function(x) c(x$lambda, sqrt(x$invHess))", tolerance: 1e-3 }),
  it("powerTransform", "yj", [x.map((v) => v - 3), { family: "yjPower" }], { ...pick("c(x$lambda, sqrt(x$invHess))", (r: { lambda: number; se: number }) => [r.lambda, r.se]), tolerance: 1e-3 }),
  it("ppoints", "number", [7]), it("ppoints", "sample", [x, { a: 0.3 }]), it("pretty", "plain", [x]), it("pretty", "options", [x, { n: 8, minN: 3, shrinkSml: 0.5, highUBias: 1.2, u5Bias: 2 }]),
  it("qqline", "plain", [x], pick("as.vector(x)", (r: { intercept: number; slope: number }) => [r.intercept, r.slope])),
  it("qqline", "options", [gap, { probs: [0.1, 0.8], qtype: 6, datax: true, distribution: (p: number) => -Math.log(1 - p) }], { codeArgs: [gap, { probs: [0.1, 0.8], qtype: 6, datax: true, distribution: ref("function(p) qexp(p)") }], ...pick("as.vector(x)", (r: { intercept: number; slope: number }) => [r.intercept, r.slope]) }),
  it("qqnorm", "plain", [x], pick("c(x$x, x$y)", (r: { x: number[]; y: number[] }) => [r.x, r.y])),
  ...["average", "first", "last", "max", "min"].map((tiesMethod) => it("rank", tiesMethod, [[3, 1, 3, 2, 1, 3], { tiesMethod }])), it("rank", "random", [[3, 1, 3, 2, 1, 3], { tiesMethod: "random" }], { seed: 4 }),
  ...["last", "first", "keep"].map((naLast) => it("rank", `na-${naLast}`, [[3, null, 1, 2], { naLast }])),
  ...([["plain"], ["center", { center: false }], ["values", { center: [1, 2, 0.5], scale: [2, 1, 3] }], ["scale", { center: true, scale: false }]] as [string, Record<string, unknown>?][])
    .map(([id, o]) => it("scale", id, [rows(W), ...(o === undefined ? [] : [o])], pick("as.vector(t(x))", (r: { scaled: M }) => r.scaled))),
  it("scale", "vector", [x], pick("as.vector(x)", (r: { scaled: M }) => r.scaled)),
  it("split", "plain", [D.n, D.g], SPLIT), it("split", "levels", [D.n, D.g, { levels: { f: ["c", "z", "a", "b"] } }], SPLIT), it("split", "several", [D.n, [D.g, D.h], { sep: "_", drop: false }], SPLIT), it("split", "drop", [D.n, [D.g, D.h], { drop: true, levels: { "f[1]": ["v", "u"] } }], SPLIT),
  it("split", "frame", [{ n: D.n!, w: D.w! }, D.g], pick("unlist(lapply(x, function(d) c(d$n, d$w)), use.names = FALSE)", (r: Map<string, Columns>) => [...r.values()].map((d) => [d.n, d.w]))),
  it("subset", "plain", [holes, [true, false, true, true, false]], FRAME), it("subset", "select", [D, [true, null, true, true, false, false, true, true], { select: ["n", "g"] }], FRAME),
  it("tabulate", "plain", [[1, 2, 2, 5]]), it("tabulate", "nbins", [[1, 2, 2, 5], 7]), it("tabulate", "option", [[1, 2, 2, 5], { nbins: 3 }]),
  it("tapply", "plain", [D.n, D.g, sum], { codeArgs: [D.n, D.g, SUM], ...TAPPLY }), it("tapply", "several", [D.n, [D.g, D.h], sum, { levels: { "index[0]": ["c", "b", "a"] } }], { codeArgs: [D.n, [D.g, D.h], SUM, { levels: { "index[0]": ["c", "b", "a"] } }], ...TAPPLY }),
  it("weightedMean", "plain", [x, y]), it("weightedMean", "missing", [gap, y, { naRm: true }]),
  it("xtabs", "one", ["~ g", D], TABLE), it("xtabs", "left", ["n ~ g + h", D], TABLE), it("xtabs", "weights", ["~ g + h", D, { weights: "w" }], TABLE), it("xtabs", "array", ["~ h", D, { weights: [1, 2, 3, 4, 5, 6, 7, 8.5] }], TABLE),
  it("xtabs", "missing", ["~ g + h", D, { addNA: true }], TABLE), it("xtabs", "levels", ["~ g", D, { levels: { g: ["c", "z", "b", "a"] }, dropUnusedLevels: true }], TABLE), it("xtabs", "unused", ["~ g", D, { levels: { g: ["c", "z", "b", "a"] } }], TABLE),
  it("yjPower", "plain", [[-2, 0, 1.5], 0.4]),

  it("qcc", "xbar", [groups, { type: "xbar" }], CHART), it("qcc", "R", [groups, { type: "R" }], CHART), it("qcc", "S", [groups, { type: "S", stdDev: "UWAVE-SD" }], CHART), it("qcc", "one", [single, { type: "xbar.one", nsigmas: 2 }], CHART),
  it("qcc", "new", [groups, { type: "xbar", newdata: more, labels: ["a", "b", "c", "d", "e", "f", "g", "h"], newlabels: ["i", "j"] }], CHART), it("qcc", "given", [groups, { type: "xbar", center: 10, stdDev: 0.3 }], CHART), it("qcc", "limits", [groups, { type: "xbar", limits: [9.8, 10.4] }], CHART),
  it("qcc", "p", [defects, { type: "p", sizes }], CHART), it("qcc", "np", [defects, { type: "np", sizes: 50, confidenceLevel: 0.99 }], CHART), it("qcc", "u", [defects, { type: "u", sizes, newdata: [4, 9], newsizes: [50, 40] }], CHART), it("qcc", "c", [defects, { type: "c" }], CHART), it("qcc", "g", [defects, { type: "g" }], CHART),
  it("cusum", "plain", [groups], CUSUM), it("cusum", "options", [single, { center: 10, stdDev: 0.25, headStart: 2.5, decisionInterval: 4, seShift: 0.8, newdata: [10.8, 11.2], newsizes: 1, sizes: 1 }], CUSUM),
  it("ewma", "plain", [groups], EWMA), it("ewma", "options", [single, { center: 10, stdDev: "SD", lambda: 0.3, nsigmas: 2.5, newdata: [10.8, 11.2], newsizes: 1, sizes: 1 }], EWMA),
  it("mqcc", "single", [X2, { type: "T2.single", predLimits: true, newdata: [[1, 3], [2, 2], [1.4, 3.1], [0.9, 2.8], [1.1, 3.6]], confidenceLevel: 0.99 }], MQCC), it("mqcc", "list", [lists], MQCC), it("mqcc", "given", [lists, { type: "T2", center: [10, 21], cov: [[0.2, 0.1], [0.1, 0.9]] }], MQCC),
  it("ocCurves", "xbar", [ref("q"), { c: [0, 0.5, 1], n: [2, 5], nsigmas: 2.5 }], { made: chart("xbar"), ...BETA }), it("ocCurves", "R", [ref("q"), { c: [1, 1.5], n: [2, 5] }], { made: chart("R"), ...BETA }), it("ocCurves", "np", [ref("q")], { made: chart("np", defects, { sizes: 50 }), ...BETA }),
  it("processCapability", "plain", [ref("q"), [9, 12]], { made: chart("xbar"), ...CAPABILITY }), it("processCapability", "options", [ref("q"), [9, 12], { target: 10.2, stdDev: 0.3, nsigmas: 2.8, confidenceLevel: 0.9 }], { made: chart("xbar"), ...CAPABILITY }),
  it("qccOverdispersionTest", "binomial", [defects, { size: sizes }], { ...pick("c(x)", (r: { ratio: number; statistic: number; pValue: number }) => [r.ratio, r.statistic, r.pValue]), tolerance: 1e-4 }), it("qccOverdispersionTest", "poisson", [defects, { type: "poisson" }], { ...pick("c(x)", (r: { ratio: number; statistic: number; pValue: number }) => [r.ratio, r.statistic, r.pValue]), tolerance: 1e-4 }),
  it("qccGroups", "plain", [[5, 1, 2, 7, 3, 9, 4], [2, 1, 2, 1, 1, 2, 3]], pick("as.vector(t(x))", (r: { groups: (number | null)[][] }) => r.groups)),
  it("paretoChart", "names", [{ a: 10, b: 30, c: 20 }], pick("as.vector(unclass(x))", (r: { frequency: number[]; cumFrequency: number[]; percentage: number[]; cumPercentage: number[] }) => [r.frequency, r.cumFrequency, r.percentage, r.cumPercentage])),
  it("paretoChart", "array", [[10, 30, 20], ["a", "b", "c"]], pick("as.vector(unclass(x))", (r: { frequency: number[]; cumFrequency: number[]; percentage: number[]; cumPercentage: number[] }) => [r.frequency, r.cumFrequency, r.percentage, r.cumPercentage])),
  ...[undefined, { runLength: 3 }].map((o, i) => it("shewhartRules", String(i), [groups.map((r) => sum(r) / 4), 10, { lcl: [9.8], ucl: [10.35] }, ...(o === undefined ? [] : [o])], pick("c(sort(x$beyond.limits), sort(x$violating.runs))", (r: { beyondLimits: number[]; violatingRuns: number[] }) => [[...r.beyondLimits].sort((a, b) => a - b), [...r.violatingRuns].sort((a, b) => a - b)]))),
];
