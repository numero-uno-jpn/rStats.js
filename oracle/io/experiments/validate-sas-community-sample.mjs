import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readSas7bdat } from "../dist/index.js";

const [sasPath, tsvPath] = process.argv.slice(2);
if (!sasPath || !tsvPath) {
  throw new Error("Usage: node experiments/validate-sas-community-sample.mjs INPUT_SAS7BDAT EXPECTED_TSV");
}
const lines = readFileSync(tsvPath, "utf8").trim().split(/\r?\n/);
const names = lines[0].split("\t");
const expected = lines.slice(1).map((line) => line.split("\t"));
const data = readSas7bdat(new Uint8Array(readFileSync(sasPath)));
assert.deepEqual(data.names, names);
assert.equal(data.nrow, expected.length);
for (let column = 0; column < names.length; column++) {
  const name = names[column];
  const actual = data.columns[name];
  for (let row = 0; row < expected.length; row++) {
    const expectedValue = expected[row][column] ?? "<NA>";
    const actualValue = actual[row];
    if (expectedValue === "<NA>") {
      assert.equal(actualValue, null, `SAS sample: ${name}, row ${row + 1}`);
    } else if (typeof actualValue === "number") {
      const expectedNumber = Number(expectedValue);
      assert.ok(Number.isFinite(expectedNumber));
      const tolerance = 1e-12 * Math.max(1, Math.abs(expectedNumber));
      assert.ok(Math.abs(actualValue - expectedNumber) <= tolerance,
        `SAS sample: ${name}, row ${row + 1}: ${actualValue} vs ${expectedNumber}`);
    } else {
      assert.equal(String(actualValue), expectedValue,
        `SAS sample: ${name}, row ${row + 1}`);
    }
  }
}
console.log(`SAS-distributed sample comparison passed: ${data.nrow} rows x ${data.ncol} columns (${data.metadata.bitness}-bit, ${data.metadata.byteOrder}-endian, ${data.metadata.compression}).`);
