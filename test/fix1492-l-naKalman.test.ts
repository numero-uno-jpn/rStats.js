import { describe, expect, it } from "vitest";
import { naKalman, structTS, tsSmooth } from "../src/entries/timeseries.js";
import { setWarningHandler } from "../src/internal/warnings.js";

const N = NaN;
const A = [N, 5, 7, 8, N, 12, 11, 13, 15, 14, N, 18, 17, 21];
const B = [N, N, 5, 7, 8, 12, 11, 13, 15, 14, 18, 17, 21, N];
const C = [5, 7, N, 8, 12, 11, N, N, 15, 14, 18, N, 17, 21];

/** The values filled in, at the missing positions */
const filled = (x: readonly number[], out: readonly number[]): number[] => out.filter((_, i) => Number.isNaN(x[i]!));

function close(got: readonly number[], want: readonly number[], rel: number): void {
  expect(got.length).toBe(want.length);
  want.forEach((w, i) => expect(Math.abs(got[i]! - w)).toBeLessThanOrEqual(rel * Math.abs(w)));
}

describe("naKalman", () => {
  // imputeTS 3.4, R 4.5.2: the request's table (claude-code-work #13)
  it.each([
    ["A", A, "trend", [5.82833022, 9.35193073, 16.19395836]],
    ["B", B, "trend", [5.31991869, 5.69047864, 21.67576201]],
    ["C", C, "trend", [8.79272547, 12.61483677, 13.57467343, 17.42556455]],
    ["A", A, "level", [5.00261223, 9.96424701, 16.00123313]],
    ["B", B, "level", [5.01207812, 5.10872895, 20.60216614]],
    ["C", C, "level", [7.69896966, 12.43689748, 13.55498368, 17.49697884]],
  ] as const)("series %s, type %#: na_kalman's values", (_, x, type, want) => {
    close(filled(x, naKalman(x, { type })), want, 1e-7);
  });

  it("the default type is trend without a season, and observed values are as given", () => {
    expect(naKalman(A)).toEqual(naKalman(A, { type: "trend" }));
    naKalman(A).forEach((v, i) => { if (!Number.isNaN(A[i]!)) expect(v).toBe(A[i]); });
    expect(filled(C, naKalman(C))).toEqual(filled(C, tsSmooth(structTS(C)).level!));
  });

  it("structTS still refuses a missing first value", () => {
    expect(() => structTS(A)).toThrow("the first value of the time series must not be missing");
  });

  it("BSM: level plus season", () => {
    const y = [N, 8, 12, 9, 6, 9, N, 10, 8, 10, 14, 11, 9, 12, 15, 13, 10, N, 17, N];
    const z = y.slice();
    z[0] = 8;
    const s = tsSmooth(structTS(z, { frequency: 4 }));
    const out = naKalman(y, { frequency: 4 });
    expect(out).toEqual(y.map((v, i) => (Number.isNaN(v) ? s.level![i]! + s.sea![i]! : v)));
    expect(out.every(Number.isFinite)).toBe(true);
  });

  it("units and origin of the values", () => {
    const base = filled(B, naKalman(B));
    for (const [k, c] of [[1e6, 0], [1e-6, 0], [1, 1e6], [1e150, 0], [1e-150, 0]] as const) {
      const x = B.map((v) => v * k + c);
      close(filled(x, naKalman(x)).map((v) => (v - c) / k), base, 1e-6);
    }
  });

  it("null is missing, typed arrays are taken", () => {
    expect(naKalman(A.map((v) => (Number.isNaN(v) ? null : v)) as unknown as number[])).toEqual(naKalman(A));
    expect(naKalman(Float64Array.from(A) as unknown as number[])).toEqual(naKalman(A));
  });

  it("long gaps at both ends are filled", () => {
    const x = [...new Array<number>(30).fill(N), 3, 5, 4, 6, ...new Array<number>(30).fill(N)];
    for (const type of ["level", "trend"] as const) expect(naKalman(x, { type }).every(Number.isFinite)).toBe(true);
  });

  it("no missing value: a copy, without a fit", () => {
    const x = [3, 3];
    const out = naKalman(x);
    expect(out).toEqual(x);
    expect(out).not.toBe(x);
    expect(naKalman([])).toEqual([]);
  });

  it("all observed values equal: that value, with a warning", () => {
    const seen: string[] = [];
    const previous = setWarningHandler((m, source) => { seen.push(`${source}: ${m}`); });
    try {
      expect(naKalman([N, 4, 4, N, 4])).toEqual([4, 4, 4, 4, 4]);
    } finally {
      setWarningHandler(previous);
    }
    expect(seen).toEqual(["naKalman: the observed values are all equal: the missing values are filled with that value"]);
  });

  it("refusals", () => {
    expect(() => naKalman([N, N, N])).toThrow("at least 3 observed values");
    expect(() => naKalman([1, N, 2])).toThrow("at least 3 observed values");
    expect(() => naKalman([1, N, 2, Infinity, 3])).toThrow("infinite values");
    expect(() => naKalman(A, { frequency: 0 })).toThrow("'frequency' must be positive");
    expect(() => naKalman(A, { type: "BSM" })).toThrow("integer >= 2");
    expect(() => naKalman(A, { type: "trnd" as "trend" })).toThrow(/type/);
    expect(() => naKalman(A, { typ: "level" } as object)).toThrow(/typ/);
  });
});
