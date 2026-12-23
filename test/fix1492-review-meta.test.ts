// The third reading of 1.49.2 (experiments/review3/meta.md): M6
import { describe, expect, it } from "vitest";
import { metabin } from "../src/meta/metabin.js";
import { metacum, metainf } from "../src/meta/metaextra.js";
import { metagen } from "../src/meta/metagen.js";

describe("the third reading: a pooled fit without a usable study", () => {
  it("M6: metacum and metainf give NaN rows, not an error about an argument that was not given", () => {
    const empty = metagen([NaN, NaN], [1, 1]);
    expect([empty.levelMa, empty.levelPredict, empty.levelHetstat]).toEqual([0.95, 0.95, 0.95]);
    expect(empty["TE.common"]).toBeNaN();
    for (const f of [metacum, metainf]) expect(() => f(empty)).not.toThrow();
    const zero = metabin([0, 0], [10, 10], [0, 0], [10, 10], { sm: "OR", method: "Inverse" });
    for (const f of [metacum, metainf]) expect(() => f(zero)).not.toThrow();
  });
});
