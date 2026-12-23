// 1.49.2, block M3, K9: profile limits of nls with a predictor in another unit. Oracle: the unit of x does not touch
// the asymptotes of SSweibull and SSgompertz or the power; the limits of lrc move by -p log(k), and R gives
// -24.09 to -14.19 for x in thousandths (experiments/fix1492/K/findings.md).
import { describe, expect, it } from "vitest";
import { nls, nlsConfint } from "../src/entries/regression.js";

const WX = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const WY = [52.4, 68.3, 81, 105.2, 114.1, 142.7, 151.8, 160.8, 159.4, 155.4, 163.7, 150.1, 46.9, 61.1, 87, 106.1, 127.2, 138.5,
  160.1, 145.4, 162, 157.4, 168.5, 158.9];
const GX = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const noise = [1.2, -0.8, 0.5, -1.5, 0.9, -0.3, 1.1, -1.0, 0.4, -0.6, -0.9, 1.3, -0.4, 0.7, -1.1, 0.2, -0.7, 0.8, -0.2, 0.6];
const GY = GX.map((x, i) => Math.round((100 * Math.exp(-3 * 0.6 ** x) + noise[i]!) * 100) / 100);
const limits = (formula: string, y: number[], x: number[]) => nlsConfint(nls(formula, { y, x }));
const same = (a: [number, number], b: [number, number]): void => a.forEach((v, i) => expect(v / b[i]!).toBeCloseTo(1, 4));

describe("nlsConfint does not depend on the unit of the predictor", () => {
  it("SSweibull with x * 1000", () => {
    const f = "y ~ SSweibull(x, A, D, l, p)";
    const one = limits(f, WY, WX), big = limits(f, WY, WX.map((v) => v * 1000));
    expect(big.warnings).toEqual([]);
    for (const i of [0, 1, 3]) same(big.values[i]!, one.values[i]!);
    expect(big.values[2]![0]).toBeCloseTo(-24.09, 2);
    expect(big.values[2]![1]).toBeCloseTo(-14.19, 2);
  });
  it("SSgompertz with x * 0.001: b3 near 1e-220", () => {
    const f = "y ~ SSgompertz(x, A, b2, b3)";
    const one = limits(f, GY, GX), small = limits(f, GY, GX.map((v) => v * 0.001));
    same(small.values[0]!, one.values[0]!);
    same(small.values[1]!, one.values[1]!);
    // b3 itself has a variance below the smallest number: no limits, and it says so
    expect(small.values[2]).toEqual([NaN, NaN]);
    expect(small.warnings).toEqual(["profile confidence limit could not be found for 'b3'"]);
  });
});
