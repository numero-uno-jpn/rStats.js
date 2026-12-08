// The clean-room rewrite of 2026-12 (experiments/precleanroom-log.md): for the cases of test/helpers/
// precleanroomCases.ts, scripts/precleanroom-bits.mjs records the results of the old code of a group before it is
// rewritten (test/fixtures/precleanroom-bits.json), and those of the new code once the differences are decided
// against high-precision references (the group is then "settled"; experiments/precleanroom-<group>-differences.txt).
// This test keeps them bit for bit, except the cases listed in `decided`.
// The record is of one platform (the last bits of Math.log, Math.pow and the like differ between macOS and Linux), so
// a group is compared only on the platform it was recorded on.
import { readFileSync } from "node:fs";
import { arch, platform } from "node:process";
import { describe, expect, it } from "vitest";
import { outcome, precleanroomCases } from "./helpers/precleanroomCases.js";

interface Group {
  commit: string;
  settled?: boolean;
  platform: string;
  results: Record<string, unknown>;
}
const fixture = JSON.parse(readFileSync(new URL("./fixtures/precleanroom-bits.json", import.meta.url), "utf8")) as { groups: Record<string, Group> };

/** Cases whose result changed on purpose, with the section of the log that decides it */
const decided: Record<string, Record<string, string>> = {};

/**
 * The functions of a group already rewritten while the rest of it is not (a group is settled as a whole): their cases
 * are compared with the high-precision references (scripts/mpmath/precleanroom_<group>.py) instead, until the group
 * is recorded again. The log records each step.
 */
const inProgress: Record<string, readonly string[]> = { G2: ["dkumar ", "pkumar ", "qkumar ", "rkumar ", "dinvgamma ", "pinvgamma ", "qinvgamma ", "rinvgamma ", "dlaplace ", "plaplace ", "qlaplace ", "rlaplace ", "dpareto ", "ppareto ", "qpareto ", "rpareto ", "darcsine ", "parcsine ", "qarcsine ", "rarcsine ", "dtriang ", "ptriang ", "qtriang ", "rtriang "] };

const cases = precleanroomCases();
for (const [group, rec] of Object.entries(fixture.groups)) {
  const here = `${platform}-${arch}` === rec.platform;
  describe.skipIf(!here)(`${group} keeps the results of ${rec.commit}${rec.settled ? " (settled)" : ""}`, () => {
    const mine = cases.filter((c) => c.group === group);
    it("has the recorded cases", () => expect(mine.map((c) => c.name).sort()).toEqual(Object.keys(rec.results).sort()));
    const changed: string[] = [];
    for (const c of mine) {
      const got = outcome(c.run);
      if (decided[group]?.[c.name] !== undefined || inProgress[group]?.some((p) => c.name.startsWith(p))) continue;
      if (JSON.stringify(got) !== JSON.stringify(rec.results[c.name])) changed.push(`${c.name}\n  old ${JSON.stringify(rec.results[c.name])}\n  new ${JSON.stringify(got)}`);
    }
    it("gives the same results", () => expect(changed.slice(0, 20).join("\n")).toBe(""));
    it("changes no more than counted", () => expect(changed.length).toBe(0));
  });
}
