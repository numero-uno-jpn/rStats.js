// epiR's epi.ssequb, epi.ssequc, epi.ssninfb, epi.ssninfc, epi.sssupb, epi.sssupc and clinfun's ph2simon on covering
// arrays of their options (1.35.1 P3v, the tests area's group B, briefs/check-1.35.1.ja.md;
// experiments/fuzz1351-tests-Bss.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-tests-Bss.json). n left out of a
// case is R's n = NA (solved for), power left out R's power = NA. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { epiSsequb, epiSsequc, epiSsninfb, epiSsninfc, epiSssupb, epiSssupc, ph2simon, type EpiResult } from "../src/entries/tests.js";
import { pnorm, qnorm } from "../src/entries/distributions.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-tests-Bss";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const num1 = (v: unknown): number => nums(v)[0]!;
/** epiR's options as rStats.js's (sided.test as sidedTest); n and power null where R had NA */
function epiOptions(o: Any): Any {
  const { sidedTest, ...rest } = o;
  return { ...rest, n: o.n === undefined ? null : num1(o.n), power: o.power === undefined ? null : num1(o.power), ...(sidedTest === undefined ? {} : { sidedTest: num1(sidedTest) }) };
}
const epiFields = (r: EpiResult): Any => ({ nTotal: r.nTotal, nTreat: r.nTreat, nControl: r.nControl, power: r.power, delta: r.delta ?? NaN, warnings: r.warnings });
const delta = (i: Any): number | null => (Number.isNaN(num1(i.delta)) ? null : num1(i.delta));

const CALLS: Record<string, FuzzCall> = {
  "epi.ssequb": { call: (i, o) => epiFields(epiSsequb(num1(i.treat), num1(i.control), delta(i), epiOptions(o))), keepStrings: true },
  "epi.ssequc": { call: (i, o) => epiFields(epiSsequc(num1(i.treat), num1(i.control), num1(i.sigma), delta(i), epiOptions(o))), keepStrings: true },
  "epi.ssninfb": { call: (i, o) => epiFields(epiSsninfb(num1(i.treat), num1(i.control), num1(i.delta), epiOptions(o))), keepStrings: true },
  "epi.ssninfc": { call: (i, o) => epiFields(epiSsninfc(num1(i.treat), num1(i.control), num1(i.sigma), num1(i.delta), epiOptions(o))), keepStrings: true },
  "epi.sssupb": { call: (i, o) => epiFields(epiSssupb(num1(i.treat), num1(i.control), num1(i.delta), epiOptions(o))), keepStrings: true },
  "epi.sssupc": { call: (i, o) => epiFields(epiSssupc(num1(i.treat), num1(i.control), num1(i.sigma), num1(i.delta), epiOptions(o))), keepStrings: true },
  ph2simon: {
    call: (i, o) => {
      const r = ph2simon(num1(i.pu), num1(i.pa), num1(i.ep1), num1(i.ep2), o.nmax === undefined ? {} : { nmax: num1(o.nmax) });
      return { out: r.out.flatMap((x) => [x.r1, x.n1, x.r, x.n, x.enP0, x.petP0]), nrow: r.out.length, warnings: r.warnings };
    },
  },
};

// ---- the checks of the known differences ----
const EPI = ["epi.ssequb", "epi.ssequc", "epi.ssninfb", "epi.ssninfc", "epi.sssupb", "epi.sssupc"];
/** The fields of a case that differ from R's */
function differing(c: FuzzCase): string[] {
  let js: Any;
  try {
    js = CALLS[c.fn]!.call(c.input, camelOptions(c.opts, true));
  } catch {
    return ["(throws)"];
  }
  return Object.entries((c.r.value ?? {}) as Any).flatMap(([k, v]) => {
    const e = nums(v)[0]!;
    const a = js[k] as number;
    return (Number.isNaN(e) ? Number.isNaN(a) : Math.abs(a - e) <= 1e-6 * Math.max(1, Math.abs(e))) ? [] : [k];
  });
}
const only = (c: FuzzCase, fields: readonly string[]): boolean => {
  const d = differing(c);
  return d.length > 0 && d.every((f) => fields.includes(f));
};
const r1 = (c: FuzzCase): number => (c.opts.r === undefined ? 1 : num1(c.opts.r));
const equality = (c: FuzzCase): boolean => c.opts.type === "equality";
const nGiven = (c: FuzzCase): boolean => c.opts.n !== undefined;

