// 1.46.0 (a): the functions that had `levels` before take numbers and booleans as well as strings, with the same
// meaning (briefs/levels/design-a-levels.ja.md section 3, the last paragraph): the levels are matched by their text as
// R's as.character writes them, so [10, 1, 5] is ["10", "1", "5"] and [true, false] is ["TRUE", "FALSE"].
import { describe, expect, it } from "vitest";
import { glm, jonckheereTest, lm, modelMatrix, xtabs, multiclassRoc } from "../src/index.js";
import { multinom, polr, clm, loglm } from "../src/entries/regression.js";
import { glmer, clmm } from "../src/entries/mixed.js";
import { lda } from "../src/entries/multivariate.js";
import { balTab } from "../src/entries/causal.js";
import { btm } from "../src/models/bradleyterry.js";

const n = 24;
const dose = Array.from({ length: n }, (_, i) => [1, 5, 10][i % 3]!);
const flag = Array.from({ length: n }, (_, i) => i % 4 < 2);
const x = Array.from({ length: n }, (_, i) => Math.sin(i * 1.7) * 2 + i / 6);
const y = x.map((v, i) => v + (dose[i]! === 10 ? 1 : 0) + (flag[i]! ? 0.5 : 0) + Math.cos(i * 3.1));
const yb = y.map((v, i) => (v + Math.sin(i * 7) > 2 ? 1 : 0));
const ord = y.map((v) => (v < 1 ? "low" : v < 3 ? "mid" : "high"));
const id = Array.from({ length: n }, (_, i) => `s${i % 6}`);
const data = { y, yb, x, dose, flag, ord, id };
const N = { dose: [10, 1, 5], flag: [true, false] };
const S = { dose: ["10", "1", "5"], flag: ["TRUE", "FALSE"] };

describe("formulas: numbers and booleans as levels, the same as their texts", () => {
  it("lm, glm, modelMatrix", () => {
    expect(lm("y ~ x + dose + flag", data, { levels: N }).coefficients).toEqual(lm("y ~ x + dose + flag", data, { levels: S }).coefficients);
    const a = glm("yb ~ x + dose", data, { family: "binomial", levels: N });
    expect(a.coefficients).toEqual(glm("yb ~ x + dose", data, { family: "binomial", levels: S }).coefficients);
    expect(a.coefNames).toEqual(["(Intercept)", "x", "dose1", "dose5"]);
    expect(modelMatrix("~ dose + flag", data, { levels: N })).toEqual(modelMatrix("~ dose + flag", data, { levels: S }));
  });
  it("multinom, polr, clm, glmer, clmm, lda (formula)", () => {
    const L = { ord: ["low", "mid", "high"], ...N };
    const LS = { ord: ["low", "mid", "high"], ...S };
    expect(multinom("ord ~ x + dose", data, { levels: L }).coefficients).toEqual(multinom("ord ~ x + dose", data, { levels: LS }).coefficients);
    expect(polr("ord ~ x + dose", data, { levels: L }).coefficients).toEqual(polr("ord ~ x + dose", data, { levels: LS }).coefficients);
    expect(clm("ord ~ x + flag", data, { levels: L }).coefficients).toEqual(clm("ord ~ x + flag", data, { levels: LS }).coefficients);
    expect(glmer("yb ~ x + flag + (1 | id)", data, { family: "binomial", levels: N }).fixef)
      .toEqual(glmer("yb ~ x + flag + (1 | id)", data, { family: "binomial", levels: S }).fixef);
    expect(clmm("ord ~ x + (1 | id)", data, { levels: L }).coefficients).toEqual(clmm("ord ~ x + (1 | id)", data, { levels: LS }).coefficients);
    expect(lda("dose ~ x + y", data, { levels: N }).lev).toEqual(["10", "1", "5"]);
  });
  it("xtabs and loglm", () => {
    expect(xtabs("~ dose + flag", data, { levels: N })).toEqual(xtabs("~ dose + flag", data, { levels: S }));
    const counts = { n: [3, 5, 2, 7, 4, 6], a: [1, 2, 1, 2, 1, 2], b: ["u", "u", "v", "v", "w", "w"] };
    expect(loglm("n ~ a + b", counts, { levels: { a: [2, 1] } }).frequencies).toEqual(loglm("n ~ a + b", counts, { levels: { a: ["2", "1"] } }).frequencies);
  });
});

describe("arrays: jonckheereTest, multiclassRoc, balTab, btm", () => {
  it("numbers and booleans by their text", () => {
    expect(jonckheereTest(x, dose, { levels: [10, 1, 5] }).statistic).toBe(jonckheereTest(x, dose, { levels: ["10", "1", "5"] }).statistic);
    const fl = flag.map((f) => (f ? "TRUE" : "FALSE"));
    expect(jonckheereTest(x, fl, { levels: [true, false] }).statistic).toBe(jonckheereTest(x, fl, { levels: ["TRUE", "FALSE"] }).statistic);
    expect(multiclassRoc(dose, x, { levels: [10, 1, 5] }).auc).toBe(multiclassRoc(dose, x, { levels: ["10", "1", "5"] }).auc);
    const tr = yb;
    const cat = dose.map(String);
    expect(balTab(tr, { cat }, { levels: { cat: [10, 1, 5] } }).rows).toEqual(balTab(tr, { cat }, { levels: { cat: ["10", "1", "5"] } }).rows);
    const d = { p1: [1, 2, 3, 1, 2, 3], p2: [2, 3, 1, 3, 1, 2], won: [1, 0, 1, 1, 0, 0] };
    expect(btm(d, { outcome: "won", player1: "p1", player2: "p2", levels: [3, 1, 2] }).levels).toEqual(["3", "1", "2"]);
  });
});
