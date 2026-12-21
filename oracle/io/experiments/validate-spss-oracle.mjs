import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readSpssSav } from "../dist/index.js";

const dir = process.argv[2];
if (!dir) throw new Error("Usage: node experiments/validate-spss-oracle.mjs ARTIFACT_DIR");

const cases = [
  ["haven-spss-none.sav", "none"],
  ["haven-spss-byte.sav", "rows"],
  ["haven-spss-zsav.zsav", "zsav"]
];
for (const [file, compression] of cases) {
  const lines = readFileSync(join(dir, file + ".tsv"), "utf8").trim().split(/\r?\n/);
  const names = lines[0].split("\t");
  const expected = lines.slice(1).map((line) => line.split("\t"));
  const data = await readSpssSav(new Uint8Array(readFileSync(join(dir, file))));
  assert.deepEqual(data.names, names, file);
  assert.equal(data.nrow, expected.length, file);
  for (let column = 0; column < names.length; column++) {
    const name = names[column];
    const values = data.columns[name].map((value) => value === null ? "<NA>" : String(value));
    assert.deepEqual(values, expected.map((row) => row[column] ?? "<NA>"), `${file}: ${name}`);
  }
  assert.equal(data.metadata.compression, compression, file);
  assert.equal(data.metadata.variables[0]?.label, "Score variable", file);
  assert.equal(data.metadata.variables[1]?.label, "Group variable", file);
  assert.deepEqual(data.metadata.variables[0]?.valueLabels, { "1": "Low", "2": "High" }, file);
  assert.deepEqual(data.metadata.variables[0]?.userMissing, {
    kind: "range",
    values: [90, 100, 99]
  }, file);
}
console.log("SPSS SAV/ZSAV black-box comparison against haven passed for none, byte, and zlib compression.");
