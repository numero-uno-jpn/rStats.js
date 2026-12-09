// Chooses the CI's suite for a push or a pull request: "full" (every test, with the heavy ones of test/heavy.json) or
// "light" (RSTATS_TESTS=light). Full when the change touches what the heavy tests check: the computing code (src/, but
// for format's dictionaries and the entry points that only re-export), the fixtures, the test helpers, the heavy tests
// themselves, the configuration, or the dependencies. package.json and package-lock.json count by their contents, not
// their names (from 1.40.1's release, the user's decision of 2026-12-09): a release raises their version, which
// changes no test, so only the dependencies (and the test script) of package.json, and the packages of the lock
// without its own version, make a run full.
//
//   <changed file names, one per line, or TOO-MANY> | node scripts/ci-scope.mjs <base commit>
//
// Prints "full" or "light", and the reason on stderr. The base commit must be fetched (git fetch --depth=1 origin
// <sha>); when its files cannot be read, the run is full.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const base = process.argv[2];
const files = readFileSync(0, "utf8").split("\n").map((s) => s.trim()).filter(Boolean);

function decide() {
  if (!base || files.includes("TOO-MANY")) return ["full", "the changed files are not known"];
  const heavy = JSON.parse(readFileSync("test/heavy.json", "utf8")).globs.map((g) => new RegExp(`^${g.replace(/[.]/g, "[.]").replace(/[*]/g, "[^/]*")}$`));
  const byPath = /^src\/|^test\/fixtures\/|^test\/helpers\/|^test\/heavy[.]json$|^vitest[.]config[.]ts$|^tsconfig/;
  const notComputing = /^src\/format\/|^src\/entries\/(format|locales)[.]ts$|^src\/api-reference[.]ts$/;
  for (const f of files) {
    if (byPath.test(f) && !notComputing.test(f)) return ["full", f];
    if (heavy.some((r) => r.test(f))) return ["full", `${f} (a heavy test)`];
  }
  const old = (path) => {
    try {
      return JSON.parse(execFileSync("git", ["show", `${base}:${path}`], { encoding: "utf8", maxBuffer: 1 << 28 }));
    } catch {
      return null;
    }
  };
  const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  if (files.includes("package.json")) {
    const was = old("package.json");
    if (!was) return ["full", "package.json of the base cannot be read"];
    const now = JSON.parse(readFileSync("package.json", "utf8"));
    for (const k of ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies", "overrides", "engines", "type"]) {
      if (!same(was[k], now[k])) return ["full", `package.json: ${k}`];
    }
    if (!same(was.scripts?.test, now.scripts?.test)) return ["full", "package.json: scripts.test"];
  }
  if (files.includes("package-lock.json")) {
    const was = old("package-lock.json");
    if (!was) return ["full", "package-lock.json of the base cannot be read"];
    const now = JSON.parse(readFileSync("package-lock.json", "utf8"));
    // (the lock's own version, at the top and in its root package, follows package.json's version)
    const strip = (l) => ({ ...l, version: undefined, packages: { ...l.packages, "": { ...l.packages?.[""], version: undefined } } });
    if (!same(strip(was), strip(now))) return ["full", "package-lock.json: the packages"];
  }
  return ["light", "no computing code, fixture, helper, heavy test, configuration or dependency changed"];
}

const [scope, why] = decide();
console.error(`suite: ${scope} (${why})`);
console.log(scope);
