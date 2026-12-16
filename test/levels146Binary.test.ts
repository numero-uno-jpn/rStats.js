// 1.46.0 (a): the `levels` option of the binary inputs (briefs/levels/design-a-levels.ja.md section 3, "2 値"): each
// function with its event / case / treatment given by labels against R with the same coding (the "照合する R"). The R
// values are from experiments/levels146/*.txt (R 4.6.2 in the oracle image).
import { describe, expect, it } from "vitest";
import { coxph, survdiff, survfit, survfitCoxph, survreg, survSplit } from "../src/index.js";
import { coxme } from "../src/entries/mixed.js";
import { LevelsError } from "../src/internal/levels.js";

function close(actual: ArrayLike<number>, expected: readonly number[], tolerance = 1e-12): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++) {
    const e = expected[i]!;
    expect(Math.abs(actual[i]! - e), `[${i}] ${actual[i]} vs ${e}`).toBeLessThanOrEqual(tolerance * Math.max(1, Math.abs(e)));
  }
}

function levelsError(f: () => unknown, id: string): LevelsError {
  try {
    f();
  } catch (e) {
    expect(e).toBeInstanceOf(LevelsError);
    expect((e as LevelsError).messageId).toBe(id);
    return e as LevelsError;
  }
  throw new Error("no error");
}

// experiments/levels146/01-survival.R
const time = [5, 8, 12, 12, 15, 20, 22, 25, 30, 31, 35, 40, 42, 45, 50, 60, 7, 18, 27, 33];
const st = ["dead", "alive", "dead", "dead", "alive", "dead", "dead", "alive", "dead", "alive",
  "dead", "dead", "alive", "dead", "alive", "alive", "dead", "alive", "dead", "dead"];
const x = [0.5, 1.2, -0.3, 0.8, 1.5, -1, 0.2, 0.9, -0.5, 1.1, 0.3, -0.8, 1.4, 0, -0.2, 0.6, 0.7, -0.4, 1, 0.1];
const g = Array.from({ length: 20 }, (_, i) => ["b", "a", "c", "a", "b"][i % 5]!);
const id = Array.from({ length: 20 }, (_, i) => ["p", "q", "r", "s", "t"][Math.floor(i / 4)]!);
const xm = x.map((v) => [v]);
const s01 = st.map((s) => (s === "dead" ? 1 : 0));
const L = { status: ["alive", "dead"], group: ["c", "a", "b"] };
const R_SURV = [0.75, 0.75, 0.75, 0.75, 0.875, 0.875, 0.729166666666667, 0.583333333333333, 0.4375, 0.291666666666667,
  0.145833333333333, 0, 0.875, 0.875, 0.729166666666667, 0.729166666666667, 0.546875, 0.364583333333333, 0.364583333333333,
  0.364583333333333];

describe("survival arrays: status [censored, event] and the order of the groups", () => {
  it("survfit and survdiff as R's Surv(time, status == \"dead\") ~ factor(g, levels = c(\"c\", \"a\", \"b\"))", () => {
    const f = survfit(time, st, { group: g, levels: L });
    close(f.surv, R_SURV, 1e-14);
    expect(f.table.rowNames).toEqual(["group=c", "group=a", "group=b"]);
    const d = survdiff(time, st, g, { levels: L });
    close([d.chisq], [2.48681981857479]);
    close(d.obs, [1, 7, 4]);
    close(d.exp, [1.92226229223133, 4.41393132151646, 5.66380638625221]);
    expect(d.groups).toEqual(["group=c", "group=a", "group=b"]);
  });
  it("coxph, survfitCoxph and survreg (the event column of strings), the reversed coding too", () => {
    const c = coxph(time, st, xm, { levels: { status: ["alive", "dead"] } });
    close(c.coefficients, [-0.388715895810342]);
    close(c.loglik, [-27.5413588159818, -27.1352861415151]);
    close(coxph(time, st, xm, { levels: { status: ["dead", "alive"] } }).coefficients, [1.21723608599267], 1e-10);
    expect(survfitCoxph(time, st, xm, { levels: { status: ["alive", "dead"] } }).surv).toEqual(survfitCoxph(time, s01, xm).surv);
    const r = survreg(time, st, xm, { levels: { event: ["alive", "dead"] } });
    close([...r.coefficients, r.scale[0]!, ...r.loglik], [3.64371063641452, 0.26716854045092, 0.603315639288628, -55.8025568510608, -55.2769556223951], 1e-9);
  });
  it("numbers and booleans as the labels: the same as the 0/1 coding", () => {
    const num = st.map((s) => (s === "dead" ? 7 : 3));
    expect(survfit(time, num, { group: g, levels: { status: [3, 7], group: ["c", "a", "b"] } }).surv).toEqual(survfit(time, st, { group: g, levels: L }).surv);
    const lgl = st.map((s) => s === "alive");
    expect(coxph(time, lgl, xm, { levels: { status: [true, false] } }).coefficients).toEqual(coxph(time, s01, xm).coefficients);
    // "TRUE" and true are one value
    expect(coxph(time, lgl, xm, { levels: { status: ["TRUE", "FALSE"] } }).coefficients).toEqual(coxph(time, s01, xm).coefficients);
  });
  it("errors: a value not listed, a list not of two, an unknown key, mixed kinds", () => {
    const st2 = st.slice();
    st2[2] = "lost";
    st2[8] = "lost";
    const e = levelsError(() => survfit(time, st2, { group: g, levels: L }), "levels.unlisted");
    expect(e.message).toContain("\"lost\" (2 rows)");
    expect(e.message).toContain("see cuminc or crr");
    levelsError(() => survdiff(time, st, g, { levels: { status: ["alive", "dead", "lost"] } }), "levels.binaryCount");
    levelsError(() => coxph(time, st, xm, { levels: { stauts: ["alive", "dead"] } }), "levels.unknownKey");
    levelsError(() => survreg(time, [...st.slice(0, 19), 1], xm, { levels: { event: ["alive", "dead"] } }), "levels.mixedTypes");
    levelsError(() => survfit(time, st, { group: g, levels: { status: ["alive", "dead"], group: ["c", "a"] } }), "levels.unlisted");
    // the empty string is missing: its row is dropped as a null
    const st3 = st.slice();
    st3[0] = "";
    const st4 = st.slice() as (string | null)[];
    st4[0] = null;
    expect(survfit(time, st3, { levels: L }).surv).toEqual(survfit(time, st4, { levels: L }).surv);
    // without levels, strings are an error as before (Surv()'s codings)
    expect(() => survfit(time, st)).toThrow(TypeError);
  });
});

