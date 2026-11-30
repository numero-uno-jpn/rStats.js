// 1.29.0: psmirnov, qsmirnov, pbirthday, qbirthday, rWishart against R (experiments/core129-distributions.json,
// core129-birthday*.json, core129-log.md 4, 5, 9)
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { psmirnov, qsmirnov, rsmirnov } from "../src/distributions/smirnov.js";
import { pbirthday, qbirthday } from "../src/distributions/birthday.js";
import { rWishart } from "../src/random/wishart.js";
import { setSeed } from "../src/random/rng.js";
import { runif } from "../src/random/continuous.js";

const read = (f: string): any => JSON.parse(readFileSync(new URL(`../experiments/${f}.json`, import.meta.url), "utf8"));
const R = read("core129-distributions");
const B = read("core129-birthday");
const num = (v: unknown): number => (v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" || v === "NA" ? NaN : (v as number));
const close = (got: number[], want: unknown[], tol = 1e-12): void => {
  expect(got.length).toBe(want.length);
  got.forEach((v, i) => {
    const w = num(want[i]);
    if (!Number.isFinite(w)) expect(v, `#${i}`).toBe(w);
    else expect(Math.abs(v - w), `#${i}: ${v} vs ${w}`).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(w)));
  });
};

const q = [0, 0.1, 0.2, 0.25, 1 / 3, 0.4, 0.5, 0.6, 0.75, 0.9, 1];
const z = [1, 2, 2, 3, 3, 3, 4, 5, 5, 6, 7, 7];

describe("psmirnov", () => {
  it("tails, alternatives, ties, log", () => {
    close(psmirnov(q, [5, 7]), R.psmirnov_two);
    close(psmirnov(q, [5, 7], { lowerTail: false }), R.psmirnov_two_upper);
    close(psmirnov(q, [5, 7], { alternative: "greater" }), R.psmirnov_greater);
    close(psmirnov(q, [5, 7], { alternative: "less" }), R.psmirnov_less);
    // R's log.p fell back to a Monte Carlo approximation here (log 10, Choice 7): the log of the exact values
    close(psmirnov(q, [5, 7], { logP: true }), (R.psmirnov_two as number[]).map(Math.log));
    close(psmirnov(q, [5, 7], { z }), R.psmirnov_ties);
    close(psmirnov(q, [5, 7], { z, lowerTail: false }), R.psmirnov_ties_upper);
  });
  it("large sizes, exact and limiting", () => {
    close(psmirnov([0.05, 0.1, 0.2], [200, 300], { exact: false }), R.psmirnov_asymptotic, 1e-10);
    close(psmirnov([0.05, 0.1, 0.2], [200, 300]), R.psmirnov_large_exact, 1e-10);
  });
});

describe("qsmirnov (Choice 5: the ends of the support at p = 0 and 1)", () => {
  const p = [0, 0.01, 0.05, 0.1, 0.5, 0.9, 0.95, 0.99, 1];
  const ends = (r: unknown[], top: number): unknown[] => r.map((v, i) => (i === 0 ? 0 : i === r.length - 1 ? top : v));
  it("two-sided, ties, greater", () => {
    close(qsmirnov(p, [5, 7]), ends(R.qsmirnov_two, 1));
    close(qsmirnov(p, [5, 7], { z }), ends(R.qsmirnov_ties, 1));
    close(qsmirnov(p, [5, 7], { alternative: "greater" }), ends(R.qsmirnov_greater, 1));
  });
});

describe("pbirthday and qbirthday", () => {
  it("R's approximation over the grid", () => {
    for (const r of B.grid) expect(Math.abs(pbirthday(r.n, { classes: r.cl, coincident: r.k }) - r.p), JSON.stringify(r)).toBeLessThanOrEqual(1e-13);
    for (const r of B.q) expect(qbirthday(r.prob, { classes: r.cl, coincident: r.k })).toBe(r.n);
    close(R.pbirthday.map((_: unknown, i: number) => [pbirthday(23), pbirthday(23, { coincident: 3 }), pbirthday(50, { classes: 100 }), pbirthday(1), pbirthday(366), pbirthday(1e4, { coincident: 4 }), pbirthday(10, { classes: 1e6 })][i]!), R.pbirthday, 1e-13);
    expect([qbirthday(0.5), qbirthday(0.5, { coincident: 3 }), qbirthday(0.99), qbirthday(0.5, { classes: 100 }), qbirthday(0)]).toEqual(R.qbirthday);
    expect([qbirthday(1), qbirthday(0.5, { coincident: 4 }), qbirthday(0.5, { coincident: 10 }), qbirthday(0.5, { classes: 30, coincident: 3 })]).toEqual([B.edge.q_1[0], B.edge.q_k4[0], B.edge.q_k10[0], B.edge.q_c30[0]]);
  });
  it("exact for three or more (the help page's exact values 187 and 1181)", () => {
    expect(qbirthday(0.5, { coincident: 4, exact: true })).toBe(187);
    expect(qbirthday(0.5, { coincident: 10, exact: true })).toBe(1181);
    // small case by enumeration: 4 people, 3 classes, 3 coincident: 1 - P(all < 3)
    // counts of assignments with some class >= 3: 3 * (C(4,3) * 2 + 1) = 27 of 81
    expect(pbirthday(4, { classes: 3, coincident: 3, exact: true })).toBeCloseTo(27 / 81, 14);
  });
});

describe("rWishart (R's stream)", () => {
  it("identity and a general Sigma, then the stream continues", () => {
    setSeed(42);
    close(rWishart(2, 4, [[1, 0], [0, 1]]).flatMap((m) => m.flat()), R.rWishart_id);
    setSeed(42);
    const S = [[2, 0.5, 0.2], [0.5, 1, 0.3], [0.2, 0.3, 1.5]];
    close(rWishart(1, 5.5, S)[0]!.flat(), R.rWishart_S);
    setSeed(42);
    close(runif(2), R.after_rWishart);
    expect(() => rWishart(1, 1, [[1, 0], [0, 1]])).toThrow("inconsistent degrees of freedom and dimension");
  });
});

describe("rsmirnov (R's stream: r2dtable, log 6)", () => {
  it("without and with ties, and the stream of experiment 6", () => {
    setSeed(1);
    close(rsmirnov(10, [5, 7]), R.rsmirnov);
    setSeed(1);
    close(rsmirnov(10, [5, 7], { z }), R.rsmirnov_ties);
    // (that file holds two JSON documents, one per line: the first is experiment 6)
    const S = JSON.parse(readFileSync(new URL("../experiments/core129-rsmirnov.json", import.meta.url), "utf8").split("\n")[0]!);
    setSeed(1);
    close(rsmirnov(10, [5, 7], { alternative: "greater" }), S.greater.r);
    setSeed(3);
    close(rsmirnov(8, [9, 4]), S.unequal.r);
  });
});

