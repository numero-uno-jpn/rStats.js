import { readFileSync } from "node:fs";
import { gamma } from "../../../src/special/gamma.ts";
// the error of gamma(x) in units in the last place against mpmath (c6-gamma.txt); the reference rounded to a double
// is compared by the distance in ulps of the double result
const lines = readFileSync(process.argv[2]!, "utf8").trim().split("\n");
const ulpsOf = (a: number, b: number): number => {
  const d = new DataView(new ArrayBuffer(16)); d.setFloat64(0, a); d.setFloat64(8, b);
  return Math.abs(Number(d.getBigInt64(0) - d.getBigInt64(8)));
};
for (const sign of [1, -1]) {
const hist = new Map<number, number>();
let worst = { u: 0, x: 0 };
for (const line of lines) {
  const [xs, vs] = line.split(" ");
  const x = Number(xs), ref = Number(vs);
  if (Math.sign(x) !== sign) continue;
  const g = gamma(x);
  if (!Number.isFinite(ref) || ref === 0 || Math.abs(ref) < 2.2250738585072014e-308) continue;
  const u = ulpsOf(g, ref);
  hist.set(Math.min(u, 99), (hist.get(Math.min(u, 99)) ?? 0) + 1);
  if (u > worst.u) worst = { u, x };
}
console.log(sign, [...hist.entries()].sort((a, b) => a[0] - b[0]), worst);
}
