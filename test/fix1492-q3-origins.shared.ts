// Every function that takes a fit of rq, clm, clmm or polr, as a list of numbers that do not depend on the origin of the
// covariate x (nor on its unit, once a coefficient is multiplied by the unit to its power). The expected values of a fit
// with x + c or k x are those of the same call on x itself.

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Lib = Record<string, any>;
export interface Case { fn: "rq" | "clm" | "polr" | "clmm"; formula: string; options?: Record<string, unknown> }
export interface Move { shift: number; unit: number }
export interface Sample { x: number[]; z: number[]; g: string[]; h: string[]; s: string[]; y: string[]; v: number[] }

const rng = (s: number) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** x: whole numbers from 0 to `span`; z: eighths from 0 to 8 (every square and product is exact in a double) */
export function sample(seed: number, n: number, span = 30): Sample {
  const r = rng(seed), d: Sample = { x: [], z: [], g: [], h: [], s: [], y: [], v: [] };
  for (let i = 0; i < n; i++) {
    const x = Math.floor(r() * (span + 1)), z = Math.floor(r() * 65) / 8, g = "ab"[Math.floor(r() * 2)]!, h = "uv"[Math.floor(r() * 2)]!, s = Math.floor(r() * 8), u = r();
    const t = x / span, l = 3 * t - 2 * t * t + (g === "b" ? 0.6 + t : 0) + 0.2 * z * (0.5 - t) + 0.3 * (s - 3.5) * 0.5 + Math.log(u / (1 - u)) * Math.exp(0.5 * t);
    d.x.push(x); d.z.push(z); d.g.push(g); d.h.push(h); d.s.push(`s${s}`); d.v.push(l);
    d.y.push(l < 0.2 ? "1" : l < 1.6 ? "2" : l < 3 ? "3" : "4");
  }
  return d;
}

/**
 * The power of x in a coefficient's column, undefined where the coefficient itself depends on the origin of x (all those of
 * the location where x is in the scale: they are in units of the scale at x = 0)
 */
function powerOf(name: string, formula: string, xInScale: boolean): number | undefined {
  if (xInScale && !name.startsWith("sca.")) return undefined;
  const own = name.replace(/^sca\./, "").replace(/^\d\|\d\./, "");
  const square = formula.includes("^2"), product = (v: string): boolean => new RegExp(`x\\*${v}|${v}\\*x`).test(formula);
  if (own === "I(x^2)") return 2;
  if (/^x:/.test(own) || /:x$/.test(own)) return 1;
  if (own === "x") return square || product("z") ? undefined : 1;
  if (own.startsWith("g")) return product("g") ? undefined : 0;
  if (own === "z") return product("z") ? undefined : 0;
  return undefined;
}
const flat = (v: any): number[] => (Array.isArray(v) || v instanceof Float64Array ? Array.from(v as any[]).flatMap(flat) : typeof v === "number" ? [v] : []);

