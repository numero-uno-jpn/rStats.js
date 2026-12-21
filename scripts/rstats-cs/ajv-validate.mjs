#!/usr/bin/env node
// Validates JSON documents against an rStats-CS JSON Schema (draft 2020-12) with the ajv devDependency, in place of
// `npx --yes ajv-cli@5.0.0` (which fetched an old CLI on every run). Exit status 1 when a document is invalid.
//
//   node scripts/rstats-cs/ajv-validate.mjs <schema.json> <data.json | glob> ...
import { readFileSync, globSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";

const [schemaPath, ...patterns] = process.argv.slice(2);
if (!schemaPath || patterns.length === 0) {
  console.error("usage: ajv-validate.mjs <schema.json> <data.json | glob> ...");
  process.exit(2);
}
const ajv = new Ajv2020({ allErrors: true, strict: false });
const validate = ajv.compile(JSON.parse(readFileSync(schemaPath, "utf8")));
const files = patterns.flatMap((p) => (/[*?[]/.test(p) ? globSync(p).sort() : [p]));
if (files.length === 0) {
  console.error(`no documents match ${patterns.join(" ")}`);
  process.exit(2);
}
let invalid = 0;
for (const file of files) {
  if (validate(JSON.parse(readFileSync(file, "utf8")))) continue;
  invalid++;
  console.error(`${file} invalid`);
  for (const e of validate.errors ?? []) console.error(`  ${e.instancePath || "/"} ${e.message}`);
}
console.log(`${files.length - invalid} of ${files.length} documents valid against ${schemaPath}`);
process.exit(invalid === 0 ? 0 : 1);
