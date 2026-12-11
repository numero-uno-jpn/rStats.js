// Downloads NIST's Statistical Reference Datasets (StRD, https://www.itl.nist.gov/div898/strd/; works of the U.S.
// government, not under copyright in the U.S.) to test/fixtures/nist/<group>/<name>.dat, for test/nist.test.ts and
// the page on reliability (scripts/reliability.mjs): univariate summary statistics (9), analysis of variance (11),
// linear least squares (11) and nonlinear least squares (27). Each file holds the data and NIST's certified values.
//
//   node scripts/nist-fetch.mjs          (files already present are kept; Node 22.18 or later: loads a .ts helper)
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { NIST } from "../test/helpers/nist.ts";

const root = fileURLToPath(new URL("..", import.meta.url));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [group, { path, names }] of Object.entries(NIST)) {
    mkdirSync(`${root}test/fixtures/nist/${group}`, { recursive: true });
    for (const name of names) {
      const file = `${root}test/fixtures/nist/${group}/${name}.dat`;
      if (existsSync(file)) continue;
      const url = `https://www.itl.nist.gov/div898/strd/${path}/${name}.dat`;
      // (NIST answers a wrong path with a redirect to its home page: not followed)
      const res = await fetch(url, { redirect: "manual" });
      if (res.status !== 200) throw new Error(`${group}/${name}: HTTP ${res.status}`);
      writeFileSync(file, (await res.text()).replace(/\r\n/g, "\n"));
      console.log(`${group}/${name}`);
    }
  }
}
