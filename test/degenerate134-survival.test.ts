// Survival fits on degenerate data against R (1.34.0, X3; experiments/degenerate134-survival.R,
// experiments/check134-X3-log.md): coxph (efron, breslow), cox.zph, survfit, survdiff and survreg with no events, one
// event, all times tied, a constant covariate, monotone likelihood, two observations, an event at the last time.
// (rStats.js's coxph has no ties = "exact"; R's calls with it are not compared.)
import { describe, it } from "vitest";
import { coxph, coxZph, survdiff, survfit, survreg, type SurvfitOptions } from "../src/entries/tests.js";
import { checkDegenerate, type DegenerateCase, type Fields } from "./helpers/degenerate.js";

const EXP = "degenerate134-survival";
const T = [2, 3, 5, 7, 8, 10, 12, 15];
const S = [1, 0, 1, 1, 0, 1, 1, 0];
const XX = [0.5, 1.2, -0.3, 0.8, 2.1, -1, 0.4, 1.5];
const GG = ["a", "b", "a", "b", "a", "b", "a", "b"];
const rep = (v: number, n: number): number[] => new Array<number>(n).fill(v);
const DATA: Record<string, { t: number[]; s: number[]; x: number[] }> = {
  ordinary: { t: T, s: S, x: XX },
  no_events: { t: T, s: rep(0, 8), x: XX },
  one_event: { t: T, s: [0, 0, 1, 0, 0, 0, 0, 0], x: XX },
  all_tied: { t: rep(5, 8), s: rep(1, 8), x: XX },
  const_x: { t: T, s: S, x: rep(1, 8) },
  monotone: { t: T, s: rep(1, 8), x: [8, 7, 6, 5, 4, 3, 2, 1] },
  group_no_events: { t: T, s: [1, 0, 1, 0, 1, 0, 1, 0], x: [0, 1, 0, 1, 0, 1, 0, 1] },
  two: { t: [3, 5], s: [1, 1], x: [0, 1] },
};
const cases: DegenerateCase[] = [];
const add = (path: string, call: () => Fields, options?: DegenerateCase["options"]): void => {
  cases.push({ path, call, ...(options === undefined ? {} : { options }) });
};

for (const [nm, d] of Object.entries(DATA)) {
  for (const ties of ["efron", "breslow"] as const) {
    add(`coxph.${nm}_${ties}`, () => {
      const f = coxph(d.t, d.s, d.x.map((v) => [v]), { ties });
      return {
        coef: f.coefficients, se: f.var.map((r, j) => Math.sqrt(r[j]!)), loglik: f.loglik, score: f.score, wald: f.wald,
        iter: f.iter, n: f.n, nevent: f.nevent, warnings: f.warnings,
      };
    }, { tol: 1e-6, fieldTol: { iter: 0 } });
  }
}
for (const nm of ["ordinary", "one_event", "all_tied", "monotone", "two"]) {
  const d = DATA[nm]!;
  add(`coxzph.${nm}`, () => {
    const fit = coxph(d.t, d.s, d.x.map((v) => [v]));
    const z = coxZph(fit);
    // the fit's warnings, which coxZph keeps (CONTRIBUTING, design rule 10), left out: R's fit is made outside run()
    return { chisq: z.chisq, df: z.df, p: z.p, warnings: z.warnings.filter((w) => !fit.warnings.includes(w)) };
  });
}
const sfv = (time: number[], status: number[], options: SurvfitOptions = {}): Fields => {
  const f = survfit(time, status, options);
  return {
    // R's std.err is on the scale of the cumulative hazard (Greenwood's sum, infinite once a risk set is exhausted),
    // rStats.js's stdErr that of the survival
    time: f.time, "n.risk": f.nRisk, "n.event": f.nEvent, surv: f.surv, "std.err": f.stdErr.map((v, i) => (f.surv[i] === 0 ? Infinity : v / f.surv[i]!)),
    lower: f.lower, upper: f.upper,
    cumhaz: f.cumhaz, warnings: f.warnings,
  };
};
const LAST = [...S.slice(0, 7), 1];
add("survfit.no_events", () => sfv(T, rep(0, 8)));
add("survfit.one", () => sfv([4], [1]));
add("survfit.one_censored", () => sfv([4], [0]));
add("survfit.all_tied", () => sfv(rep(5, 8), rep(1, 8)));
add("survfit.last_event", () => sfv(T, LAST));
add("survfit.last_event_plain", () => sfv(T, LAST, { confType: "plain" }));
add("survfit.last_event_loglog", () => sfv(T, LAST, { confType: "log-log" }));
add("survfit.all_events", () => sfv(T, rep(1, 8)));

