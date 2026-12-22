// B3 item 1: simulateLmer of a weighted fit (02's fw) against R's draws (02-lmer-weights-downstream.txt): with use.u
// the response is fitted + σ z / √w, R's fitted + σ z (its stream z: rnorm16, seed 2)
import { lmer, simulateLmer } from "../../../src/entries/mixed.ts";
const d = {
  y: [9.8, 10.4, 10.1, 12.3, 12.9, 12.0, 8.1, 7.6, 8.4, 11.0, 11.6, 10.2, 9.1, 9.9, 10.8, 12.2],
  x: [1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3, 4, 4, 4, 4],
  A: ["p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "q", "p"],
  w: [1, 2, 0.5, 1, 3, 1, 2, 1, 1, 0.25, 1, 4, 2, 1, 1, 0.5],
  g: ["a", "a", "a", "b", "b", "b", "c", "c", "c", "d", "d", "d", "a", "b", "c", "d"],
};
const fw = lmer("y ~ x * A + (1 | g)", d, { weights: d.w });
const z = [-0.896914546624981, 0.184849184646742, 1.58784533120882, -1.13037567424629, -0.0802517565509893, 0.132420284381094];
const s = simulateLmer(fw, { seed: 2, useU: true })[0]!;
console.log("rStats.js", s.slice(0, 6).map((v) => v.toPrecision(12)).join(" "));
console.log("fitted + σ z / √w", z.map((v, i) => (fw.fitted[i]! + (fw.sigma * v) / Math.sqrt(d.w[i]!)).toPrecision(12)).join(" "));
console.log("R (σ z, weights left out): 8.77512817050816 10.0532722344684 12.1069075644075 10.4651916180926 11.9229281811514 11.8942619237294");
const many = simulateLmer(fw, { seed: 1, nsim: 4000 });
const sd = [0, 1, 2, 3, 4, 5].map((i) => { const v = many.map((r) => r[i]!); const m = v.reduce((a, b) => a + b, 0) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (v.length - 1)); });
console.log("sd of 4000", sd.map((v) => v.toPrecision(6)).join(" "), "expected", [0, 1, 2, 3, 4, 5].map((i) => Math.sqrt(fw.sigma ** 2 / d.w[i]! + (fw.sigma * fw.theta[0]!) ** 2).toPrecision(6)).join(" "));
