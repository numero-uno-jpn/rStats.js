// 1.45.1: the event codings of Surv() (0/1, 1/2, logical) in the array forms, and the four silent faults of the audit
// (briefs/levels/audit.md). The R values are from experiments/levels/03-functions.txt and 04-more.txt (R 4.6.2,
// survival, survivalROC, survRM2, BradleyTerry2 in the oracle image).
import { describe, expect, it } from "vitest";
import {
  clogit, coxph, rmst2, setWarningHandler, survdiff, survfit, survfitCoxph, survivalROC, survreg, survSplit,
} from "../src/index.js";
import { btm } from "../src/models/bradleyterry.js";
import { trimWeights } from "../src/entries/causal.js";

function withWarningHandler<T>(handler: (message: string) => void, f: () => T): T {
  const previous = setWarningHandler(handler);
  try {
    return f();
  } finally {
    setWarningHandler(previous);
  }
}

function close(actual: readonly number[], expected: readonly number[], tolerance = 1e-12): void {
  expect(actual.length).toBe(expected.length);
  actual.forEach((a, i) => expect(Math.abs(a - expected[i]!) / Math.max(Math.abs(expected[i]!), 1), `element ${i}`).toBeLessThanOrEqual(tolerance));
}

const time = [5, 8, 12, 12, 15, 20, 22, 25, 30, 31, 35, 40, 42, 45, 50, 60];
const s01 = [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 0];
const x = [0.5, 1.2, -0.3, 0.8, 1.5, -1, 0.2, 0.9, -0.5, 1.1, 0.3, -0.8, 1.4, 0, -0.2, 0.6];
const X = x.map((v) => [v]);
const g = time.map((_, i) => (i % 2 === 0 ? "a" : "b"));
const arm = time.map((_, i) => i % 2);
const start = time.map((t) => Math.floor(t / 3));
const st = time.map((_, i) => Math.floor(i / 4) + 1);
const case01 = [1, 0, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 0];
const codings: [string, (number | boolean)[]][] = [
  ["0/1", s01],
  ["1/2", s01.map((v) => v + 1)],
  ["logical", s01.map((v) => v === 1)],
];

// R: the same results with the three codings (03-functions.txt)
const R = {
  survfit: [0.875, 0.75, 0.75, 0.6, 0.45, 0.3, 0.3, 0.3, 1, 0.857142857142857, 0.714285714285714, 0.714285714285714, 0.714285714285714, 0.476190476190476, 0.238095238095238, 0.238095238095238],
  survdiff: 0.303698721209653,
  coxph: [-0.72580010550285, -19.2563269871191, -18.2003250570521],
  coxphCounting: [-0.826208694056395, -16.8473818781341, -15.5473309201203],
  survfitCounting: [0.75, 0.75, 0.583333333333333, 0.583333333333333, 0.525, 0.4725, 0.4725, 0.4134375, 0.4134375, 0.34453125, 0.275625, 0.275625, 0.18375, 0.18375, 0.18375],
  survreg: [3.74109069376083, 0.481105702184474, 0.610823867225564, -43.0331394110802, -41.777496388754],
  survregLeft: [3.17597993051286, -0.702891213066729, 0.550786048539784, -39.4186018637393, -36.5125606383964],
  rocKM: 0.207309962243692,
  rocNNE: 0.266180555507945,
  rmst2Default: [50, 30.175, 36.7142857142857],
  rmst2Tau40: [40, 27.175, 33.1428571428571],
  clogit: [-0.692344998213776, -5.95064255258773, -5.42344251381834],
  clogitApprox: [-0.614459832543145, -6.93147180559945, -6.46706223621832],
};

