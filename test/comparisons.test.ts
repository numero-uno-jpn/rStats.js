// Every exported function is compared with R (or with a high-precision reference) somewhere: test/comparisons.json
// names, for each export of src/entries/*.ts, a test file and a fixture it reads, or the reason it has no counterpart
// in R. A new function without an entry, an entry for a function that is no longer exported, or an entry whose test
// file no longer uses the function or the fixture fails here. The checks are by text (the test file names the
// function and the fixture) so that they stay cheap and do not depend on how a test is written; whether the test
// really compares the values is for the review of that test. CONTRIBUTING.md ("How results are checked against R")
// has the rule.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (f: string): string => readFileSync(`${root}/${f}`, "utf8");
const { AREAS } = (await import(`${root}/scripts/areas.mjs`)) as { AREAS: string[] };

interface Comparison {
  /** The test file, from the repository's root (test/<name>.test.ts) */
  test: string;
  /** test/fixtures/<name>.json (or <name>.mpmath.json), or test/fixtures/<group>.json#<experiment> */
  fixture: string;
  /** A helper that calls the function for the test (test/helpers/<name>.ts); the fixture then names the function */
  via?: string;
}
interface Ledger {
  compared: Record<string, Comparison[]>;
  exempt: Record<string, string>;
  pending: Record<string, string>;
}
const ledger = JSON.parse(read("test/comparisons.json")) as Ledger;

const exported = new Set<string>();
for (const area of AREAS) {
  const m = (await import(`${root}/src/entries/${area}.ts`)) as Record<string, unknown>;
  for (const name of Object.keys(m)) exported.add(name);
}

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** `word` as a whole identifier (or name with dashes) in `text` */
const mentions = (text: string, word: string): boolean => new RegExp(`(?<![\\w$-])${escape(word)}(?![\\w$-])`).test(text);
/** The ways a test reads a fixture: loadFixture, loadHTestFixture, htestSuite, fixtureSuite, ..., experimentR or a path */
const READS_FIXTURE = /Fixture\(|Suite\(|loadReference\(|experimentR\(|fixtures\//;

/** What is wrong with one comparison (empty when nothing is) */
function problems(name: string, c: Comparison): string[] {
  const out: string[] = [];
  if (!/^test\/.+\.test\.ts$/.test(c.test) || !existsSync(`${root}/${c.test}`)) return [`${name}: no test file ${c.test}`];
  const text = read(c.test);
  if (c.via === undefined) {
    if (!mentions(text, name)) out.push(`${name}: ${c.test} does not use ${name}`);
  } else {
    const helper = c.via.replace(/^test\//, "").replace(/\.ts$/, "");
    if (!existsSync(`${root}/${c.via}`)) out.push(`${name}: no helper ${c.via}`);
    else if (!mentions(read(c.via), name)) out.push(`${name}: ${c.via} does not use ${name}`);
    if (!text.includes(`./${helper}.js`)) out.push(`${name}: ${c.test} does not import ${c.via}`);
  }
  const [file, experiment] = c.fixture.split("#") as [string, string | undefined];
  if (!/^test\/fixtures\/[\w.-]+\.json$/.test(file) || !existsSync(`${root}/${file}`)) return [...out, `${name}: no fixture ${file}`];
  if (!READS_FIXTURE.test(text)) out.push(`${name}: ${c.test} reads no fixture`);
  if (experiment === undefined) {
    const stem = file.replace(/^test\/fixtures\//, "").replace(/(\.mpmath)?\.json$/, "");
    if (!mentions(text, stem)) out.push(`${name}: ${c.test} does not name the fixture ${stem}`);
  } else {
    const experiments = (JSON.parse(read(file)) as { experiments?: Record<string, unknown> }).experiments ?? {};
    if (!(experiment in experiments)) out.push(`${name}: ${file} has no experiment ${experiment}`);
    if (!text.includes("experimentR(") || !mentions(text, experiment)) out.push(`${name}: ${c.test} does not read the experiment ${experiment}`);
  }
  if (c.via !== undefined && !read(file).includes(`"${name}"`)) out.push(`${name}: ${file} does not name ${name}`);
  return out;
}

describe("test/comparisons.json (the ledger of comparisons with R)", () => {
  const sections = [ledger.compared, ledger.exempt, ledger.pending];
  const listed = sections.flatMap((s) => Object.keys(s));

  it("has an entry for every exported function", () => {
    const missing = [...exported].filter((n) => !listed.includes(n)).sort();
    expect(missing, "exported functions without an entry in test/comparisons.json").toEqual([]);
  });

  it("names only exported functions, each once", () => {
    expect(listed.filter((n) => !exported.has(n)), "entries for names that src/entries/*.ts does not export").toEqual([]);
    expect(listed.filter((n, i) => listed.indexOf(n) !== i), "names in more than one entry").toEqual([]);
  });

  it("names, for each comparison, a test file that uses the function and reads the fixture", () => {
    const bad: string[] = [];
    for (const [name, list] of Object.entries(ledger.compared)) {
      if (!Array.isArray(list) || list.length === 0) bad.push(`${name}: no comparison`);
      else for (const c of list) bad.push(...problems(name, c));
    }
    expect(bad).toEqual([]);
  });

  it("gives a reason for each exemption", () => {
    const bad = Object.entries(ledger.exempt).filter(([, why]) => typeof why !== "string" || why.trim().length < 20).map(([n]) => n);
    expect(bad, "exemptions without a reason").toEqual([]);
  });

  it("has no pending entries (functions still without a comparison with R)", () => {
    expect(Object.entries(ledger.pending).map(([n, why]) => `${n}: ${why}`)).toEqual([]);
  });
});
