// 1.46.0 (a): the shared helper of the `levels` option (src/internal/levels.ts) and the model frames' matching of
// given levels (briefs/levels/design-a-levels.ja.md, sections 1 and 2).
import { describe, expect, it } from "vitest";
import { applyLevels, checkLevelsKeys, levelKey, LevelsError, levelsOf, orderedLevels } from "../src/internal/levels.js";
import { modelFrame } from "../src/models/modelFrame.js";

function thrown(f: () => unknown): LevelsError {
  try {
    f();
  } catch (e) {
    expect(e).toBeInstanceOf(LevelsError);
    expect(e).toBeInstanceOf(RangeError);
    return e as LevelsError;
  }
  throw new Error("no error");
}

describe("levelKey (R's as.character)", () => {
  it("writes numbers with 15 digits, booleans as TRUE/FALSE, strings as they are", () => {
    expect(levelKey(1)).toBe("1");
    expect(levelKey(0.1 + 0.2)).toBe("0.3");
    expect(levelKey(1e15)).toBe("1e+15");
    expect(levelKey(true)).toBe("TRUE");
    expect(levelKey(false)).toBe("FALSE");
    expect(levelKey("dead")).toBe("dead");
    expect(levelKey(Infinity)).toBe("Inf");
  });
  it("makes null, undefined, NaN and the empty string missing (\"\" only with levels)", () => {
    expect(levelKey(null)).toBeNull();
    expect(levelKey(undefined)).toBeNull();
    expect(levelKey(NaN)).toBeNull();
    expect(levelKey("")).toBeNull();
    expect(levelKey("", false)).toBe("");
    expect(levelKey({})).toBeUndefined();
  });
});

