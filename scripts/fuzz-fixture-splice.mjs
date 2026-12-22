#!/usr/bin/env node
// Puts the output of one fuzz1351 experiment into the fixture of its area without running R again (1.48.0: the user's
// decision of 2026-12-22, to stop rebuilding a whole area under amd64 emulation for one new array). The output is the
// one JSON document the experiment printed, experiments/<name>.json, from the run of experiments/<name>.R on the
// oracle's image (x86_64 R 4.6.2); the experiment must already be copied unchanged to oracle/_<name>.R, so that
// `npm run oracle -- fuzz1351` makes the same fixture. As oracle/fuzz1351.R: the cases of the axis largeN go to
// test/fixtures/fuzz1351/<area>-large.json.gz with their 0-based positions (`at`), the others to <area>.json. The lines
// of the other experiments of the area are kept byte for byte. Afterwards: node scripts/fuzz-fixture-check.mjs and the
// area's tests.
//
//   node scripts/fuzz-fixture-splice.mjs fuzz1351-<area>-<part> [--output experiments/<file>.json]
import { readFileSync, writeFileSync, existsSync, unlinkSync } from "node:fs";
import { gzipSync, gunzipSync } from "node:zlib";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const oi = argv.indexOf("--output");
const name = argv.find((a, i) => !a.startsWith("--") && !(oi >= 0 && i === oi + 1));
if (!name || !/^fuzz1351-[a-z0-9]+(-[\w-]+)?$/.test(name)) throw new Error("usage: node scripts/fuzz-fixture-splice.mjs fuzz1351-<area>-<part>");
const area = name.slice("fuzz1351-".length).split("-")[0];
const outputPath = join(ROOT, oi < 0 ? `experiments/${name}.json` : argv[oi + 1]);

// the experiment and the oracle's copy must be the same file
const exp = readFileSync(join(ROOT, `experiments/${name}.R`), "utf8");
const copy = join(ROOT, `oracle/_${name}.R`);
if (!existsSync(copy) || readFileSync(copy, "utf8") !== exp) throw new Error(`oracle/_${name}.R is not an unchanged copy of experiments/${name}.R`);

const text = readFileSync(outputPath, "utf8").trim();
const doc = JSON.parse(text);
if (!Array.isArray(doc.cases)) throw new Error(`${outputPath}: no cases`);
const big = doc.cases.map((c) => (c.axes ?? []).flat(Infinity).includes("largeN"));
const nBig = big.filter(Boolean).length;
const main = nBig > 0 ? JSON.stringify({ ...doc, cases: doc.cases.filter((_, i) => !big[i]) }) : text;
const large = nBig > 0 ? JSON.stringify({ at: big.flatMap((b, i) => (b ? [i] : [])), cases: doc.cases.filter((_, i) => big[i]) }) : undefined;

/** The header lines (verbatim) and the experiments' texts of an area file in oracle/fuzz1351.R's layout */
function parse(content) {
  const lines = content.split("\n");
  const start = lines.indexOf('  "experiments": {');
  if (lines[0] !== "{" || start < 0) throw new Error("not in oracle/fuzz1351.R's layout");
  const experiments = new Map();
  for (const line of lines.slice(start + 1)) {
    if (line === "  }") break;
    const m = line.match(/^ {4}("(?:[^"\\]|\\.)*"): (.*?),?$/);
    if (!m) throw new Error(`unexpected line in the experiments: ${line.slice(0, 80)}`);
    experiments.set(JSON.parse(m[1]), m[2]);
  }
  return { header: lines.slice(1, start), experiments };
}
function splice(path, gz, value) {
  const exists = existsSync(path);
  const f = exists
    ? parse(gz ? gunzipSync(readFileSync(path)).toString("utf8") : readFileSync(path, "utf8"))
    : { header: [`  "function": ${JSON.stringify(`fuzz1351-${area}${gz ? "-large" : ""}`)},`, '  "sources": {},'], experiments: new Map() };
  if (value === undefined) f.experiments.delete(name);
  else f.experiments.set(name, value);
  if (f.experiments.size === 0) {
    if (exists) unlinkSync(path);
    return exists ? "removed (no experiment left)" : "none";
  }
  const names = [...f.experiments.keys()].sort();
  const header = f.header.map((line) => {
    if (!line.startsWith('  "sources": ')) return line;
    const sources = JSON.parse(line.slice('  "sources": '.length).replace(/,$/, ""));
    if (value === undefined) delete sources[name];
    else sources[name] = `experiments/${name}.R`;
    const sorted = Object.fromEntries(Object.keys(sources).sort().map((k) => [k, sources[k]]));
    return `  "sources": ${JSON.stringify(sorted)},`;
  });
  const body = names.map((n, i) => `    ${JSON.stringify(n)}: ${f.experiments.get(n)}${i < names.length - 1 ? "," : ""}`);
  const out = ["{", ...header, '  "experiments": {', ...body, "  }", "}", ""].join("\n");
  writeFileSync(path, gz ? gzipSync(out) : out);
  return value === undefined ? "removed" : "written";
}
const dir = join(ROOT, "test/fixtures/fuzz1351");
const a = splice(join(dir, `${area}.json`), false, main);
const b = splice(join(dir, `${area}-large.json.gz`), true, large);
console.log(`${name}: ${doc.cases.length - nBig} cases -> ${area}.json (${a}); ${nBig} largeN -> ${area}-large.json.gz (${b})`);