/** The distance of the true difference from the margin, negative on the null side (superiority and equivalence) */
function margin(c: FuzzCase): number {
  const D = num1(c.input.treat) - num1(c.input.control);
  return c.fn.startsWith("epi.sssup") ? D - num1(c.input.delta) : c.fn.startsWith("epi.ssequ") && !equality(c) ? num1(c.input.delta) - Math.abs(D) : NaN;
}
/** The call's error message, or "" */
function thrown(c: FuzzCase): string {
  try {
    CALLS[c.fn]!.call(c.input, camelOptions(c.opts, true));
    return "";
  } catch (e) {
    return (e as Error).message;
  }
}
/** Superiority power below the margin: epiR's less the rejection in the other direction, Phi(|D - delta| / se - z) */
function otherDirection(c: FuzzCase): boolean {
  if (!nGiven(c) || !(margin(c) < 0) || !only(c, ["power"])) return false;
  const js = CALLS[c.fn]!.call(c.input, camelOptions(c.opts, true)) as Any;
  const r = r1(c), t = num1(c.input.treat), k = num1(c.input.control);
  const vt = c.fn === "epi.sssupb" ? t * (1 - t) : num1(c.input.sigma) ** 2;
  const vc = c.fn === "epi.sssupb" ? k * (1 - k) : num1(c.input.sigma) ** 2;
  const se = Math.sqrt(vt / (c.opts.nfractional === true ? js.nTreat : r * js.nControl) + vc / js.nControl);
  const alpha = c.opts.alpha === undefined ? 0.05 : num1(c.opts.alpha);
  const sides = c.opts["sided.test"] === undefined ? 1 : num1(c.opts["sided.test"]);
  const z = qnorm(alpha / sides, { lowerTail: false }) as number;
  return Math.abs(js.power + pnorm(-margin(c) / se - z) - num1((c.r.value as Any).power)) <= 1e-9;
}

