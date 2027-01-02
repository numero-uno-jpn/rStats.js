// A nearly singular minimum of the REML criterion with a lower one beside it: the search took a descent that came near the first for
// one to the same minimum (fuzzing, 1.52.3: after#12800619065p; ordinary data). The criterion here is written out with V = I + Z (I x T T') Z'.
import { describe, expect, it } from "vitest";
import { lmer } from "../src/entries/mixed.js";

const x1 = [24.7, 29.7, 20.4, 27.4, 16.6, 24.3, 22.5, 24.7, 25.7, 31.9, 22.4, 22.1, 23.4, 23.6, 27.1, 33.9, 20.3, 26.5, 25.5, 23.7, 23.5, 22.3, 23, 29.8, 21.4, 30.3, 26.1, 20.3, 23.4, 25.9, 20.3, 26.7, 28.7, 30.5, 25.6, 23.5, 19.4, 20.7, 23.2, 19.7, 19.2, 21.7, 22.6, 22, 26.3, 31, 23.3, 30, 26.3, 30.2, 28.9, 23.7, 22.8, 24.4, 18.3, 25.2, 25.2, 22.7, 29.4, 30.9, 26.9, 24, 17.2, 32.9, 25.3, 28.3, 20.1, 22.7, 30.2, 30, 23.7, 21.3, 28, 26.2, 27, 22.7, 24.8];
const y = [6.08, 5.69, 4.39, 5.8, 4.3, 4.61, 5.17, 4.08, 4.59, 6.02, 3.71, 5.12, 4.45, 3.41, 6.22, 4.62, 2.7, 4.31, 3.92, 4.38, 4.14, 4.2, 4.69, 4.53, 5.12, 4.6, 4.26, 4.44, 4.09, 4.17, 3.49, 5.98, 4.94, 4.12, 3.7, 4.21, 3.86, 3.6, 4.46, 3.35, 4.54, 4.24, 4.22, 5.14, 4.99, 4.8, 5.32, 4.8, 4.59, 4.16, 4.25, 5, 4.77, 4.75, 3.75, 4.25, 5.12, 5.25, 4.59, 3.59, 4.46, 5.22, 4.26, 5.58, 6.09, 4.6, 5.12, 4.6, 4.31, 5.11, 5.29, 3.81, 4.39, 4.75, 5.94, 4.56, 5.62];
const g = ["placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug"];
const id = ["s10", "s10", "s10", "s10", "s10", "s10", "s10", "s10", "s10", "s10", "s11", "s11", "s11", "s11", "s11", "s11", "s11", "s11", "s11", "s11", "s12", "s12", "s12", "s12", "s12", "s12", "s12", "s12", "s12", "s13", "s13", "s13", "s13", "s13", "s13", "s13", "s13", "s13", "s13", "s14", "s14", "s14", "s14", "s14", "s14", "s14", "s14", "s14", "s14", "s15", "s15", "s15", "s15", "s15", "s15", "s15", "s15", "s15", "s16", "s16", "s16", "s16", "s16", "s16", "s16", "s16", "s16", "s16", "s17", "s17", "s17", "s17", "s17", "s17", "s17", "s17", "s17"];

describe("lmer: a lower minimum next to a nearly singular one", () => {
  it("finds the higher likelihood (the criterion written out in Python from 30 starts, and lme4: -83.0972705437)", () => {
    const fit = lmer("y ~ x1 + g + (x1 | id)", { x1, y, g, id });
    expect(fit.logLik).toBeCloseTo(-83.0972705437, 8);
    expect(fit.theta[0]).toBeCloseTo(0.12943, 4);
    expect(fit.theta[1]).toBeCloseTo(-0.0046417, 6);
    expect(fit.theta[2]).toBeCloseTo(0.0114167, 6);
  });
});
