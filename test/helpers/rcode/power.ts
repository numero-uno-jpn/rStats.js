// The cases of power and sample size (src/rcode/power.ts).
//
// Written for rStats.js.

import type { AreaCase } from "./area.js";

type Options = Record<string, unknown>;
type Case = Partial<AreaCase>;
/** The same numbers under R's names and those of rStats.js: "sig.level:sigLevel" */
const fields = (names: string): Pick<AreaCase, "r" | "js"> => {
  const pairs = names.split(" ").map((n) => n.split(":"));
  return {
    r: `function(x) unlist(lapply(c(${pairs.map(([r]) => `"${r}"`).join(", ")}), function(n) as.numeric(x[[n]])), use.names = FALSE)`,
    js: (r: Record<string, unknown>) => pairs.map((p) => r[p.at(-1)!]),
  };
};
const PLAIN: Pick<AreaCase, "r" | "js"> = { r: "function(x) as.vector(x)", js: (r: unknown) => r };
const it = (fn: string, id: string, args: unknown[], compared: Case): AreaCase => ({ id: `${fn}-${id}`, fn, args, ...PLAIN, ...compared });
/** One solving function: what it returns, and calls that leave out each quantity in turn */
const solved = (fn: string, names: string, calls: Options[], more: Case = {}): AreaCase[] => calls.map((o, i) => it(fn, String(i), [o], { ...fields(names), tolerance: 2e-3, absolute: 2e-4, ...more }));

// (the power of the superiority tests has the rejections in the other direction in R)
const epi = (fn: string, args: unknown[], calls: Options[]): AreaCase[] => calls.map((o, i) => it(fn, String(i), [...args, o], { ...fields("n.total:nTotal n.treat:nTreat n.control:nControl power"), ...(fn.startsWith("epiSssup") && "n" in o ? { tolerance: 1e-4 } : {}) }));
const SIZE = { nfractional: true, power: 0.8, r: 1.5 };
const TS: [string, number[]][] = [
  ["twoSampleProportionEquality", [0.05, 0.2, 0.65, 0.85, 1]], ["twoSampleProportionEquivalence", [0.05, 0.2, 0.75, 0.8, 1, 0.05, 0.2]], ["twoSampleProportionNis", [0.05, 0.2, 0.85, 0.85, 1, 0, -0.1]],
  ["twoSampleMeanEquality", [0.05, 0.2, 1, 2, 0.5]], ["twoSampleMeanEquivalence", [0.05, 0.2, 1, 1, 0.3, 0]], ["twoSampleMeanNis", [0.05, 0.2, 1, 1, -0.3, 0]],
  ["twoSampleSurvivalEquality", [0.05, 0.2, 1, 2, 1, 3, 1, 0.5]], ["twoSampleSurvivalEquivalence", [0.05, 0.2, 1, 1.2, 1, 3, 1, 0.5, 0.5]], ["twoSampleSurvivalNis", [0.05, 0.2, 1, 2, 1, 3, 1, 0.5, 0.2]],
  ["coxEquality", [0.05, 0.2, 0.7, 0.5, 0.8]], ["coxEquivalence", [0.05, 0.2, 0.1, 0.5, 0.8, 0.5]], ["coxNis", [0.05, 0.2, 0, 0.5, 0.8, -0.2]], ["mcnemarSampleSize", [0.05, 0.2, 0.4, 0.7]],
];
const ct = { time: [1, 2, 2, 3, 4, 5, 6, 1, 2, 3, 4, 5], status: [1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0], group: [..."CCCCCCEEEEEE"] };
const ctLabels = { ...ct, status: ct.status.map((v) => (v === 1 ? "dead" : "alive")), group: ct.group.map((g) => (g === "C" ? "old" : "new")) };
const CT_LEVELS = { levels: { "pilot.status": ["alive", "dead"], "pilot.group": ["old", "new"] }, alpha: 0.1 };
const pilot = { x1: [0, 1, 1, 0, 1, 0, 0, 1, 1, 0], x2: [2.1, 3.3, 2.7, 1.9, 4.2, 2.8, 1.5, 3.9, 2.2, 3.1], failureFlag: [1, 0, 1, 1, 0, 1, 0, 1, 1, 1] };
const pilotLabels = { ...pilot, x1: pilot.x1.map((v) => (v === 1 ? "yes" : "no")) };
const FIRST = { r: "function(x) as.numeric(if (is.list(x)) (if (is.null(x$power)) x[[1]] else x$power)[1] else x[1])", js: (r: number | { power?: number; n?: number; D?: number }) => (typeof r === "number" ? r : r.power ?? r.n ?? r.D) };
const SIZES = { r: "function(x) { s <- if (is.list(x) && !is.null(x$ssize)) x$ssize else unlist(x); as.numeric(s[1:2]) }", js: (r: { nE: number; nC: number }) => [r.nE, r.nC] };
const GS = { tolerance: 2e-3 };
const strat: unknown[] = [1.25, [0.5, 0.5], [0.4, 0.6], 1 / 1.91, [2.303, 1.139]];

