// powerSurvEpi's interaction, stratified and pilot-data functions (1.35.0) against powerSurvEpi 0.1.5
// (oracle/powersurvepi2.R, oracle/samplesize-behaviour.md section "1.35.0"): powerEpiInt/ssizeEpiInt in R's three
// forms, ssizeStratify exactly and powerStratify against R's plateau (R's optim returns a power whose rounded-up sample
// size is n; rStats.js the exact solution), and the pilot forms of powerCT, ssizeCT, powerEpi, ssizeEpi and numDEpi
// (life tables to 1e-15; R's lambda at the first time counts the censorings there, which rStats.js does not).
import { describe, expect, it } from "vitest";
import { numDEpi, powerCT, powerEpi, powerEpiInt, powerStratify, ssizeCT, ssizeEpi, ssizeEpiInt, ssizeStratify, type EpiIntCovariates } from "../src/index.js";
import { loadAnovaFixture } from "./helpers/anova.js";
import { num } from "./helpers/fixture.js";

const fixture = loadAnovaFixture("powerSurvEpi2");
const near = (a: number, e: number, tol = 1e-14) => (Number.isNaN(e) ? Number.isNaN(a) : Math.abs(a - e) <= tol * Math.max(1, Math.abs(e)));
const vec = (x: unknown) => (x as string[]).map(num);

