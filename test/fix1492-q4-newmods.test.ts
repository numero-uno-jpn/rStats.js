import { describe, expect, it } from "vitest";
import { predictRma, predictRmaMv, rma, rmaMv } from "./helpers/p6.js";

// 1.49.2, finding M6 of experiments/review4/round2/meta.md: a vector for a model that kept one of the columns given

const x = [1, 3, 2, 5, 4, 6, 8, 7], y = [0.1, 0.35, 0.2, 0.61, 0.4, 0.52, 0.93, 0.71], v = [0.02, 0.05, 0.03, 0.04, 0.02, 0.06, 0.05, 0.03];
const id = x.map((_, i) => i + 1);

describe("newmods: a vector where redundant columns were dropped (M6)", () => {
  const alone = predictRma(rma(y, v, { mods: x }), { newmods: [1, 5, 2, 0.5] }).pred as number[];
  const at = (o: { mods: number[][]; intercept?: boolean }, newmods: number[]): number[][] => [
    [predictRma(rma(y, v, o), { newmods }).pred].flat(),
    [predictRmaMv(rmaMv(y, v, { ...o, random: "~ 1 | id", data: { id } }), { newmods }).pred].flat(),
  ];
  const cases = [
    { name: "x and 2 x", o: { mods: x.map((z) => [z, 2 * z]) }, row: [1, 2] },
    { name: "a column of 1 beside the intercept", o: { mods: x.map((z) => [1, z]) }, row: [1, 1] },
    { name: "x and a column of 1 as the intercept", o: { mods: x.map((z) => [z, 1]), intercept: false }, row: [1, 1] },
  ];
  for (const { name, o, row } of cases) it(name, () => {
    for (const p of at(o, row)) { expect(p).toHaveLength(1); expect(p[0]).toBeCloseTo(alone[0]!, 6); }
    // no row of the columns: a value per prediction, as many as there are
    for (const p of at(o, [5, 2])) { expect(p).toHaveLength(2); expect(p[0]).toBeCloseTo(alone[1]!, 6); expect(p[1]).toBeCloseTo(alone[2]!, 6); }
    for (const p of at(o, [1, 5, 2])) expect(p).toHaveLength(3);
    for (const p of at(o, [0.5])) expect(p[0]).toBeCloseTo(alone[3]!, 6);
  });
});