describe("survival formulas: the event column of Surv() and factors in the given order", () => {
  const data = { time, st, x, g, id };
  const lv = { st: ["alive", "dead"], g: ["c", "a", "b"] };
  it("coxph, survreg and survfit as R's Surv(time, st == \"dead\") ~ x + factor(g, levels = lv)", () => {
    const c = coxph("Surv(time, st) ~ x + g", data, { levels: lv });
    close(c.coefficients, [-0.146024879288325, 0.971625421829956, 0.203808192081434], 1e-9);
    close(c.loglik, [-27.5413588159818, -26.3017033880018], 1e-12);
    expect(c.coefNames).toEqual(["x", "ga", "gb"]);
    const r = survreg("Surv(time, st) ~ x + g", data, { levels: lv });
    close([...r.coefficients, r.scale[0]!, ...r.loglik],
      [3.9908360964755, 0.086712726113698, -0.627553055250806, -0.0761025705601689, 0.583795404085609, -55.8025568510608, -54.1131475413249], 1e-8);
    const f = survfit("Surv(time, st) ~ g", data, { levels: lv });
    close(f.surv, R_SURV, 1e-14);
    expect(f.table.rowNames).toEqual(["g=c", "g=a", "g=b"]);
    const s = coxph("Surv(time, st) ~ x + strata(g)", data, { levels: lv });
    close(s.coefficients, [0.0377441930933207], 1e-9);
    expect(s.strataNames).toEqual(["g=c", "g=a", "g=b"]);
  });
  it("a value not listed is missing (its row dropped) as R's factor(st, levels = ...): n 18", () => {
    const st2 = st.slice();
    st2[2] = "lost";
    st2[8] = "lost";
    const c = coxph("Surv(time, st) ~ x", { time, st: st2, x }, { levels: { st: ["alive", "dead"] } });
    close(c.coefficients, [-0.291503834134444], 1e-9);
    close(c.loglik, [-21.9573816223628, -21.7682550972297], 1e-12);
    expect(c.n).toBe(18);
    expect(() => coxph("Surv(time, st) ~ x", data, { levels: { st: ["alive", "dead", "lost"] } })).toThrow(/exactly two/);
  });
  it("coxme and survSplit: the same as the 0/1 coding", () => {
    const a = coxme("Surv(time, st) ~ x + (1 | id)", data, { levels: { st: ["alive", "dead"] } });
    const b = coxme("Surv(time, s) ~ x + (1 | id)", { ...data, s: s01 });
    expect(a.coefficients).toEqual(b.coefficients);
    expect(a.loglik).toEqual(b.loglik);
    const sp = survSplit("Surv(time, st) ~ .", { time, st, x }, { cut: [10, 30], levels: { st: ["alive", "dead"] } });
    expect(sp.st).toEqual([1, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1]);
  });
});
