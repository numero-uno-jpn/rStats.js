// Block F1 of 1.49.2: the generators with a parameter that is not a number, and with vector parameters.
import { describe, expect, it } from "vitest";
import { rgamma, rchisq, rt, rf } from "../src/random/gamma.js";
import { rbeta } from "../src/random/beta.js";
import { rnorm, runif, rexp, rweibull, rlnorm, rlogis, rcauchy } from "../src/random/continuous.js";
import { rpois, rgeom, rnbinom } from "../src/random/poisson.js";
import { rbinom } from "../src/random/binomial.js";
import { rhyper } from "../src/random/hyper.js";
import { rsignrank, rwilcox } from "../src/random/rank.js";
import { rinvgamma, rkumar, rpareto, rtriang, rlaplace, rarcsine } from "../src/random/extra.js";
import { setSeed } from "../src/random/rng.js";

/* eslint-disable */
const bad: any = { shape: 2, scale: 1 };

describe("a parameter that is not a number", () => {
  it("is a TypeError, not an endless recursion", () => {
    const calls: (() => unknown)[] = [
      () => rgamma(1, bad), () => rgamma(1, undefined as any), () => rgamma(1, "2" as any), () => rgamma(1, ["2"] as any),
      () => rgamma(1, 2, { rate: {} as any }), () => rchisq(1, bad), () => rt(1, bad), () => rt(1, bad, { ncp: 1 }), () => rf(1, bad, 3),
      () => rbeta(1, bad, 2), () => rbeta(1, 2, bad, { ncp: 1 }), () => rnorm(1, { mean: bad }), () => runif(1, { min: bad }),
      () => rexp(1, { rate: "2" as any }), () => rweibull(1, bad), () => rlnorm(1, { meanlog: bad }), () => rlogis(1, { scale: bad }),
      () => rcauchy(1, { scale: bad }), () => rpois(1, bad), () => rgeom(1, bad), () => rnbinom(1, bad, { prob: 0.5 }),
      () => rbinom(1, bad, 0.5), () => rhyper(1, bad, 2, 2), () => rsignrank(1, bad), () => rwilcox(1, bad, 3),
      () => rinvgamma(1, bad), () => rkumar(1, bad, 2), () => rpareto(1, { a: bad }), () => rtriang(1, { a: bad }),
      () => rlaplace(1, { mu: bad }), () => rarcsine(1, { a: bad }), () => rgamma(1, undefined as any),
    ];
    for (const [i, call] of calls.entries()) expect(call, String(i)).toThrow(TypeError);
  });
});

describe("vector parameters give what the scalar call gives", () => {
  const I = Infinity;
  const same = (scalar: () => number[], vector: () => number[]): void => {
    setSeed(1);
    const a = scalar();
    setSeed(1);
    const b = vector();
    expect(b).toEqual(a);
    expect(a.every((v) => !Number.isNaN(v))).toBe(true);
  };
  it("noncentral t and F with an infinite df", () => {
    same(() => rt(3, I, { ncp: 1 }), () => rt(3, [I], { ncp: 1 }));
    same(() => rt(3, I, { ncp: 1 }), () => rt(3, I, { ncp: [1] }));
    same(() => rf(3, I, 5, { ncp: 1 }), () => rf(3, [I], 5, { ncp: 1 }));
    same(() => rf(3, 3, I, { ncp: 1 }), () => rf(3, [3], I, { ncp: 1 }));
    same(() => rf(3, 3, 5, { ncp: 1 }), () => rf(3, [3], 5, { ncp: 1 }));
    expect(rf(4, [0], 3, { ncp: 5 })).toEqual(rf(4, 0, 3, { ncp: 5 }));
  });
  it("noncentral beta with zero or huge shapes", () => {
    same(() => rbeta(3, 0, 0, { ncp: 0 }), () => rbeta(3, [0], 0, { ncp: 0 }));
    same(() => rbeta(3, 1e308, 1e308, { ncp: 1 }), () => rbeta(3, [1e308], 1e308, { ncp: 1 }));
    same(() => rbeta(3, 2, 3, { ncp: 1 }), () => rbeta(3, [2], 3, { ncp: 1 }));
  });
});
