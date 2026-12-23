// A level "2" of a factor G beside a variable G2 gives two columns called G2 in a model matrix. Every result must be that
// of the same data with the variable called v.
import { describe, expect, it } from "vitest";
import { emmeans, emmSummary } from "../src/models/emmeans.js";
import { clm } from "../src/models/clm.js";
import { clmm } from "../src/models/clmm.js";
import { glmer } from "../src/models/glmer.js";
import { glmerPredict, lmerPredict } from "../src/models/mixedPredict.js";
import { lmer } from "../src/models/lmer.js";
import { polr } from "../src/models/polr.js";
import { simulateLmer } from "../src/models/mixedSimulate.js";

const n = 240;
const u = (i: number, k: number): number => ((i * (k * 14 + 11) + k * 5 + Math.floor(i / 47) * 13) % 47) / 23 - 1;
const g = Array.from({ length: n }, (_, i) => `s${i % 20}`);
const G = Array.from({ length: n }, (_, i) => String(1 + (Math.floor(i / 20) % 2)));
const x = Array.from({ length: n }, (_, i) => 3 + 1.7 * u(i, 1));
const y = x.map((t, i) => 1 + 0.5 * t + (G[i] === "2" ? 0.4 + u(i % 20, 3) : 0) + 1.3 * u(i % 20, 4) + 0.6 * u(i % 20, 5) * (t - 3) + 0.9 * u(i, 6));
const level = y.map((t) => (t < 2 ? "a" : t < 3.2 ? "b" : "c"));
const event = y.map((t) => (t > 2.6 ? 1 : 0));
const data = (name: string) => ({ y, level, event, G, g, [name]: x });
const close = (a: readonly number[], b: readonly number[]): void => {
  expect(a.length).toBe(b.length);
  a.forEach((v, i) => { if (v !== b[i]) expect(Math.abs(v - b[i]!)).toBeLessThan(1e-9); });
};

describe("a level and a variable that give one column name", () => {
  const models: [string, (name: string) => object][] = [
    ["lmer", (v) => lmer(`y ~ G + ${v} + (1 | g)`, data(v))],
    ["lmer, rank deficient", (v) => lmer(`y ~ G + ${v} + I(2 * ${v}) + (1 | g)`, data(v))],
    ["glmer", (v) => glmer(`event ~ G + ${v} + (1 | g)`, data(v), { family: "binomial" })],
    ["clm", (v) => clm(`level ~ G + ${v}`, data(v))],
    ["clmm", (v) => clmm(`level ~ G + ${v} + (1 | g)`, data(v))],
    ["polr", (v) => polr(`level ~ G + ${v}`, data(v))],
  ];
  it.each(models)("emmeans of %s", (_, fit) => {
    const [clash, plain] = ["G2", "v"].map((v) => emmSummary(emmeans(fit(v), "~ G")));
    expect(clash!.columns).toEqual(plain!.columns);
    for (const c of clash!.columns.slice(1)) close(clash!.data[c] as number[], plain!.data[c] as number[]);
  });

  it("predictions of lmer and glmer, on the data and on new data", () => {
    const at = (v: string) => {
      const newdata = { [v]: [1, 2, 4], G: ["1", "2", "2"], g: ["s0", "s1", "s2"] };
      const a = lmer(`y ~ G + ${v} + (1 | g)`, data(v)), b = glmer(`event ~ G + ${v} + (1 | g)`, data(v), { family: "binomial" });
      return [lmerPredict(a).fit, lmerPredict(a, { newdata, seFit: true }).fit, lmerPredict(a, { newdata, seFit: true }).seFit!, glmerPredict(b, { newdata }).fit];
    };
    const [clash, plain] = [at("G2"), at("v")];
    clash.forEach((c, i) => close(c, plain[i]!));
  });

  it("reForm selects the variable, not the level", () => {
    for (const random of ["(G | g) + (0 + V | g)", "(G + V | g)"]) {
      const at = (v: string): number[][] => {
        const fit = lmer(`y ~ G + V + ${random}`.replaceAll("V", v), data(v));
        return [`~ (0 + ${v} | g)`, "~ (G | g)"].map((reForm) => lmerPredict(fit, { reForm }).fit);
      };
      const [clash, plain] = [at("G2"), at("v")];
      clash.forEach((c, i) => close(c, plain[i]!));
      // (a conditional simulation's mean is that prediction: the same draws)
      const draw = (v: string) => simulateLmer(lmer(`y ~ G + V + ${random}`.replaceAll("V", v), data(v)), { nsim: 1, seed: 3, reForm: `~ (0 + ${v} | g)` } as never);
      expect(JSON.stringify(draw("G2"))).toBe(JSON.stringify(draw("v")));
    }
  });
});
