import { besselJ, besselY } from "../../../src/entries/special.ts";
// points around the switch of largeOrder (v (a - tanh a) = 746): the results printed, to compare before and after
const out: string[] = [];
for (const v of [1500, 1e4, 1e5, 1e6]) {
  for (const G of [700, 720, 740, 745, 746.5, 750, 800]) {
    // solve v (a - tanh a) = G for a by bisection, x = v sech a
    let lo = 0, hi = 50;
    for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (v * (m - Math.tanh(m)) < G) lo = m; else hi = m; }
    const x = v / Math.cosh(lo);
    out.push(`${v} ${G} ${x} J=${besselJ(x, v)} Y=${besselY(x, v)} J-=${besselJ(x, -(v + 0.5))} Y-=${besselY(x, -(v + 0.5))}`);
  }
}
console.log(out.join("\n"));
