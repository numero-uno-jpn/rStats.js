// rStats.js on the problems of 03-constroptim.R, the same lines (the counts as R would print them: NA for NaN)
import { constrOptim } from "../../../src/entries/numerics.js";
import { setWarningHandler } from "../../../src/index.js";
setWarningHandler(() => undefined);
const fr = (x: number[]) => 100 * (x[1]! - x[0]! * x[0]!) ** 2 + (1 - x[0]!) ** 2;
const grr = (x: number[]) => [-400 * x[0]! * (x[1]! - x[0]! * x[0]!) - 2 * (1 - x[0]!), 200 * (x[1]! - x[0]! * x[0]!)];
const q2 = (x: number[]) => (x[0]! - 1) ** 2 + (x[1]! - 2) ** 2;
const gq2 = (x: number[]) => [2 * (x[0]! - 1), 2 * (x[1]! - 2)];
const g = (v: number) => (Number.isNaN(v) ? "NA" : String(Number(v.toPrecision(17))));
function run(lab: string, th: number[], f: (x: number[]) => number, gr: ((x: number[]) => number[]) | null, ui: number[][], ci: number[], o: any = {}) {
  try {
    const r = constrOptim(th, f, ui, ci, { ...(gr ? { grad: gr } : {}), ...o });
    console.log(`${lab} | counts ${r.counts.map(g).join(" ")} | outer ${r.outerIterations} | conv ${r.convergence} | ${r.message ?? "NULL"} | value ${g(r.value)} | barrier ${g(r.barrierValue)} | par ${r.par.map(g).join(" ")} `);
  } catch (e) { console.log(`${lab} | ERROR ${(e as Error).message}`); }
}
const ui1 = [[-1, 0], [1, -1]], ci1 = [-0.9, 0.1];
for (const oi of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 100]) run(`A rosen BFGS oi=${oi}`, [0.5, 0], fr, grr, ui1, ci1, { outerIterations: oi });
for (const oi of [1, 2, 3, 4, 5, 6, 100]) run(`B rosen NM oi=${oi}`, [0.5, 0], fr, null, ui1, ci1, { outerIterations: oi });
const ui2 = [[-1, 0], [0, -1]], ci2 = [-0.9, -1.5];
for (const oi of [1, 2, 3, 4, 5, 6, 7, 8, 100]) run(`C q2 NM oi=${oi}`, [0, 0], q2, null, ui2, ci2, { outerIterations: oi });
const ci3 = [-5, -5];
for (const oi of [1, 2, 3, 4, 100]) run(`D q2 interior BFGS oi=${oi}`, [0, 0], q2, gq2, ui2, ci3, { outerIterations: oi });
for (const oi of [1, 2, 3, 100]) run(`E q2 NM maxit0 oi=${oi}`, [0, 0], q2, null, ui2, ci2, { outerIterations: oi, control: { maxit: 0 } });
for (const oi of [1, 2, 3, 100]) run(`F q2 BFGS maxit0 oi=${oi}`, [0, 0], q2, gq2, ui2, ci2, { outerIterations: oi, control: { maxit: 0 } });
for (const mu of [0, -1, -1e-4]) for (const oi of [1, 2, 3, 4, 5, 100]) run(`G q2 NM mu=${mu === -1e-4 ? "-0.0001" : mu} oi=${oi}`, [0, 0], q2, null, ui2, ci2, { mu, outerIterations: oi });
const nq2 = (x: number[]) => -q2(x);
for (const mu of [1e-4, -1]) for (const oi of [1, 2, 3, 4, 5, 100]) run(`H -q2 max NM mu=${mu === 1e-4 ? "0.0001" : mu} oi=${oi}`, [0, 0], nq2, null, ui2, ci2, { mu, outerIterations: oi, control: { fnscale: -1 } });
for (const oe of [0, -1]) for (const oi of [1, 2, 3, 4, 100]) run(`I q2 NM eps=${oe} oi=${oi}`, [0, 0], q2, null, ui2, ci2, { outerEps: oe, outerIterations: oi });
