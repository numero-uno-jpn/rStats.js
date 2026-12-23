// 1.49.2, second reading of htest-6 (H5): `levels` in every function with groups. The expected value of a call with
// reversed levels is the same call with the labels renamed so that their sorted order is the reverse.
import { describe, expect, it } from "vitest";
import * as m from "../src/index.js";

const g = ["a", "a", "a", "a", "b", "b", "b", "b", "b", "c", "c", "c"];
const x = [3.1, 4.2, 5.0, 6.3, 5.5, 7.1, 8.4, 6.8, 9.0, 8.2, 9.9, 11.5];
const levels = ["c", "b", "a"];
const rename: Record<string, string> = { c: "1", b: "2", a: "3" };
const back: Record<string, string> = { "1": "c", "2": "b", "3": "a" };

// the blocks form: every group once in every block
const bg = g.slice(0, 0).concat(...Array.from({ length: 4 }, () => ["a", "b", "c"]));
const blocks = Array.from({ length: 12 }, (_, i) => Math.floor(i / 3));
const by = [1.2, 3.4, 2.2, 0.8, 2.9, 1.9, 3.5, 3.1, 2.5, 2.0, 3.3, 2.1];

/** The result with the renamed labels put back, in the names and in every string */
const restore = (v: unknown): unknown =>
  typeof v === "string" ? v.replace(/\b[123]\b(?=$|[ -])|^[123]$/g, (d) => back[d]!)
  : Array.isArray(v) ? v.map(restore)
  : v !== null && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, w]) => [restore(k) as string, restore(w)]))
  : v;
const strip = (r: object): unknown => {
  const { dataUsage: _, ...rest } = r as { dataUsage?: unknown };
  return rest;
};

type Call = (g: string[], opts: { levels?: Record<string, string[]> }) => object;
const grouped = [
  "dscfAllPairsTest", "kwAllPairsDunnTest", "kwManyOneDunnTest", "dunnettTest", "manyOneUTest", "tamhaneT2Test", "gamesHowellTest", "tukeyTest",
  "dunnTest", "glhtDunnett", "kwAllPairsConoverTest", "kwManyOneConoverTest", "kwAllPairsNemenyiTest", "williamsTest", "shirleyWilliamsTest",
  "scheffeTest", "pairwiseTTest", "pairwiseWilcoxTest",
] as const;
const inBlocks = ["frdAllPairsConoverTest", "frdManyOneNemenyiTest", "pageTest"] as const;

describe("levels orders the groups as renamed labels would", () => {
  it.each(grouped)("%s", (name) => {
    const f = m[name] as unknown as (x: number[], g: string[], o: object) => object;
    // (shirleyWilliamsTest's p-values are random)
    const call: Call = (gg, o) => (m.setSeed(1), f(x, gg, o));
    const got = strip(call(g, { levels: { g: levels } }));
    expect(got).toEqual(restore(strip(call(g.map((l) => rename[l]!), {}))));
    expect(got).not.toEqual(strip(call(g, {})));
  });
  it.each(inBlocks)("%s", (name) => {
    const f = m[name] as unknown as (y: number[], g: string[], b: number[], o: object) => object;
    const got = strip(f(by, bg, blocks, { levels: { groups: levels } }));
    expect(got).toEqual(restore(strip(f(by, bg.map((l) => rename[l]!), blocks, {}))));
    expect(got).not.toEqual(strip(f(by, bg, blocks, {})));
  });
  it("the list form refuses levels", () => {
    expect(() => m.tamhaneT2Test([[1, 2, 3], [4, 5, 7]], undefined, { levels: { g: ["2", "1"] } })).toThrow(/levels/);
    expect(m.tamhaneT2Test([[1, 2, 3], [4, 5, 7]]).rowNames).toEqual(["2"]);
  });
});
