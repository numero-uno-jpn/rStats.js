import { describe, expect, it } from "vitest";
import { glmer, glmerAnova, lmer, lmerAnova, lmerContest, lmerSummary } from "../src/entries/mixed.js";

const g = Array.from({ length: 40 }, (_, i) => `g${i % 8}`), x = g.map((_, i) => (i * 7) % 11);
const y = x.map((v, i) => 0.4 * v + (i % 8) + ((i * 13) % 5)), b = x.map((v, i) => Number((v + ((i * 13) % 9)) % 3 > 0));
const data = { y, x, g, b };
const none = null as unknown as undefined;

describe("null as the options of the mixed models is no options", () => {
  it("lmer, glmer and the functions of their fits", () => {
    const f = lmer("y ~ x + (1 | g)", data), h = glmer("b ~ x + (1 | g)", data, { family: "binomial" });
    expect(lmer("y ~ x + (1 | g)", data, none).fixef).toEqual(f.fixef);
    // (without a family glmer is gaussian, the error of the call without options)
    expect(() => glmer("b ~ x + (1 | g)", data, none)).toThrow("use lmer");
    for (const [a, c] of [[lmerSummary(f, none), lmerSummary(f)], [lmerAnova(f, none), lmerAnova(f)], [lmerContest(f, [0, 1], none), lmerContest(f, [0, 1])], [glmerAnova(h, none), glmerAnova(h)]]) expect(JSON.stringify(a)).toBe(JSON.stringify(c));
  });
});
