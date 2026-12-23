import { describe, expect, it } from "vitest";
import { metagen, metareg, predictRma, predictRmaMv, rma, rmaMv, robustRma, rng } from "./helpers/p6.js";

// 12 studies in three groups with a covariate; the same model given in different columns
const r = rng(7);
const group = Array.from({ length: 12 }, (_, i) => i % 3), x = group.map(() => +(r.u() * 6).toFixed(2));
const y = group.map((g, i) => +(0.2 + 0.5 * g + 0.1 * x[i]! + 0.2 * r.n()).toFixed(3)), v = y.map(() => +(0.02 + 0.05 * r.u()).toFixed(3));
const id = y.map((_, i) => i + 1), cluster = y.map((_, i) => i >> 1);
const one = (g: number, k: number): number => (g === k ? 1 : 0);

type Row = (g: number, x: number) => number[];
interface Layout { mods: Row; intercept?: boolean; formula?: string; }
interface Case { name: string; given: Layout; same: Layout; }
const cases: Case[] = [
  { name: "a constant column last", given: { mods: (_, z) => [z, 1], intercept: false }, same: { mods: (_, z) => [z] } },
  { name: "a constant column in the middle", given: { mods: (g, z) => [z, 1, one(g, 1)], intercept: false }, same: { mods: (g, z) => [z, one(g, 1)] } },
  { name: "all three dummies", given: { mods: (g) => [one(g, 0), one(g, 1), one(g, 2)] }, same: { mods: (g) => [one(g, 1), one(g, 2)] } },
  { name: "all three dummies behind a covariate", given: { mods: (g, z) => [z, one(g, 0), one(g, 1), one(g, 2)] }, same: { mods: (g, z) => [z, one(g, 1), one(g, 2)] } },
  { name: "a constant column beside the intercept", given: { mods: (_, z) => [1, z] }, same: { mods: (_, z) => [z] } },
  { name: "a column and its double", given: { mods: (_, z) => [z, 2 * z] }, same: { mods: (_, z) => [z] } },
  { name: "a covariate in two units, with the dummies", given: { mods: (g, z) => [z, 32 + 1.8 * z, one(g, 1), one(g, 2)] }, same: { mods: (g, z) => [z, one(g, 1), one(g, 2)] } },
  { name: "a constant column last and a redundant one", given: { mods: (g, z) => [one(g, 0), one(g, 1), one(g, 2), z, 1], intercept: false }, same: { mods: (g, z) => [one(g, 1), one(g, 2), z] } },
  { name: "no intercept, a redundant column", given: { mods: (g, z) => [one(g, 0), one(g, 1), one(g, 2), z, one(g, 0) + one(g, 1)], intercept: false }, same: { mods: (g, z) => [one(g, 1), one(g, 2), z] } },
];

type Predict = (l: Layout, rows: number[][]) => { pred: number[]; se: number[] };
const flat = (p: { pred: number | number[]; se: number | number[] }): { pred: number[]; se: number[] } => ({ pred: [p.pred].flat(), se: [p.se].flat() });
const design = (l: Layout): { mods: number[][]; intercept: boolean } => ({ mods: group.map((g, i) => l.mods(g, x[i]!)), intercept: l.intercept ?? true });
const fits: Record<string, Predict> = {
  rma: (l, rows) => flat(predictRma(rma(y, v, design(l)), { newmods: rows })),
  "rma with test knha": (l, rows) => flat(predictRma(rma(y, v, { ...design(l), test: "knha" }), { newmods: rows })),
  rmaMv: (l, rows) => predictRmaMv(rmaMv(y, v, { ...design(l), random: "~ 1 | id", data: { id } }), { newmods: rows }),
  "rmaMv with robust": (l, rows) => { const f = rmaMv(y, v, { ...design(l), random: "~ 1 | id", data: { id } }); return predictRmaMv(f, { newmods: rows, robust: robustRma(f, cluster) }); },
  "rmaMv with robust CR2": (l, rows) => { const f = rmaMv(y, v, { ...design(l), random: "~ 1 | id", data: { id } }); return predictRmaMv(f, { newmods: rows, robust: robustRma(f, cluster, { clubSandwich: true }) }); },
  metareg: (l, rows) => flat(predictRma(metareg(metagen(y, v.map(Math.sqrt)), design(l).mods), { newmods: rows })),
};