/** The numbers of each consumer; a call that throws gives its message */
export function consumers(L: Lib, c: Case, d: Sample, move: Move): Record<string, number[] | string> {
  const at = (v: readonly number[]): number[] => v.map((x) => x * move.unit + move.shift);
  const data = { ...d, x: at(d.x) }, points = [3, 14.5, 26], out: Record<string, number[] | string> = {};
  const newdata = { x: at(points), z: [1, 4, 7], g: ["a", "b", "b"], h: ["u", "v", "u"], s: ["s1", "s2", "s3"] };
  const add = (name: string, f: () => any): void => { try { out[name] = flat(f()); } catch (e) { out[name] = `error: ${(e as Error).message}`; } };
  let fit: any;
  try { fit = L[c.fn](c.formula, data, c.options ?? {}); } catch (e) { return { fit: `error: ${(e as Error).message}` }; }
  const xInScale = String(c.options?.scale ?? "").includes("x"), inLocation = c.formula.includes("x");
  // (values, names, columns times the power of the unit)
  const whole = (names: readonly string[], values: readonly (readonly number[])[], scaled: readonly number[] = values[0]?.map((_, i) => i) ?? []): number[][] =>
    names.flatMap((n, i) => { const p = powerOf(n, `${c.formula} ${String(c.options?.scale ?? "")} ${String(c.options?.nominal ?? "")}`, xInScale); return p === undefined ? [] : [values[i]!.map((v, k) => (scaled.includes(k) ? v * move.unit ** p : v))]; });
  const means = (specs: string, o: Record<string, unknown> = {}): number[] => {
    const t = L.emmSummary(L.emmeans(fit, specs, { at: { x: at([5, 25]) }, ...o })).data;
    return Object.entries(t).filter(([k, v]) => k !== "x" && typeof (v as any)[0] === "number").flatMap(([, v]) => flat(v));
  };
  const usesG = c.formula.includes("g"), specs = usesG ? "~ g | x" : "~ x";
  if (c.fn === "rq") {
    const rows = (se: string, o = {}) => { const t = L.rqSummary(fit, { se, ...o }).coefficients as any[]; return whole(t.map((r) => r.term), t.map((r) => (se === "rank" ? [r.estimate, r.lower, r.upper] : [r.estimate, r.stdError, r.statistic, r.pValue])), se === "rank" ? [0, 1, 2] : [0, 1]); };
    add("rho, fitted, residuals", () => [fit.rho, fit.fittedValues, fit.residuals]);
    add("rqPredict", () => L.rqPredict(fit, newdata));
    for (const type of ["none", "direct"]) add(`rqPredictInterval ${type}`, () => { const p = L.rqPredictInterval(fit, newdata, { interval: "confidence", type }); return [p.fit, p.lower, p.upper]; });
    for (const se of ["nid", "ker", "rank"]) add(`rqSummary ${se}`, () => rows(se));
    add("rqSummary rank 0.8", () => rows("rank", { level: 0.8 }));
    add("rqSummary boot", () => { L.setSeed(1); return rows("boot", { R: 20 }); });
    add("rqSummary covariance", () => { const r = L.rqSummary(fit, { se: "nid", covariance: true }); return whole(r.coefficients.map((v: any) => v.term), r.covariance[0].map((_: any, i: number) => [Math.sqrt(r.covariance[0][i][i])])); });
    const several = (): any => L.rq(c.formula, data, { ...c.options, tau: [0.3, 0.5, 0.7] });
    add("rqAnova joint", () => { const a = L.rqAnova(several()); return [a.statistic, a.pValue]; });
    add("rqAnova separate", () => { const m = several(), a = L.rqAnova(m, false) as any[]; return whole((m.model.columnNames as string[]).slice(1), a.map((t) => [t.statistic, t.pValue]), []); });
    add("rqAnova models", () => { const a = L.rqAnova(fit, L.rq("v ~ 1", data, c.options ?? {})); return [a.statistic, a.pValue]; });
    if (c.formula === "v ~ x + I(x^2)") add("rqAnova models, the square", () => { const a = L.rqAnova(fit, L.rq("v ~ x", data, c.options ?? {})); return [a.statistic, a.pValue]; });
    return out;
  }
  add("logLik", () => [fit.logLik, fit.aic, fit.bic, fit.edf, fit.fittedValues, fit.convergence?.code ?? fit.convergence]);
  const table = (r: any) => whole(r.rows, r.values, [0, 1]);
  add("summary", () => table(L[`${c.fn}Summary`](fit)));
  add("vcov", () => { const v = L[`${c.fn}Vcov`](fit); return whole(v.rows, v.values.map((r: number[], i: number) => [Math.sqrt(r[i]!)])); });
  add("format", () => [L.format(L[`${c.fn}Summary`](fit)).split("\n").length > 3 ? 1 : 0]);
  add("ordinalProbData", () => { const p = L.ordinalProbData(fit, "x", { n: 4 }); return p.layers.curves.flatMap((r: any) => [r.prob, r.lower, r.upper]); });
  for (const mode of ["latent", "linear.predictor", "cum.prob", "exc.prob", "prob", "mean.class", "scale"]) if (mode !== "scale" || c.options?.scale !== undefined) add(`emmeans ${mode}`, () => {
    if (mode !== "scale") return means(mode === "prob" ? "~ y | x" : specs, { mode });
    // (the log scale is that against x = 0: only its differences are of the data)
    const both = String(c.options!.scale).includes("x");
    return both ? flat(Object.values(L.emmSummary(L.pairs(L.emmeans(fit, "~ x", { at: { x: at([5, 25]) }, mode })), { infer: true }).data).filter((v: any) => typeof v[0] === "number")) : flat(L.emmSummary(L.emmeans(fit, "~ g", { mode })).data.emmean);
  });
  if (inLocation) add("contrast", () => { const t = L.emmSummary(L.pairs(L.emmeans(fit, "~ x", { at: { x: at([5, 25]) } }))).data; return [t.estimate, t.SE, t["p.value"]]; });
  for (const mode of ["latent", "prob"]) add(`emtrends ${mode}`, () => { const t = L.emmSummary(L.emtrends(fit, mode === "prob" ? "~ y" : usesG ? "~ g" : "~ 1", { var: "x", at: { x: at([12]) }, mode })).data; const key = Object.keys(t).find((k) => k.endsWith(".trend"))!; return [flat(t[key]).map((v) => v * move.unit), flat(t.SE).map((v) => v * move.unit)]; });
  if (c.fn === "polr") {
    add("polrPredict", () => L.polrPredict(fit, { newdata, type: "probs" }).values);
    add("polrConfint", () => { const r = L.polrConfint(fit); return whole(r.rows, r.values); });
    add("polrAnova", () => L.polrAnova(L.polr("y ~ 1", data, c.options ?? {}), fit).values);
    return out;
  }
  if (c.fn === "clmm") {
    for (const type of ["prob", "cum.prob", "linear.predictor"]) add(`clmmPredict ${type}`, () => { const p = L.clmmPredict(fit, { newdata, type }); return p.values; });
    add("ranef", () => [fit.ranef, fit.condVar]);
    add("clmmAnova", () => L.clmmAnova(L.clmm("y ~ 1 + (1|s)", data, c.options ?? {}), fit).values);
    return out;
  }
  for (const type of ["prob", "cum.prob", "linear.predictor"]) add(`clmPredict ${type}`, () => { const { warnings, ...p } = L.clmPredict(fit, { newdata, type, seFit: true, interval: true }); return Object.values(p); });
  add("clmPredict fitted rows", () => { const p = L.clmPredict(fit, { seFit: true }); return [p.fit, p.seFit]; });
  for (const method of ["profile", "wald"]) add(`clmConfint ${method}`, () => { const r = L.clmConfint(fit, { method }); return whole(r.rows, r.values); });
  // (a slice holds the thresholds, which are at x = 0: it is of the origin but for its quadratic approximation, compared
  // with the likelihood in the test)
  if (!xInScale) add("clmSlice", () => (L.clmSlice(fit, { grid: 5 }).slices as any[]).map((v) => v.quad));
  // (type I and II: those of a term do not depend on the origin; type III of the last terms only)
  if (!xInScale) add("clmAnova I", () => L.clmAnova(fit, { type: "I" }).values);
  if (!xInScale) add("clmAnova III", () => { const a = L.clmAnova(fit); return a.values.at(-1); });
  add("clmAnova models", () => L.clmAnova(L.clm("y ~ 1", data, { link: c.options?.link ?? "logit" }), fit).values);
  // (a square or a product is of the origin when it is moved without the terms it is made of)
  // (thresholds and a scale for each group are all but one parameter too many)
  const test = (t: any): number[][] => t.values.filter((_: any, i: number) => ["<none>", "x", "z", ...(String(c.options?.scale ?? "").includes("g") ? [] : ["g"])].includes(t.rows[i]));
  add("clmNominalTest", () => test(L.clmNominalTest(fit)));
  add("clmScaleTest", () => test(L.clmScaleTest(fit)));
  add("clmConvergence", () => { const r = L.clmConvergence(fit); return whole(r.rows, r.coefficients.estimate.map((v: number, i: number) => [v, r.coefficients.stdErr[i]])); });
  return out;
}

