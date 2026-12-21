// rStats.js on 04-nlm-ndigit.R's calls, the same lines
import { nlm } from "../../../src/entries/numerics.js";
import { setWarningHandler } from "../../../src/index.js";
setWarningHandler(() => undefined);
const fq = (x: number[]) => (x[0]! - 1) ** 2 + (x[1]! - 2) ** 2;
const fr = (x: number[]) => 100 * (x[1]! - x[0]! ** 2) ** 2 + (1 - x[0]!) ** 2;
const fs: Record<string, (x: number[]) => number> = { quad: fq, rosen: fr };
const g = (v: number) => Number(v.toPrecision(10)).toString();
function show(lab: string, f: () => any) {
  try { const r = f(); console.log(`${lab} | code ${r.code} iter ${r.iterations} est ${r.estimate.map(g).join(" ")} min ${g(r.minimum)} `); }
  catch (e) { console.log(`${lab} | ERROR ${(e as Error).message} `); }
}
for (const nm of ["quad", "rosen"]) for (const nd of [-2, -1, 0, 1, 2, 3]) show(`${nm} ndigit=${nd}`, () => nlm(fs[nm]!, [-1.2, 1], { ndigit: nd }));
for (const nm of ["quad", "rosen"]) for (const st of [-1, 0, 1e-300, 1e-6]) for (const gt of [0, 1e-6]) show(`${nm} steptol=${st} gradtol=${gt === 0 ? 0 : "1e-06"}`, () => nlm(fs[nm]!, [-1.2, 1], { steptol: st, gradtol: gt }));
