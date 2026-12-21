// qccGroups with a missing sample id (1.46.0): NaN is missing, as null (R's NA): the contract audit's null-vs-nan found
// a NaN id counted as a group of its own while null left the row out (experiments/levels146/08-contract,
// experiments/levels146-log.md). R's values: experiments/levels146/09-fixes/04-qcc-groups.txt (R's NA; R makes its
// NaN a group "NaN", D1494).
import { describe, expect, it } from "vitest";
import { qccGroups } from "../src/index.js";

const x = [10, 20, 30, 40, 50, 60];

describe("qccGroups: a missing sample id leaves its observation out (1.46.0)", () => {
  it("NaN, null and undefined as R's NA: the same groups (R: rows 1, 2, 3; 10 50 / 30 40 / 60 NA)", () => {
    const r = { names: ["1", "2", "3"], groups: [[10, 50], [30, 40], [60, NaN]] };
    expect(qccGroups(x, [1, NaN, 2, 2, 1, 3])).toEqual(r);
    expect(qccGroups(x, [1, null, 2, 2, 1, 3] as never)).toEqual(r);
    expect(qccGroups(x, [1, undefined, 2, 2, 1, 3] as never)).toEqual(r);
    expect(qccGroups(x, ["a", NaN, "b", "b", "a", "c"])).toEqual({ ...r, names: ["a", "b", "c"] });
    // NA and NaN together (R: NaN a group of its own; here both left out)
    expect(qccGroups(x, [1, null, 2, NaN, 1, 3] as never)).toEqual({ names: ["1", "2", "3"], groups: [[10, 50], [30, NaN], [60, NaN]] });
  });

  it("a missing value of the data stays in its sample; with a missing id the row goes (R's values)", () => {
    const d = [10, NaN, 30, 40, 50, 60];
    expect(qccGroups(d, [1, 1, 2, 2, 1, 3])).toEqual({ names: ["1", "2", "3"], groups: [[10, NaN, 50], [30, 40, NaN], [60, NaN, NaN]] });
    expect(qccGroups(d, [1, NaN, 2, 2, 1, 3])).toEqual({ names: ["1", "2", "3"], groups: [[10, 50], [30, 40], [60, NaN]] });
    expect(qccGroups(d, [1, NaN, 2, 2, 1, 3])).toEqual(qccGroups(d, [1, null, 2, 2, 1, 3] as never));
  });

  it("a sample whose only id is missing is gone (R: rows 1, 2)", () => {
    expect(qccGroups(x, [1, 1, 2, 2, 1, NaN])).toEqual({ names: ["1", "2"], groups: [[10, 20, 50], [30, 40, NaN]] });
  });
});
