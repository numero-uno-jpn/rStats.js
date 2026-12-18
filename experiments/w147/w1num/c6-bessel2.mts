import { besselI, besselJ, besselK, besselY } from "../../../src/entries/special.ts";
const time = (label: string, f: () => number) => { const t0 = performance.now(); let v = 0; let n = 0; while (performance.now() - t0 < 500 && n < 200) { v = f(); n++; } console.log(label, ((performance.now() - t0) / n).toFixed(3), "ms", v); };
for (const [x, nu] of [[0.9e8, 1e8], [0.9e6, 1e6], [0.9e4, 1e4], [0.5e6, 1e6], [0.99e6, 1e6], [1.01e6, 1e6], [2e6, 1e6], [1e7, 1e6], [5e3, 1e3], [9e2, 1e3], [1e5, 1e3], [1e6, 1e4], [1e8, 5e3]]) {
  time(`J x=${x} nu=${nu}`, () => besselJ(x, nu));
  time(`Y x=${x} nu=${nu}`, () => besselY(x, nu));
}
