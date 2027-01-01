// clm with a scale formula whose likelihood has two maxima (1.52.3): the search found the higher one and threw it away where
// the last steps from it, already at the maximum, did not settle, so that the fit was the lower one in a third of the
// orders of the rows. Found by rstats-fuzz (given#12200022141p; these data: given#12415057385).
import { expect, it } from "vitest";
import { clm } from "../src/entries/regression.js";

const d = {
  x1: [21, 25.5, 23, 29.6, 29.8, 23.6, 25.4, 26.4, 31.4, 23.4, 29.4, 27.6, 29.5, 26.2, 25.6, 24.2, 30.9, 20.6, 29.3, 28.9, 23.5, 24.6, 12.9, 23.9],
  h: [..."lllllllllllccccccccccccc"],
  y: ["3", "2", "3", "3", "2", "3", "1", "1", "1", "3", "1", null, "3", "1", "3", "3", "2", "1", "3", "3", "1", "1", "1", "1"],
};
const orders = [
  d.y.map((_, i) => i),
  [2, 6, 11, 18, 23, 8, 15, 14, 1, 5, 16, 0, 13, 4, 9, 22, 17, 21, 3, 7, 10, 19, 20, 12],
  [3, 4, 19, 18, 5, 12, 16, 0, 20, 21, 1, 8, 7, 13, 23, 2, 10, 14, 6, 9, 17, 22, 15, 11],
];

it("gives the higher of two maxima in every order of the rows", () => {
  for (const o of orders) {
    const f = clm("y ~ x1", { x1: o.map((i) => d.x1[i]!), h: o.map((i) => d.h[i]!), y: o.map((i) => d.y[i]!) }, { scale: "~ h", link: "probit" });
    expect(f.convergence.code).toBe(0);
    expect(f.logLik).toBeCloseTo(-21.5099947, 6); // the lower maximum: -22.0247766
  }
});
