// The RNG kinds of 1.48.0 B1 (D0613) against oracle/rngKinds.R, and the state round trips.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  getRandomSeed, RNGkind, rbinom, rchisq, rexp, rgamma, rnorm, rpois, rt, runif, sampleInt, setRandomSeed, setSeed,
  type NormalKindName, type RNGKindName,
} from "../src/index.js";

interface Case {
  kind: string;
  normal: string;
  seed: number;
  what: string;
  values: string[];
  randomSeed: string[];
  more: string;
}
const cases = (JSON.parse(readFileSync(fileURLToPath(new URL("./fixtures/rngKinds.json", import.meta.url)), "utf8")) as { cases: Case[] }).cases;

const draw = (what: string): number[] => {
  switch (what) {
    case "runif": return runif(10);
    case "rnorm": return rnorm(what === "rnorm" ? 7 : 0);
    case "sample": return sampleInt(100, { size: 8 }).map((i) => i + 1);
    case "mixed": return [...rexp(3), ...rgamma(3, 2), ...rbinom(3, 10, 0.4), ...rpois(3, 4)];
    default: throw new Error(what);
  }
};

afterEach(() => {
  RNGkind({ kind: "default", normalKind: "default", sampleKind: "default" });
});

describe("RNG kinds against R", () => {
  for (const c of cases) {
    it(`${c.kind} / ${c.normal} / seed ${String(c.seed)} / ${c.what}`, () => {
      RNGkind({ kind: c.kind as RNGKindName | "default", normalKind: c.normal as NormalKindName | "default" });
      setSeed(c.seed);
      let got: number[];
      if (c.what === "rnorm") got = rnorm(c.values.length);
      else if (c.what === "rnorm2000") {
        const a = rnorm(2000);
        const b = rnorm(2000);
        got = [a.reduce((s, v) => s + v, 0), b.reduce((s, v) => s + v * v, 0)];
      } else if (c.what === "mixed" && c.normal !== "default") got = [...rnorm(1), ...rt(3, 5), ...rchisq(2, 3), ...rnorm(2, { mean: 5, sd: 2 })];
      else got = draw(c.what);
      expect(got.length).toBe(c.values.length);
      c.values.forEach((w, i) => {
        const x = Number(w);
        expect(Math.abs(got[i]! - x)).toBeLessThanOrEqual(1e-13 * Math.max(1, Math.abs(x)));
      });
    });
    // the state afterwards (the integers of .Random.seed), and the 250 uniforms that follow, for the uniform kinds
    if (c.what === "runif") {
      it(`${c.kind} / seed ${String(c.seed)}: state and the stream that follows`, () => {
        RNGkind({ kind: c.kind as RNGKindName | "default" });
        setSeed(c.seed);
        runif(10);
        expect(Array.from(getRandomSeed()).map(String)).toEqual(c.randomSeed);
        const state = getRandomSeed();
        expect(runif(250).reduce((s, v) => s + v, 0)).toBeCloseTo(Number(c.more), 9);
        // restoring the state gives the same stream again
        setRandomSeed(state);
        expect(runif(250).reduce((s, v) => s + v, 0)).toBeCloseTo(Number(c.more), 9);
      });
    }
  }
});

describe("RNGkind with the new kinds", () => {
  it("reports and keeps the kinds, and set.seed(kind, normal.kind) equals RNGkind then setSeed", () => {
    RNGkind({ kind: "Wichmann-Hill", normalKind: "Box-Muller" });
    expect(RNGkind()).toEqual({ kind: "Wichmann-Hill", normalKind: "Box-Muller", sampleKind: "Rejection" });
    const prev = RNGkind({ kind: "default", normalKind: "default" });
    expect(prev.kind).toBe("Wichmann-Hill");
    expect(RNGkind()).toEqual({ kind: "Mersenne-Twister", normalKind: "Inversion", sampleKind: "Rejection" });
  });
  it("rejects an unsupported kind (Ahrens-Dieter) without changing anything", () => {
    expect(() => RNGkind({ normalKind: "Ahrens-Dieter" as unknown as NormalKindName })).toThrow(RangeError);
    expect(RNGkind().normalKind).toBe("Inversion");
  });
  it("the kind code of .Random.seed carries the normal kind", () => {
    RNGkind({ normalKind: "Kinderman-Ramage" });
    setSeed(1);
    expect(getRandomSeed()[0]).toBe(10403 + 100);
    RNGkind({ kind: "Knuth-TAOCP-2002" });
    setSeed(1);
    expect(getRandomSeed()[0]).toBe(10506);
    expect(getRandomSeed().length).toBe(102);
  });
  it("a bad state is rejected", () => {
    setSeed(1);
    const s = Array.from(getRandomSeed());
    s[0] = 10400; // Wichmann-Hill with 626 integers
    expect(() => setRandomSeed(s)).toThrow(RangeError);
    expect(() => setRandomSeed([10404, ...new Array<number>(100).fill(1), 101])).toThrow(RangeError);
  });
});