describe("1.45.1: Surv()'s codings in the array forms, as R", () => {
  for (const [name, s] of codings) {
    it(`survfit, survdiff, coxph, survreg with ${name}`, () => {
      close(survfit(time, s, { group: g }).surv, R.survfit, 1e-14);
      close([survdiff(time, s, g).chisq], [R.survdiff]);
      const f = coxph(time, s, X);
      close([f.coefficients[0]!, ...f.loglik], R.coxph);
      const c = coxph(time, s, X, { start });
      close([c.coefficients[0]!, ...c.loglik], R.coxphCounting);
      close(survfit(time, s, { start }).surv, R.survfitCounting, 1e-14);
      const r = survreg(time, s, X);
      close([...r.coefficients, r.scale[0]!, ...r.loglik], R.survreg, 1e-9);
      const l = survreg(time, s, X, { type: "left" });
      close([...l.coefficients, l.scale[0]!, ...l.loglik], R.survregLeft, 1e-9);
    });

    it(`survfitCoxph, survivalROC and rmst2 with ${name}`, () => {
      expect(survfitCoxph(time, s, X, { newdata: [[0]] }).surv).toEqual(survfitCoxph(time, s01, X, { newdata: [[0]] }).surv);
      // R's survivalROC reads a 1 as the event whatever the coding: its 1/2 results are those of the flipped status
      // (0.878685999404856 and 0.896712565414345, 04-more.txt), a deliberate difference; rStats.js reads Surv()'s coding
      close([survivalROC(time, s, x, { predictTime: 30, method: "KM" }).auc], [R.rocKM]);
      close([survivalROC(time, s, x, { predictTime: 30, span: 0.25 }).auc], [R.rocNNE]);
      // survRM2's default tau counts a raw 1 as an event, so with the 1/2 coding it is 60 (03-functions.txt): a
      // deliberate difference; rStats.js reads the coding there too (tau 50, as the 0/1 and logical data)
      const d = rmst2(time, s, arm);
      close([d.tau, d.arm0!.rmst.estimate, d.arm1!.rmst.estimate], R.rmst2Default);
      const t = rmst2(time, s, arm, { tau: 40 });
      close([t.tau, t.arm0!.rmst.estimate, t.arm1!.rmst.estimate], R.rmst2Tau40);
    });
  }

  for (const [name, y] of [["0/1", case01], ["1/2", case01.map((v) => v + 1)], ["logical", case01.map((v) => v === 1)]] as const) {
    it(`clogit with ${name}`, () => {
      const e = clogit(y, X, st);
      close([e.coefficients[0]!, ...e.loglik], R.clogit, 1e-10);
      const a = clogit(y, X, st, { method: "approximate" });
      close([a.coefficients[0]!, ...a.loglik], R.clogitApprox, 1e-10);
    });
  }

  it("rmst2 with one arm 0/1-coded and the other 1/2-coded (R: per arm)", () => {
    const mixed = s01.map((v, i) => (arm[i] === 1 ? v + 1 : v));
    const d = rmst2(time, mixed, arm);
    close([d.tau, d.arm0!.rmst.estimate, d.arm1!.rmst.estimate], R.rmst2Default);
  });

  it("values no coding defines are an error naming them (R: NA with a warning)", () => {
    expect(() => survfit(time, s01.map((v, i) => (i === 3 ? 2 : v)))).toThrow(/'status' must be coded 0\/1 \(1 = event\), 1\/2 \(2 = event\) or true\/false \(true = event\); found 0, 1, 2/);
    expect(() => survdiff(time, s01.map((v, i) => (i === 3 ? 3 : v)), g)).toThrow(/found 0, 1, 3/);
    expect(() => coxph(time, s01.map((v, i) => (i === 3 ? 3 : v)), X, { start })).toThrow(RangeError);
    expect(() => survreg(time, s01.map((v, i) => (i === 3 ? 0.5 : v)), X)).toThrow(/'event' must be coded .*found 0, 0.5, 1/);
    expect(() => survivalROC(time, s01.map((v, i) => (i === 3 ? -1 : v)), x, { predictTime: 30, method: "KM" })).toThrow(/found -1, 0, 1/);
    expect(() => clogit(case01.map((v, i) => (i === 3 ? 3 : v)), X, st)).toThrow(/'y' must be coded 0\/1 \(1 = case\).*found 0, 1, 3/);
    expect(() => survfit(time, s01.map((v) => (v ? "dead" : "alive")) as never)).toThrow(TypeError);
    expect(() => survfit(time, s01.map((v) => (v ? "dead" : "alive")) as never)).toThrow(/found "alive", "dead"/);
    expect(() => coxph(time, s01.map((v, i) => (i === 0 ? true : v)), X)).toThrow(TypeError);
    // the reading is of the whole vector, as R's Surv() before the rows are dropped: a 2 beside a missing time still
    // makes the coding 1/2
    const t2 = [NaN, ...time.slice(1)];
    const s2 = [2, ...s01.slice(1).map((v) => v + 1)];
    expect(survfit(t2, s2).surv).toEqual(survfit(t2, [NaN, ...s01.slice(1)]).surv);
  });

  it("a formula with 0/1/2 reads the 1/2 coding (the largest value is 2) and makes the 0s missing, as R", () => {
    // 04-more.txt (before 1.45.1 the 2s were the missing ones: every value had to be 1 or 2)
    const s012 = [1, 0, 2, 2, 0, 1, 2, 1, 2, 0, 1, 2, 1, 2, 0, 1];
    const f = survfit("Surv(time, s) ~ 1", { time, s: s012 });
    expect(f.n).toEqual([12]);
    close(f.surv, [1, 0.818181818181818, 0.818181818181818, 0.715909090909091, 0.715909090909091, 0.596590909090909, 0.596590909090909, 0.447443181818182, 0.447443181818182, 0.223721590909091, 0.223721590909091], 1e-14);
    expect(f.warnings).toEqual(["Invalid status value, converted to NA"]);
    close(coxph("Surv(time, s) ~ x", { time, s: s012, x }).coefficients, [-0.741940642170135], 1e-10);
    // survreg's fixture case 93 (test/fixtures/survreg.json, R 4.6.2): the event 2, 0, 1, 1, 0, 1, 1, 0 (the array form
    // stops on it since 1.45.1; the formula drops the 0s with R's warning)
    const d = { time: [5, 8, 3, 9, 12, 4, 7, 6], event: [2, 0, 1, 1, 0, 1, 1, 0], x: [1, 0, 1, 0, 1, 0, 1, 1] };
    const r = survreg("Surv(time, event) ~ x", d);
    close([...r.coefficients, r.scale[0]!, ...r.loglik], [7.5332182385793427, -5.524186124515893, 0.24785030226625487, -3.831904772177273, -2.8267477002003867], 1e-6);
    expect(r.warnings).toContain("Invalid status value, converted to NA");
  });
});