describe("powerSurvEpi's interaction, stratified and pilot forms against R", () => {
  fixture.cases.forEach((c, index) => {
    const a = c.args as Record<string, string | string[]>;
    const e = c.expected as Record<string, string | string[] | string[][]>;
    const fn = a.fn as string;
    it(`#${index} ${fn}`, () => {
      const alpha = num(a.alpha as string);
      const cov = (): EpiIntCovariates => (a.G !== undefined ? { p: num(a.p as string), G: num(a.G as string), rho2: num(a.rho2 as string) }
        : a.p00 !== undefined ? { p00: num(a.p00 as string), p01: num(a.p01 as string), p10: num(a.p10 as string), p11: num(a.p11 as string) }
        : { mya: num(a.mya as string), myb: num(a.myb as string), myc: num(a.myc as string), myd: num(a.myd as string) });
      if (fn.startsWith("powerEpiInt")) {
        const r = powerEpiInt(num(a.n as string), num(a.theta as string), num(a.psi as string), cov(), { alpha });
        expect(near(r.power, num((e.value ?? e.power) as string))).toBe(true);
        if (fn === "powerEpiInt2") for (const k of ["p", "q", "p0", "p1", "rho2", "G"] as const) expect(near(r.pilot![k], num(e[k] as string)), k).toBe(true);
      } else if (fn.startsWith("ssizeEpiInt")) {
        const r = ssizeEpiInt(num(a.power as string), num(a.theta as string), num(a.psi as string), cov(), { alpha });
        expect(r.n).toBe(num((e.value ?? e.n) as string));
        if (fn === "ssizeEpiInt2") for (const k of ["p", "q", "p0", "p1", "rho2", "G"] as const) expect(near(r.pilot![k], num(e[k] as string)), k).toBe(true);
      } else if (fn === "ssize.stratify") {
        expect(ssizeStratify(num(a.power as string), num(a.timeUnit as string), vec(a.gVec), vec(a.PVec), num(a.HR as string), vec(a.lambda0Vec), { alpha })).toBe(num(e.n as string));
      } else if (fn === "power.stratify") {
        const args = [num(a.timeUnit as string), vec(a.gVec), vec(a.PVec), num(a.HR as string), vec(a.lambda0Vec)] as const;
        const n = num(a.n as string);
        const p = powerStratify(n, ...args, { alpha });
        // the exact power gives back n (just below and above it the rounded-up size is n and n + 1); R's optim point lies
        // on the plateau ceiling(ssize) = n where it converged
        if (p < 1 - 1e-9) {
          expect(ssizeStratify(p * (1 - 1e-9), ...args, { alpha })).toBe(n);
          expect(ssizeStratify(p * (1 + 1e-9), ...args, { alpha })).toBe(n + 1);
        }
        const rPower = num(e.power as string);
        if (num(e.optimValue as string) === 0) expect(ssizeStratify(rPower, ...args, { alpha })).toBe(n);
        else expect([0.001, 0.999]).toContain(rPower); // R stopped at a bound of its search (n = 50, n = 5000)
        expect(p).toBeGreaterThan(0.001);
        expect(p).toBeLessThanOrEqual(1);
      } else if (fn === "powerCT" || fn === "ssizeCT") {
        const pilot = { time: vec(a.time), status: vec(a.status), group: a.group as string[] };
        const r = fn === "powerCT" ? powerCT(pilot, num(a.nE as string), num(a.nC as string), num(a.RR as string), { alpha })
          : ssizeCT(pilot, num(a.power as string), num(a.k as string), num(a.RR as string), { alpha });
        const ev = (e["mat.event"] as string[][]).map((row) => row.map(num));
        expect(r.matEvent.map((q) => [q.time, q.nEvent, q.nCensored, q.nSurvive, q.nRisk])).toEqual(ev);
        const lam = (e["mat.lambda"] as string[][]).map((row) => row.map((v) => (v === "NA" ? NaN : num(v))));
        const firstCensored = ev[1]![2]! > 0;
        r.matLambda.forEach((q, i) => {
          const mine = [q.time, q.lambda, q.RRlambda, q.delta, q.A, q.B, q.C, q.D, q.E];
          if (firstCensored && i >= 1) {
            // R's lambda_1 = (d_1 + c_1) / n_1 (log 9 of experiments/feat135-diag3-log.md); its delta and the event
            // table are the same; from row 2 on A, B, D, E carry R's lambda_1
            if (i === 1) { expect(near(lam[1]![1]!, (ev[1]![1]! + ev[1]![2]!) / ev[1]![4]!)).toBe(true); expect(near(q.lambda, ev[1]![1]! / ev[1]![4]!)).toBe(true); }
            else expect(near(q.lambda, lam[i]![1]!)).toBe(true);
            expect(near(q.delta, lam[i]![3]!)).toBe(true);
            return;
          }
          mine.forEach((v, j) => expect(near(v, lam[i]![j]!), `row ${i} col ${j}: ${v} vs ${lam[i]![j]}`).toBe(true));
        });
        if (!firstCensored) {
          expect(near(r.pC, num(e.pC as string))).toBe(true);
          expect(near(r.pE, num(e.pE as string))).toBe(true);
          if ("power" in r) expect(near(r.power, num(e.power as string))).toBe(true);
          else expect([r.nE, r.nC]).toEqual(vec(e.ssize));
        }
      } else {
        const pilot = { x1: vec(a.X1), x2: vec(a.X2), ...(a.failureFlag !== undefined ? { failureFlag: vec(a.failureFlag) } : {}) };
        const theta = num(a.theta as string);
        if (fn === "powerEpi") {
          const r = powerEpi(pilot, num(a.n as string), theta, { alpha });
          for (const k of ["power", "p", "rho2", "psi"] as const) expect(near(r[k], num(e[k] as string)), k).toBe(true);
        } else if (fn === "ssizeEpi") {
          const r = ssizeEpi(pilot, num(a.power as string), theta, { alpha });
          expect(r.n).toBe(num(e.n as string));
          for (const k of ["p", "rho2", "psi"] as const) expect(near(r[k], num(e[k] as string)), k).toBe(true);
        } else {
          const r = numDEpi(pilot, num(a.power as string), theta, { alpha });
          expect(r.D).toBe(num(e.D as string));
          for (const k of ["p", "rho2"] as const) expect(near(r[k], num(e[k] as string)), k).toBe(true);
        }
      }
    });
  });
});
