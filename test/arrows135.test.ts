// 1.35.0 against R's emmeans 2.0.4: the comparison arrows of plot(emm, comparisons = TRUE, plotit = FALSE)
// (emmPlotData's `comparisons`). The rule was found from R's outputs (experiments/feat135-arrows-log.md); the designed
// cases (emmobj: means and covariances given) are in test/fixtures/arrows135.json (oracle/arrows135.R) and are checked
// on the arrows' core with R's margins of error; the fitted-model cases (lm, glm, by groups, adjust, alpha, ties) of
// experiment 3 of feat135-emmeans-log.md are in emmeans135.json and are checked end to end.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { glm, lm, qtukey } from "../src/index.js";
import { emmeans } from "../src/entries/emmeans.js";
import { emmPlotData } from "../src/entries/plot.js";
import { comparisonArrows } from "../src/plot/emmeans.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures/arrows135.json", import.meta.url), "utf8")) as Record<string, any>;
const fx3 = JSON.parse(readFileSync(new URL("./fixtures/emmeans135.json", import.meta.url), "utf8")).cf as Record<string, any>;
const num = (v: unknown): number => (v === null || v === "NA" ? NaN : v === "Inf" ? Infinity : Number(v));

/** R's means, margins of error (from the pairs recorded beside the plot) and arrows of a case */
function caseOf(v: any): { labels: string[]; m: number[]; E: number[][]; left: number[]; right: number[] } {
  const rows = v.value.plot as any[];
  const labels = rows.map((r) => String(r["pri.fac"] ?? r.A));
  const m = rows.map((r) => num(r["the.emmean"]));
  const k = m.length;
  const E = Array.from({ length: k }, () => Array<number>(k).fill(NaN));
  for (const p of v.value.pairs as any[]) {
    const [a, b] = String(p.contrast).split(" - ").map((s) => labels.indexOf(s.replace(/[()]/g, "")));
    E[a!]![b!] = E[b!]![a!] = num(p["asymp.UCL"] ?? p["upper.CL"]) - num(p.estimate);
  }
  return { labels, m, E, left: rows.map((r, i) => m[i]! - num(r.lcmpl)), right: rows.map((r, i) => num(r.rcmpl) - m[i]!) };
}

function expectClose(ours: number[], ref: number[], tol: number, what: string): void {
  ours.forEach((o, i) => {
    const r = ref[i]!;
    if (Number.isNaN(r)) expect(o, `${what}[${i}]`).toBeNaN();
    else expect(Math.abs(o - r) / Math.max(Math.abs(r), 1e-300), `${what}[${i}] ${o} vs ${r}`).toBeLessThanOrEqual(tol);
  });
}

/** R's warning "Comparison discrepancy in group "1", A - B:\n    Target overlap = t, overlap on graph = o" */
function parseWarning(w: string): { pair: string; target: number; overlap: number } {
  const mt = /group "\d+", (.*):\n {4}Target overlap = (\S+), overlap on graph = (\S+)$/.exec(w)!;
  return { pair: mt[1]!, target: Number(mt[2]), overlap: Number(mt[3]) };
}

// the designed cases whose plot used the same adjustment and level as the pairs recorded beside it
const designed: [string, any][] = [
  ...Object.entries(fx.exp1).filter(([, v]: [string, any]) => v?.value?.plot !== undefined && v.value.pairs !== undefined),
  ...Object.entries(fx.exp2).filter(([k, v]: [string, any]) => v?.value?.plot !== undefined && v.value.pairs !== undefined && k !== "tukey_a10"),
  ...["arr2", "arr3", "arr3b", "arr4", "arr5", "arr5b", "arr5c", "arr6", "arr6b", "arr_eq", "arr_eq5", "arr5_int", "arr_tie", "arr_tie_max", "arr_wide", "arr_wide2"].map((k): [string, any] => [k, fx3[k]]),
];

