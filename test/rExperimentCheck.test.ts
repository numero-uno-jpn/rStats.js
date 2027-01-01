// scripts/r-experiment-check.mjs, the clean-room check of the R scripts that .github/workflows/r-experiments.yml runs.
// It must let a script use a common word that is also a function's name as its own variable (mt, ns, auc, bs, step),
// and must still refuse anything that could show a function's source.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("..", import.meta.url));
const dir = mkdtempSync(`${tmpdir()}/rcheck-`);
let n = 0;
/** Runs the check on a script; returns the problems it reports (empty: the script passes) */
const check = (code: string): string[] => {
  const file = `${dir}/s${n++}.R`;
  writeFileSync(file, code);
  const r = spawnSync(process.execPath, ["scripts/r-experiment-check.mjs", file], { cwd: root, encoding: "utf8" });
  return r.stdout.split("\n").filter(Boolean);
};

describe("r-experiment-check: the script's own variables", () => {
  it("accepts names assigned, looped over or taken as parameters", () => {
    expect(check("mt <- mtcars\nfit <- lm(mpg ~ wt, data = mt)\nns <- 3; bs <- ns + 1\n")).toEqual([]);
    expect(check("for (auc in 1:3) print(auc)\nout <- sapply(1:3, function(step) step + 1)\n")).toEqual([]);
    expect(check("f <- function(line) {\n  line <- line + 1\n  line\n}\n")).toEqual([]);
  });
  it("accepts a variable of a formula, a string label and do.call with a function", () => {
    expect(check("fit <- nls(density ~ SSlogis(log(conc), Asym, xmid, scal), data = DNase1)\n")).toEqual([]);
    expect(check('x <- c(method = "IRR", "SD")\n')).toEqual([]);
    expect(check("fit <- do.call(MASS::isoMDS, list(1))\n")).toEqual([]);
  });
  it("still refuses a function named without being called", () => {
    expect(check("print(cuminc)\n")).toHaveLength(1);
    expect(check("print(MASS::isoMDS)\n")).toHaveLength(1);
    expect(check("print(PropCIs::scoreci.mp)\n")).toHaveLength(1);
    expect(check("PropCIs::scoreci.mp(1, 2, 10, 0.95)$conf.int\n")).toEqual([]);
    expect(check("x <- base::line; mt <- line\n").length).toBeGreaterThan(0);
  });
  it("does not take the function for the script's variable", () => {
    expect(check("step <- step\n")).toHaveLength(1); // the right-hand side names the function
    expect(check("cuminc <- cuminc\nprint(cuminc)\n").length).toBeGreaterThan(0);
    expect(check("f <- function() { step <- 1 }\nprint(step)\n")).toHaveLength(1); // another scope
    expect(check("f <- function(auc) auc\nprint(auc)\n")).toHaveLength(1);
    expect(check("mt <- 1; print(line)\n")).toHaveLength(1);
  });
  it("refuses removing the variable again and the ways from a string to a function or an environment", () => {
    expect(check("step <- 1\nrm(step)\nprint(step)\n").length).toBeGreaterThan(0);
    expect(check('x <- getExportedValue("cmprsk", "cuminc")\n').length).toBeGreaterThan(0);
    expect(check('e <- as.environment("package:cmprsk"); e$cuminc\n').length).toBeGreaterThan(0);
    expect(check('print(get("cuminc"))\n').length).toBeGreaterThan(0);
    expect(check('args <- 1; args(lm)\n')).toHaveLength(1);
  });
  it("refuses a function named in a string where a string can be resolved", () => {
    expect(check('do.call("cuminc", list())\n')).toHaveLength(1);
    expect(check('x <- sapply("cuminc", identity)\n')).toHaveLength(1);
  });
});

describe("r-experiment-check: the scripts of the repository", () => {
  it("passes every experiments/*.R and experiments/repro/*.R", () => {
    const files = ["experiments", "experiments/repro"].flatMap((d) =>
      readdirSync(`${root}/${d}`).filter((f) => f.endsWith(".R")).map((f) => `${d}/${f}`));
    // (in parts: the command line of Windows holds about 32,000 characters)
    for (let at = 0; at < files.length; at += 100) {
      const r = spawnSync(process.execPath, ["scripts/r-experiment-check.mjs", ...files.slice(at, at + 100)], { cwd: root, encoding: "utf8" });
      expect(r.error).toBeUndefined();
      expect(r.stdout).toBe("");
      expect(r.status).toBe(0);
    }
  });
});
