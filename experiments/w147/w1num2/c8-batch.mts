// Item 8: the values of three findings of experiments/w147/w1/01-batch.txt in rStats.js
import * as R from "../../../src/api-reference.js";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
const m = A.metamean([10, 12, 15, 9], [2.1, 0, 3.4, 2.8], [1, 0.8, 1.2, 1.1], { sm: "MLN" });
console.log("metamean MLN k", m.k, "TE", m.TE, "common", m["TE.common"], "random", m["TE.random"], "usage", JSON.stringify(m.dataUsage), "warnings", m.warnings);
console.log("dnbinom", A.dnbinom(1e100, 1e300, { mu: 1e100, log: true }), "dpois", A.dpois(1e100, 1e100, { log: true }));
try { A.qccGroups([1, 2, 3, 4], [null, null, null, null]); } catch (e) { console.log("qccGroups:", (e as Error).message); }
