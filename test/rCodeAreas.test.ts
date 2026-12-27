// rCode by area (test/helpers/rcode/): the code of every case was run in R (oracle/r-code-<area>.R), and the numbers of
// rStats.js agree with R's. The functions of 1.51.0 are in rCode.test.ts.
//
// Written for rStats.js.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { AREAS, areaFile, flat, resolved } from "./helpers/rcode/index.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (path: string): string => readFileSync(join(root, path), "utf8");

/** Every function of the entries (the last one of a name, all the same function) */
const library: Record<string, (...a: unknown[]) => unknown> = {};
for (const file of readdirSync(join(root, "src/entries"))) {
  Object.assign(library, await import(pathToFileURL(join(root, "src/entries", file)).href));
}

for (const area of AREAS) {
  describe(`rCode against R: ${area.name}`, () => {
    const fixture = JSON.parse(read(`test/fixtures/r-code-${area.name}.json`)) as { cases_md5: string; cases: { id: string; values: string[] }[] };

    it(`the code run in R is today's (else: node scripts/r-code-areas.mjs ${area.name} && npm run oracle -- r-code-${area.name})`, () => {
      expect(new Set(area.cases.map((c) => c.id)).size).toBe(area.cases.length);
      expect(read(`oracle/_r-code-${area.name}.R`)).toBe(areaFile(area));
      expect(areaFile(area)).toContain(`cases_md5 <- "${fixture.cases_md5}"`);
    });

    it.each(area.cases.map((c) => [c.id, c] as const))("%s", (id, c) => {
      const want = fixture.cases.find((f) => f.id === id)!.values.map((s) => (s === "NA" ? NaN : Number(s.replace("Inf", "Infinity"))));
      const args = resolved(c, library);
      if (c.seed !== undefined) library.setSeed!(c.seed);
      const got = flat(c.js(library[c.fn]!(...args) as never));
      const { tolerance = 1e-9, absolute = 1e-13 } = c;
      expect(want.length, "numbers compared").toBeGreaterThan(0);
      expect(got.length).toBe(want.length);
      want.forEach((w, i) => {
        if (!Number.isFinite(w)) expect(got[i], `[${i}]`).toBe(w);
        else expect(Math.abs(got[i]! - w), `[${i}]: ${got[i]}, R ${w}`).toBeLessThanOrEqual(tolerance * Math.abs(w) + absolute);
      });
    });
  });
}