const sdv = (time: number[], status: number[], g: string[]): Fields => {
  const f = survdiff(time, status, g);
  return { obs: f.obs, exp: f.exp, chisq: f.chisq, warnings: f.warnings };
};
add("survdiff.no_events", () => sdv(T, rep(0, 8), GG));
add("survdiff.group_no_events", () => sdv(T, [1, 0, 1, 0, 1, 0, 1, 0], GG));
add("survdiff.all_tied", () => sdv(rep(5, 8), rep(1, 8), GG));
add("survdiff.single", () => sdv(T, S, ["a", "a", "a", "a", "a", "a", "a", "b"]));
add("survdiff.one_group", () => sdv(T, S, rep(0, 8).map(() => "a")));
add("survdiff.one_event", () => sdv(T, [0, 0, 1, 0, 0, 0, 0, 0], GG));

for (const dist of ["weibull", "exponential", "lognormal"] as const) {
  const srv = (d: { t: number[]; s: number[]; x?: number[] }): Fields => {
    const f = d.x === undefined ? survreg("Surv(t, s) ~ 1", { t: d.t, s: d.s }, { dist }) : survreg("Surv(t, s) ~ x", d, { dist });
    return { coef: f.coefficients, scale: f.scale, loglik: f.loglik, se: f.var.map((r, j) => Math.sqrt(r[j]!)), warnings: f.warnings };
  };
  add(`survreg.no_events ${dist}`, () => srv(DATA.no_events!), { tol: 1e-5 });
  add(`survreg.one_event ${dist}`, () => srv(DATA.one_event!), { tol: 1e-5 });
  add(`survreg.all_tied ${dist}`, () => srv(DATA.all_tied!), { tol: 1e-5 });
  add(`survreg.const_x ${dist}`, () => srv(DATA.const_x!), { tol: 1e-5 });
  add(`survreg.two ${dist}`, () => srv({ t: [3, 5], s: [1, 1] }), { tol: 1e-5 });
}

const NO_EVENTS = "survreg without events: no maximum (the location goes to infinity); R returns where its iterations stopped, rStats.js throws (design rule 1; proposed entry, X3 report)";
const KNOWN: Record<string, string> = {
  "coxph.const_x_efron": "the Wald test of a fit whose only coefficient is aliased: R leaves it out (NULL), rStats.js gives 0 (proposed entry, X3 report)",
  "coxph.const_x_breslow": "the Wald test of a fit whose only coefficient is aliased: R leaves it out (NULL), rStats.js gives 0 (proposed entry, X3 report)",
  "survdiff.all_tied": "a singular variance (all at risk fail at once): R stops, rStats.js chisq 0 on 0 df, p NaN (D0382)",
  "survreg.no_events weibull": NO_EVENTS,
  "survreg.no_events exponential": NO_EVENTS,
  "survreg.no_events lognormal": NO_EVENTS,
};

describe("survival fits on degenerate data against R (experiments/degenerate134-survival.R)", () => {
  it("every call: R's values and warnings, an error where R errors, the listed differences", () => {
    checkDegenerate(EXP, cases, KNOWN);
  });
});
