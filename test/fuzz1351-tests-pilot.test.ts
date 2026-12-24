// powerSurvEpi's pilot-data forms of 1.35.0 (powerCT, ssizeCT, powerEpi, ssizeEpi, numDEpi) and exact2x2's
// powerPaired2x2 on covering arrays of their options and input axes (1.35.1 P1, briefs/check-1.35.1.ja.md;
// experiments/fuzz1351-tests-pilot.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-tests-pilot.json). See
// test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { numDEpi, powerCT, powerEpi, powerPaired2x2, ssizeCT, ssizeEpi, type CTPilot, type EpiPilot } from "../src/entries/tests.js";
import { directedPower } from "./helpers/paired2x2.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";
import { mergeTiedTimes } from "../src/models/tiedTimes.js";

const EXP = "fuzz1351-tests-pilot";
const n1 = (v: unknown): number => nums(v)[0]!;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ctPilot = (p: any): CTPilot => ({
  ...(p?.time === undefined ? {} : { time: nums(p.time) }),
  ...(p?.status === undefined ? {} : { status: nums(p.status) }),
  ...(p?.group === undefined ? {} : { group: [p.group].flat() as string[] }),
}) as CTPilot;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const epiPilot = (p: any): EpiPilot => Object.fromEntries(Object.entries(p ?? {}).map(([k, v]) => [k, nums(v)])) as unknown as EpiPilot;

const ct = (r: ReturnType<typeof powerCT> | ReturnType<typeof ssizeCT>): Fields => ({
  pC: r.pC,
  pE: r.pE,
  matEvent: r.matEvent.flatMap((q) => [q.time, q.nEvent, q.nCensored, q.nSurvive, q.nRisk]),
  matEventRows: r.matEvent.length,
  matLambda: r.matLambda.flatMap((q) => [q.time, q.lambda, q.RRlambda, q.delta, q.A, q.B, q.C, q.D, q.E]),
  matLambdaRows: r.matLambda.length,
  warnings: r.warnings,
});

const CALLS: Record<string, FuzzCall> = {
  powerCT: {
    call: (i, o) => {
      const r = powerCT(ctPilot(i.pilot), n1(i.nE), n1(i.nC), n1(i.RR), o);
      return { ...ct(r), power: r.power };
    },
  },
  ssizeCT: {
    call: (i, o) => {
      const r = ssizeCT(ctPilot(i.pilot), n1(i.power), n1(i.k), n1(i.RR), o);
      return { ...ct(r), ssize: [r.nE, r.nC] };
    },
  },
  powerEpi: {
    call: (i, o) => {
      const r = powerEpi(epiPilot(i.pilot), n1(i.n), n1(i.theta), o);
      return { power: r.power, p: r.p, rho2: r.rho2, psi: r.psi, warnings: r.warnings };
    },
  },
  ssizeEpi: {
    call: (i, o) => {
      const r = ssizeEpi(epiPilot(i.pilot), n1(i.power), n1(i.theta), o);
      return { n: r.n, p: r.p, rho2: r.rho2, psi: r.psi, warnings: r.warnings };
    },
  },
  numDEpi: {
    call: (i, o) => {
      const r = numDEpi(epiPilot(i.pilot), n1(i.power), n1(i.theta), o);
      return { D: r.D, p: r.p, rho2: r.rho2, warnings: r.warnings };
    },
  },
  powerPaired2x2: { call: (i, o) => ({ power: powerPaired2x2(n1(i.pb), n1(i.pc), n1(i.npairs), o).power }) },
};

// D1076: a control censored at the control group's first time
const firstCensored = (c: FuzzCase): boolean => {
  const p = c.input.pilot;
  if (p?.time === undefined || p.status === undefined || p.group === undefined) return false;
  const t = nums(p.time);
  const s = nums(p.status);
  const g = [p.group].flat() as string[];
  const ctl = t.map((v, i) => i).filter((i) => g[i] === "C" && !Number.isNaN(t[i]!));
  if (ctl.length === 0) return false;
  const t1 = Math.min(...ctl.map((i) => t[i]!));
  return ctl.some((i) => t[i] === t1 && s[i] === 0);
};

// the control group's distinct times after survival's merging of times equal to rounding (timefix), as R's survfit
const controlTimes = (c: FuzzCase): number => {
  const p = c.input.pilot;
  if (p?.time === undefined || p.group === undefined) return NaN;
  const g = [p.group].flat() as string[];
  const t = mergeTiedTimes(nums(p.time));
  return new Set(t.filter((v, i) => g[i] === "C" && !Number.isNaN(v))).size;
};
const rNum = (c: FuzzCase, k: string): number => nums((c.r.value as Record<string, unknown> | undefined)?.[k])[0] ?? NaN;
// R's value of the pilot measure is NA where rStats.js stops (rho2 of a constant X1 or X2, fewer than 2 subjects)
const epiNA = (c: FuzzCase): boolean => c.r.error === undefined && (Number.isNaN(rNum(c, "rho2")) || Number.isNaN(rNum(c, "p")));

