import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readSpssSav } from "../dist/index.js";

const [savPath, tsvPath] = process.argv.slice(2);
if (!savPath || !tsvPath) {
  throw new Error("Usage: node experiments/validate-curtin-spss-sample.mjs INPUT_SAV EXPECTED_TSV");
}
const lines = readFileSync(tsvPath, "utf8").trim().split(/\r?\n/);
const names = lines[0].split("\t");
const expected = lines.slice(1).map((line) => line.split("\t"));
const data = await readSpssSav(new Uint8Array(readFileSync(savPath)));
assert.deepEqual(data.names, names);
assert.equal(data.nrow, expected.length);
for (let column = 0; column < names.length; column++) {
  const name = names[column];
  const values = data.columns[name].map((value) => value === null ? "<NA>" : String(value));
  assert.deepEqual(values, expected.map((row) => row[column] ?? "<NA>"), `Curtin SPSS sample: ${name}`);
}
assert.ok(Object.values(data.columns).some((values) => values.some((value) => value === null)),
  "The external sample should exercise system-missing value handling.");
console.log(`Curtin external SPSS sample comparison passed: ${data.nrow} rows x ${data.ncol} columns.`);
