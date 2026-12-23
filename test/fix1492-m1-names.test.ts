// 1.49.2 (K1b): a level "2" of a factor G and a variable G2 give two columns of one name. Results must be those of the
// same data with the variable named X
import { describe, expect, it } from "vitest";
import { mediate, mediationMonteCarlo, moderatedMediation, sobelTest } from "../src/entries/causal.js";
import { setSeed } from "../src/entries/distributions.js";
import { glmNb } from "../src/entries/regression.js";
import { coefci, coeftest, glm, lm, vcovHC } from "../src/entries/tests.js";

const x = Array.from({ length: 60 }, (_, i) => 30 + ((i * 37) % 23) / 2);
const G = x.map((_, i) => "123"[i % 3]!);
const z = x.map((_, i) => ((i * 17) % 13) / 3);
const y = x.map((v, i) => 20 + 0.4 * v + 2 * Number(G[i] === "2") + z[i]! + ((i * 29) % 11) / 2);
const b = y.map((v) => Number(v > 38));
const c = y.map((v) => Math.round(v / 5 + ((y.indexOf(v) * 7) % 5)));
const A = { y, b, c, z, G, G2: x }, B = { y, b, c, z, G, X: x };

const close = (got: unknown, want: unknown): void => {
  const flat = (v: unknown): number[] => (Array.isArray(v) ? v.flatMap(flat) : [v as number]);
  const g = flat(got), w = flat(want);
  expect(g.length).toBe(w.length);
  g.forEach((v, i) => (Number.isNaN(w[i]) ? expect(v).toBeNaN() : expect(v).toBeCloseTo(w[i]!, 8)));
};

describe.each([
  ["the variable first", (v: string) => `${v} + G`, (v: string) => `z + ${v} + G`],
  ["the factor first", (v: string) => `G + ${v}`, (v: string) => `G + z + ${v}`],
])("two columns named G2, %s", (_, rhs, outcome) => {
  const same = (f: (d: typeof A, v: string) => unknown): void => close(f(A, "G2"), f(B as never, "X"));

  it("coeftest and coefci", () => {
    same((d, v) => coeftest(lm(`y ~ ${rhs(v)}`, d)).stdError);
    same((d, v) => coefci(lm(`y ~ ${rhs(v)}`, d)).upper);
    same((d, v) => coeftest(glm(`b ~ ${rhs(v)}`, d, { family: "binomial" })).pValue);
    same((d, v) => coeftest(glmNb(`c ~ ${rhs(v)}`, d)).stdError);
    same((d, v) => coeftest(lm(`y ~ ${rhs(v)} + I(2 * ${v})`, d)).stdError);
    same((d, v) => coeftest(lm(`y ~ ${rhs(v)}`, d), { vcov: vcovHC }).stdError);
  });

  it("the mediation of the variable", () => {
    const models = (d: typeof A, v: string) => [lm(`${v} ~ z + G`, d), lm(`y ~ ${outcome(v)}`, d)] as const;
    same((d, v) => { const r = sobelTest(...models(d, v), { treat: "z", mediator: v }); return [r.b, r.sb, r.z]; });
    same((d, v) => {
      setSeed(1);
      const r = mediationMonteCarlo(...models(d, v), { treat: "z", mediator: v, nmc: 100 });
      return [r.indirect, r.direct].map((e) => [e.estimate, e.ci, e.sims]);
    });
    same((d, v) => {
      setSeed(1);
      const r = mediate(...models(d, v), d, { treat: "z", mediator: v, sims: 20, boot: true });
      const e = r as unknown as Record<string, Record<string, number | number[]>>;
      return ["d0", "z0", "tau"].flatMap((k) => (e[k] ? Object.values(e[k]!) : []));
    });
    same((d, v) => {
      setSeed(1);
      const r = moderatedMediation(lm(`${v} ~ z * b + G`, d), lm(`y ~ ${rhs(v)} + z * b + ${v}:b`, d),
        d, { treat: "z", mediator: v, moderator: "b", nmc: 100 }) as unknown as Record<string, { estimate: number; ci: number[] }>;
      return [r.indirectLow!.estimate, r.indirectLow!.ci, r.directHigh!.estimate];
    });
  });
});