/** exact2x2 takes the rejecting tail from pb >= pc, not from the side of the null odds ratio pb / pc lies on */
function otherTail(c: FuzzCase): boolean {
  const o = camelOptions(c.opts) as { nullOddsRatio?: number; strict?: boolean; alternative?: string; errbound?: number };
  const pb = n1(c.input.pb), pc = n1(c.input.pc);
  const mineUp = pb >= pc * (o.nullOddsRatio ?? 1), rUp = pb >= pc;
  if (mineUp === rUp || (o.strict === true && o.alternative !== "one.sided")) return false;
  const e = Math.max(o.errbound ?? 1e-6, 1e-9);
  const mine = powerPaired2x2(n1(c.input.pb), n1(c.input.pc), n1(c.input.npairs), o as never).power;
  const level = ((o as { sigLevel?: number }).sigLevel ?? 0.05) / (o.alternative === "one.sided" ? 1 : 2);
  const directed = (up: boolean): number => directedPower(pb, pc, n1(c.input.npairs), o.nullOddsRatio ?? 1, level, up);
  return Math.abs(directed(rUp) - rNum(c, "power")) <= e && Math.abs(directed(mineUp) - mine) <= e;
}

const KNOWN: KnownFuzz[] = [
  ...(["powerCT", "ssizeCT"] as const).map((fn) => ({
    fn,
    when: (c: FuzzCase) => c.r.error !== undefined && controlTimes(c) <= 1,
    reason: "D1332 (NEW-pilot-1): one distinct time in the control group (one subject, or times that survival's timefix merges: equal times, about 1e8 one apart, below 1.5e-8): powerSurvEpi stops (\"replacement has length zero\", \"non-character argument\"; experiments/check1351-pilot-ct1.R), rStats.js gives the one-row life table",
  })),
  ...(["powerEpi", "ssizeEpi", "numDEpi"] as const).map((fn) => ({
    fn,
    when: epiNA,
    reason: "D0401 (new item): pilot data with a constant X1 or X2 (among the subjects with X2) or fewer than two subjects are an error in rStats.js; powerSurvEpi returns NA",
  })),
  {
    fn: "powerPaired2x2",
    when: (c) => Number(c.opts["sig.level"]) < 0 || Number(c.opts.nullOddsRatio) === 0,
    reason: "D0401 (new item, 1.35.1 P1 third part: the levels \"<0\" and \"0\" of the factors file): a negative sig.level and a null odds ratio of 0 are an error in rStats.js; exact2x2 returns the power 0 for sig.level -1, and a power for nullOddsRatio 0 (a null proportion of 0 among the discordant pairs; nullOddsRatio -1 is its error)",
  },
  {
    fn: "powerPaired2x2",
    when: (c) => c.opts.errbound === 0,
    reason: "D0663: exact2x2's value with errbound = 0 is not the exact power; rStats.js computes it exactly",
  },
  {
    fn: "powerPaired2x2",
    when: (c) => {
      const e = Number(c.opts.errbound ?? 1e-6);
      let mine: number;
      try {
        mine = powerPaired2x2(n1(c.input.pb), n1(c.input.pc), n1(c.input.npairs), camelOptions(c.opts)).power;
      } catch {
        return false;
      }
      return e > 0 && Math.abs(mine - rNum(c, "power")) <= e;
    },
    reason: "D0663: a positive errbound leaves out tails of the number of discordant pairs whose probability is at most errbound, in R and in rStats.js in their own ways: the two are within errbound",
  },
  ...(["powerCT", "ssizeCT"] as const).map((fn) => ({
    fn,
    when: (c: FuzzCase) => c.r.error === undefined && firstCensored(c),
    reason: "D1076: powerSurvEpi's lambda at the control group's first time counts its censorings as failures ((d_1 + c_1) / n_1); rStats.js d_1 / n_1, so the lambda table from row 1, pC, pE and the power or sizes differ",
  })),
  {
    fn: "powerPaired2x2",
    when: otherTail,
    reason: "1.49.2 (review htest-4 P2, r-bug): with a null odds ratio other than 1, exact2x2 rejects in the tail pb >= pc chooses, not in the one of the alternative against the null (check: by enumeration, R's value is the other tail's power)",
  },
];

describe("fuzz1351-tests-pilot: the pilot-data forms of powerSurvEpi and powerPaired2x2 on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