describe("comparison arrows: the rule, on R's margins of error (experiments 1-3)", () => {
  it.each(designed)("%s", (_name, v) => {
    const c = caseOf(v);
    const a = comparisonArrows(c.m, c.E);
    expectClose(a.left, c.left, 1e-11, "left");
    expectClose(a.right, c.right, 1e-11, "right");
    expect(a.negative).toBe(false);
    // R's warnings: the same pairs and numbers
    const ws = ([v.warnings ?? []].flat() as string[]).map(parseWarning);
    expect(a.discrepancies.map((d) => `${c.labels[d.i]} - ${c.labels[d.j]}`)).toEqual(ws.map((w) => w.pair));
    a.discrepancies.forEach((d, i) => {
      expect(Math.round(d.target * 1e4) / 1e4 + 0).toBe(ws[i]!.target);
      expect(Math.round(d.overlap * 1e4) / 1e4 + 0).toBe(ws[i]!.overlap);
    });
  });

  it("the vignette's example (6 means, correlations 0, 0.3, 0.6; tukey) and its warning", () => {
    for (const k of ["vig0", "vig3", "vig6"]) {
      const v = fx.exp1[k];
      const c = caseOf(v);
      const a = comparisonArrows(c.m, c.E);
      expectClose(a.left, c.left, 1e-11, `${k} left`);
      expectClose(a.right, c.right, 1e-11, `${k} right`);
      const ws = ([v.warnings ?? []].flat() as string[]).map(parseWarning);
      expect(a.discrepancies.length, k).toBe(ws.length);
      a.discrepancies.forEach((d, i) => {
        expect(`${c.labels[d.i]} - ${c.labels[d.j]}`).toBe(ws[i]!.pair);
        expect(Math.round(d.target * 1e4) / 1e4).toBe(ws[i]!.target);
        expect(Math.round(d.overlap * 1e4) / 1e4).toBe(ws[i]!.overlap);
      });
    }
  });

  it("alpha = 0.1 (tukey_a10): the margins of error at level 0.90 (R's pairs were recorded at 0.95: rescaled by qtukey)", () => {
    const v = fx.exp2.tukey_a10;
    const c = caseOf(v);
    const f = qtukey(0.9, 3, Infinity) / qtukey(0.95, 3, Infinity);
    const a = comparisonArrows(c.m, c.E.map((r) => r.map((x) => x * f)));
    expectClose(a.left, c.left, 1e-8, "left");
    expectClose(a.right, c.right, 1e-8, "right");
  });

  it("negative arrows where R stops (\"Aborted -- Some comparison arrows have negative length!\")", () => {
    const k3 = (m: number[], e: number[]): number[][] => [[0, e[0]!, e[1]!], [e[0]!, 0, e[2]!], [e[1]!, e[2]!, 0]];
    for (const [name, m, e] of [["dmc", [0, 1.5, 3], [1, 2.5, 1]], ["dmc2", [0, 1.2, 3], [0.8, 2.6, 1.3]]] as const) {
      expect(fx.exp1[name].error).toMatch(/negative length/);
      expect(comparisonArrows(m, k3([...m], [...e])).negative, name).toBe(true);
    }
    for (const name of ["same_p", "same_p2"]) expect(fx.exp2[name].error).toMatch(/negative length/);
    expect(comparisonArrows([0, 1.5, 3], k3([0, 1.5, 3], [1, 2.5, 1])).negative).toBe(true);
    expect(comparisonArrows([0, 3, 6], k3([0, 3, 6], [2, 4.5, 2])).negative).toBe(true);
    // the vignette's ρ = 0.8: V of the 6 means and tukey's margins
    expect(fx.exp1.vig8.error).toMatch(/negative length!\n\(in group "1"\)/);
  });
});

// the data of experiment 3 (feat135-emmeans-cf.R)
const G = ["g1", "g1", "g1", "g1", "g1", "g1", "g2", "g2", "g2", "g2", "g2", "g2", "g2", "g3", "g3", "g3", "g3", "g3"];
const H = Array.from({ length: 18 }, (_, i) => (i % 2 === 0 ? "h1" : "h2"));
const y = [5.1, 6.3, 6.9, 7.4, 6.2, 7.0, 8.8, 7.3, 6.1, 8.7, 8.9, 8.0, 9.5, 11.2, 8.6, 10.4, 9.1, 10.9];
const cnt = [2, 5, 3, 8, 6, 4, 9, 12, 7, 10, 3, 4, 6, 15, 11, 9, 5, 13];

// (emmPlotData names the limits lower.CL and upper.CL also where R's are asymp.LCL and asymp.UCL, df Inf: since 1.23.0)
const ASYMP: Record<string, string> = { "asymp.LCL": "lower.CL", "asymp.UCL": "upper.CL" };

