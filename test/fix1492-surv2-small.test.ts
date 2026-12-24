import { describe, expect, it } from "vitest";
import { metagen, survdiff } from "../src/index.js";
import { polr, polrPredict } from "../src/models/polr.js";

describe("results say how they were computed", () => {
  it("survdiff reports its rho", () => {
    const t = [1, 2, 3, 4, 5, 6], e = [1, 1, 0, 1, 1, 1], g = [1, 2, 1, 2, 1, 2];
    expect(survdiff(t, e, g).rho).toBe(0);
    expect(survdiff(t, e, g, { rho: 1 }).rho).toBe(1);
  });
  it("metagen counts a seTE of 0 as an invalid value, not a missing one", () => {
    const reasons = JSON.stringify(metagen([0.1, 0.5, 0.2], [0.1, 0, 0.3]).dataUsage);
    expect(reasons).toContain("invalidValue");
    expect(reasons).not.toContain("\"missing\"");
  });
  it("polrPredict takes newdata with the column of a factor() term", () => {
    const dose = Array.from({ length: 60 }, (_, i) => (i % 3) + 1);
    const y = dose.map((d, i) => ["a", "b", "c"][(d + (i % 5 > 2 ? 1 : 0) + (i % 7 === 0 ? 2 : 0)) % 3]!);
    const fit = polr("y ~ factor(dose)", { y, dose });
    const rows = (polrPredict(fit, { newdata: { dose: [1, 3] }, type: "probs" } as never) as unknown as { values: number[][] }).values;
    expect(rows).toHaveLength(2);
    rows.forEach((r) => expect(r.reduce((a, v) => a + v, 0)).toBeCloseTo(1, 12));
  });
});
