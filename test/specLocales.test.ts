/**
 * The texts of the forms (spec/rstats-cs/locales): English and seven translations, held to the same conditions.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
// @ts-expect-error the tools of the specification are JavaScript
import { LANGUAGES, MANIFEST, TRANSLATIONS, conceptsFor, englishIssues, readConcepts, translationIssues } from "../scripts/rstats-cs/lib/locales.mjs";

interface Issue { id: string; area: string; issue: string; detail?: string }

const HOW = "After a new function or a change of its texts: npm run spec:ui-metadata; node scripts/rstats-cs/locales.mjs"
  + " --sync; --export <file>; translate into all seven languages; --import <file>; --check (spec/rstats-cs/README.md, Locales).";
const listed = (issues: Issue[]) => issues.slice(0, 10)
  .map((item) => `${item.issue} ${item.area} ${item.id}${item.detail ? ": " + item.detail : ""}`);

describe("spec/rstats-cs/locales", () => {
  it("has the seven translations", () => {
    expect(LANGUAGES.length).toBe(8);
    expect(TRANSLATIONS).toEqual(["ja", "zh-Hans", "ko", "es", "de", "fr", "pt-BR"]);
  });

  it("locales/en is the English of the UI manifest", () => {
    for (const script of ["build-api-inventory.mjs", "build-ui-metadata.mjs"]) {
      execFileSync(process.execPath, [`scripts/rstats-cs/${script}`], { stdio: "pipe" });
    }
    const issues = englishIssues(JSON.parse(readFileSync(MANIFEST, "utf8"))) as Issue[];
    expect({ count: issues.length, first: listed(issues) }, HOW).toEqual({ count: 0, first: [] });
  }, 120_000);

  it.each(TRANSLATIONS as string[])("%s: nothing missing, stale or extra, and the checks pass", (tag) => {
    const issues = translationIssues(tag) as Issue[];
    expect({ count: issues.length, first: listed(issues) }, HOW).toEqual({ count: 0, first: [] });
  });

  it("terms/concepts.json fits its schema, with unique IDs and existing functions", () => {
    execFileSync(process.execPath, ["scripts/rstats-cs/ajv-validate.mjs", "spec/rstats-cs/schema/concepts.schema.json",
      "spec/rstats-cs/locales/terms/concepts.json"], { stdio: "pipe" });
    const dir = "spec/rstats-cs/functions";
    const names = new Set(readdirSync(dir).flatMap((area) => readdirSync(`${dir}/${area}`)
      .map((file) => JSON.parse(readFileSync(`${dir}/${area}/${file}`, "utf8")).function.name as string)));
    const concepts = readConcepts() as { id: string; functions: string[] }[];
    expect(new Set(concepts.map((c) => c.id)).size).toBe(concepts.length);
    expect(concepts.flatMap((c) => c.functions.filter((f) => !names.has(f)).map((f) => `${c.id}: ${f}`))).toEqual([]);
  }, 60_000);

  it("gives the sense of the message's function", () => {
    const found = conceptsFor("powerTTest:options.power:label", "Power") as { definition: string }[];
    expect(found.map((c) => c.definition)).toEqual([expect.stringContaining("Statistical power")]);
  });
});
