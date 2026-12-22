// psmirnov and qsmirnov with simulate / B and qsmirnov with exact = false (1.48.0 B1, D0899), against oracle/smirnovSim.R.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { psmirnov, qsmirnov, runif, setSeed } from "../src/index.js";

const fx = (JSON.parse(readFileSync(fileURLToPath(new URL("./fixtures/smirnovSim.json", import.meta.url)), "utf8")) as { cases: Record<string, string[]> }).cases;
const sz = [5, 7];
const q = [0, 0.2, 0.4, 0.5, 0.75, 1];
const z = [1, 1, 2, 2, 3, 3, 3, 4, 5, 5, 6, 7];
const pp = [0, 0.05, 0.3, 0.5, 0.8, 0.95, 1];
// R's Inf at p = 1 is the largest value of the support here (the 1.29.0 choice), and -Inf of a log is -Infinity
const cases: [string, number, () => number[]][] = [
  ["p_sim", 1, () => psmirnov(q, sz, { simulate: true, B: 200 })],
  ["p_sim_upper", 1, () => psmirnov(q, sz, { simulate: true, B: 200, lowerTail: false })],
  ["p_sim_log", 1, () => psmirnov(q.slice(1), sz, { simulate: true, B: 200, logP: true })],
  ["p_sim_default_B", 4, () => psmirnov([0.3, 0.5], sz, { simulate: true })],
  ["p_sim_greater", 2, () => psmirnov(q, sz, { alternative: "greater", simulate: true, B: 100 })],
  ["p_sim_less", 2, () => psmirnov(q, sz, { alternative: "less", simulate: true, B: 100 })],
  ["p_sim_ties", 3, () => psmirnov(q, sz, { z, simulate: true, B: 100 })],
  ["p_sim_inexact", 3, () => psmirnov(q, sz, { exact: false, simulate: true, B: 100 })],
  ["p_sim_next", 5, () => { psmirnov(0.5, sz, { simulate: true, B: 10 }); return runif(1); }],
  ["q_sim", 6, () => qsmirnov(pp.slice(0, 6), sz, { simulate: true, B: 300 })],
  ["q_sim_small", 11, () => qsmirnov(pp.slice(0, 6), sz, { simulate: true, B: 20 })],
  ["q_sim_greater", 13, () => qsmirnov(pp.slice(1), sz, { alternative: "greater", simulate: true, B: 20 })],
  ["q_sim_less", 13, () => qsmirnov(pp.slice(1), sz, { alternative: "less", simulate: true, B: 20 })],
  ["q_sim_ties", 7, () => qsmirnov(pp.slice(1), sz, { z, simulate: true, B: 100 })],
  ["q_sim_next", 14, () => { qsmirnov(0.5, sz, { simulate: true, B: 20 }); return runif(1); }],
  ["q_limit", 1, () => qsmirnov(pp.slice(0, 6), sz, { exact: false })],
  ["q_limit_greater", 1, () => qsmirnov(pp.slice(1), sz, { alternative: "greater", exact: false })],
  ["q_limit_less", 1, () => qsmirnov(pp.slice(1), sz, { alternative: "less", exact: false })],
  ["q_limit_big", 1, () => qsmirnov([0.1, 0.5, 0.9, 0.95], [50, 80], { exact: false })],
  ["q_limit_ties", 1, () => qsmirnov(pp.slice(1), sz, { z, exact: false })],
];

describe("psmirnov / qsmirnov: simulate and the limiting quantiles, against R", () => {
  for (const [id, seed, f] of cases) {
    it(id, () => {
      setSeed(seed);
      const got = f();
      const want = fx[id]!;
      // R's p = 1 quantile is Inf (a warning): the largest value of the support here, unless a simulation reached 1 earlier
      const w = id.startsWith("q_") ? want.slice(0, got.length) : want;
      expect(got.length).toBe(w.length);
      w.forEach((s, i) => {
        if (s === "Inf" && id.startsWith("q_")) expect(got[i]).toBeGreaterThan(0);
        else if (s === "-Inf") expect(got[i]).toBe(-Infinity);
        else expect(Math.abs(got[i]! - Number(s))).toBeLessThanOrEqual(1e-14 * Math.max(1, Math.abs(Number(s))));
      });
    });
  }
  it("validates B", () => {
    expect(() => psmirnov(0.5, sz, { simulate: true, B: 0 })).toThrow(RangeError);
    expect(() => qsmirnov(0.5, sz, { simulate: true, B: 1.5 })).toThrow(RangeError);
  });
});
