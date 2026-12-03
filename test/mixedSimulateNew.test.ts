// simulateLmer and simulateGlmer with newdata, newparams and allowNewLevels (1.35.0) against oracle/mixedsimulatenew.R
// (x86_64 R): the values and the RNG state after each call, simulating from R's estimates (as test/mixedSimulate.test.ts).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getRandomSeed } from "../src/random/rng.js";
import { glmer, glmerInternals, type GlmerResult } from "../src/models/glmer.js";
import { lmer, lmerInternals, type LmerResult } from "../src/models/lmer.js";
import { simulateGlmer, simulateLmer, type MixedSimulateOptions } from "../src/models/mixedSimulate.js";
import type { DataFrame } from "../src/models/modelFrame.js";
import { num } from "./helpers/fixture.js";

type Frame = Record<string, string[]>;
interface NewCall {
  opts: Record<string, unknown>;
  reFormNull: boolean;
  warnings: string[];
  rngAfter: string[];
  error?: string;
  sims?: Record<string, string[] | string[][]>;
}
interface NewCase {
  id: string;
  kind: "lmer" | "glmer";
  family?: "binomial" | "poisson" | "Gamma";
  formula: string;
  data: Frame;
  newdata: Record<string, Frame>;
  ref: { theta: string[]; b: string[]; fixef: string[]; sigma: string; eta: string[]; fitted: string[] };
  calls: NewCall[];
}
const fixture = JSON.parse(readFileSync(new URL("./fixtures/mixedSimulateNew.json", import.meta.url), "utf8")) as { cases: NewCase[] };

const FACTORS = new Set(["Subject", "plate", "sample", "herd", "period", "g"]);
function frameOf(f: Frame): DataFrame {
  return Object.fromEntries(Object.entries(f).map(([k, v]) => [k, FACTORS.has(k) ? v.map((x) => (x === "NA" ? null : x)) : v.map((x) => (x === "NA" ? null : num(x)))]));
}
function fitOf(c: NewCase): LmerResult | GlmerResult {
  const data = frameOf(c.data);
  if (c.kind === "lmer") return lmer(c.formula, data);
  return glmer(c.formula, data, { family: c.family!, ...(c.data.period === undefined ? {} : { levels: { period: ["1", "2", "3", "4"] } }) });
}
/** R's estimates in place of rStats.js's (the internals that simulation reads; see test/mixedBoot.test.ts) */
function useReference(c: NewCase, fit: LmerResult | GlmerResult): void {
  const internals = c.kind === "lmer" ? lmerInternals(fit as LmerResult) : glmerInternals(fit as GlmerResult);
  c.ref.theta.map(num).forEach((v, i) => (internals.theta[i] = v));
  c.ref.b.map(num).forEach((v, i) => (internals.b[i] = v));
  const fixef = c.ref.fixef.map(num);
  internals.sigma = num(c.ref.sigma);
  if (c.kind === "glmer") {
    const g = internals as ReturnType<typeof glmerInternals>;
    g.beta = fixef;
    g.eta = c.ref.eta.map(num);
    g.mu = c.ref.fitted.map(num);
  } else (internals as ReturnType<typeof lmerInternals>).fixef = fixef;
  fit.fixef = fixef;
  fit.sigma = num(c.ref.sigma);
  fit.fitted = c.ref.fitted.map(num);
}
function optionsOf(c: NewCase, call: NewCall): MixedSimulateOptions {
  const o = call.opts;
  const out: MixedSimulateOptions = { nsim: o.nsim as number, seed: o.seed as number };
  if (typeof o.newdata === "string") out.newdata = frameOf(c.newdata[o.newdata]!);
  if (o.newparams !== undefined) out.newparams = normaliseParams(o.newparams as NonNullable<MixedSimulateOptions["newparams"]>);
  if (o["allow.new.levels"] !== undefined) out.allowNewLevels = o["allow.new.levels"] as boolean;
  if (o["use.u"] !== undefined) out.useU = o["use.u"] as boolean;
  if (call.reFormNull) out.reForm = null;
  else if (typeof o["re.form"] === "string") out.reForm = (o["re.form"] as string).replace(/^~/, "~ ");
  return out;
}
// (R's newparams lists arrive as JSON: a scalar theta or beta as a number)
function normaliseParams(p: NonNullable<MixedSimulateOptions["newparams"]>): NonNullable<MixedSimulateOptions["newparams"]> {
  const arr = (v: unknown): number[] | undefined => (v === undefined ? undefined : Array.isArray(v) ? v : [v as number]);
  const theta = arr(p.theta);
  const beta = arr(p.beta);
  return { ...(theta === undefined ? {} : { theta }), ...(beta === undefined ? {} : { beta }), ...(p.sigma === undefined ? {} : { sigma: p.sigma }) };
}

/**
 * Known differences. NEW-mixed-4: lme4 takes the binomial numbers of trials of a cbind() response from the fit, not
 * from newdata (cb5 has every size + 5; R's simulated rows add up to the fit's sizes; with fewer rows than the fit R
 * recycles them with warnings, experiments/feat135-mixed-sim1.txt); rStats.js uses newdata's.
 */
const KNOWN = new Map<string, string>([["cbpp/13", "NEW-mixed-4"]]);

describe("simulate with newdata, newparams and allowNewLevels", () => {
  for (const c of fixture.cases) {
    describe(c.id, () => {
      c.calls.forEach((call, k) => {
        const key = `${c.id}/${call.opts.seed as number}`;
        it(`call ${k + 1}: ${JSON.stringify({ ...call.opts, newparams: call.opts.newparams === undefined ? undefined : "…" })}`, () => {
          const fit = fitOf(c);
          useReference(c, fit);
          const options = optionsOf(c, call);
          let got: ReturnType<typeof simulateLmer> | undefined;
          let error: string | undefined;
          try {
            got = c.kind === "lmer" ? simulateLmer(fit as LmerResult, options) : simulateGlmer(fit as GlmerResult, options);
          } catch (e) {
            error = (e as Error).message;
          }
          if (call.error !== undefined) {
            expect(error).toBe(call.error);
            return;
          }
          expect(error).toBeUndefined();
          expect(got!.warnings).toEqual(call.warnings);
          if (KNOWN.has(key)) {
            // NEW-mixed-4: R's pairs add up to the fit's sizes, rStats.js's to newdata's
            const nd = c.newdata[call.opts.newdata as string]!;
            const sizes = nd.size!.map(num);
            (got![0] as [number, number][]).forEach((pair, i) => expect(pair[0] + pair[1]).toBe(sizes[i]));
            return;
          }
          const names = Object.keys(call.sims!);
          expect(got!.names).toEqual(names);
          names.forEach((name, j) => {
            const expected = call.sims![name]!;
            const actual = got![j]!;
            expect(actual.length).toBe(expected.length);
            expected.forEach((e, i) => {
              if (Array.isArray(e)) expect(actual[i], `${name}[${i}]`).toEqual(e.map(num));
              else {
                const a = actual[i] as number;
                const v = num(e);
                if (c.kind === "lmer" || c.family === "Gamma") expect(Math.abs(a - v), `${name}[${i}]: R ${v}, got ${a}`).toBeLessThanOrEqual(1e-12 * Math.max(1, Math.abs(v)));
                else expect(a, `${name}[${i}]`).toBe(v);
              }
            });
          });
          expect(Array.from(getRandomSeed()).map(String), "the RNG state after the call").toEqual(call.rngAfter);
        }, 120_000);
      });
    });
  }
});
