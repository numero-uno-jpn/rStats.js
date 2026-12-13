#!/usr/bin/env node
/**
 * Bootstrap checks for the experimental rStats-CS catalogue.
 *
 * This is intentionally dependency-free and is not a JSON Schema validator.
 * Full Draft 2020-12 validation will be added with an explicitly adopted dependency.
 */
import { readFile } from "node:fs/promises";
import { resolve, dirname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../spec/rstats-cs");
const readJson = async (relativePath) => {
  const fullPath = resolve(root, relativePath);
  if (!fullPath.startsWith(root + "/")) throw new Error(`Path escapes spec root: ${relativePath}`);
  return JSON.parse(await readFile(fullPath, "utf8"));
};

const fail = (message) => {
  console.error(`rStats-CS: ${message}`);
  process.exitCode = 1;
};

try {
  const catalog = await readJson("catalog.json");
  if (catalog.formatVersion !== "0.1.0" || !Array.isArray(catalog.catalog)) {
    throw new Error("catalog.json must declare formatVersion 0.1.0 and a catalog array");
  }

  const ids = new Set();
  const paths = new Set();
  for (const entry of catalog.catalog) {
    if (!entry.id || !entry.name || !entry.area || !entry.spec) {
      fail("catalog entry is missing id, name, area, or spec");
      continue;
    }
    if (ids.has(entry.id)) fail(`duplicate function ID: ${entry.id}`);
    if (paths.has(entry.spec)) fail(`duplicate spec path: ${entry.spec}`);
    ids.add(entry.id);
    paths.add(entry.spec);

    const spec = await readJson(entry.spec);
    if (spec.formatVersion !== catalog.formatVersion) {
      fail(`${entry.spec}: formatVersion does not match catalogue`);
    }
    if (spec.function?.id !== entry.id) {
      fail(`${entry.spec}: function.id does not match catalogue ID ${entry.id}`);
    }
    for (const section of ["contract", "semantics", "result", "errors", "interface", "implementations"]) {
      if (spec[section] === undefined || spec[section] === null) {
        fail(`${entry.spec}: missing required section ${section}`);
      }
    }
    if (!Array.isArray(spec.contract?.overloads) || spec.contract.overloads.length === 0) {
      fail(`${entry.spec}: contract.overloads must be a non-empty array`);
    }
    if (!Array.isArray(spec.result?.fields)) {
      fail(`${entry.spec}: result.fields must be an array`);
    }
    for (const [index, overload] of (spec.contract?.overloads ?? []).entries()) {
      const positions = new Set();
      for (const arg of overload.arguments ?? []) {
        if (positions.has(arg.position)) fail(`${entry.spec}: duplicate argument position ${arg.position} in overload ${index + 1}`);
        positions.add(arg.position);
      }
    }
  }

  // Ensure the schema files themselves are valid JSON and declare the expected dialect.
  for (const name of ["catalog.schema.json", "function.schema.json", "common-types.schema.json"]) {
    const schema = await readJson(join("schema", name));
    if (schema.$schema !== "https://json-schema.org/draft/2020-12/schema") {
      fail(`schema/${name}: unexpected or missing JSON Schema dialect`);
    }
  }

  if (process.exitCode) {
    console.error("rStats-CS bootstrap validation failed.");
  } else {
    console.log(`rStats-CS bootstrap validation passed (${catalog.catalog.length} function spec).`);
  }
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}