export const powerCases: AreaCase[] = [
  ...solved("powerTTest", "n delta sd sig.level:sigLevel power", [
    { n: 20, delta: 1 }, { power: 0.9, delta: 1, sd: 1.4, type: "paired", alternative: "one.sided" }, { n: 20, power: 0.9, delta: null }, { n: 20, delta: 1, power: 0.9, sigLevel: null }, { n: 20, delta: 1, sd: null, power: 0.9 },
    { n: 15, delta: 0.3, strict: true, type: "one.sample", sigLevel: 0.1 }, { power: 0.8, delta: 0.6, tol: 1e-10 },
  ]),
  ...solved("powerPropTest", "n p1 p2 sig.level:sigLevel power", [{ n: 50, p1: 0.5, p2: 0.75 }, { p1: 0.5, p2: 0.75, power: 0.9 }, { p1: 0.5, power: 0.9, n: 50, alternative: "one.sided" }, { n: 50, p1: 0.5, p2: 0.6, power: 0.4, sigLevel: null }, { n: 50, p1: 0.5, p2: 0.55, strict: true, tol: 1e-9, sigLevel: 0.1 }]),
  ...solved("powerAnovaTest", "groups n between.var:betweenVar within.var:withinVar sig.level:sigLevel power", [{ groups: 4, betweenVar: 1, withinVar: 3, power: 0.8 }, { groups: 4, n: 5, betweenVar: 1, withinVar: 3 }, { groups: 4, n: 5, betweenVar: 1, power: 0.8 }, { groups: 4, n: 15, betweenVar: 1, withinVar: 3, sigLevel: 0.01 }]),
  ...solved("pwrTTest", "n d sig.level:sigLevel power", [{ d: 0.5, power: 0.8 }, { n: 30, d: "medium", type: "paired" }, { n: 30, power: 0.8, alternative: "greater", type: "one.sample" }, { n: 30, d: 0.4, power: 0.8, sigLevel: null }]),
  ...solved("pwrT2nTest", "n1 n2 d sig.level:sigLevel power", [{ n1: 20, n2: 30, d: 0.6 }, { n1: 40, d: 0.6, power: 0.7, alternative: "greater" }, { n1: 20, n2: 30, power: 0.8, sigLevel: 0.1 }]),
  ...solved("pwrNormTest", "d n sig.level:sigLevel power", [{ d: 0.3, n: 50 }, { d: "small", power: 0.8, sigLevel: 0.1 }, { d: -0.3, n: 50, alternative: "less" }]),
  ...["pwrPTest", "pwr2pTest"].flatMap((fn) => solved(fn, "h n sig.level:sigLevel power", [{ h: 0.4, n: 60 }, { h: "small", power: 0.9, sigLevel: 0.1 }, { n: 60, power: 0.8, alternative: "greater" }])),
  ...solved("pwr2p2nTest", "h n1 n2 sig.level:sigLevel power", [{ h: 0.3, n1: 80, n2: 100 }, { h: "medium", n1: 80, power: 0.8, sigLevel: 0.01, alternative: "greater" }]),
  ...solved("pwrAnovaTest", "k n f sig.level:sigLevel power", [{ k: 3, f: 0.25, power: 0.8 }, { k: 4, n: 20, f: "medium" }, { k: 4, n: 20, power: 0.8, sigLevel: 0.01 }]),
  ...solved("pwrChisqTest", "w N df sig.level:sigLevel power", [{ w: 0.3, df: 2, N: 100 }, { w: "small", df: 2, power: 0.8 }, { N: 100, df: 3, power: 0.8, sigLevel: 0.01 }]),
  ...solved("pwrF2Test", "u v f2 sig.level:sigLevel power", [{ u: 3, f2: 0.15, power: 0.8 }, { u: 3, v: 80, f2: "small" }, { u: 3, v: 80, power: 0.8, sigLevel: 0.01 }]),
  ...solved("pwrRTest", "n r sig.level:sigLevel power", [{ r: 0.3, power: 0.8 }, { n: 60, r: "medium", alternative: "greater" }, { n: 60, power: 0.8, sigLevel: 0.01 }]),
  it("esW1", "plain", [[0.25, 0.25, 0.5], [0.2, 0.3, 0.5]], {}),
  ...["p", "t", "r", "anov", "chisq", "f2"].map((t) => it("cohenES", t, [t, "large"], fields("effect.size:effectSize"))), it("cohenES", "option", ["t", { size: "small" }], fields("effect.size:effectSize")),

  ...epi("epiSsequb", [0.5, 0.45, 0.1], [SIZE, { power: 0.8, alpha: 0.1, sidedTest: 1 }]), ...epi("epiSsequb", [0.5, 0.35, null], [{ power: 0.8, type: "equality", nfractional: true }, { n: 200, type: "equality" }]).map((c) => ({ ...c, id: `${c.id}-equality` })),
  ...epi("epiSsequc", [20, 21, 10, 5], [SIZE, { n: null, power: 0.85, r: 2, type: "equivalence", nfractional: true }, { power: 0.9, alpha: 0.1, sidedTest: 1 }]), ...epi("epiSsequc", [20, 24, 10, null], [{ ...SIZE, type: "equality" }]).map((c) => ({ ...c, id: `${c.id}-equality` })),
  ...epi("epiSsninfb", [0.85, 0.65, 0.1], [SIZE, { n: 100, power: null, r: 2, nfractional: true }, { power: 0.9, alpha: 0.1, type: "equivalence", sidedTest: 1 }]),
  ...epi("epiSsninfc", [0.22, 0.2, 0.1, 0.05], [SIZE, { n: 100, r: 2, nfractional: true }, { power: 0.9, alpha: 0.1, type: "equivalence", sidedTest: 1 }]),
  ...epi("epiSssupb", [0.5, 0.3, 0.05], [{ ...SIZE, sidedTest: 1 }, { n: 200, sidedTest: 2, nfractional: true }, { power: 0.9, alpha: 0.1, type: "equivalence" }]),
  ...epi("epiSssupc", [20, 15, 10, 2], [{ ...SIZE, sidedTest: 1 }, { n: 200, r: 2, sidedTest: 2, nfractional: true }, { power: 0.9, alpha: 0.1, type: "equivalence" }]),
  ...[{}, { N: 500, error: "absolute", se: 0.94, sp: 0.88, nfractional: true, confLevel: 0.9 }].map((o, i) => it("epiSssimpleestb", String(i), [0.15, 0.12, o], {})),
  ...[{}, { N: 278, error: "absolute", nfractional: true, confLevel: 0.9 }].map((o, i) => it("epiSssimpleestc", String(i), [200, 30, i === 0 ? 0.05 : 10, o], {})),

  it("numDEpi", "plain", [0.8, 2, 0.39, 0.0174, { alpha: 0.1 }], FIRST), it("numDEpi", "pilot", [pilot, 0.8, 2], FIRST), it("numDEpi", "levels", [pilotLabels, 0.8, 2, { levels: { "pilot.x1": ["no", "yes"] } }], FIRST),
  it("powerEpi", "plain", [139, 2, 0.39, 0.505, 0.0174], FIRST), it("powerEpi", "pilot", [pilot, 139, 2, { alpha: 0.1 }], FIRST), it("powerEpi", "levels", [pilotLabels, 139, 2, { levels: { "pilot.x1": ["no", "yes"] } }], FIRST),
  it("ssizeEpi", "plain", [0.8, 2, 0.39, 0.505, 0.0174], FIRST), it("ssizeEpi", "pilot", [pilot, 0.8, 2, { alpha: 0.1 }], FIRST), it("ssizeEpi", "levels", [pilotLabels, 0.8, 2, { levels: { "pilot.x1": ["no", "yes"] } }], FIRST),
  it("powerCT", "plain", [100, 120, 0.37, 0.489, 0.7, { alpha: 0.1 }], FIRST), it("powerCT", "pilot", [ct, 50, 60, 0.6], FIRST), it("powerCT", "levels", [ctLabels, 50, 60, 0.6, CT_LEVELS], FIRST),
  it("ssizeCT", "plain", [0.8, 1, 0.37, 0.489, 0.7, { alpha: 0.1 }], SIZES), it("ssizeCT", "pilot", [ct, 0.8, 1, 0.6], SIZES), it("ssizeCT", "levels", [ctLabels, 0.8, 2, 0.6, CT_LEVELS], SIZES),
  ...[{ p: 0.61, G: 4.79177, rho2: 0.000225 }, { p00: 0.1, p01: 0.4, p10: 0.3, p11: 0.2 }, { mya: 50, myb: 21, myc: 78, myd: 35 }].flatMap((known, i) => [it("powerEpiInt", String(i), [184, 3, 0.75, known, { alpha: 0.1 }], FIRST), it("ssizeEpiInt", String(i), [0.8, 2, 0.3, known, { alpha: 0.1 }], FIRST)]),
  it("ssizeStratify", "plain", [0.9, ...strat], {}), it("ssizeStratify", "alpha", [0.9, ...strat, { alpha: 0.01 }], {}),
  ...[{}, { sigLevel: 0.1, alternative: "one.sided", errbound: 1e-10 }, { strict: true, tsmethod: "minlike", nullOddsRatio: 1 }, { tsmethod: "blaker" }].map((o, i) => it("powerPaired2x2", String(i), [0.5, 0.3, 20, o], { ...fields("power"), tolerance: 1e-5 })),

  it("gsdesignNormal", "plain", [[0.5, 1], 0.5], { ...fields("effbdry:efficacyBoundary sample.size:sampleSize"), ...GS }), it("gsdesignNormal", "options", [[0.5, 1], 0.5, { sd: 1.2, r: 2, sigLevel: 0.1, power: 0.9, deltaEb: 0.3, deltaFb: 0.5, alternative: "one.sided" }], { ...fields("effbdry:efficacyBoundary futbdry:futilityBoundary sample.size:sampleSize"), ...GS }),
  it("gsdesignBinomial", "plain", [[0.5, 1], 0.3, 0.5], { ...fields("effbdry:efficacyBoundary sample.size:sampleSize"), ...GS }), it("gsdesignBinomial", "options", [[0.5, 1], 0.3, 0.5, { pooledVariance: true, CPS: false, r: 2, sigLevel: 0.1, power: 0.9, deltaEb: 0.3, deltaFb: 0.5, alternative: "one.sided" }], { ...fields("effbdry:efficacyBoundary futbdry:futilityBoundary sample.size:sampleSize"), ...GS }),
  it("gsdesignSurvival", "plain", [[0.5, 1], 1.5], { ...fields("effbdry:efficacyBoundary num.events:numEvents"), ...GS }), it("gsdesignSurvival", "options", [[0.4, 1], 1.5, { r: 2, sigLevel: 0.1, power: 0.9, deltaEb: 0.3, deltaFb: 0.5, alternative: "one.sided" }], { ...fields("effbdry:efficacyBoundary futbdry:futilityBoundary num.events:numEvents"), ...GS }),
  it("ph2simon", "plain", [0.2, 0.4, 0.05, 0.1, { nmax: 60 }], { r: "function(x) as.vector(t(x$out))", js: (r: { out: Record<string, number>[] }) => r.out.map((d) => ["r1", "n1", "r", "n", "enP0", "petP0"].map((k) => d[k])) }),
  it("ph2single", "plain", [0.2, 0.4, 0.1, 0.1, { nsoln: 2, nmax: 1000 }], { r: "function(x) as.vector(t(as.matrix(x)))", js: (r: { designs: Record<string, number>[] }) => r.designs.map((d) => ["n", "r", "typeIError", "typeIIError"].map((k) => d[k])) }),

  ...([[5, { delta: 1 }], [6, { delta: [0.8, 1.2], prob: [0.2, 0.3, 0.5], link: "probit", allocRatio: 2 }], [6, { delta: 1, blocks: 2, strataRatio: 2, link: "cloglog" }]] as [number, Options][])
    .map((args, i) => it("rfree1way", String(i), args, { r: "function(x) as.numeric(x$y)", js: (r: { y: (number | string)[] }) => r.y.map((v) => (typeof v === "string" ? Number(v.slice(1)) : v)), seed: 7 })),
];

