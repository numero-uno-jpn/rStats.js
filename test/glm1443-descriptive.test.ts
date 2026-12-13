import { describe, expect, it } from "vitest";
import * as T from "../src/api-reference.js";

describe("descriptive1", () => {
  it("G2: hist rejects an unknown breaks rule like R's match.arg", () => {
    expect(() => T.hist([1, 2, 3, 4, 5, 6], { breaks: "Bogus" as never })).toThrow(/'arg' should be one of/);
    expect(T.hist([1, 2, 3, 4, 5, 6], { breaks: "FD" }).counts).toEqual([2, 2, 2]);
  });

  it("H4: mad with a null option is NA, not the default", () => {
    expect(T.mad([1, 2, 3], { center: null as never })).toBeNaN();
    expect(T.mad([1, 2, 3], { constant: null as never })).toBeNaN();
    expect(T.mad([1, 2, 3])).toBeCloseTo(1.4826);
  });
});

describe("descriptive2", () => {
  it("G2: rank validates tiesMethod (match.arg) and allows abbreviations", () => {
    expect(T.rank([1, 2, 2], { tiesMethod: "first" })).toEqual([1, 2, 3]);
    expect(() => T.rank([1, 2, 2], { tiesMethod: "second" as never })).toThrow(/'arg' should be one of/);
    expect(T.rank([1, 2, 2], { tiesMethod: "f" as never })).toEqual([1, 2, 3]);
  });

  it("G3: rank with naLast null removes the missing values (R's na.last = NA)", () => {
    expect(T.rank([1, NaN, 2], { naLast: null as never })).toEqual([1, 2]);
  });

  it("G5: table with useNA null errors as R's match.arg does", () => {
    expect(() => T.table([1, 2], { useNA: null as never })).toThrow(/'arg' must be NULL or a character vector/);
  });

  it("G6: tabulate with nbins null errors like a NaN nbin", () => {
    expect(() => T.tabulate([1, 2, 2], { nbins: null as never })).toThrow(/missing value where TRUE\/FALSE needed/);
  });

  it("H2: cut treats a one-element breaks array as the number of intervals", () => {
    expect(T.cut([1, 2, 3], [3])).toEqual([1, 2, 3]);
  });
});
