#!/usr/bin/env node
/**
 * Copy the generated UI metadata manifest into dist for npm packaging.
 * Run after build-api-inventory.mjs and build-ui-metadata.mjs.
 */
import { copyFile, access } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const source = resolve(root, "spec/rstats-cs/generated/ui-api-metadata.json");
const destination = resolve(root, "dist/ui-api-metadata.json");
await access(source);
await access(resolve(root, "dist"));
await copyFile(source, destination);
console.log("Copied generated UI metadata to dist/ui-api-metadata.json.");
