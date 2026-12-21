// format() on every value of every doc example (about 1600 values of 900 functions), in English and Japanese, as text
// and Markdown, brief and full: it never throws, never prints "[object Object]" or "undefined", and every message
// it uses is in both dictionaries. And the methods of the tests have Japanese terms: those the examples' results
// carry, and the fixed method strings of src/ (a new test without its term turns this red).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { format, localeJa, toBlocks, type Block, type Text } from "../src/entries/format.js";
import { localeDe, localeEs, localeFr, localeKo, localePt, localeZh } from "../src/entries/locales.js";
import { en } from "../src/format/locale.js";
import { exampleValues } from "./helpers/exampleValues.js";

const ja = localeJa();
/** The dictionaries of rStats.js/locales (1.40.0): each value is formatted in each once more */
const others = [localeZh(), localeKo(), localeEs(), localeDe(), localeFr(), localePt()];
const all = exampleValues();

/** The message keys a value's blocks use */
function messages(blocks: readonly Block[]): Set<string> {
  const out = new Set<string>();
  const text = (t: Text | undefined): void => {
    if (t === undefined || typeof t === "string") return;
    if ("msg" in t) {
      out.add(t.msg);
      for (const p of Object.values(t.params ?? {})) text(p);
    } else if ("join" in t) t.join.forEach(text);
  };
  for (const b of blocks) {
    if (b.type === "fields") {
      text(b.title);
      for (const r of b.rows) (text(r.label), text(r.value));
    } else if (b.type === "table") {
      text(b.title);
      b.columns.forEach(text);
      b.rowNames?.forEach(text);
      for (const r of b.cells) r.forEach(text);
    } else if (b.type === "list") text(b.title);
    else text(b.text);
  }
  return out;
}

describe("format on the values of the doc examples", () => {
  it("the examples run (test/docExamples.test.ts checks their values)", () => {
    expect(all.filter((f) => f.errors.length > 0).map((f) => `${f.name}: ${f.errors[0]!.slice(0, 200)}`)).toEqual([]);
  });
  for (const { name, values } of all) {
    if (values.length === 0) continue;
    it(name, () => {
      const problems: string[] = [];
      for (const v of values) {
        for (const options of [{}, { locale: ja }, { as: "markdown" as const, locale: ja }, { full: true }, ...others.map((locale) => ({ locale }))]) {
          let s = "";
          try {
            s = format(v, options);
          } catch (err) {
            problems.push(`${JSON.stringify(options)}: threw ${String(err)}`);
            continue;
          }
          // (line by line: a full output can have a line of a million characters)
          const bad = s.split("\n").find((l) => l.includes("[object Object]") || /\bundefined\b/.test(l));
          if (bad !== undefined) problems.push(`${JSON.stringify(options)}: ${bad.slice(0, 200)}`);
        }
        for (const m of messages(toBlocks(v))) {
          if (en.messages[m] === undefined) problems.push(`message "${m}" not in English`);
          if (ja.messages[m] === undefined) problems.push(`message "${m}" not in Japanese`);
          for (const o of others) if (o.messages[m] === undefined) problems.push(`message "${m}" not in ${o.tag}`);
        }
      }
      expect(problems).toEqual([]);
    });
  }
});

/** Method strings fixed in the source: `method: "..."`, `method = "..."` and the strings of a conditional method */
function sourceMethods(): Set<string> {
  const root = fileURLToPath(new URL("../src", import.meta.url));
  const out = new Set<string>();
  const visit = (dir: string): void => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) visit(p);
      else if (p.endsWith(".ts") && !p.includes("/format/")) {
        const src = readFileSync(p, "utf8");
        // (template literals are left out: their parts are not methods; their results are checked through the examples)
        for (const m of src.matchAll(/\bmethod\s*[:=]\s*([^,;\n`]*)/g)) for (const s of m[1]!.matchAll(/"([^"]+)"/g)) out.add(s[1]!);
      }
    }
  };
  visit(root);
  return out;
}

/** The names of tests and power calculations (not of optimizers, estimators and other methods) */
const TEST_NAME = /\b(test|Test|TOST|power calculation|correlation (rho|tau)|product-moment correlation|concordance|analysis of means)\b|^Power for /;
/** Strings that look like test names but are not the method of a result */
const NOT_METHODS = new Set(["t-test", "TOST", "Conditional MLE & exact CI from 'fisher.test'", "Brunner-Munzel Test Statistic", "no non-zero differences for the signed rank test"]);

describe("Japanese terms for the methods of tests", () => {
  it("every method the examples' results carry", () => {
    const seen = new Set<string>();
    const visit = (o: unknown, depth: number): void => {
      if (depth > 2 || o === null || typeof o !== "object" || Array.isArray(o)) return;
      const r = o as Record<string, unknown>;
      if (typeof r.method === "string" && (typeof r.pValue === "number" || typeof r.power === "number")) seen.add(r.method);
      for (const v of Object.values(r)) visit(v, depth + 1);
    };
    for (const { values } of all) for (const v of values) visit(v, 0);
    // (a code such as binomDiffEquivalenceTest's "mn" is not a name to translate)
    expect([...seen].filter((m) => m.includes(" ") && ja.terms[m] === undefined && ja.terms[m.trim()] === undefined)).toEqual([]);
  });
  it("every fixed method string of src/ that names a test", () => {
    const missing = [...sourceMethods()].filter((m) => TEST_NAME.test(m) && !NOT_METHODS.has(m) && ja.terms[m] === undefined);
    expect(missing).toEqual([]);
  });
});