/** TrialSize and WebPower are only in the image for amd64 */
export const trialSizeCases: AreaCase[] = [
  ...TS.map(([fn, args]) => it(fn, "plain", args, {})),
  ...solved("wpCorrelation", "n r alpha power", [{ n: 50, r: 0.3 }, { r: 0.3, power: 0.8, p: 1 }, { n: 50, power: 0.8 }, { n: 50, r: 0.4, rho0: 0.1, alternative: "greater", alpha: 0.01 }]),
  ...solved("wpRmanova", "n f power", [{ n: 30, ng: 3, nm: 4, f: 0.36 }, { n: 30, ng: 3, nm: 4, f: 0.36, type: 1, nscor: 0.7, alpha: 0.01 }, { ng: 3, nm: 4, f: 0.36, type: 2, power: 0.8 }, { n: 60, ng: 3, nm: 4, power: 0.8, type: 0 }]),
];

/** R simulates here: slow, and apart from the others */
export const powerFree1wayCases: AreaCase[] = [
  ...([[15, { delta: 1.1, allocRatio: 2 }], [12, { delta: [0.8, 1.2], prob: [0.2, 0.3, 0.5], link: "probit", sigLevel: 0.1 }], [10, { delta: 1.2, alternative: "greater", blocks: 2, strataRatio: 2, mu: 0.1 }], [null, { delta: 1.1, power: 0.8 }], [12, { delta: 1, prob: [[0.2, 0.3, 0.5], [0.4, 0.3, 0.3]] }]] as [number | null, Options][])
    .map((args, i) => it("powerFree1wayTest", String(i), args, { ...fields("n power"), tolerance: 2e-2 })),
];
