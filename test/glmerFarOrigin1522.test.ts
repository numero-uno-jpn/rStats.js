// 1.52.2: glmer with a covariate far from 0 and an outlying value of it failed, or stopped above the minimum, in some orders of the rows
// (given#4000005446 of the random comparison; lme4 stops at 0.5297 for the slope, 0.0012 below in the log-likelihood, and gives 0.5440 for the centred covariate)
import { describe, expect, it } from "vitest";
import { glmer } from "../src/entries/mixed.js";

describe("glmer with a covariate far from 0", () => {
  const d = {
    x1: [100004.89,100005.99,100006.27,100004.04,100004.12,100005.94,100003.69,100005.09,100006.03,100003.4,100005.39,100003.88,100005.32,100005.04,100003.5,100005.24,100006.12,100006.75,100006.17,100002.86,100006.42,100006.1,100005.24,100004.22,100002.91,100002.88,100005.35,100005.06,100005.16,100004.52,100006.47,100004.46,100004.95,100004.78,100005.63,100005.34,100002.88,100004.67,100004.85,100003.34,100004.96,100005.19,100002.71,100005.33,100004.18,100004.87,100005.65,110005.81,100004.64,100006.19],
    id: ["s10","s10","s10","s10","s10","s11","s11","s11","s11","s12","s12","s12","s12","s13","s13","s13","s13","s14","s14","s14","s14","s15","s15","s15","s15","s16","s16","s16","s16","s16","s17","s17","s17","s17","s18","s18","s18","s18","s19","s19","s19","s19","s20","s20","s20","s20","s21","s21","s21","s21"],
    y: [1,0,1,0,0,0,1,1,0,0,1,0,0,1,1,1,1,1,1,1,1,1,1,1,0,0,1,1,0,0,0,0,0,1,1,0,0,1,0,1,1,0,0,1,0,0,1,1,1,1],
  };
  const reversed = { x1: d.x1.slice().reverse(), id: d.id.slice().reverse(), y: d.y.slice().reverse() };
  const centred = { ...d, x1: d.x1.map((v) => v - 100205) };
  it.each([[1, -31.81297355], [5, -31.80447091]])("has one estimate in any order of the rows and from any origin (nAGQ %i)", (nAGQ, logLik) => {
    for (const data of [d, reversed, centred]) {
      const fit = glmer("y ~ x1 + (1 | id)", data, { family: "binomial", nAGQ });
      expect(fit.logLik).toBeCloseTo(logLik, 7);
      expect(fit.fixef[1]).toBeCloseTo(nAGQ === 1 ? 0.544009278 : 0.544026353, 7);
    }
  });
});
