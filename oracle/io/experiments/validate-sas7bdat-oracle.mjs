import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readSas7bdat } from "../dist/index.js";

const dir = process.argv[2];
if (!dir) throw new Error("Usage: node experiments/validate-sas7bdat-oracle.mjs ARTIFACT_DIR");

const bytes = new Uint8Array(readFileSync(join(dir, "haven-sas7bdat.sas7bdat")));
const lines = readFileSync(join(dir, "haven-sas7bdat.tsv"), "utf8").trim().split(/\r?\n/);
const names = lines[0].split("\t");
const expected = lines.slice(1).map((line) => line.split("\t"));
const actual = readSas7bdat(bytes);

assert.deepEqual(actual.names, names);
assert.equal(actual.nrow, expected.length);
for (let column = 0; column < names.length; column++) {
  const name = names[column];
  const values = actual.columns[name].map((value) => value === null ? "<NA>" : String(value));
  assert.deepEqual(values, expected.map((row) => row[column] ?? "<NA>"), `SAS7BDAT column ${name}`);
}
assert.equal(actual.metadata.format, "SAS7BDAT");
console.log(`SAS7BDAT black-box comparison against haven passed: ${actual.nrow} rows x ${actual.ncol} columns.`);
