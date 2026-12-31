// 1.52.2: rCode tells where the two-sided p-value of an exact test differs from R's (D1764). R's p-values: R 4.6.2,
// experiments/exact-ties-1521/rcode-notes.R
import { describe, expect, it } from "vitest";
import { rCode, ref } from "../src/entries/r-code.js";

const tie = (name: string, ...args: unknown[]): string => {
  const n = rCode(name, args).notes.filter((v) => v.difference === "D1764");
  expect(n.length).toBeLessThanOrEqual(1);
  return n.length === 0 ? "none" : /With these data/.test(n[0]!.message) ? "larger" : "can be larger";
};

describe("rCode: the note on the outcomes that R counts in addition", () => {
  const table = [[82, 83], [177, 260]], strata = [[[15, 41], [20, 26]], [[10, 26], [9, 13]]];
  it("is given where R's p-value is larger", () => {
    expect(tie("fisherTest", table)).toBe("larger");
    expect(tie("binomTest", 1174, 3446, { p: 0.325 })).toBe("larger");
    expect(tie("binomTest", [1174, 2272], { p: 0.325 })).toBe("larger");
    expect(tie("poissonTest", 96, { r: 117.3427 })).toBe("larger");
    expect(tie("mantelhaenTest", strata, { exact: true })).toBe("larger");
    expect(tie("oddsRatio", table, { method: "wald" })).toBe("larger");
  });
  it("is not given where the p-values are the same", () => {
    expect(tie("fisherTest", [[3, 1], [1, 3]])).toBe("none");
    expect(tie("fisherTest", [[3, 1, 2], [1, 3, 4]])).toBe("none");
    expect(tie("fisherTest", table, { alternative: "less" })).toBe("none");
    expect(tie("fisherTest", table, { midp: true })).toBe("none");
    expect(tie("binomTest", 7, 20)).toBe("none");
    expect(tie("binomTest", 1174, 3446, { p: 0.325, alternative: "g" })).toBe("none");
    expect(tie("poissonTest", [11, 23], { T: [800, 3011] })).toBe("none");
    expect(tie("mantelhaenTest", strata)).toBe("none");
  });
  it("says that it can be, where the data are an R expression", () => {
    expect(tie("fisherTest", ref("tab"))).toBe("can be larger");
    expect(tie("binomTest", ref("x"), 20)).toBe("can be larger");
    expect(tie("poissonTest", 5, { T: ref("days") })).toBe("can be larger");
    expect(tie("mantelhaenTest", ref("tab"), { exact: true })).toBe("can be larger");
  });
  it("the note on the odds ratio says that the p-value is the same only where it is", () => {
    const text = (t: unknown): string => rCode("fisherTest", [t]).notes.find((n) => n.difference === "D0061")!.message;
    expect(text([[3, 1], [1, 3]])).toMatch(/The p-value is the same\.$/);
    expect(text(table)).not.toMatch(/p-value is the same/);
  });
});
