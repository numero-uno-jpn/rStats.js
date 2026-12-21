// W3 batch 4, reg-2: rStats.js's rank intervals on the designs of 43-rq-rank-onedf.R
import { rq, rqSummary } from "../../../src/entries/regression.js";
const show = (lab: string, f: () => any, level: number, iid: boolean): void => {
  try {
    const s = rqSummary(f(), { se: "rank", level, iid } as never);
    console.log(lab.padEnd(10), `level ${level} iid ${iid}`, s.coefficients.map((c: any) => [c.estimate, c.lower, c.upper].map((v: number) => v.toPrecision(10)).join(" ")).join(" | "));
  } catch (e) { console.log(lab.padEnd(10), `level ${level} iid ${iid}`, "ERROR", (e as Error).message); }
};
const A = { x: [1, 2.5, 4.1], y: [1.3, 2.2, 4.9] };
const B = { x1: [1, 2.5, 4.1, 5.2], x2: [0.3, -1.1, 0.8, 0.2], y: [1.3, 2.2, 4.9, 3.1] };
const C = { x: [1, 2.5, 4.1, 5.2, 6.3], y: [1.3, 2.2, 4.9, 3.1, 7.7] };
for (const iid of [true, false]) for (const a of [0.5, 0.2, 0.1, 0.05]) {
  show("A n3 p2", () => rq("y ~ x", A), 1 - a, iid); show("B n4 p3", () => rq("y ~ x1 + x2", B), 1 - a, iid); show("C n5 p2", () => rq("y ~ x", C), 1 - a, iid);
}
const d122 = { y: [95.367434887886049, 95.367436273574825, 95.36743733596802, 95.367434888839725, 95.367638835725785, 95.367437914848324], x1: [4.454612731933594e-06, 9.8152160644531248e-06, 8.7776184082031256e-06, 7.5750350952148434e-06, 6.5879821777343753e-06, NaN], g: ["a", "a", "a", "c", "b", "c"] };
const d160 = { y: new Array(5).fill(7.1153640747070315e-06), x1: [1.2856483459472656e-05, 1.6355514526367186e-05, 1.1527061462402344e-05, 1.0157585144042969e-05, 1.1395454406738281e-05], g: ["a", "a", "c", "b", "a"] };
const L = { levels: { g: ["a", "b", "c"] } };
for (const a of [0.5, 0.2]) { show("#122", () => rq("y ~ x1 + g", d122, L as never), 1 - a, true); show("#160", () => rq("y ~ x1 + g", d160, L as never), 1 - a, true); }
show("#122 resc", () => rq("y ~ x1 + g", { ...d122, y: d122.y.map((v) => v - 95.367431640625), x1: d122.x1.map((v) => v * 2 ** 17) }, L as never), 0.5, true);
