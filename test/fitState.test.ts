// The state a fit keeps for the functions that take it (formula information, residual inputs, covariances, ...) is a
// field of the result, plain data: a copy of the fit (a spread, or JSON) gives the same results as the fit itself.
// The state that is not plain data (lmer's internals, which hold functions) is kept with the object, hidden
// (src/internal/fitState.ts): a copy of such a fit is still refused. The values below are compared with those of the
// fit itself, not with R's (the other tests do that).
import { describe, expect, it } from "vitest";
import { anova, coxph, coxphResiduals, coxZph, escalc, glm, glmHatvalues, glmPredict, lm, metabin, metacum, predict, rma, roc, rocTest, step, vcovCL, coeftest } from "../src/entries/tests.js";
import { clm, clmSummary, polr, polrSummary } from "../src/entries/regression.js";
import { emmeans, emmprep, emmSummary } from "../src/entries/emmeans.js";
import { lmer, lmerSummary } from "../src/entries/mixed.js";
import { arima, predictArima } from "../src/entries/timeseries.js";
import { format } from "../src/entries/format.js";
import { STATE_FIELDS, stateOf } from "../src/internal/fitState.js";
// @ts-expect-error: a JavaScript module of the demo
import { sanitize, STATE_FIELDS as DEMO_STATE_FIELDS } from "../demo/exampleEval.js";

/** The fit, a spread copy and a JSON copy */
const copies = <T extends object>(fit: T): [string, T][] => [
  ["the fit", fit],
  ["a spread copy", { ...fit }],
  ["a JSON copy", JSON.parse(JSON.stringify(fit)) as T],
];

/** f gives the same result on the fit and on its copies */
function same<T extends object>(fit: T, f: (fit: T) => unknown): void {
  const want = f(fit);
  for (const [name, x] of copies(fit)) expect(f(x), name).toEqual(want);
}

// (data without missing values: JSON turns NaN into null)
const d = {
  y: [1.2, 2.3, 2.9, 4.1, 5.3, 5.8, 7.4, 8.1, 8.8, 10.2, 11.1, 12.5],
  x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  g: ["a", "b", "c", "a", "b", "c", "a", "b", "c", "a", "b", "c"],
  k: [0, 0, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1],
  o: ["lo", "mid", "hi", "lo", "mid", "hi", "mid", "hi", "lo", "hi", "mid", "hi"],
  t: [5, 3, 8, 1, 9, 4, 6, 2, 7, 10, 12, 11],
};
const newdata = { x: [2.5, 7.5], g: ["b", "c"] };

describe("plain state: a copy of a fit works as the fit", () => {
  it("lm with a formula: predict on new data, anova, emmeans, step, vcovCL", () => {
    const fit = lm("y ~ poly(x, 2) + g", d);
    expect(fit.formulaInfo).toBeDefined();
    same(fit, (f) => predict(f, newdata));
    same(fit, (f) => anova(f));
    same(fit, (f) => emmSummary(emmeans(f, "g")));
    same(lm("y ~ x + g", d), (f) => step(f, d).fit.coefficients);
    same(fit, (f) => coeftest(f, { vcov: (m) => vcovCL(m, { cluster: d.g }) }).stdError);
  });

  it("glm: predictions on new data, hat values", () => {
    const fit = glm("k ~ x", d, { family: "binomial" });
    expect(fit.usedRows).toBeDefined();
    expect(fit.fitOptions).toEqual({ family: "binomial" });
    same(fit, (f) => glmPredict(f, { newdata: { x: [2.5, 7.5] } }));
    same(fit, (f) => glmHatvalues(f));
    same(fit, (f) => emmSummary(emmeans(f, "x")));
  });

  it("coxph: residuals and coxZph", () => {
    const fit = coxph("Surv(t, k) ~ x + g", d);
    expect(fit.residualInputs).toBeDefined();
    same(fit, (f) => coxphResiduals(f, { type: "score" }));
    same(fit, (f) => coxZph(f));
  });

  it("polr and clm: summaries", () => {
    same(polr("o ~ x", d), (f) => polrSummary(f));
    same(clm("o ~ x", d), (f) => clmSummary(f));
  });

  it("rma of an escalc result: emmprep's back-transformation", () => {
    const es = escalc("OR", { ai: [5, 8, 3, 10, 7, 4], n1i: [40, 50, 30, 60, 45, 35], ci: [9, 12, 6, 15, 8, 9], n2i: [40, 50, 30, 60, 45, 35] });
    const fit = rma(es, { mods: "~ alloc", data: { alloc: ["a", "b", "a", "b", "a", "b"] } });
    expect(fit.escalcMeasure).toBe("OR");
    same(fit, (f) => emmSummary(emmeans(emmprep(f), "alloc", { type: "response" })));
  });

  it("metabin (Mantel-Haenszel): metacum refits each step", () => {
    const fit = metabin([5, 8, 3, 10, 7], [40, 50, 30, 60, 45], [9, 12, 6, 15, 8], [40, 50, 30, 60, 45]);
    expect(fit.refitInputs?.fn).toBe("metabin");
    same(fit, (f) => metacum(f));
  });

  it("roc: the paired test", () => {
    const resp = [0, 0, 1, 1, 0, 1, 1, 0, 1, 0];
    const a = roc(resp, [0.1, 0.4, 0.35, 0.8, 0.2, 0.9, 0.6, 0.3, 0.7, 0.5]);
    const b = roc(resp, [0.2, 0.3, 0.5, 0.6, 0.1, 0.7, 0.9, 0.4, 0.55, 0.35]);
    // (the statistic: the result repeats the curves, whose thresholds ±Infinity a JSON copy has as null)
    same(a, (f) => { const t = rocTest(f, b, { method: "delong" }); return [t.statistic, t.pValue]; });
  });

  it("arima far from unit scale: the forecasts from the scaled fit", () => {
    const fit = arima([1, 3, 2, 5, 4, 6, 5, 8, 7, 9, 8, 11].map((v) => v * 1e300), { order: [1, 0, 0] });
    expect(fit.scaledFit).toBeDefined();
    same(fit, (f) => predictArima(f, 3));
  });
});

