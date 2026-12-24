import { expect, it } from "vitest";
import { rma } from "../src/models/metaAnalysis.js";
import { rmaMv } from "../src/meta/rmaMv.js";
import { robustRma } from "../src/meta/rmaRobust.js";
import { lmer } from "../src/models/lmer.js";

it("robustRma, clubSandwich: a study that is alone in its level adds nothing, in any unit", () => {
  const y = [0.1, 0.5, 0.9, 0.3, 0.7, 0.2, 0.4, 0.6], v = [0.292, 0.05, 0.345, 0.072, 0.342, 0.208, 0.108, 0.253], g = [..."bacababa"];
  for (const u of [1, 3, 7]) {
    const q = robustRma(rma(y.map((z) => z * u), v.map((z) => z * u * u), { mods: "~ g", data: { g } }), [0, 1, 2, 3, 4, 5, 6, 7], { clubSandwich: true });
    expect(q.se[2]! / u).toBeCloseTo(0.0788573, 6);
    expect(q.se[2]! / q.se[0]!).toBeCloseTo(1, 10);
    expect(q.QM).toBeCloseTo(20.644085, 5);
  }
});
it("robustRma, clubSandwich: the directions within a cluster stay beside a large variance between them", () => {
  const y = [0.12, 0.56, 0.33, 0.71, 0.05, 0.52, 0.9, 1.31, 0.44, 0.83, 0.61, 1.12], g = [..."abababababab"], st = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6];
  const se = (s: number): number => robustRma(rmaMv(y, y.map((_, i) => s * s * (1 + (i % 3))), { random: "~ 1 | st", sigma2: 0.1, mods: "~ g", data: { g, st } } as never), st, { clubSandwich: true }).se[1]!;
  expect(se(1e-3)).toBeCloseTo(0.0173278, 6);
  expect(se(1e-5)).toBeCloseTo(0.0173275, 6);
});
it("lmer: the minimum on the boundary is taken in the columns that it was found in, for a covariate far from 0", () => {
  // (a covariate near 2005: the solution was computed at the theta of one basis read in another, logLik -287.28; rstats-fuzz lmer#6568)
  const x = [1998, 2010, 2005, 2003, 1997, 2006, 2012, 1994, 1999, 2001, 2005, 1995, 2008, 2008, 2009, 2009, 2005, 2000, 2000, 2012, 2014, 2006, 2001, 2010, 2008, 2008, 2009, 2000, 2010, 2002, 2007, 2012, 1987, 2008, 2022, 1998];
  const y = [1037, 37.7, 36.8, 1036.2, 36.2, 36.6, 1035.4, 36.4, 36.1, 1035.4, 36, 36.9, 1037, 36.3, 36.7, 1036.7, 37.9, 37.3, 1037.8, 37.1, 36.2, 1036.4, 37.6, 37.2, 1036.1, 35.8, 35.4, 1035.3, 36, 35.9, 1036.7, 36.3, 37.2, 1037.2, 36.6, 37.4];
  const id = x.map((_, i) => `s${Math.floor(i / 6)}`);
  const at = (c: number) => lmer("y ~ x + (x | id)", { x: x.map((v) => v - c), y, id });
  expect(at(0).logLik).toBeCloseTo(at(2005).logLik, 6);
  expect(at(0).logLik).toBeCloseTo(-263.962472, 5);
  expect(at(0).sigma).toBeCloseTo(at(2005).sigma, 3);
});
