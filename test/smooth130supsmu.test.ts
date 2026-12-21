// 1.30.0: supsmu against R (experiments/smooth130-supsmu.json, smooth130-log.md 6): the window fix (min(2k + 1, n)),
// weights, periodic x, ties (averaged: Choice 8), small n and errors.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { supsmu } from "../src/timeseries/stl.js";

const R = JSON.parse(readFileSync(new URL("../experiments/smooth130-supsmu.json", import.meta.url), "utf8"));
const arr = (v: unknown): number[] => (Array.isArray(v) ? v : [v]) as number[];
const close = (got: { x: number[]; y: number[] }, want: { value: { x: unknown; y: unknown } }, tol = 1e-12): void => {
  const wx = arr(want.value.x), wy = arr(want.value.y);
  expect(got.x.length).toBe(wx.length);
  got.x.forEach((v, i) => expect(Math.abs(v - wx[i]!)).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(wx[i]!))));
  got.y.forEach((v, i) => expect(Math.abs(v - wy[i]!), `#${i}: ${v} vs ${wy[i]}`).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(wy[i]!))));
};
const { x, y } = R.inputs as { x: number[]; y: number[] };
const w = [...new Array(20).fill(1), ...new Array(20).fill(3), ...new Array(20).fill(0.5)];

describe("supsmu", () => {
  it("cv, bass and spans (span 1: the whole sample)", () => {
    close(supsmu(x, y), R.cv);
    for (const b of [1, 3, 5, 7, 10]) close(supsmu(x, y, { bass: b }), R[`bass${b}`]);
    for (const s of [0.05, 0.1, 0.2, 0.3, 0.5, 0.9, 1]) close(supsmu(x, y, { span: s }), R[`span${s}`]);
    close(supsmu(x, y, { span: 0.3, bass: 5 }), R.span_bass);
  });
  it("weights (numeric span)", () => {
    close(supsmu(x, y, { wt: w, span: 0.3 }), R.wt_span);
    close(supsmu(x, y, { wt: [...new Array(10).fill(0), ...new Array(50).fill(1)], span: 0.3 }), R.wt_zero_span);
    expect(() => supsmu(x, y, { wt: w.slice(0, 10) })).toThrow("number of weights must match number of observations.");
  });
  it("periodic", () => {
    const { x: xp, y: yp } = R.periodic_inputs as { x: number[]; y: number[] };
    close(supsmu(xp, yp, { periodic: true, span: 0.2 }), R.periodic_span);
    expect(() => supsmu(xp.map((v) => v * 3), yp, { periodic: true })).toThrow("'x' must be between 0 and 1 for periodic smooth");
  });
  it("ties in the middle and at the end, small n", () => {
    for (let m = 1; m <= 12; m++) {
      const xs = Array.from({ length: m }, (_, i) => (i + 1) * 1.5), ys = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8].slice(0, m);
      close(supsmu(xs, ys), R[`n${m}`]);
      close(supsmu(xs, ys, { span: 0.4 }), R[`n${m}_span`]);
    }
    expect(() => supsmu(x, y, { span: 1.5 })).toThrow("'span' must be between 0 and 1.");
  });
});
