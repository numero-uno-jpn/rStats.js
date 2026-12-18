// rStats.js on the cases of 02-integrate-codes.R, the same lines
import { integrate } from "../../../src/entries/numerics.js";
const fs: Record<string, (u: number) => number> = {
  sqrt: (u) => 1 / Math.sqrt(Math.abs(u)),
  inv: (u) => 1 / Math.abs(u),
  jump: (u) => (u > 0 ? 1 : -1),
  log: (u) => Math.log(Math.abs(u)),
};
const g17 = (v: number) => (Number.isFinite(v) ? Number(v.toPrecision(17)).toString() : String(v));
const fmt = (v: number) => { let s = v.toPrecision(17); s = s.includes("e") ? s.replace(/\.?0+e/, "e").replace("e+", "e+") : s.replace(/\.?0+$/, ""); return s; };
for (const nm of Object.keys(fs)) for (const c0 of [1e8, 1e4, 1, 0]) for (const rev of [false, true]) for (const tol of [1e-4, 1e-10]) for (const sub of [100, 200]) {
  const g = fs[nm]!;
  let lim = [c0 - 1.762, c0 + 1.786];
  if (rev) lim = [lim[1]!, lim[0]!];
  const lab = `${nm} c=${c0 === 1e8 ? "1e+08" : c0} rev=${rev ? "TRUE" : "FALSE"} tol=${tol === 1e-4 ? "0.0001" : "1e-10"} sub=${sub}`;
  try {
    const r = integrate((x) => g(x - c0), lim[0]!, lim[1]!, { relTol: tol, absTol: tol, subdivisions: sub, stopOnError: false });
    console.log(`${lab} | ${fmt(r.value)} ${fmt(r.absError)} ${r.subdivisions} | ${r.message} `);
  } catch (e) {
    console.log(`${lab} | ERROR ${(e as Error).message} `);
  }
}
for (const s of [1e300, 1e200, 1]) {
  const r = integrate((x) => s * Math.sin(5 * (x - 1e8)), -Infinity, Infinity, { relTol: 1e-4, absTol: 1e-10, stopOnError: false });
  console.log(`osc s=${s === 1 ? "1" : s.toExponential().replace("e+", "e+")} | ${fmt(r.value)} ${fmt(r.absError)} ${r.subdivisions} | ${r.message} `);
}
void g17;
