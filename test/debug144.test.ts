// The bugs found in the debugging stage after 1.44.0 (experiments/debug144-log.md), each with the input that showed it.
import { describe, expect, it } from "vitest";
import { coxme } from "../src/entries/mixed.js";
import { anova, glm, glmPredict, lm, predict, regtest } from "../src/entries/tests.js";

describe("F3: coxme checks the lengths of the variables it uses (the contract audit)", () => {
  const time = [5, 8, 3, 9, 12, 4, 7, 10, 6, 11, 2, 13];
  const status = [1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0];
  const x = [0.5, 1.2, -0.3, 0.8, 1.9, -1, 0.2, 1.1, 0.4, 1.5, -0.8, 2];
  const g = ["a", "a", "a", "b", "b", "b", "c", "c", "c", "d", "d", "d"];
  const f = "Surv(time, status) ~ x + (1 | g)";
  it("a time, status, covariate or group one short is an error, as coxph's (it was fitted on 11 rows)", () => {
    expect(() => coxme(f, { time: time.slice(0, 11), status, x, g })).toThrow(/variable lengths differ \(found for 'status'\)/);
    expect(() => coxme(f, { time, status: status.slice(0, 11), x, g })).toThrow(/variable lengths differ \(found for 'status'\)/);
    expect(() => coxme(f, { time, status, x: x.slice(0, 11), g })).toThrow(/variable lengths differ \(found for 'x'\)/);
    expect(() => coxme(f, { time, status, x, g: g.slice(0, 11) })).toThrow(/variable lengths differ \(found for 'g'\)/);
    expect(() => coxme(f, { time, status, x, g }, { weights: time.slice(0, 11).map(() => 1) })).toThrow(/found for '\(weights\)'/);
  });
  it("a column the formula does not use may have another length (as lm's), and the fit is unchanged", () => {
    const a = coxme(f, { time, status, x, g });
    const b = coxme(f, { other: [1, 2], time, status, x, g });
    expect(b.coefficients).toEqual(a.coefficients);
  });
});

describe("F2: regtest's lm model with a missing study is an error, as rma's (D1335)", () => {
  const yi = [-1634, 557, 320.5, 227.9, 12, -40, 300, 150, -80, 60];
  const vi = [527500, 31890, 526.9, 32080, 4000, 9000, 25000, 700, 15000, 3000];
  it("NaN in yi or vi (it counted the study: dfs 9 and zval NaN)", () => {
    expect(regtest(yi, vi, { model: "lm" }).dfs).toBe(8);
    expect(() => regtest([...yi, NaN], [...vi, 100], { model: "lm" })).toThrow(/NA\/NaN\/Inf/);
    expect(() => regtest([...yi, 1], [...vi, NaN], { model: "lm" })).toThrow(/NA\/NaN\/Inf/);
    expect(() => regtest([...yi, NaN], [...vi, NaN])).toThrow(/NA\/NaN\/Inf/);
  });
});

/** The values compared to `want` to 1e-10 relative (glm's iterations and lm's QR need not agree to the last bit) */
const near = (got: readonly number[], want: readonly number[]): void => {
  expect(got.length).toBe(want.length);
  got.forEach((g, i) => expect(Math.abs(g - want[i]!)).toBeLessThanOrEqual(1e-10 * Math.max(1, Math.abs(want[i]!))));
};

describe("M1: glm evaluates the formula's calls on all rows, then drops those with a NaN weight or offset (as lm)", () => {
  const x = [1, 2, 3, 4, 5, 6, 10];
  const y = [2.1, 3.9, 6.2, 7.8, 10.1, 12.2, 19];
  const w = [1, 2, 1, 2, 1, 1, NaN];
  it("a NaN weight: scale(x) and poly(x, 2) learn from all 7 rows (it gave 7.0025, 3.7793 for scale)", () => {
    near(glm("y ~ scale(x)", { x, y, w }, { weights: "w" }).coefficients, lm("y ~ scale(x)", { x, y, w }, { weights: "w" }).coefficients);
    near(glm("y ~ poly(x, 2)", { x, y, w }, { weights: "w" }).coefficients, lm("y ~ poly(x, 2)", { x, y, w }, { weights: "w" }).coefficients);
    const c = glm("y ~ scale(x)", { x, y, w }, { weights: "w" }).coefficients;
    expect(c[0]).toBeCloseTo(8.8783, 4);
    expect(c[1]).toBeCloseTo(6.0443, 4);
  });
  it("a NaN offset argument: as the same offset in the formula (it gave 7.05, 3.7791)", () => {
    const o = [0, 0, 0, 0, 0, 0, NaN];
    const want = lm("y ~ scale(x) + offset(o)", { x, y, o }).coefficients;
    near(glm("y ~ scale(x)", { x, y, o }, { offset: "o" }).coefficients, want);
    near(glm("y ~ scale(x)", { x, y }, { offset: o }).coefficients, want);
    const g = glm("y ~ scale(x)", { x, y, o }, { offset: "o", naAction: "exclude" });
    expect(g.naAction).toEqual(lm("y ~ scale(x) + offset(o)", { x, y, o }, { naAction: "exclude" }).naAction);
  });
});

