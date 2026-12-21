// 1.48.0 (A0): nsdiffs with test "ocsb" warns as forecast when the OCSB test fails: on a series of at most m + 5
// values and on one with an internal missing value, naming the difference being tested and the differences kept
// (forecast 9.1.0, the fixtures' version from 1.48.0: experiments/w148/a0/01-nsdiffs-ocsb-fail.R and -9.1.0.txt; 9.0.2's
// warnings had the same form), and with test "seas" below two periods. rStats.js was silent there from log 107.
import { describe, expect, it } from "vitest";
import { setWarningHandler } from "../src/index.js";
import { nsdiffs } from "../src/timeseries/stl.js";

const collect = (f: () => number): [number, string[]] => {
  const w: string[] = [];
  const previous = setWarningHandler((m) => { w.push(String(m)); });
  try { return [f(), w]; } finally { setWarningHandler(previous); }
};
const full = Array.from({ length: 48 }, (_, i) => 10 + i * 0.1 + [0, 5, 2, -3][i % 4]! + ((i * 37) % 11) / 10);
const withNa = full.map((v, i) => (i === 20 ? NaN : v));
const failure = (nth: string, from: string, kept: number) =>
  `The chosen seasonal unit root test encountered an error when testing for the ${nth} difference.\n${from}\n${kept} seasonal differences will be used. Consider using a different unit root test.`;
// (R names an error inside R that depends on the length; rStats.js says what is wrong: D1563)
const short = (n: number, m: number) => `From ocsbTest(): ${n} values are too few for the test with up to 3 lags (more than m + 5 = ${m + 5} are needed)`;
const GAPPY = "From na.omit.ts(): time series contains internal NAs";

describe("nsdiffs: forecast's warning when the OCSB test fails", () => {
  it("on a series of at most m + 5 values", () => {
    expect(collect(() => nsdiffs(full.slice(0, 9), { frequency: 4, test: "ocsb" }))).toEqual([0, [failure("first", short(9, 4), 0)]]);
    expect(collect(() => nsdiffs(full.slice(0, 8), { frequency: 4, test: "ocsb" }))).toEqual([0, [failure("first", short(8, 4), 0)]]);
    expect(collect(() => nsdiffs([...full, ...full].slice(0, 17), { frequency: 12, test: "ocsb" }))).toEqual([0, [failure("first", short(17, 12), 0)]]);
    // test "seas" below two periods: R's message (stl's)
    expect(collect(() => nsdiffs(full.slice(0, 8), { frequency: 4 }))).toEqual([0, [failure("first", "From stl(): series is not periodic or has less than two periods", 0)]]);
  });
  it("on a series with an internal missing value", () => {
    expect(collect(() => nsdiffs(withNa, { frequency: 4, test: "ocsb" }))).toEqual([0, [failure("first", GAPPY, 0)]]);
    expect(collect(() => nsdiffs(withNa, { frequency: 4, test: "ocsb", maxD: 2 }))).toEqual([0, [failure("first", GAPPY, 0)]]);
  });
  it("with maxD 2 where both tests can be made", () => {
    expect(collect(() => nsdiffs(full, { frequency: 4, test: "ocsb", maxD: 2 }))).toEqual([1, []]);
  });
  // forecast 9.1.0's ocsb.test with lag.method "AIC" picks among the lags it can fit (with m = 4: lag 0 on 10 values,
  // lag 1 on 11, lag 2 on 12; nsdiffs differences once), and on 13 values stops with "Model did not reach a solution"
  // (nsdiffs: 0 with the warning): experiments/w148/a0/02-ocsb-short.R, -9.1.0.txt and 01-nsdiffs-ocsb-fail-9.1.0.txt.
  // rStats.js compares the lags on the common sample of maxlag lags, which is empty there, and the test fails. To fix in
  // 1.48.0's B8 (time series): when this passes, make it an ordinary it().
  it.fails("on 10 values, where R fits lag 0 (B8)", () => {
    expect(collect(() => nsdiffs(full.slice(0, 10), { frequency: 4, test: "ocsb" }))).toEqual([1, []]);
  });
  it.fails("on 12 values, where R fits lag 1 (B8)", () => {
    expect(collect(() => nsdiffs(full.slice(0, 12), { frequency: 4, test: "ocsb" }))).toEqual([1, []]);
  });
  it.fails("on 13 values with maxD 2, where R's first test stops (B8)", () => {
    expect(collect(() => nsdiffs(full.slice(0, 13), { frequency: 4, test: "ocsb", maxD: 2 }))).toEqual([0, [failure("first", "From ocsb.test(): Model did not reach a solution. Consider using a longer series or a different test.", 0)]]);
  });
  it.fails("on 14 values with maxD 2, the second test on 10 values (B8)", () => {
    expect(collect(() => nsdiffs(full.slice(0, 14), { frequency: 4, test: "ocsb", maxD: 2 }))).toEqual([1, []]);
  });
});
