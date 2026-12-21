import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readXlsx } from "../dist/index.js";

const dir = process.argv[2];
if (!dir) throw new Error("Usage: node experiments/validate-xlsx-oracle.mjs ARTIFACT_DIR");

const lines = readFileSync(join(dir, "readxl-datasets.tsv"), "utf8").trim().split(/\r?\n/);
const expectedNames = lines[0].split("\t");
const expectedRows = lines.slice(1).map((line) => line.split("\t"));
const actual = await readXlsx(new Uint8Array(readFileSync(join(dir, "readxl-datasets.xlsx"))), { sheet: "chickwts" });

assert.deepEqual(actual.names, expectedNames);
assert.equal(actual.nrow, expectedRows.length);
for (let column = 0; column < expectedNames.length; column++) {
  const name = expectedNames[column];
  const expected = expectedRows.map((row) => row[column] ?? "<NA>");
  const actualValues = actual.columns[name].map((value) => value === null ? "<NA>" : String(value));
  assert.deepEqual(actualValues, expected, `XLSX column ${name} differs from readxl output`);
}

console.log(`XLSX black-box comparison against readxl passed: ${actual.nrow} rows x ${actual.ncol} columns.`);
