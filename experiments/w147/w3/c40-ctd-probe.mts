// W3 batch 3: rStats.js on the designs of 31-timeroc-small.R and 31b-timeroc-tie.R (warnings, TP, PPV, the form)
import { seSpPPVNPV } from "../../../src/entries/tests.js";
const g = (v: number[]) => v.map((x) => (Number.isNaN(x) ? "NaN" : +x.toPrecision(8))).join(" ");
const sp = (label: string, T: number[], d: number[], mk: number[], cut: number, times: number[], iid = false, cause = 1) => {
  const r = seSpPPVNPV(cut, T, d, mk, { times, iid, cause });
  console.log(label, "| warn", r.warnings.length, "| CR", r.competingRisks, "| TP", g(r.tp), "| PPV", g(r.ppv), "| FP", g(r.fp ?? r.fp1!), "| NPV", g(r.npv ?? r.npv1!));
};
const T = [1.5, 1.8, 2.5, 3, 4, 5, 6, 7], d = [0, 2, 1, 0, 1, 1, 0, 1], mk = [0.3, 0.9, 0.1, 0.7, 0.5, 0.8, 0.2, 0.6], d0 = [0, 0, 1, 0, 1, 1, 0, 1];
sp("W1", T, d, mk, 0.4, [1, 4], true); sp("W2", T, d, mk, 0.4, [1.6, 4], true); sp("W3", T, d, mk, 0.4, [2, 4], true);
sp("W4", T, d, mk, 0.4, [3, 4], true); sp("W5", T, d, mk, 0.4, [4], true); sp("W6", T, d0, mk, 0.4, [1.6, 4], true);
sp("W7", T, d0, mk, 0.4, [1, 4], true); sp("W8", T, d0, mk, 1, [1.6, 4], true); sp("W9", T, d0, mk, 1, [1, 4], true);
sp("W10", T, d0, T.map(() => 0.5), 0.5, [1.6, 4], true); sp("W11", T, d0, T.map(() => 0.5), 0.5, [1, 4], true);
sp("P1", T, d0, mk, 0.4, [1.6, 4]); sp("P2", T, d0, mk, 1, [1.6, 4]); sp("P3", T, d, mk, 0.4, [2, 4]); sp("P4", T, d, mk, 0.4, [1.6, 1.7], false, 2);
sp("T1", T, [0, 0, 1, 0, 1, 1, 0, 1], mk, 0.4, [1.5, 4], true); sp("T2", T, [1, 0, 1, 0, 1, 1, 0, 1], mk, 0.4, [1.5, 4], true);
sp("T3", T, [1, 0, 1, 0, 1, 1, 0, 1], mk, 0.4, [1.4, 4], true);