describe("M2: predict with a data frame takes the number of rows from the model's variables", () => {
  const d = { x: [1, 2, 3, 4, 5], y: [2.1, 3.9, 6.2, 7.8, 10.1] };
  it("an unrelated first column, longer or shorter (it gave 8 values with NaN, or NaN for the valid rows)", () => {
    const fit = lm("y ~ x", d);
    near(predict(fit, { id: [1, 2, 3, 4, 5, 6, 7, 8], x: [1, 2] }).fit, [2.04, 4.03]);
    near(predict(fit, { id: [1], x: [1, 2, 3] }).fit, [2.04, 4.03, 6.02]);
    near(glmPredict(glm("y ~ x", d), { newdata: { id: [1, 2, 3, 4, 5, 6], x: [1, 2] } }).fit, [2.04, 4.03]);
  });
  it("variables of the model of different lengths are an error, as in the fit", () => {
    const fit = lm("y ~ x + z", { ...d, z: [1, 0, 2, 1, 3] });
    expect(() => predict(fit, { x: [1, 2], z: [1, 2, 3] })).toThrow(/variable lengths differ \(found for 'z'\)/);
  });
});

describe("M3: predict with a matrix newdata for a formula fit with an offset() term is an error", () => {
  const f5 = lm("y ~ x + offset(o)", { x: [1, 2, 3, 4, 5], y: [3, 5, 7, 9, 12], o: [1, 1, 1, 1, 1] });
  it("(it dropped the offset: 12.8 instead of 13.8)", () => {
    near(predict(f5, { x: [6], o: [1] }).fit, [13.8]);
    expect(() => predict(f5, [6])).toThrow(/newdata must be a data frame for a fit with an offset term/);
    // a fit without offset() keeps the matrix form
    near(predict(lm("y ~ x", { x: [1, 2, 3, 4, 5], y: [3, 5, 7, 9, 12] }), [6]).fit, [13.8]);
  });
});

describe("M4: predict labels the values of a factor as the model frame does", () => {
  it("Infinity and 0.1 + 0.2 are levels of the fit (they were rejected as new levels)", () => {
    const fi = lm("y ~ g", { g: [1, Infinity, 1, Infinity], y: [1, 2, 1.5, 2.5] }, { levels: { g: ["1", "Inf"] } });
    near(predict(fi, { g: [Infinity, 1] }).fit, [2.25, 1.25]);
    const fz = lm("y ~ g", { g: [0.1, 0.1 + 0.2, 0.1, 0.1 + 0.2], y: [1, 2, 1.5, 2.5] }, { levels: { g: ["0.1", "0.3"] } });
    near(predict(fz, { g: [0.1 + 0.2, 0.1] }).fit, [2.25, 1.25]);
  });
  it("1 against the level \"1.0\" is a new level (it gave NaN with no error)", () => {
    const f7 = lm("y ~ g", { g: ["1.0", "2.0", "1.0", "2.0"], y: [1, 2, 1.5, 2.5] });
    expect(() => predict(f7, { g: [1, 2] })).toThrow(/factor g has new level 1$/);
    near(predict(f7, { g: ["1.0", "2.0"] }).fit, [1.25, 2.25]);
  });
});

describe("M5: glm with a formula applies intercept: false, as lm with a formula", () => {
  const d = { x: [1, 2, 3, 4, 5], y: [2.1, 3.9, 6.2, 7.8, 10.1] };
  it("(it was ignored: 0.05, 1.99)", () => {
    const g = glm("y ~ x", d, { intercept: false } as never);
    expect(g.coefNames).toEqual(["x"]);
    near(g.coefficients, lm("y ~ x", d, { intercept: false } as never).coefficients);
    expect(lm("y ~ x", d, { intercept: false } as never).coefficients[0]).toBeCloseTo(2.0036, 4);
  });
});

describe("M6: factor(g) sorts string levels by code point, as a plain string column", () => {
  const d = { g: ["\uFF21", "\u{1F600}", "\uFF21", "\u{1F600}"], y: [1, 2, 1.5, 2.5] };
  it("U+FF21 before U+1F600 in both (factor(g) had U+1F600 first)", () => {
    const plain = lm("y ~ g", d);
    const fac = lm("y ~ factor(g)", d);
    expect(plain.coefNames).toEqual(["(Intercept)", "g\u{1F600}"]);
    expect(fac.coefNames).toEqual(["(Intercept)", "factor(g)\u{1F600}"]);
    expect(fac.coefficients).toEqual(plain.coefficients);
  });
});