describe("M2, M4: rows of newmods in the order of the columns given", () => {
  const points: [number, number][] = [[0, 1], [1, 4], [2, 2.5]];
  for (const { name, given, same } of cases) {
    for (const [kind, predict] of Object.entries(fits)) {
      if (kind === "metareg" && given.intercept === false) continue;
      it(`${kind}: ${name}`, () => {
        const a = predict(given, points.map(([g, z]) => given.mods(g, z))), b = predict(same, points.map(([g, z]) => same.mods(g, z)));
        a.pred.forEach((p, i) => expect(p).toBeCloseTo(b.pred[i]!, 6));
        a.se.forEach((s, i) => expect(s).toBeCloseTo(b.se[i]!, 6));
      });
    }
  }

  const dummies = { mods: group.map((g) => [one(g, 0), one(g, 1), one(g, 2)]) };
  const last = { mods: x.map((z) => [z, 1]), intercept: false };
  const both = (o: { mods: number[][]; intercept?: boolean }, newmods: number[] | number[][]): (() => unknown)[] => [
    () => predictRma(rma(y, v, o), { newmods }),
    () => predictRmaMv(rmaMv(y, v, { ...o, random: "~ 1 | id", data: { id } }), { newmods }),
  ];

  it("the columns may be named, or come from a formula", () => {
    const data = { x, a: group.map((g) => one(g, 0)), b: group.map((g) => one(g, 1)), c: group.map((g) => one(g, 2)), id };
    for (const f of [rma(y, v, { mods: "~ a + b + c", data }), rma(y, v, dummies)]) {
      expect(predictRma(f, { newmods: [[1, 0, 0]] }).pred).toBeCloseTo(predictRma(rma(y, v, { mods: group.map((g) => [one(g, 1), one(g, 2)]) }), { newmods: [[0, 0]] }).pred as number, 8);
    }
    const f = rma(y, v, { mods: { rows: dummies.mods, colNames: ["low", "mid", "high"] } });
    expect(() => predictRma(f, { newmods: [[1, 1, 0]] })).toThrow(/low, mid, high.*low, mid\)/);
  });

  it("the moderators kept alone are matched too", () => {
    for (const p of both(dummies, [[1, 0]])) expect([(p() as { pred: number | number[] }).pred].flat()[0]).toBeCloseTo(fits.rma!({ mods: (g) => [one(g, 1), one(g, 2)] }, [[0, 0]]).pred[0]!, 6);
    for (const p of both(last, [[4]])) expect([(p() as { pred: number | number[] }).pred].flat()[0]).toBeCloseTo(fits.rma!({ mods: (_, z) => [z] }, [[4]]).pred[0]!, 6);
    for (const p of both(last, [4, 5, 6])) expect((p() as { pred: number[] }).pred).toHaveLength(3);
  });

  it("a row that fits no reading is an error that names the columns", () => {
    // two groups at once; no 1 for the constant; a length that is neither; a vector that is a row or two predictions
    for (const [o, rows] of [[dummies, [[1, 1, 0]]], [last, [[1, 4]]], [dummies, [[1, 0, 0, 0, 0]]], [last, [4, 1]]] as const) {
      for (const p of both(o, rows as unknown as number[][])) expect(p).toThrow(/Give rows with one value for each column of the moderators given \(column 1, column 2/);
    }
  });

  it("a copy of the fit works as the fit", () => {
    const f = JSON.parse(JSON.stringify(rma(y, v, last))) as ReturnType<typeof rma>;
    expect(predictRma(f, { newmods: [[4, 1]] }).pred).toBe(predictRma(rma(y, v, last), { newmods: [[4, 1]] }).pred);
  });
});
