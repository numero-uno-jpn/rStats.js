import { besselI, besselJ, besselK, besselY } from "../../../src/entries/special.ts";
const time = (label: string, f: () => number) => { const t0 = performance.now(); let v = 0; let n = 0; while (performance.now() - t0 < 300 && n < 2000) { v = f(); n++; } console.log(label, ((performance.now() - t0) / n).toFixed(3), "ms", v); };
for (const nu of [10, 100, 1000, 1e4, 1e5, 1e6]) {
  for (const x of [1, 100, 1e4]) {
    time(`J nu=${nu} x=${x}`, () => besselJ(x, nu));
    time(`Y nu=${nu} x=${x}`, () => besselY(x, nu));
    time(`I nu=${nu} x=${x}`, () => besselI(x, nu));
    time(`K nu=${nu} x=${x}`, () => besselK(x, nu));
  }
}