const KNOWN: KnownFuzz[] = EPI.flatMap((fn): KnownFuzz[] => [
  {
    fn,
    when: (c) => (c.opts.power !== undefined && !(num1(c.opts.power) > 0 && num1(c.opts.power) < 1)) || !(r1(c) > 0) || (c.opts.alpha !== undefined && !(num1(c.opts.alpha) > 0 && num1(c.opts.alpha) < 1)),
    reason: "D1314 (NEW-Bss-1, deliberate): a power outside (0, 1), an r of 0 or less and an alpha outside (0, 1) are errors; epiR computes with them (a size for power 0, negative sizes, NaN) (check: the options)",
  },
  { fn, when: (c) => nGiven(c) && num1(c.opts.n) / (1 + r1(c)) * r1(c) < 1 + 1e-9 && c.r.error === undefined, reason: "D1314 (NEW-Bss-2, deliberate): a total n of 0 or less, or one too small for a treatment group of at least one, is an error; epiR returns negative group sizes and NaN or negative powers (check: n r / (1 + r) below 1)" },
  ...(fn === "epi.ssequb" || fn === "epi.ssequc"
    ? [
        { fn, when: (c: FuzzCase) => nGiven(c) && !equality(c) && only(c, ["power"]), reason: "D0658: equivalence power: epiR's can be negative and does not follow the TOST's (for proportions not its means version); rStats.js's is the probability that both one-sided tests reject (check: n given, equivalence, only the power differs)" },
      ]
    : []),
  ...(fn === "epi.ssequb" ? [{ fn, when: (c: FuzzCase) => equality(c) && r1(c) !== 1, reason: "D0659: equality for proportions with unequal allocation: epiR leaves the treatment group at the equal-allocation size; rStats.js puts r into the variance (check: equality, r not 1)" }] : []),
  ...(fn === "epi.ssequc" ? [{ fn, when: (c: FuzzCase) => equality(c) && !nGiven(c) && c.opts.nfractional !== true && only(c, ["nTotal", "nTreat", "nControl"]), reason: "unresolved (experiments/check1351-p3v-epiequc1.json, one probe): epi.ssequc's equality sample size without nfractional: R's fractional sizes are the normal formula's (as rStats.js's), but its rounding is not one rule (768.29 per group gives 770, the others the ceiling; with r = 0.5 the treatment group r times the rounded control group, 1177.5) (check: equality, n solved, only the sizes differ)" }] : []),
  ...(fn === "epi.ssequc" ? [{ fn, when: (c: FuzzCase) => equality(c) && nGiven(c) && /object 'n\.treat' not found/.test(c.r.error ?? ""), reason: "D0660: equality power for means: epiR stops (\"object 'n.treat' not found\"); rStats.js returns the two-sided power (check: equality, n given, R's error)" }] : []),
  ...(fn === "epi.sssupb" || fn === "epi.ssninfb" ? [{ fn, when: (c: FuzzCase) => nGiven(c) && r1(c) !== 1 && only(c, ["power"]), reason: "D0661 (to extend to epi.ssninfb): the power for proportions with unequal allocation: epiR's follows no formula found from its outputs; rStats.js's is the normal formula with the binomial variances of the two groups, as for means (check: n given, r not 1, only the power differs)" }] : []),
  ...(fn === "epi.ssequc" || fn === "epi.ssninfb"
    ? [
      {
        fn,
        when: (c: FuzzCase) => !nGiven(c) && c.opts.nfractional !== true && c.r.error === undefined && only(c, ["nTotal", "nTreat", "nControl"]) && ["nTotal", "nTreat", "nControl"].every((k) => {
          const js = (CALLS[c.fn]!.call(c.input, camelOptions(c.opts, true)) as Any)[k] as number;
          return Math.abs(js - num1((c.r.value as Any)[k])) <= 1.5;
        }),
        reason: "D1314 (NEW-Bss-3, deliberate, the comment in src/htest/sampleSize.ts): solving for n without nfractional, rStats.js rounds each group up to an integer; epiR's sizes are inconsistent (halves such as 454.5, or the control group rounded after r) (check: n solved, only the sizes differ, by at most 1.5)",
      } as KnownFuzz,
      ]
    : []),
  // (last, so that the entries above keep their cases)
  ...(fn === "epi.ssequb" || fn === "epi.ssequc" || fn === "epi.sssupb" || fn === "epi.sssupc"
    ? [{ fn, when: (c: FuzzCase) => !nGiven(c) && margin(c) < 0 && c.r.error === undefined && /Target power is not reachable/.test(thrown(c)), reason: "1.49.2 (review htest-4 P3, r-bug): the true difference beyond the margin on the null side: no size reaches the power; epiR squares the distance and returns one (check: the sign of the distance, rStats.js's error)" }]
    : []),
  ...(fn === "epi.sssupb" || fn === "epi.sssupc"
    ? [{ fn, when: otherDirection, reason: "1.49.2 (review htest-4 P3, r-bug): superiority power with the difference below the margin: epiR adds the rejection in the direction of inferiority, giving a power near 1 for a much worse treatment (check: n given, epiR's value less Phi(|D - delta| / se - z))" }]
    : []),
]);

describe("fuzz1351-tests-Bss: epiR's sample sizes and clinfun's ph2simon on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase };
