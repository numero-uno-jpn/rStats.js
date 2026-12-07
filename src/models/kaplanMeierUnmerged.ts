// The Kaplan-Meier curve of survfit without its merging of times within rounding error (R's timefix = TRUE, aeqSurv),
// for the methods whose R packages merge no times: cmprsk's cuminc and survRM2's rmst2 with covariates (1.35.1 P3w,
// experiments/check1351-p3u-log.md section 4). Times near 1e8 apart by less than about 1.5, or all times below 1.5e-8,
// were one time.
import { unreported } from "../internal/warnings.js";
import { survfit } from "./survival.js";

/**
 * The curve depends on the order of the times only: it is that of the ranks of the distinct times (1, 2, ..., never
 * merged), with the times put back.
 */
export function kaplanMeierUnmerged(time: readonly number[], status: readonly number[]): { time: number[]; surv: number[]; nRisk: number[]; nEvent: number[] } {
  const distinct = Array.from(new Set(time)).sort((a, b) => a - b);
  const rank = new Map(distinct.map((v, k) => [v, k + 1]));
  const km = unreported(() => survfit(time.map((v) => rank.get(v)!), status, { rmean: "none" }));
  return { time: km.time.map((r) => distinct[r - 1]!), surv: km.surv, nRisk: km.nRisk, nEvent: km.nEvent };
}