/** emmPlotData's rows against R's plot data frame (every column; NA as NaN) */
function expectRows(rows: Record<string, unknown>[], ref: any[], tol = 1e-10, skip: string[] = []): void {
  expect(rows.length).toBe(ref.length);
  ref.forEach((r, i) => {
    for (const [c, e] of Object.entries(r)) {
      if (skip.includes(c)) continue;
      const o = rows[i]![ASYMP[c] ?? c];
      if (typeof e === "number" || e === "NA" || e === "Inf") {
        const ev = num(e);
        if (Number.isNaN(ev)) expect(o, `${c}[${i}]`).toBeNaN();
        else if (!Number.isFinite(ev)) expect(o, `${c}[${i}]`).toBe(ev);
        else expect(Math.abs(Number(o) - ev) / Math.max(Math.abs(ev), 1), `${c}[${i}] ${String(o)} vs ${ev}`).toBeLessThanOrEqual(tol);
      } else expect(String(o), `${c}[${i}]`).toBe(String(e));
    }
  });
}

// (tukey's margins of error carry the accuracy of R's qtukey, about 1e-9 relative as the intervals of
// test/emmeans123.test.ts; the arrows follow them: within 1e-8. The arrows' rule itself is checked above at 1e-11)
const TUKEY = 1e-8;

describe("emmPlotData({ comparisons: true }) against R's plot data (experiment 3)", () => {
  const oneWay = (k: string, opts: Parameters<typeof emmPlotData>[1] = {}, tol = TUKEY): void => {
    const v = fx3[k].value;
    const fit = lm("y ~ A", { y: v.data.map((r: any) => r.y), A: v.data.map((r: any) => r.A) });
    const out = emmPlotData(emmeans(fit, "A"), { comparisons: true, ...opts });
    expectRows(out.layers.means, v.plot, tol);
    expect(out.meta.warnings).toEqual([fx3[k].warnings ?? []].flat());
  };
  it.each(["arr2", "arr3", "arr3b", "arr4", "arr5", "arr5b", "arr5c", "arr6", "arr6b", "arr_eq", "arr_eq5", "arr_tie", "arr_tie_max", "arr_wide", "arr_wide2"])("%s", (k) => oneWay(k));
  it("comparisonAdjust none and bonferroni, alpha 0.1, the intervals' adjust", () => {
    oneWay("arr5_none", { comparisonAdjust: "none" }, 1e-12);
    oneWay("arr5_bonf", { comparisonAdjust: "bonferroni" }, 1e-12);
    oneWay("arr5_alpha", { alpha: 0.1 });
    oneWay("arr5_int", { adjust: "bonferroni" });
  });
  it("by groups (~ G | H) and two factors (~ G * H)", () => {
    const fit = lm("y ~ G * H", { y, G, H });
    const by = emmPlotData(emmeans(fit, "~ G | H"), { comparisons: true });
    expectRows(by.layers.means, fx3.arr_by.value, TUKEY);
    expect(by.meta.warnings).toEqual([fx3.arr_by.warnings ?? []].flat());
    const two = emmPlotData(emmeans(fit, ["G", "H"]), { comparisons: true });
    expectRows(two.layers.means, fx3.arr_two.value, TUKEY);
    expect(two.meta.warnings).toEqual([fx3.arr_two.warnings ?? []].flat());
  });
  it("a poisson glm: the arrows on the log scale, their ends back-transformed with type response", () => {
    const fit = glm("cnt ~ G + H", { cnt, G, H }, { family: "poisson" });
    expectRows(emmPlotData(emmeans(fit, "G"), { comparisons: true }).layers.means, fx3.arr_glm_link.value, TUKEY);
    // (with type response R's plot data keep the SE of the linear predictor; emmPlotData gives the back-transformed
    // SE, as emmSummary, since 1.23.0: not a part of the arrows)
    expectRows(emmPlotData(emmeans(fit, "G"), { comparisons: true, type: "response" }).layers.means, fx3.arr_glm.value, TUKEY, ["SE"]);
  });
  it("without comparisons: no lcmpl/rcmpl columns and no warnings", () => {
    const fit = lm("y ~ G", { y, G });
    const out = emmPlotData(emmeans(fit, "G"));
    expect(Object.keys(out.layers.means[0]!)).not.toContain("lcmpl");
    expect(out.meta.warnings).toEqual([]);
  });
  it("alpha out of (0, 1): an error", () => {
    const g = emmeans(lm("y ~ G", { y, G }), "G");
    expect(() => emmPlotData(g, { comparisons: true, alpha: 0 })).toThrow(/alpha/);
    expect(() => emmPlotData(g, { comparisons: true, alpha: 1 })).toThrow(/alpha/);
  });
});
