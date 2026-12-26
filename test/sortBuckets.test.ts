// The bucket sort of long data (src/internal/sortNumbers.ts) gives what the typed array's sort and a search give
import { describe, expect, it } from "vitest";
import { meanRank, ranksFromRuns, runsOf, sortNumbers } from "../src/internal/sortNumbers.js";

let seed = 3;
const random = (): number => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
const normal = (): number => Math.sqrt(-2 * Math.log(random() + 1e-12)) * Math.cos(2 * Math.PI * random());
const kinds: Record<string, () => number> = {
  normal,
  "few distinct values": () => Math.floor(random() * 9) - 4,
  skewed: () => Math.exp(6 * normal()),
  "skewed, of both signs": () => normal() / normal(),
  "one outlier": () => (random() < 0.002 ? -1e300 : random()),
  "the whole range": () => (random() - 0.5) * 3.4e308,
  subnormal: () => Math.round(random() * 300) * 5e-324,
  infinite: () => (random() < 0.01 ? Infinity : random() < 0.01 ? -Infinity : random()),
  "with -0": () => (random() < 0.1 ? -0 : random() < 0.1 ? 0 : normal()),
  constant: () => 7,
};

describe("the sort of long data by buckets", () => {
  for (const [name, value] of Object.entries(kinds)) it(name, () => {
    for (const n of [511, 512, 513, 5000]) {
      const x = Array.from({ length: n }, value);
      const sorted = Array.from(Float64Array.from(x).sort());
      expect(sortNumbers(x)).toEqual(name === "with -0" ? [...x].sort((a, b) => a - b) : sorted);
      const ranks = x.map((v) => (sorted.indexOf(v) + sorted.lastIndexOf(v) + 2) / 2);
      expect(ranksFromRuns(x, runsOf(x), meanRank)).toEqual(ranks);
    }
  });
});
