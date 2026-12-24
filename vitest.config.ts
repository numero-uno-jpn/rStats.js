import { readFileSync } from "node:fs";
import { configDefaults, defineConfig } from "vitest/config";

// RSTATS_TESTS=light leaves out the heavy tests of test/heavy.json (the comparisons with R and the other slow files):
// the CI runs them only when the computing code, the fixtures or the dependencies change (.github/workflows/ci.yml)
const light = process.env.RSTATS_TESTS === "light";
const heavy: string[] = light ? (JSON.parse(readFileSync(new URL("./test/heavy.json", import.meta.url), "utf8")) as { globs: string[] }).globs : [];

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    exclude: [...configDefaults.exclude, ...heavy],
    // With RSTATS_PRECISION (dd / double) set, write accuracy summaries; does nothing when unset
    setupFiles: ["test/helpers/precision.ts", "test/helpers/warningAudit.ts"],
    // A single fixture runs thousands to 20,000 cases, so allow plenty of time for slow CI machines
    // (qbeta takes about 6 s on GitHub Actions; qnchisq, qnt and pnt about 10 s locally)
    // The runners differ in speed by a third from one run to the next: confint.rma.mv took 95 to 139 s (1.49.2)
    testTimeout: 400_000,
  },
});