describe("M7: the calls of a formula take the number of rows from the model's variables", () => {
  const x = [1, 2, 3, 4, 5];
  const y = [1, 2, 3, 4, 6];
  it("an unrelated first column of another length (it gave \"found for 'log(x)'\")", () => {
    expect(lm("y ~ log(x)", { id: [1, 2], x, y }).coefficients).toEqual(lm("y ~ log(x)", { x, y }).coefficients);
  });
  it("a used column of another length names the variable", () => {
    expect(() => lm("y ~ log(x)", { x: x.slice(0, 4), y })).toThrow(/variable lengths differ \(found for 'log\(x\)'\)/);
  });
});

describe("M8: undefined in the weights is a missing value, as in a column of the data", () => {
  const x = [1, 2, 3, 4, 5];
  const y = [1, 2, 3, 4, 6];
  const wu = [1, 1, undefined, 1, 1] as unknown as number[];
  it("(it threw \"the weights must be numeric\")", () => {
    const want = lm("y ~ x", { x, y }, { weights: [1, 1, NaN, 1, 1] });
    const got = lm("y ~ x", { x, y }, { weights: wu });
    expect(got.coefficients).toEqual(want.coefficients);
    expect(got.rows).toEqual([0, 1, 3, 4]);
    expect(glm("y ~ x", { x, y }, { weights: wu }).coefficients).toEqual(glm("y ~ x", { x, y }, { weights: [1, 1, NaN, 1, 1] }).coefficients);
  });
});

describe("M9: glm with a NaN offset and a key of the data whose value is undefined", () => {
  const x = [1, 2, 3, 4, 5, 6, 7];
  const y = [2.1, 4, 6.2, 7.8, 10.1, 12.2, 13.9];
  const o = [0, 0, NaN, 0, 0, 0, 0];
  it("the key is ignored (it threw a TypeError reading 'length')", () => {
    const data = { x, y, w: undefined, o } as unknown as Record<string, number[]>;
    const got = glm("y ~ x", data, { offset: "o", naAction: "exclude" });
    expect(got.coefficients).toEqual(glm("y ~ x", { x, y, o }, { offset: "o", naAction: "exclude" }).coefficients);
  });
});

describe("M2 (offset column): glmPredict reads the fit's offset column from newdata with one value per row", () => {
  it("a short offset column is an error (its missing values were taken as 0)", () => {
    const d = { y: [2, 3, 6, 7, 8, 9, 10, 12], x: [1, 2, 3, 4, 5, 6, 7, 8], o: [0.1, 0.2, 0.1, 0.3, 0.2, 0.1, 0.2, 0.3] };
    const fit = glm("y ~ x", d, { family: "poisson", offset: "o" });
    expect(glmPredict(fit, { newdata: { x: [1, 2, 3], o: [0.1, 0.2, 0.3] } }).fit).toHaveLength(3);
    expect(() => glmPredict(fit, { newdata: { x: [1, 2, 3], o: [0.1, 0.2] } })).toThrow(/found for '\(offset\)'/);
  });
});

describe("F1: anova keeps residuals that are data, not rounding (NIST SmLs07)", () => {
  it("sums of squares 1.68 and 1.80 for data near 1e12 that differ in the first decimal (they were 0 and F NaN)", () => {
    const g: string[] = [];
    const y: number[] = [];
    const within = [0.4, 0.3, 0.5, 0.2, 0.6, 0.4, 0.3, 0.5, 0.2, 0.6, 0.4, 0.3, 0.5, 0.2, 0.6, 0.4, 0.3, 0.5, 0.2, 0.6, 0.4];
    for (let k = 0; k < 9; k++) for (const w of within) {
      g.push(String(k + 1));
      y.push(1e12 + (k % 2 === 0 ? w : w + 0.1));
    }
    const t = anova(lm("y ~ g", { g, y })).table;
    expect(t[0]![1]! > 0 && t[1]![1]! > 0).toBe(true);
    expect(Number.isFinite(t[0]![3]!)).toBe(true);
    // the same data moved to 0 (exact for these doubles' differences to 1e12 within 2^-13) give the same table to 3 digits
    const t0 = anova(lm("y ~ g", { g, y: y.map((v) => v - 1e12) })).table;
    expect(Math.abs(t[0]![3]! / t0[0]![3]! - 1)).toBeLessThan(1e-3);
  });
});
