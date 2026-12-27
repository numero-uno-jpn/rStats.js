// The clean-room rewrite of 2026-12 (experiments/precleanroom-log.md): for the cases of test/helpers/
// precleanroomCases.ts, scripts/precleanroom-bits.mjs records the results of the old code of a group before it is
// rewritten (test/fixtures/precleanroom-bits.json), and those of the new code once the differences are decided
// against high-precision references (the group is then "settled"; experiments/precleanroom-<group>-differences.txt).
// This test keeps them bit for bit, except the cases listed in `decided`.
// The record is of one platform and one major version of Node (the last bits of Math.log, Math.pow and the like differ
// between macOS and Linux, and between the V8 of Node 22 and of Node 24), so a group is compared only where it was
// recorded (before 1.47.0 only the platform was compared, and Node 22 on the Mac failed 4 tests of G1 and G5).
import { readFileSync } from "node:fs";
import { arch, platform, versions } from "node:process";
import { describe, expect, it } from "vitest";
import { outcome, precleanroomCases } from "./helpers/precleanroomCases.js";

interface Group {
  commit: string;
  settled?: boolean;
  platform: string;
  /** The Node that recorded it (`v24.19.0`) */
  node?: string;
  results: Record<string, unknown>;
}
const fixture = JSON.parse(readFileSync(new URL("./fixtures/precleanroom-bits.json", import.meta.url), "utf8")) as { groups: Record<string, Group> };

/** Cases whose result changed on purpose, with the section of the log that decides it */
const decided: Record<string, Record<string, string>> = {};
/** The same by a pattern of the case names, for a decision that covers many cases */
const decidedPatterns: Record<string, Array<[RegExp, string]>> = {
  G1: [[/^both prob and mu$/, "1.44.3 GLM distributions2-deep G1: distSummary's nbinom with prob and mu both is an error, as dnbinom"],
    // the median of F with df1 = 1e300 comes from qf's limit for large df1: Inf, not 0, for df2 = 1e-300; for the
    // others the relative error is at most 3e-15 (5e-16 before; experiments/fix1492/F1/f-median.txt)
    [/^f \{"df1":1e\+300,"df2":[\d.e-]+\}$/, "1.49.2 F1: qf with large df1"],
    [/^f \{"df1":[\d.e+-]+,"df2":"Infinity"\}$/, "1.49.2 J7: distSummary of F with df2 = Infinity, the chi-square over df1 (NaN before)"]],
  G3: [
    // values that differ by 1 or 2 units in the last place: the deviations from the exact mean (1.75, -0.25, -1.25, -0.25
    // times 2^-53 for v30), where they were taken from the mean rounded to double (experiments/far-from-zero)
    [/^scale v(30|36) /, "1.50.0 scale: the deviations without the rounding of the mean (D1710)"],
    // n p = 101 * (k / 101) a hair off a whole number: the value of type 1 and 2 there (review3 descriptive D7)
    [/^quantileR n101 type[12]$/, "1.49.2 J8: quantile of types 1 to 3 at a whole n p"],
    // a value on a made break up to rounding is on it (review3 descriptive D9)
    [/^cut v25 2 \{("includeLowest":true)?\}$/, "1.49.2 J8: cut(number) with values on a break"],
  ],
  G4: [
    // R: matrix(1:4, 2) + numeric(0) is numeric(0) (experiments/review1443-log.md 15, GLM linalg G3)
    [/^(add|subtract|multiply|divide) (\S+ v0|v0 \S+|\S+ m0|m0 \S+)$/, "1.44.3 GLM linalg G3: an operation with a zero-length vector is zero-length, as R"],
    [/^outer bad fun$/, "1.44.3 GLM linalg G4: R's message for a function name not found"],
  ],
  G5: [
    [/^(spline|splineN|splineMM) (empty|len) foo$/, "1.44.3 GLM numerics H1: the method is matched first, as R's match.arg"],
    // knots whose range is outside [2^-100, 2^100] built in x / 2^k (NaN before, R's values on the rescaled data now)
    [/^(spline|splineN|splineMM) tiny |^splinefun (tiny|huge hyman) /, "1.47.0 W3 num-2 (D1504): splines of knots about 1e+-300 apart, experiments/w147/w3/log.md"],
    [/^splinefunH empty$/, "1.49.2 F2: no points at all is an error, as in splinefun"],
  ],
};

/**
 * The functions of a group already rewritten while the rest of it is not (a group is settled as a whole): their cases
 * are compared with the high-precision references (scripts/mpmath/precleanroom_<group>.py) instead, until the group
 * is recorded again. The log records each step.
 */
const inProgress: Record<string, readonly string[]> = {};

/**
 * The recorded result of splinefun's cases with the one value that changed on purpose: the third derivative at
 * x = NaN (the last x), which was that of a piece and is NaN now (1.49.2 F2, experiments/fix1492/F2/log.md); and the
 * mean of F for df2 <= 2, which was NaN and is Infinity now (1.49.2 J7), the other fields as recorded
 */
const recorded = (name: string, result: unknown): unknown => {
  const f = /^f \{"df1":([\d.e+-]+),"df2":([\d.e+-]+)\}$/.exec(name);
  if (f !== null && Number(f[1]) > 0 && Number(f[2]) > 0 && Number(f[2]) <= 2) return { ...(result as object), mean: "7ff0000000000000" };
  if (!name.startsWith("splinefun ")) return result;
  const r = structuredClone(result) as [Array<unknown[] | string>?] | string;
  const third = Array.isArray(r) && Array.isArray(r[0]) ? r[0][3] : undefined;
  if (Array.isArray(third) && third.length === 17) third[16] = "NaN";
  return r;
};

const cases = precleanroomCases();
for (const [group, rec] of Object.entries(fixture.groups)) {
  const major = (v: string | undefined): string | undefined => v?.replace(/^v/, "").split(".")[0];
  const here = `${platform}-${arch}` === rec.platform && (rec.node === undefined || major(rec.node) === major(versions.node));
  describe.skipIf(!here)(`${group} keeps the results of ${rec.commit}${rec.settled ? " (settled)" : ""}`, () => {
    const mine = cases.filter((c) => c.group === group);
    it("has the recorded cases", () => expect(mine.map((c) => c.name).sort()).toEqual(Object.keys(rec.results).sort()));
    const changed: string[] = [];
    for (const c of mine) {
      const got = outcome(c.run);
      if (decided[group]?.[c.name] !== undefined || decidedPatterns[group]?.some(([re]) => re.test(c.name)) || inProgress[group]?.some((p) => c.name.startsWith(p))) continue;
      const old = JSON.stringify(recorded(c.name, rec.results[c.name]));
      if (JSON.stringify(got) !== old) changed.push(`${c.name}\n  old ${old}\n  new ${JSON.stringify(got)}`);
    }
    it("gives the same results", () => expect(changed.slice(0, 20).join("\n")).toBe(""));
    it("changes no more than counted", () => expect(changed.length).toBe(0));
  });
}
