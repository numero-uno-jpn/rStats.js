// 1.30.0: Tukey's smoothers against R (experiments/smooth130-tukey*.json, smooth130-log.md 2). R's compound kinds with
// endrule "copy" run S with do.ends switched (Choice 4 of oracle/smooth130-behaviour.md): rStats.js's "copy" copies,
// so R's values are compared with doEnds given as R effectively uses it.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { tukeySmooth, type TukeySmoothKind } from "../src/smoothing/tukeySmooth.js";

const read = (f: string): any => JSON.parse(readFileSync(new URL(`../experiments/${f}.json`, import.meta.url), "utf8"));
const T = read("smooth130-tukey"), TS = read("smooth130-tukeyS"), TC = read("smooth130-tukeyC"), TS2 = read("smooth130-tukeyS2");
const vecs: Record<string, number[]> = {
  help1: [4, 1, 3, 6, 6, 4, 1, 6, 2, 4, 2], help2: [1, 1, ...Array.from({ length: 19 }, (_, i) => 19 - i)], help3: [8, 9, 10, 10, 0, 0, 9, 9],
  ties: [1, 3, 3, 2, 2, 2, 5, 5, 1, 1, 4, 4, 4], steps: [1, 1, 5, 5, 5, 2, 2, 8, 8, 8, 8, 3], mono: [1, 2, 3, 4, 5, 6, 7],
  alt: [1, 9, 1, 9, 1, 9, 1, 9, 1], frac: [1.5, 2.25, 0.5, 3.75, 3.75, 1.25, 8.5, 2, 2, 7.5, 0.25],
};
const compound = (k: string): boolean => k === "3RS3R" || k === "3RSS" || k === "3RSR";
const arr = (v: unknown): number[] => (Array.isArray(v) ? v : [v]) as number[];

describe("tukeySmooth", () => {
  it("every kind, twicing and end rule on the designed vectors (values and iter)", () => {
    let n = 0;
    for (const key of Object.keys(T)) {
      const p = key.split("|");
      const x = vecs[p[0]!];
      if (!x || p.length !== 4) continue;
      const r = T[key];
      const userDo = p[2] === "TRUE";
      let kind: TukeySmoothKind, twiceit = false, doEnds: boolean;
      if (p[1] === "S_doends" || p[1] === "3RS3R_doends") {
        kind = p[1] === "S_doends" ? "S" : "3RS3R";
        doEnds = kind === "3RS3R" && p[3] === "copy" ? !userDo : userDo;
      } else {
        kind = p[1] as TukeySmoothKind;
        twiceit = userDo;
        doEnds = compound(kind) && p[3] === "copy";
      }
      const got = tukeySmooth(x, { kind, twiceit, endrule: p[3] as "Tukey" | "copy", doEnds });
      expect(got.y, key).toEqual(arr(r.value));
      if (r.attrs.iter !== undefined) expect(got.iter, key).toBe(r.attrs.iter);
      n++;
    }
    expect(n).toBe(256);
  });
  it("short vectors, constant, errors", () => {
    for (let n = 0; n <= 5; n++) for (const kind of ["3RS3R", "3RSS", "3RSR", "3R", "3", "S"] as TukeySmoothKind[]) {
      // (n3|3: R's 4 3 3 reads the left end against 0; rStats.js applies Tukey's rule, 3 3 3: the user's decision of
      // 2026-12-14, experiments/review1444-log.md 1)
      const r = n === 3 && kind === "3" ? { value: [3, 3, 3], attrs: { iter: 1 } } : T[`n${n}|${kind}`];
      const got = tukeySmooth([4, 1, 3, 6, 2].slice(0, n), { kind });
      expect(got.y, `n${n}|${kind}`).toEqual(arr(r.value));
      if (r.attrs.iter !== undefined) expect(got.iter, `n${n}|${kind}`).toBe(r.attrs.iter);
    }
    expect(tukeySmooth([4, 1, 3], { kind: "3", endrule: "copy" }).y).toEqual(T.n3_copy.value);
    expect(tukeySmooth([3, 3, 3, 3, 3, 3, 3, 3]).y).toEqual(T.constant.value);
    expect(() => tukeySmooth([1, 3, NaN, 5, 2, 8, 1])).toThrow("attempt to smooth NA values");
    expect(tukeySmooth([1, 3, Infinity, 5, 2, 8, 1]).y).toEqual(arr(T.inf.value).map((v) => (v === ("Inf" as unknown) ? Infinity : v)));
  });
  it("splitting on designed flats (values; R's changed flag is wrong in some cases)", () => {
    for (const key of Object.keys(TS)) {
      const [, de, er] = key.split("|");
      const r = TS[key];
      expect(tukeySmooth(r.x, { kind: "S", doEnds: de === "TRUE", endrule: er as "Tukey" | "copy" }).y, key).toEqual(arr(r.y));
    }
    for (const key of Object.keys(TS2)) {
      const r = TS2[key];
      if (!r.x) continue;
      expect(tukeySmooth(r.x, { kind: "S" }).y, key).toEqual(arr(r.y));
    }
  });
  it("compound kinds on designed and random vectors (R's one miss is its S flag: log 2.4)", () => {
    const misses: string[] = [];
    for (const key of Object.keys(TC)) {
      const [, kind, de, er] = key.split("|");
      const r = TC[key];
      const userDo = de === "TRUE";
      const doEnds = er === "copy" ? !userDo : userDo;
      const got = tukeySmooth(r.x, { kind: kind as TukeySmoothKind, doEnds, endrule: er as "Tukey" | "copy" });
      if (got.y.some((v, i) => v !== arr(r.y)[i])) {
        misses.push(key);
        // R skips the stages after an S step whose flag it gets wrong, returning the 3R stage; rStats.js runs them
        // (Choice 4)
        expect(arr(r.y), key).toEqual(tukeySmooth(r.x, { kind: "3R", endrule: er as "Tukey" | "copy" }).y);
      }
    }
    expect(misses.every((k) => k.startsWith("rnd6|"))).toBe(true);
    expect(misses.length).toBe(8);
  });
});
