import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readSpssPor } from "../dist/index.js";

const dir = process.argv[2];
if (!dir) throw new Error("Usage: node experiments/validate-spss-por-oracle.mjs ARTIFACT_DIR");

const bytes = new Uint8Array(readFileSync(join(dir, "pspp-generated.por")));
const lines = readFileSync(join(dir, "expected.tsv"), "utf8").trim().split(/\r?\n/);
const names = lines[0].split("\t");
const expected = lines.slice(1).map((line) => line.split("\t"));
const actual = readSpssPor(bytes);

assert.deepEqual(names, ["ID", "SCORE", "GROUP", "TEXT"]);
assert.deepEqual(actual.names, names);
assert.equal(actual.nrow, expected.length);
assert.equal(actual.ncol, names.length);
assert.equal(actual.metadata.format, "SPSS POR");

for (let column = 0; column < names.length; column++) {
  const name = names[column];
  const values = actual.columns[name];
  assert.ok(values, `POR column ${name} exists`);
  for (let row = 0; row < expected.length; row++) {
    const expectedValue = expected[row][column] ?? "<NA>";
    const actualValue = values[row];
    if (expectedValue === "<NA>") {
      assert.equal(actualValue, null, `POR ${name}, row ${row + 1}`);
    } else if (name === "TEXT") {
      assert.equal(actualValue, expectedValue, `POR ${name}, row ${row + 1}`);
    } else {
      assert.equal(typeof actualValue, "number", `POR ${name}, row ${row + 1} is numeric`);
      const expectedNumber = Number(expectedValue);
      const tolerance = 1e-12 * Math.max(1, Math.abs(expectedNumber));
      assert.ok(
        Math.abs(actualValue - expectedNumber) <= tolerance,
        `POR ${name}, row ${row + 1}: ${actualValue} vs ${expectedNumber}`
      );
    }
  }
}

const score = actual.metadata.variables.find((variable) => variable.name === "SCORE");
const group = actual.metadata.variables.find((variable) => variable.name === "GROUP");
assert.equal(score?.label, "Test score");
assert.equal(group?.label, "Study group");
assert.deepEqual(group?.valueLabels, { "1": "Control", "2": "Treatment" });

console.log(
  `SPSS POR black-box comparison passed against PSPP public CLI: ${actual.nrow} rows x ${actual.ncol} columns; ${bytes.length} bytes.`
);
