import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readXlsx } from "../dist/index.js";

const [xlsxPath, tsvPath] = process.argv.slice(2);
if (!xlsxPath || !tsvPath) {
  throw new Error("Usage: node experiments/validate-microsoft-financial-sample.mjs INPUT_XLSX EXPECTED_TSV");
}
const lines = readFileSync(tsvPath, "utf8").trim().split(/\r?\n/);
const names = lines[0].split("\t");
const expected = lines.slice(1).map((line) => line.split("\t"));
const data = await readXlsx(new Uint8Array(readFileSync(xlsxPath)), { sheet: 1, dates: "iso" });
assert.deepEqual(data.names, names);
assert.equal(data.nrow, expected.length);
for (let column = 0; column < names.length; column++) {
  const name = names[column];
  const actual = data.columns[name];
  for (let row = 0; row < expected.length; row++) {
    const expectedValue = expected[row][column] ?? "<NA>";
    const actualValue = actual[row];
    if (expectedValue === "<NA>") {
      assert.equal(actualValue, null, `Microsoft Financial Sample: ${name}, row ${row + 1}`);
    } else if (typeof actualValue === "number") {
      const expectedNumber = Number(expectedValue);
      assert.ok(Number.isFinite(expectedNumber));
      // R and JavaScript stringify the same IEEE-754 value differently;
      // compare numeric cells with a tight relative tolerance instead.
      const tolerance = 1e-12 * Math.max(1, Math.abs(expectedNumber));
      assert.ok(Math.abs(actualValue - expectedNumber) <= tolerance,
        `Microsoft Financial Sample: ${name}, row ${row + 1}: ${actualValue} vs ${expectedNumber}`);
    } else {
      assert.equal(String(actualValue), expectedValue,
        `Microsoft Financial Sample: ${name}, row ${row + 1}`);
    }
  }
}
console.log(`Microsoft Financial Sample comparison passed: ${data.nrow} rows x ${data.ncol} columns.`);
