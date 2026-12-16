// coxph's id (1.46.0): the formula form's option id, and the rule of the robust variance an id sets, with or without
// start, against survival's coxph(..., id = id) (experiments/levels146/09-fixes/02-coxph-id.txt and
// 03-coxph-id-rule.txt; the R values are copied from there).
import { describe, expect, it } from "vitest";
import { coxph, survfitCoxph } from "../src/index.js";

const close = (a: number, b: number, tol = 1e-12): void => {
  expect(Math.abs(a - b)).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(b)));
};
const v11 = (m: readonly (readonly number[])[] | undefined): number => m![0]![0]!;

// probe 2's A: counting process, every subject with at most one event (subjects 1-3 in two rows)
const A = {
  id: [1, 1, 2, 2, 3, 3, 4, 5, 6, 7, 8], start: [0, 5, 0, 4, 0, 3, 0, 0, 0, 0, 0], stop: [5, 9, 4, 8, 3, 7, 6, 5, 4, 10, 2],
  ev: [0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1], x: [1, 1.5, 2, 2.2, 3, 3.5, 0.4, 5, 2.5, -1, 0.8],
};
// B: subject 1 with two events
const B = { ...A, ev: [1, ...A.ev.slice(1)], cl: [1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 3] };
// C: one row per subject; D: the same rows with ids shared by two rows (id 1 with two events)
const C = { id: [11, 12, 13, 14, 15, 16, 17, 18], time: [5, 3, 8, 1, 9, 4, 7, 6], ev: [1, 1, 0, 1, 0, 1, 1, 0], x: [1.2, 0.3, -0.5, 2, 0.7, 0.1, 0.9, -0.2] };
const D = { ...C, id: [1, 1, 2, 2, 3, 3, 4, 4] };

describe("coxph's formula form: id (1.46.0)", () => {
  it("counting process, at most one event per id: the model-based variance, nId (R's n.id 8), the subjects", () => {
    const f = coxph("Surv(start, stop, ev) ~ x", A, { id: "id" });
    close(f.coefficients[0]!, 0.314159005566552);
    close(v11(f.var), 0.0882526754186098);
    expect(f.naiveVar).toBeUndefined();
    expect([f.n, f.nevent, f.nId]).toEqual([11, 6, 8]);
    expect(f.dataUsage).toEqual({ unit: "row", nInput: 11, nUsed: 11, dropped: [], parts: { subject: { unit: "subject", nInput: 8, nUsed: 8, dropped: [] } } });
    // the same fit without id (R: the same values, no n.id)
    const g = coxph("Surv(start, stop, ev) ~ x", A);
    expect(g.var).toEqual(f.var);
    expect(g.nId).toBeUndefined();
    // robust: true clusters by id (R's cluster(id): 0.0635011471998704)
    const r = coxph("Surv(start, stop, ev) ~ x", A, { id: A.id, robust: true });
    close(v11(r.var), 0.0635011471998704);
    close(v11(r.naiveVar), 0.0882526754186098);
    close(r.robustSe![0]!, 0.251994339618711);
    close(r.rscore!, 1.10049395905172);
  });

  it("counting process, an id with two events: robust by default, clustered by id (R's values)", () => {
    const f = coxph("Surv(start, stop, ev) ~ x", B, { id: "id" });
    close(f.coefficients[0]!, 0.199860692521301);
    close(v11(f.var), 0.04066487482079);
    close(v11(f.naiveVar), 0.0632310901442913);
    close(f.se[0]!, 0.251457929173632);
    close(f.robustSe![0]!, 0.201655336702974);
    close(f.z[0]!, 0.991100437950142);
    close(f.p[0]!, 0.32163653917855);
    close(f.rscore!, 0.668501985530958);
    expect(f.nId).toBe(8);
    // as cluster(id), and the matrix form with start and id
    const c = coxph("Surv(start, stop, ev) ~ x + cluster(id)", B);
    close(v11(c.var), v11(f.var), 1e-14);
    const m = coxph(B.stop, B.ev, B.x.map((v) => [v]), { start: B.start, id: B.id });
    close(v11(m.var), v11(f.var), 1e-14);
    // robust: false: the model-based variance
    const n = coxph("Surv(start, stop, ev) ~ x", B, { id: "id", robust: false });
    close(v11(n.var), 0.0632310901442913);
    expect(n.naiveVar).toBeUndefined();
    // a cluster() term with id: the clusters are cluster()'s (R: 0.0205514056641357)
    const k = coxph("Surv(start, stop, ev) ~ x + cluster(cl)", B, { id: "id" });
    close(v11(k.var), 0.0205514056641357);
    expect(k.nId).toBe(8);
  });

  it("one row per subject: a unique id changes nothing but nId", () => {
    const f = coxph("Surv(time, ev) ~ x", C, { id: "id" });
    close(f.coefficients[0]!, 1.37580652728076);
    close(v11(f.var), 0.783039766513205);
    expect(f.naiveVar).toBeUndefined();
    expect(f.nId).toBe(8);
    // without start, dataUsage has no part subject (as the matrix form)
    expect(f.dataUsage).toEqual({ unit: "row", nInput: 8, nUsed: 8, dropped: [] });
    expect(survfitCoxph(f).surv).toEqual(survfitCoxph(coxph("Surv(time, ev) ~ x", C)).surv);
  });

  it("a missing id drops its row (R's n 10, n.id 8), an error with naAction fail; nId counts the ids of the rows used", () => {
    const E = { ...A, id: [1, 1, 2, null, 3, 3, 4, 5, 6, 7, 8] };
    const f = coxph("Surv(start, stop, ev) ~ x", E, { id: "id" });
    close(f.coefficients[0]!, 0.235932366900196);
    close(v11(f.var), 0.08481041695764);
    expect([f.n, f.nevent, f.nId]).toEqual([10, 5, 8]);
    expect(f.dataUsage!.dropped).toEqual([{ reason: "missing", variable: "(id)", count: 1, rows: [3] }]);
    expect(f.naAction).toMatchObject({ type: "omit", omitted: [3] });
    expect(coxph("Surv(start, stop, ev) ~ x", { ...A, id: [1, 1, 2, NaN, 3, 3, 4, 5, 6, 7, 8] }, { id: "id" }).coefficients).toEqual(f.coefficients);
    expect(() => coxph("Surv(start, stop, ev) ~ x", E, { id: "id", naAction: "fail" })).toThrow("missing values in object");
    // a subject's only row dropped for x: R's n 10, n.id 7
    const F = { ...A, x: A.x.map((v, i) => (i === 6 ? NaN : v)) };
    const g = coxph("Surv(start, stop, ev) ~ x", F, { id: "id" });
    expect([g.n, g.nId]).toEqual([10, 7]);
    expect(g.dataUsage!.parts!.subject).toEqual({ unit: "subject", nInput: 8, nUsed: 7, dropped: [{ reason: "missing", count: 1, rows: [3] }] });
  });

  it("an id of text (R's n.id 8, the same fit); the errors", () => {
    const G = { ...A, id: A.id.map((v) => `s${v}`) };
    const f = coxph("Surv(start, stop, ev) ~ x", G, { id: "id" });
    close(f.coefficients[0]!, 0.314159005566552);
    expect(f.nId).toBe(8);
    expect(() => coxph("Surv(start, stop, ev) ~ x", A, { id: "subject" })).toThrow("object 'subject' not found");
    expect(() => coxph("Surv(start, stop, ev) ~ x", A, { id: [1, 2, 3] })).toThrow("variable lengths differ (found for '(id)')");
    expect(() => coxph("Surv(start, stop, ev) ~ x + frailty(id)", A, { id: "id" })).toThrow(/'id' together with a frailty\(\) or tt\(\) term/);
    expect(() => coxph("Surv(start, stop, ev) ~ tt(x)", A, { id: "id", tt: (x) => x })).toThrow(/'id' together with a frailty\(\) or tt\(\) term/);
  });
});

