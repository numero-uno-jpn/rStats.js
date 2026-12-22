import { describe, expect, it } from "vitest";
import { ddAdd, ddDiv, ddMul, ddMulNum, ddSub, setDoubleDouble, type DD } from "../src/special/dd.js";
import { addColumn, ddLeastSquares, ddLeastSquaresSplit, ddSumSquares, residualsOf, scaledSplit, split, sumSquaresSplit, weightedMean, weightedSquares } from "../src/models/ddLeastSquares.js";

// The loops of the fit from a formula on two arrays (1.49.1) have the bits of the functions of dd.ts on pairs
let s = 11;
const u = (): number => {
  s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
  return (s + 0.5) / 2 ** 32;
};
const kinds: Record<string, () => number> = {
  ordinary: () => u() - 0.5,
  integers: () => Math.floor(u() * 7) - 3,
  "far apart": () => (u() - 0.5) * 10 ** (u() * 600 - 300),
  "large and infinite": () => (u() < 0.2 ? Infinity : (u() - 0.5) * 3.5e308),
};
const bits = (v: readonly DD[]): string[] => v.map(([h, l]) => `${Object.is(h, -0) ? "-0" : h} ${Object.is(l, -0) ? "-0" : l}`);
const pairs = (p: { h: Float64Array; l: Float64Array }): DD[] => Array.from(p.h, (h, i): DD => [h, p.l[i]!]);

describe.each([true, false])("double-double %s", (on) => {
  it.each(Object.keys(kinds))("%s", (kind) => {
    const f = kinds[kind]!;
    setDoubleDouble(on);
    try {
      for (let rep = 0; rep < 200; rep++) {
        const n = 1 + Math.floor(u() * 8);
        const pair = (): DD => ddAdd([f(), 0], [f() * 2 ** -40, 0]);
        const a = Array.from({ length: n }, pair);
        const v = Array.from({ length: n }, f);
        const w = v.map(() => u() * 3);
        const c = pair();
        const rows = v.map((_, i) => i).filter((i) => i % 3 !== 1);
        expect(bits(pairs(scaledSplit(split(a), v)))).toEqual(bits(a.map((d, i) => ddMulNum(d, v[i]!))));
        expect(bits(pairs(scaledSplit(undefined, v)))).toEqual(bits(v.map((d) => ddMulNum([1, 0], d))));
        const sum = split(a);
        addColumn(sum, c, v.map((d) => [d]), 0);
        expect(bits(pairs(sum))).toEqual(bits(a.map((d, i) => ddAdd(d, ddMulNum(c, v[i]!)))));
        for (const wk of [undefined, rows.map((i) => w[i]!)]) {
          let sw: DD = [0, 0], sf: DD = [0, 0], sq: DD = [0, 0];
          rows.forEach((i, k) => {
            const t = wk?.[k] ?? 1;
            sw = ddAdd(sw, [t, 0]);
            sf = ddAdd(sf, ddMulNum(a[i]!, t));
            const d = ddSub(a[i]!, c);
            sq = ddAdd(sq, ddMulNum(ddMul(d, d), t));
          });
          expect(bits([weightedMean(split(a), rows, wk)])).toEqual(bits([ddDiv(sf, sw)]));
          expect(bits([weightedSquares(split(a), c, rows, wk)])).toEqual(bits([sq]));
        }
        expect(residualsOf(v, split(a))).toEqual(v.map((d, i) => ddSub([d, 0], a[i]!)[0]));
        expect(bits([sumSquaresSplit(split(a), 1)])).toEqual(bits([ddSumSquares(a, 1)]));
        const cols = [a.map((): DD => [1, 0]), v.map((d): DD => [d, 0])].slice(0, n);
        const old = ddLeastSquares(cols, a);
        const now = ddLeastSquaresSplit(cols.map(split), split(a));
        expect(bits(now.coef)).toEqual(bits(old.coef));
        expect(bits(pairs(now.qty))).toEqual(bits(old.qty));
      }
    } finally {
      setDoubleDouble(true);
    }
  });
});
