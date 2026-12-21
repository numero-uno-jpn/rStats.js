// survivalROC's nearest-neighbour estimator (1.35.0) against survivalROC 1.0.3.1 (oracle/survivalrocnne.R,
// oracle/tdroc-behaviour.md section "1.35.0: survivalROC's NNE"): random data with censoring, tied times and tied
// markers, spans with both windows, lambdas, given cut values, a missing marker, a constant marker and the help's mayo
// example. TP, FP and the AUC within 1e-13 (absolute: they are proportions), the cut values and the KM survival exact
// to the digits written.
import { describe, expect, it } from "vitest";
import { survivalROC } from "../src/index.js";
import { loadAnovaFixture } from "./helpers/anova.js";
import { num } from "./helpers/fixture.js";

const fixture = loadAnovaFixture("survivalRocNne");
const near = (a: number, e: number, tol = 1e-13): boolean => (Number.isNaN(e) ? Number.isNaN(a) : Math.abs(a - e) <= tol * Math.max(1, Math.abs(e)));

describe("survivalROC (NNE) against R's survivalROC", () => {
  fixture.cases.forEach((c, index) => {
    const a = c.args as Record<string, string | string[]>;
    it(`#${index} ${a.span !== undefined ? `span ${Number(a.span).toPrecision(3)} ${a.window ?? ""}` : `lambda ${a.lambda}`}`, () => {
      const e = c.expected as Record<string, string | string[]>;
      const vec = (x: string | string[] | undefined) => (x as string[]).map(num);
      const r = survivalROC(vec(a.time), vec(a.status), vec(a.marker), {
        predictTime: num(a["predict.time"] as string),
        ...(a.span !== undefined ? { span: num(a.span as string) } : {}),
        ...(a.lambda !== undefined ? { lambda: num(a.lambda as string) } : {}),
        ...(a.window !== undefined ? { window: a.window as "symmetric" | "asymmetric" } : {}),
        ...(a["cut.values"] !== undefined ? { cutValues: vec(a["cut.values"]) } : {}),
      });
      expect(r.cutValues.slice(1).map((v) => v + 0)).toEqual(vec(e.cut).map((v) => v + 0)); // R writes -0 for a marker rounded to -0
      expect(r.cutValues[0]).toBe(-Infinity);
      const TP = vec(e.TP), FP = vec(e.FP);
      expect(r.tp.length).toBe(TP.length);
      r.tp.forEach((v, k) => expect(near(v, TP[k]!), `TP[${k}] ${v} vs ${TP[k]}`).toBe(true));
      r.fp.forEach((v, k) => expect(near(v, FP[k]!), `FP[${k}] ${v} vs ${FP[k]}`).toBe(true));
      expect(near(r.survival, num(e.Survival as string), 1e-15)).toBe(true);
      expect(near(r.auc, num(e.AUC as string)), `AUC ${r.auc} vs ${e.AUC}`).toBe(true);
      expect(r.warnings).toEqual([]);
    });
  });
});
