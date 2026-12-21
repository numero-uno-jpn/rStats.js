import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readXptV5, readXptV8 } from "../dist/index.js";

const dir = process.argv[2];
if (!dir) throw new Error("Usage: node experiments/validate-xpt-oracle.mjs ARTIFACT_DIR");

const v5Bytes = new Uint8Array(readFileSync(join(dir, "haven-v5.xpt")));
const ascii = (bytes) => String.fromCharCode(...bytes);
console.log("V5 first records:\\n" + Array.from({ length: Math.min(8, Math.floor(v5Bytes.length / 80)) }, (_, i) => `${i + 1}: ${ascii(v5Bytes.subarray(i * 80, i * 80 + 80))}`).join("\\n"));
const v5 = readXptV5(v5Bytes, { rowCount: 3 });
assert.deepEqual(v5.names, ["score", "grp"]);
assert.ok(Math.abs(v5.columns.score[0] - 1.25) < 1e-12);
assert.ok(Math.abs(v5.columns.score[1] + 2.5) < 1e-12);
assert.equal(v5.columns.score[2], null);
assert.deepEqual(v5.columns.grp, ["alpha", "beta", ""]);
assert.equal(v5.metadata.memberName, "RDATAIO");
assert.equal(v5.metadata.missingValues.score?.[0]?.code, ".");

const v8Bytes = new Uint8Array(readFileSync(join(dir, "haven-v8.xpt")));
console.log("V8 first records:\\n" + Array.from({ length: Math.min(8, Math.floor(v8Bytes.length / 80)) }, (_, i) => `${i + 1}: ${ascii(v8Bytes.subarray(i * 80, i * 80 + 80))}`).join("\\n"));
const v8 = readXptV8(v8Bytes, { rowCount: 3 });
assert.deepEqual(v8.names, ["long_variable_name", "score"]);
assert.deepEqual(v8.columns.long_variable_name, ["first", "second", "third"]);
assert.ok(Math.abs(v8.columns.score[0] - 10.5) < 1e-12);
assert.ok(Math.abs(v8.columns.score[1] + 20.25) < 1e-12);
assert.equal(v8.columns.score[2], null);
assert.equal(v8.metadata.variables[0]?.label, "A variable label that is deliberately longer than forty characters");
assert.equal(v8.metadata.memberName, "rDataIOV8");

console.log("XPORT V5/V8 black-box oracle comparison passed.");
