// W3 batch 4, reg-1: rStats.js's rlm on the designs of 41-rlm-case-weights.R (case weights against replicated rows)
import { rlm } from "../../../src/entries/regression.js";
const d5 = { x: [1, 2, 3, 4, 5], y: [1.2, 1.9, 3.4, 3.8, 9.0] }, w5 = [2, 1, 3, 1, 2];
const d6 = { x: [1, 2, 3, 4, 5, 6], y: [0.8, 2.3, 2.9, 4.4, 4.7, 12.0] }, w6 = [1, 4, 1, 2, 1, 3];
const rep = (d: { x: number[]; y: number[] }, w: number[]) => ({ x: d.x.flatMap((v, i) => new Array(w[i]).fill(v)), y: d.y.flatMap((v, i) => new Array(w[i]).fill(v)) });
const show = (lab: string, f: () => any): void => {
  try {
    const r = f();
    console.log(lab.padEnd(36), "coef", Object.values(r.coefficients).map((v: any) => Number(v).toPrecision(12)).join(" "), "| s", r.scale.toPrecision(15), "| conv", r.converged, r.iterations ?? "");
  } catch (e) { console.log(lab, "ERROR", (e as Error).message); }
};
for (const [nm, d, w] of [["d5", d5, w5], ["d6", d6, w6]] as const)
  for (const scaleEst of ["MAD", "proposal 2"] as const) for (const psi of ["huber", "bisquare"] as const) {
    console.log("==", nm, scaleEst, psi);
    show("case weights", () => rlm("y ~ x", d, { weights: [...w], wtMethod: "case", scaleEst, psi, maxit: 200 }));
    show("replicated", () => rlm("y ~ x", rep(d, [...w]), { scaleEst, psi, maxit: 200 }));
  }
show("d5 case weights with a 0", () => rlm("y ~ x", d5, { weights: [2, 1, 0, 1, 2], wtMethod: "case", maxit: 200 }));
show("d5 replicated (row 3 left out)", () => rlm("y ~ x", rep(d5, [2, 1, 0, 1, 2]), { maxit: 200 }));
show("d5 case weights fractional", () => rlm("y ~ x", d5, { weights: [0.5, 1, 1.5, 1, 2], wtMethod: "case", maxit: 200 }));