describe("applyLevels", () => {
  it("codes a binary input [0 value, 1 value] with strings, numbers and booleans", () => {
    expect(applyLevels(["alive", "dead", null, "dead", ""], ["alive", "dead"], { fn: "f", name: "status", binary: true }).codes)
      .toEqual([0, 1, NaN, 1, NaN]);
    expect(applyLevels([2, 1, 1, NaN], [2, 1], { fn: "f", name: "y", binary: true }).codes).toEqual([0, 1, 1, NaN]);
    expect(applyLevels([true, false, undefined], [true, false], { fn: "f", name: "tr", binary: true }).codes).toEqual([0, 1, NaN]);
    // true and "TRUE", 1 and "1" are one value
    expect(applyLevels([true, false], ["FALSE", "TRUE"], { fn: "f", name: "tr", binary: true }).codes).toEqual([1, 0]);
    expect(applyLevels(["1", "0"], [0, 1], { fn: "f", name: "y", binary: true }).codes).toEqual([1, 0]);
    expect(applyLevels(Float64Array.from([0.3, 0.1 + 0.2, 1]), [1, 0.3], { fn: "f", name: "y", binary: true }).codes).toEqual([1, 1, 0]);
  });
  it("orders a categorical input and returns the texts of the levels", () => {
    const r = applyLevels(["b", "c", "a", null], ["c", "a", "b"], { fn: "f", name: "g" });
    expect(r.codes).toEqual([2, 0, 1, NaN]);
    expect(r.levels).toEqual(["c", "a", "b"]);
    expect(orderedLevels([10, 2, 1], { g: [10, 1, 2] }, { fn: "f", name: "g" })).toEqual({ labels: ["10", "2", "1"], order: ["10", "1", "2"] });
    expect(orderedLevels([10, 2, 1], { other: [1] }, { fn: "f", name: "g" })).toBeUndefined();
  });
  it("rejects a value not among the levels, naming the values and their rows", () => {
    const e = thrown(() => applyLevels(["alive", "dead", "lost", "lost", "unknown"], ["alive", "dead"], { fn: "survfit", name: "status", binary: true, survival: true }));
    expect(e.messageId).toBe("levels.unlisted");
    expect(e.message).toBe(
      'survfit: \'status\' has values not among levels ["alive", "dead"]: "lost" (2 rows), "unknown" (1 row).\n' +
        "List every value in levels: { status: [<0 value>, <1 value>] }, or make the others missing (null).\n" +
        "With more than two kinds of event, see cuminc or crr.",
    );
    expect(e.params).toMatchObject({ fn: "survfit", name: "status", found: [{ value: "lost", rows: 2 }, { value: "unknown", rows: 1 }] });
    // more than five: the first five and the number of the others
    const m = thrown(() => applyLevels([1, 2, 3, 4, 5, 6, 7, 8], [1, 2], { fn: "f", name: "pilot.status", binary: true }));
    expect(m.message).toContain("3 (1 row), 4 (1 row), 5 (1 row), 6 (1 row), 7 (1 row), and 1 more value.");
    expect(m.message).toContain('{ "pilot.status": [<0 value>, <1 value>] }');
    expect(m.message).not.toContain("cuminc");
  });
  it("rejects bad lists: duplicates, a binary list not of two, a missing value, not an array, empty", () => {
    expect(thrown(() => applyLevels([1], [1, "1"], { fn: "f", name: "g" })).messageId).toBe("levels.duplicated");
    expect(thrown(() => applyLevels([1], [true, "TRUE"], { fn: "f", name: "g" })).messageId).toBe("levels.duplicated");
    expect(thrown(() => applyLevels([1], [0, 1, 2], { fn: "f", name: "y", binary: true })).messageId).toBe("levels.binaryCount");
    expect(thrown(() => applyLevels([1], [1], { fn: "f", name: "y", binary: true })).messageId).toBe("levels.binaryCount");
    expect(thrown(() => applyLevels([1], [1, null], { fn: "f", name: "y", binary: true })).messageId).toBe("levels.missingLevel");
    expect(thrown(() => applyLevels([1], [1, NaN], { fn: "f", name: "y", binary: true })).messageId).toBe("levels.missingLevel");
    expect(thrown(() => applyLevels([1], ["", "a"], { fn: "f", name: "y", binary: true })).messageId).toBe("levels.missingLevel");
    expect(thrown(() => applyLevels([1], "a", { fn: "f", name: "g" })).messageId).toBe("levels.notArray");
    expect(thrown(() => applyLevels([1], [], { fn: "f", name: "g" })).messageId).toBe("levels.empty");
  });
  it("rejects values of mixed kinds and an input with only missing values", () => {
    expect(thrown(() => applyLevels([0, "1"], [0, 1], { fn: "f", name: "y", binary: true })).messageId).toBe("levels.mixedTypes");
    expect(thrown(() => applyLevels([true, 1], [0, 1], { fn: "f", name: "y", binary: true })).messageId).toBe("levels.mixedTypes");
    expect(thrown(() => applyLevels([null, NaN, ""], [0, 1], { fn: "f", name: "y", binary: true })).messageId).toBe("levels.allMissing");
  });
  it("checks the option itself and its keys", () => {
    expect(levelsOf(undefined, "g", "f")).toBeUndefined();
    expect(levelsOf({ g: undefined }, "g", "f")).toBeUndefined();
    expect(thrown(() => levelsOf(["a", "b"], "g", "f")).messageId).toBe("levels.notObject");
    expect(thrown(() => checkLevelsKeys({ stauts: [0, 1] }, ["status", "group"], "survfit")).message)
      .toBe("survfit: unknown key 'stauts' in levels (known: status, group)");
    expect(() => checkLevelsKeys({ status: [0, 1] }, ["status", "group"], "survfit")).not.toThrow();
    expect(thrown(() => checkLevelsKeys(null, ["status"], "survfit")).messageId).toBe("levels.notObject");
  });
});

describe("modelFrame: given levels of numbers and booleans (the types widened, the meaning kept)", () => {
  const data = { y: [1, 2, 3, 4, 5], g: [0.1 + 0.2, 1, 1, 0.3, 2], b: [true, false, true, false, true], s: ["a", "", "b", "a", "b"] };
  it("matches numbers by their 15-digit text and booleans as TRUE/FALSE", () => {
    const f = modelFrame(data, ["y", "g", "b"], { levels: { g: [1, 0.3, 2], b: [true, false] } });
    expect(f.variables[1]).toEqual({ kind: "factor", levels: ["1", "0.3", "2"], codes: [1, 0, 0, 1, 2] });
    expect(f.variables[2]).toEqual({ kind: "factor", levels: ["TRUE", "FALSE"], codes: [0, 1, 0, 1, 0] });
    // the same as the strings
    expect(modelFrame(data, ["y", "g", "b"], { levels: { g: ["1", "0.3", "2"], b: ["TRUE", "FALSE"] } })).toEqual(f);
  });
  it("makes an empty string missing when levels are given, and rejects it as a level", () => {
    expect(modelFrame(data, ["y", "s"], { levels: { s: ["b", "a"] } }).rows).toEqual([0, 2, 3, 4]);
    expect(() => modelFrame(data, ["y", "s"], { levels: { s: ["b", "a", ""] } })).toThrow(/missing value/);
    // without levels "" is a level of its own, as before
    expect(modelFrame(data, ["y", "s"]).variables[1]).toEqual({ kind: "factor", levels: ["", "a", "b"], codes: [1, 0, 2, 1, 2] });
  });
});
