// The cases of a fuzz1351 experiment (as test/helpers/fuzz.ts reads them) for the scratch runs of W3
import { readFuzz1351Area, nums, camelOptions, type FuzzCase } from "../../../test/helpers/fuzz.js";
export { nums, camelOptions };
export type { FuzzCase };
const cache = new Map<string, Record<string, { cases: FuzzCase[] }>>();
export function cases(experiment: string): FuzzCase[] {
  const area = experiment.slice("fuzz1351-".length).split("-")[0]!;
  let a = cache.get(area);
  if (a === undefined) {
    a = readFuzz1351Area(new URL(`file://${process.cwd()}/test/fixtures/fuzz1351/`), area);
    cache.set(area, a);
  }
  return a[experiment]!.cases;
}
export const g17 = (v: number): string => (Number.isNaN(v) ? "NaN" : !Number.isFinite(v) ? (v > 0 ? "Inf" : "-Inf") : v.toPrecision(17).replace(/\.?0+e/, "e").replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, ""));