export const MOVES: Move[] = [{ shift: 60, unit: 1 }, { shift: 1000, unit: 1 }, { shift: 1990, unit: 1 }, { shift: 45000, unit: 1 }, { shift: 0, unit: 1000 }];
export const CASES: Case[] = [
  ...["v ~ x", "v ~ x + I(x^2)", "v ~ x*g", "v ~ x*z + I(x^2)"].flatMap((formula): Case[] => [{ fn: "rq", formula, options: { tau: 0.5 } }, { fn: "rq", formula, options: { tau: 0.3, method: "fn" } }]),
  ...["y ~ x", "y ~ x + I(x^2)", "y ~ x*g", "y ~ x*z + I(x^2)"].flatMap((formula): Case[] => [
    ...["logit", "cloglog", "loglog"].map((link): Case => ({ fn: "clm", formula, options: { link } })),
    { fn: "polr", formula }, { fn: "polr", formula, options: { method: "cloglog" } }, { fn: "clmm", formula: `${formula} + (1|s)` },
  ]),
  { fn: "clm", formula: "y ~ g", options: { scale: "~ x*g" } },
  { fn: "clm", formula: "y ~ g", options: { scale: "~ x + I(x^2)" } },
  { fn: "clm", formula: "y ~ x + I(x^2)", options: { scale: "~ g" } },
  { fn: "clm", formula: "y ~ x + I(x^2)", options: { scale: "~ x" } },
  { fn: "clm", formula: "y ~ x*g", options: { nominal: "~ h" } },
  { fn: "clm", formula: "y ~ z", options: { nominal: "~ x*g" } },
];

/** The largest difference of two results of a consumer, relative to the size of its values (1 at least 1e-3 of it) */
export function apart(a: number[] | string, b: number[] | string): number {
  if (typeof a === "string" || typeof b === "string") return a === b ? 0 : Infinity;
  if (a.length !== b.length) return Infinity;
  return a.reduce((m, v, i) => { const w = b[i]!; return Math.max(m, Object.is(v, w) || v === w ? 0 : Number.isNaN(v) !== Number.isNaN(w) || !Number.isFinite(v - w) ? (Number.isNaN(v) && Number.isNaN(w) ? 0 : Infinity) : Math.abs(v - w) / Math.max(1e-3, Math.abs(v), Math.abs(w))); }, 0);
}