describe("1.45.1: the silent faults of the audit", () => {
  it("EV1: coxph's counting process with 1/2 data counted the censorings (1) as events", () => {
    const c = coxph(time, s01.map((v) => v + 1), X, { start });
    close([c.coefficients[0]!, ...c.loglik], R.coxphCounting);
    expect(c.nevent).toBe(9);
  });

  it("EV2: survSplit reads the status as Surv(), strings a TypeError (they were silently missing)", () => {
    const d0 = { time: time.slice(0, 6), x: x.slice(0, 6) };
    const split = (status: unknown[]) => survSplit("Surv(time, status) ~ .", { ...d0, status } as never, { cut: [10, 15] }).status;
    expect(split(s01.slice(0, 6))).toEqual([1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1]);
    expect(split(s01.slice(0, 6).map((v) => v + 1))).toEqual([1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1]);
    expect(split(s01.slice(0, 6).map((v) => v === 1))).toEqual([1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1]);
    expect(() => split(["1", "0", "1", "1", "0", "1"])).toThrow(new TypeError("Surv(): the event must be numeric or logical"));
    // R: a value no coding defines is NA with a warning (before: copied)
    const warned: string[] = [];
    const c012 = withWarningHandler((m) => warned.push(m), () => split([0, 1, 2, 1, 2, 0]));
    expect(c012).toEqual([NaN, 0, 0, 1, 0, 0, 0, 1, 0, 0, NaN]);
    expect(warned).toEqual(["Invalid status value, converted to NA"]);
    expect(split([0, 1, 3, 1, 0, 1])).toEqual([0, 1, 0, NaN, 0, 1, 0, 0, 0, 0, 1]);
  });

  it("EV3: btm's outcome of strings is a TypeError (it was silently missing)", () => {
    const d = { p1: ["a", "b", "c", "a", "b", "c"], p2: ["b", "c", "a", "c", "a", "b"], won: ["1", "0", "1", "1", "0", "0"] };
    expect(() => btm(d, { outcome: "won", player1: "p1", player2: "p2" })).toThrow(/btm: the outcome 'won' must be numeric or logical; found "0", "1"/);
    // R: coef -1.51261522523131 -0.756307612615656 (04-more.txt)
    close(btm({ ...d, won: [1, 0, 1, 1, 0, 0] }, { outcome: "won", player1: "p1", player2: "p2" }).coefficients, [-1.51261522523131, -0.756307612615656], 1e-8);
  });

  it("EV4: trimWeights' treat is 0/1 or booleans (any other value was silently a control)", () => {
    const w = [1, 1, 1, 2, 2, 2];
    expect(() => trimWeights(w, { at: 0.9, treat: [1, 1, 1, 2, 2, 2] })).toThrow(new RangeError("'treat' must be 0 or 1 (element 4)"));
    expect(() => trimWeights(w, { at: 0.9, treat: [1, 1, 1, NaN, 0, 0] })).toThrow(RangeError);
    // 0/1 and booleans as before: equal weights within each group, R's warning and the weights as they are
    const warned: string[] = [];
    expect(withWarningHandler((m) => warned.push(m), () => trimWeights(w, { at: 0.9, treat: [true, true, true, false, false, false] }))).toEqual(w);
    expect(warned.length).toBe(1);
  });

  it("EV5: rmst2's default tau read a raw 1 as an event also in a 1/2-coded arm", () => {
    // arm 0's largest time (50) and arm 1's (60) are censorings: tau is the smaller, 50; survRM2 and rStats.js before
    // 1.45.1 gave 60 with the 1/2 coding
    const d = rmst2(time, s01.map((v) => v + 1), arm);
    expect(d.tau).toBe(50);
  });
});