describe("coxph: the robust variance of an id without start (1.46.0; it was the model-based one)", () => {
  it("rows sharing an id, id 1 with two events: robust, clustered by id, in both forms (R's probe 2 D)", () => {
    for (const f of [coxph("Surv(time, ev) ~ x", D, { id: "id" }), coxph(D.time, D.ev, D.x.map((v) => [v]), { id: D.id })]) {
      close(v11(f.var), 0.466752940070207);
      close(v11(f.naiveVar), 0.783039766513205);
      close(f.robustSe![0]!, 0.68319319381139);
      close(f.z[0]!, 2.01378839798655);
      close(f.p[0]!, 0.0440317543377063);
      close(f.rscore!, 1.18239844569928);
      expect([f.n, f.nId]).toEqual([8, 4]);
    }
    const n = coxph("Surv(time, ev) ~ x", D, { id: "id", robust: false });
    close(v11(n.var), 0.783039766513205);
    // a refit for the curves would leave the ids out: refused, as clusters are
    expect(() => survfitCoxph(coxph("Surv(time, ev) ~ x", D, { id: "id" }))).toThrow("survfitCoxph: strata, clusters and counting-process data are not supported");
  });

  it("the rule (probe 3): repeated events among the rows used make it robust; robust: true clusters by id", () => {
    // 1. ids shared, at most one event per id: model-based; robust: true by id (R's cluster(id)); without id by row
    const C1 = { ...C, ev: [1, 0, 0, 1, 0, 1, 1, 0], id: [1, 1, 2, 2, 3, 3, 4, 4] };
    const f1 = coxph("Surv(time, ev) ~ x", C1, { id: "id" });
    close(v11(f1.var), 1.37192981461077);
    expect(f1.naiveVar).toBeUndefined();
    close(v11(coxph("Surv(time, ev) ~ x", C1, { id: "id", robust: true }).var), 0.827376659517364);
    close(v11(coxph(C1.time, C1.ev, C1.x.map((v) => [v]), { id: C1.id, robust: true }).var), 0.827376659517364);
    close(v11(coxph("Surv(time, ev) ~ x", C1, { robust: true }).var), 1.13739062739547);
    // 4. id 1's second event row dropped (a missing x): one event left, model-based (R: 1.38980446411068, n 7)
    const C4 = { ...D, x: D.x.map((v, i) => (i === 1 ? NaN : v)) };
    const f4 = coxph("Surv(time, ev) ~ x", C4, { id: "id" });
    close(v11(f4.var), 1.38980446411068);
    expect(f4.naiveVar).toBeUndefined();
    expect(f4.n).toBe(7);
    // 5. counting process, an event row of id 1 dropped: model-based (R: 0.0860730202908954, n 10, n.id 8)
    const A5 = { ...B, x: B.x.map((v, i) => (i === 0 ? NaN : v)) };
    const f5 = coxph("Surv(start, stop, ev) ~ x", A5, { id: "id" });
    close(v11(f5.var), 0.0860730202908954);
    expect([f5.n, f5.nId, f5.naiveVar]).toEqual([10, 8, undefined]);
  });
});
