// R's warnings in the results of mediate and rmaGlmm (1.34.0; briefs/check-2026-12.ja.md, "追加: 組 B・meta・C2"):
// mediate keeps the warnings of the models given, as the other causal functions, without passing them again; rmaGlmm
// gives none of its inner glm fits' warnings, as R's rma.glmm (experiments/check134-meta2-log.md, 2: R gave none on the
// inputs where those fits warn).
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { lm, setSeed, setWarningHandler } from "../src/index.js";
import { mediate } from "../src/entries/causal.js";
import { rmaGlmm, type RmaGlmmModel, type RmaGlmmOptions } from "../src/entries/tests.js";

afterEach(() => {
  setWarningHandler(null);
});

/** The handler's calls during f, as "source: message" */
function handled(f: () => unknown): string[] {
  const seen: string[] = [];
  setWarningHandler((message, source) => {
    seen.push(`${source}: ${message}`);
  });
  f();
  setWarningHandler(null);
  return seen;
}

describe("mediate: the models' warnings in the result, not passed again", () => {
  const data = {
    X: [0, 0, 0, 0, 0, 1, 1, 1, 1, 1], C: [1.2, -0.4, 0.3, 0.8, -1.1, 0.5, -0.2, 1.4, -0.7, 0.1],
    M: [1.1, 0.4, 0.9, 1.6, 0.2, 1.9, 1.3, 2.6, 1.0, 1.8],
  };
  // an outcome that the model fits exactly: lm's "essentially perfect fit" warning
  const exact = { ...data, Y: data.X.map((x, i) => 1 + 2 * x + 0.5 * data.M[i]! + data.C[i]!) };
  it("keeps them before its own, each once", () => {
    const mm = lm("M ~ X + C", exact), my = lm("Y ~ X + M + C", exact);
    expect(my.warnings).toEqual(["essentially perfect fit: summary may be unreliable"]);
    setSeed(1);
    let r: ReturnType<typeof mediate> | undefined;
    expect(handled(() => { r = mediate(mm, my, exact, { treat: "X", mediator: "M", sims: 20 }); })).toEqual([]);
    expect(r!.warnings).toEqual(my.warnings);
    // with its own warning after them, which alone is passed
    setSeed(1);
    expect(handled(() => { r = mediate(mm, my, exact, { treat: "X", mediator: "M", sims: 20, boot: true, robustSE: true }); }))
      .toEqual(["mediate: 'robustSE' is ignored for nonparametric bootstrap"]);
    expect(r!.warnings).toEqual([...my.warnings, "'robustSE' is ignored for nonparametric bootstrap"]);
  });
  it("none when the models have none", () => {
    const y = { ...data, Y: [2.0, 1.1, 1.5, 2.4, 0.8, 3.1, 2.2, 3.9, 1.9, 2.8] };
    setSeed(1);
    expect(mediate(lm("M ~ X + C", y), lm("Y ~ X + M + C", y), y, { treat: "X", mediator: "M", sims: 20 }).warnings).toEqual([]);
  });
});

describe("rmaGlmm: no warnings of its inner glm fits, as R's rma.glmm (experiments/check134-meta2-b.json)", () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const R = JSON.parse(readFileSync(new URL("../experiments/check134-meta2-b.json", import.meta.url), "utf8")) as { fits: Record<string, any> };
  const cases: Record<string, RmaGlmmOptions> = {
    orZero: { measure: "OR", ai: [0, 6, 3, 10, 2], bi: [50, 44, 27, 50, 18], ci: [5, 8, 1, 15, 4], di: [45, 32, 29, 45, 16] },
    orZero2: { measure: "OR", ai: [0, 6, 3, 10, 0], bi: [50, 44, 27, 50, 20], ci: [5, 8, 0, 15, 4], di: [45, 32, 30, 45, 16] },
    orAll: { measure: "OR", ai: [50, 6, 3, 10, 2], bi: [0, 44, 27, 50, 18], ci: [45, 8, 1, 15, 4], di: [5, 32, 29, 45, 16] },
    ploZero: { measure: "PLO", xi: [0, 5, 10, 3, 8], ni: [20, 30, 40, 25, 35] },
    ploAll: { measure: "PLO", xi: [20, 5, 10, 3, 8], ni: [20, 30, 40, 25, 35] },
    irlnZero: { measure: "IRLN", xi: [0, 5, 10, 3, 8], ti: [100, 300, 400, 250, 350] },
    irrZero: { measure: "IRR", x1i: [0, 5, 10, 3, 8], t1i: [100, 300, 400, 250, 350], x2i: [4, 7, 12, 0, 9], t2i: [100, 300, 400, 250, 350] },
  };
  it("the models with fixed study effects or conditional on the margins: R's warnings (none) and estimates", () => {
    let n = 0;
    for (const [name, o] of Object.entries(cases)) for (const model of ["UM.FS", "CM.AL", "CM.EL"] as RmaGlmmModel[]) for (const method of ["ML", "EE"] as const) {
      const r = R.fits[`${name} ${model} ${method}`];
      if (r === undefined || r.error !== undefined) continue; // (single groups: UM.FS only; R's CM.EL ML failed for orZero)
      const seen = handled(() => {
        // (R's single groups were fitted without model: experiments/check134-meta2-b.R; with it metafor warns that the
        // argument is not relevant, as rStats.js from 1.35.1)
        const f = rmaGlmm({ ...o, ...(o.measure === "OR" || o.measure === "IRR" ? { model } : {}), method });
        expect(f.warnings, `${name} ${model} ${method}`).toEqual(r.warnings);
        expect(Math.abs(f.beta[0]! - [r.beta].flat()[0]), `${name} ${model} ${method}`).toBeLessThan(1e-4); // (R's optimisers stop short of the maximum)
      });
      expect(seen).toEqual([]);
      n++;
    }
    expect(n).toBe(29);
  });
});
