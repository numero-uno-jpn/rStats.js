// contrast's and pairs' simple = "each" (1.47.0 W4): the simple contrasts of each variable within the levels of the
// others, bound into one grid as emmeans' data frame of its list of them; each part's by groups stay its families, the
// notes of only some parts follow "The following messages apply only to some rows:". R's values:
// experiments/w147/w4/14-contrast-simple-each-values.R (.txt), deterministic data (y printed there).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrast, emmConfint, emmeans, emmSummary, pairs, type EmmSummary } from "../src/entries/emmeans.js";
import { lm } from "../src/entries/tests.js";

const TXT = readFileSync("experiments/w147/w4/14-contrast-simple-each-values.txt", "utf8").split("\n");
/** R's blocks: "---- label", then "name: [json]" lines and "printed notes: a || b" */
function rBlocks(): Map<string, { fields: Record<string, (number | string)[]>; notes: string[] }> {
  const out = new Map<string, { fields: Record<string, (number | string)[]>; notes: string[] }>();
  let cur: { fields: Record<string, (number | string)[]>; notes: string[] } | undefined;
  for (const line of TXT) {
    const head = /^---- (.*?)\s*$/.exec(line);
    if (head !== null) {
      cur = { fields: {}, notes: [] };
      out.set(head[1]!, cur);
      continue;
    }
    if (cur === undefined) continue;
    const notes = /^printed notes: (.*?)\s*$/.exec(line);
    if (notes !== null) {
      cur.notes = notes[1] === "(none)" ? [] : notes[1]!.split(/\s*\|\|\s*/).map((s) => s.trim()).filter((s) => s !== "" && s !== "NA");
      continue;
    }
    const f = /^([\w.]+): (\[.*\])\s*$/.exec(line);
    if (f !== null) cur.fields[f[1]!] = JSON.parse(f[2]!.replaceAll("NaN", "null")).map((v: unknown) => v ?? NaN);
  }
  return out;
}
const R = rBlocks();
const Y = JSON.parse(/^y: (\[.*\])/.exec(TXT.find((l) => l.startsWith("y: "))!)![1]!) as number[];
// expand.grid(A, B, C, r = 1:3): A fastest
const D: Record<string, (string | number)[]> = { A: [], B: [], C: [], y: Y };
for (let r = 0; r < 3; r++) for (const c of ["c1", "c2"]) for (const b of ["b1", "b2"]) for (const a of ["a1", "a2", "a3"]) {
  D.A!.push(a);
  D.B!.push(b);
  D.C!.push(c);
}

function expectLike(label: string, s: EmmSummary): void {
  const r = R.get(label)!;
  expect(s.columns).toEqual(r.fields.cols);
  for (const [k, v] of Object.entries(r.fields)) {
    if (k === "cols") continue;
    const js = s.data[k]!;
    expect(js, k).toHaveLength(v.length);
    v.forEach((x, i) => {
      if (typeof x === "string") expect(js[i], `${k}[${i}]`).toBe(x);
      else expect(js[i] as number, `${k}[${i}]`).toBeCloseTo(x, 9);
    });
  }
  // (R's printed notes of the bound data frame)
  expect(s.messages).toEqual(r.notes);
}

describe("contrast and pairs with simple = \"each\"", () => {
  const fit2 = lm("y ~ A * B", D);
  const e2 = emmeans(fit2, "~ A * B");
  it("pairs: the parts of A (by B) and of B (by A), \".\" in the other's columns; tukey within each part's families", () => {
    expectLike("pairs each", emmSummary(pairs(e2, { simple: "each" })));
  });
  it("eff: the notes of each part (fdr for 3 and for 2 tests) listed as applying only to some rows", () => {
    expectLike("contrast eff each", emmSummary(contrast(e2, "eff", { simple: "each" })));
  });
  it("trt.vs.ctrl with adjust holm", () => {
    expectLike("contrast trt.vs.ctrl each holm", emmSummary(contrast(e2, "trt.vs.ctrl", { simple: "each", adjust: "holm" })));
  });
  it("interaction contrasts: each part's label column, \".\" in the other's", () => {
    expectLike("interaction pairwise each", emmSummary(contrast(e2, "pairwise", { interaction: "pairwise", simple: "each" })));
  });
  it("the intervals (confint): the common note, then those of some rows", () => {
    expectLike("confint pairs each", emmConfint(pairs(e2, { simple: "each" })));
  });
  it("three variables: the by columns in order of appearance (B, C, then A)", () => {
    const e3 = emmeans(lm("y ~ A * B * C", D), "~ A * B * C");
    expectLike("3 pairs each", emmSummary(pairs(e3, { simple: "each" })));
  });
  it("one variable: its contrasts, with their own notes", () => {
    expectLike("1 pairs each", emmSummary(pairs(emmeans(fit2, "A"), { simple: "each" })));
  });
  it("by is ignored with simple (as emmeans); a summary's by gives one family per its groups, without the parts' notes", () => {
    const a = emmSummary(pairs(e2, { simple: "each", by: "A" }));
    expect(a.data["p.value"]).toEqual(emmSummary(pairs(e2, { simple: "each" })).data["p.value"]);
    const s = emmSummary(pairs(e2, { simple: "each" }), { by: null, adjust: "bonferroni" });
    expect(s.messages).toEqual(["P value adjustment: bonferroni method for 9 tests"]);
  });
  it("\"all\" (not documented by emmeans) and a name that is not a variable are errors; a variable named each is one", () => {
    expect(() => pairs(e2, { simple: "all" })).toThrow(/'all' in 'simple' is not a variable of the grid/);
    expect(() => pairs(e2, { simple: "Z" })).toThrow(/'Z' in 'simple' is not a variable of the grid/);
    const d2 = { y: Y, each: D.A!, B: D.B! };
    const g = emmeans(lm("y ~ each * B", d2), "~ each * B");
    expect(emmSummary(pairs(g, { simple: "each" })).columns).toEqual(["contrast", "B", "estimate", "SE", "df", "t.ratio", "p.value"]);
  });
  it("a contrast of the bound grid is a grid of its own (no parts)", () => {
    const c = contrast(pairs(e2, { simple: "each" }), "identity", { by: null });
    expect(c.simpleParts).toBeUndefined();
  });
});