describe("format leaves the fields of state out", () => {
  it("its text, full too, is that of the result without them", () => {
    // (the fields these results have, by hand: each must be in STATE_FIELDS, which format leaves out)
    const fields = ["formulaInfo", "formulaState", "fitOptions", "inputRowCount", "usedRows", "residualInputs", "coxZphData", "varUnits", "survInfo", "coxFrame", "polrCovariance", "scaledTable"];
    for (const name of fields) expect(STATE_FIELDS.has(name), name).toBe(true);
    const without = (x: object): object => Object.fromEntries(Object.entries(x).filter(([k]) => !fields.includes(k)));
    const fits = [lm("y ~ poly(x, 2) + g", d), glm("k ~ x", d, { family: "binomial" }), coxph("Surv(t, k) ~ x + g", d), polr("o ~ x", d), anova(lm("y ~ x + g", d))];
    for (const fit of fits) {
      expect(Object.keys(fit).some((k) => fields.includes(k))).toBe(true);
      for (const options of [{}, { full: true }]) expect(format(fit, options)).toBe(format(without(fit), options));
    }
  });
});

describe("hidden state: a copy of an lmer fit is refused", () => {
  it("lmer keeps its internals with the object, not in a copy", () => {
    const data = { y: [5.1, 4.8, 5.5, 6.2, 6.8, 6.1, 4.1, 3.9, 4.4, 5.0, 5.6, 4.7], x: [1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3], s: ["a", "a", "a", "b", "b", "b", "c", "c", "c", "d", "d", "d"] };
    const fit = lmer("y ~ x + (1 | s)", data);
    expect(stateOf(fit, "lmerInternals")).toBeDefined();
    expect(Object.keys(fit)).not.toContain("lmerInternals");
    expect(() => lmerSummary(fit)).not.toThrow();
    expect(() => lmerSummary({ ...fit })).toThrow(TypeError);
    expect(() => lmerSummary(JSON.parse(JSON.stringify(fit)))).toThrow(TypeError);
  });
});

describe("the demo leaves the fields of state out", () => {
  it("its list is the library's, and sanitize drops them", () => {
    expect([...(DEMO_STATE_FIELDS as Set<string>)].sort()).toEqual([...STATE_FIELDS].sort());
    const fit = lm("y ~ x", { y: [1, 3, 2, 5, 4], x: [1, 2, 3, 4, 5] });
    const out = sanitize(fit) as Record<string, unknown>;
    expect(Object.keys(out).filter((k) => STATE_FIELDS.has(k))).toEqual([]);
    expect(Object.keys(fit).some((k) => STATE_FIELDS.has(k))).toBe(true);
  });
});
