// multiclassRoc (Hand and Till's multi-class AUC, 1.35.0) against pROC's multiclass.roc (oracle/multiclassroc.R,
// oracle/roc-behaviour.md section "1.35.0"): the AUC and every pair's AUC within 1e-15 relative (the AUCs are exact
// ratios; R's mean of the pairs rounds differently in the last bit), the classes and pairs in R's order, R's warnings
// and errors.
import { describe, expect, it } from "vitest";
import { multiclassRoc } from "../src/index.js";
import { loadAnovaFixture } from "./helpers/anova.js";
import { num } from "./helpers/fixture.js";

const fixture = loadAnovaFixture("multiclassRoc");
const close = (a: number, e: number): void => expect(Math.abs(a - e), `${a} vs ${e}`).toBeLessThanOrEqual(1e-15 * Math.abs(e));

describe("multiclassRoc against R's multiclass.roc", () => {
  fixture.cases.forEach((c, index) => {
    it(`#${index}`, () => {
      const a = c.args as Record<string, unknown>;
      const e = c.expected as { error?: string; auc: string; levels: string[]; pairAuc: string[]; pairLevels: string[][]; warnings: string[] };
      const response = (a.response as (string | null)[]).map((v) => (v === null || v === "NA" ? null : a.responseType === "numeric" ? Number(v) : v));
      const predictor = a.scores !== undefined
        ? Object.fromEntries(Object.entries(a.scores as Record<string, string[]>).map(([k, v]) => [k, v.map(num)]))
        : (a.predictor as string[]).map(num);
      const options = {
        ...(a.levels === undefined ? {} : { levels: a.levels as string[] }),
        ...(a.direction === undefined ? {} : { direction: a.direction as "<" }),
      };
      if (e.error !== undefined) {
        // (pROC's "No case observation." comes from roc(): rStats.js's roc names the empty class)
        expect(() => multiclassRoc(response, predictor, options)).toThrow(e.error === "No case observation." ? /case|class/ : e.error);
        return;
      }
      const r = multiclassRoc(response, predictor, options);
      close(r.auc, num(e.auc));
      expect(r.levels).toEqual(e.levels);
      expect(r.pairs.map((p) => p.levels)).toEqual(e.pairLevels);
      r.pairs.forEach((p, k) => close(p.auc, num(e.pairAuc[k]!)));
      expect(r.warnings).toEqual(e.warnings);
    });
  });
});
