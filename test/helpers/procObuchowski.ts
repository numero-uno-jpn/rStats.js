// pROC's Obuchowski variance and covariance, from rStats.js's binormal fit: pROC takes A and B with the standard
// deviations of cases and controls exchanged (its A = A/B here, its B = 1/B) and the specificity limits of a partial
// area as false positive fractions (1.49.2, recorded difference; R's fixtures hold pROC's numbers)
import { cor } from "../../src/htest/cor.js";
import type { RocResult } from "../../src/htest/roc.js";
import { binormalFg, binormalFit, obuchowskiC, obuchowskiV } from "../../src/htest/rocVar.js";

const pRocFit = (r: RocResult): { A: number; B: number } => {
  const { A, B } = binormalFit(r);
  return { A: A / B, B: 1 / B };
};
const fg = (p: { A: number; B: number }, spec?: readonly [number, number]): { f: number; g: number } =>
  spec === undefined ? binormalFg(p.A, p.B) : binormalFg(p.A, p.B, spec[0], spec[1]);

/** pROC's var(r, method = "obuchowski"); `spec` the specificity limits [low, high] of a partial area */
export function pRocVar(r: RocResult, spec?: readonly [number, number]): number {
  const p = pRocFit(r);
  return obuchowskiV(p.A, p.B, r.controls.length / r.cases.length, fg(p, spec)) / r.cases.length;
}

/** pROC's cov(r1, r2, method = "obuchowski") for two curves of one direction on the same subjects */
export function pRocCov(r1: RocResult, r2: RocResult, spec?: readonly [number, number]): number {
  // pROC correlates the markers as given, rStats.js negates one of two curves of opposite directions: they differ there
  if (r1.direction !== r2.direction) throw new Error("pRocCov: curves of one direction only");
  const p1 = pRocFit(r1), p2 = pRocFit(r2);
  const rn = cor(r1.controls, r2.controls) as number, ra = cor(r1.cases, r2.cases) as number;
  return obuchowskiC(p1, p2, rn, ra, r1.controls.length / r1.cases.length, fg(p1, spec), fg(p2, spec)) / r1.cases.length;
}
