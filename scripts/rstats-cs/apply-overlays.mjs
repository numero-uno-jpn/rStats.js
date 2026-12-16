#!/usr/bin/env node
/**
 * Apply reviewed overlay metadata to function contracts without editing contracts by hand.
 * Every condition is matched by both its original index and exact natural-language "when" text.
 */
import { readdir, readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve, dirname, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const specRoot = resolve(root, "spec/rstats-cs");
const readJson = async (path) => JSON.parse(await readFile(path, "utf8"));
const writeJson = async (path, value) => writeFile(path, JSON.stringify(value, null, 2) + "\n");
const overlayRoot = resolve(specRoot, "overlays");
const catalog = await readJson(resolve(specRoot, "catalog.json"));
const catalogByFile = new Map(catalog.catalog.map((entry) => [entry.spec, entry]));
const summary = { roleFiles: 0, preflightFiles: 0, roleFields: 0, columnRoles: 0, keyRoles: 0, conditions: 0, unsupported: 0, missing: [] };
function findDescriptor(overload, path) {
  const [head, ...tail] = path.split(".");
  let node = overload.arguments?.find((item) => item.id === head);
  for (const part of tail) node = node?.options?.find((item) => item.id === part);
  return node;
}
function setSemantic(target, source, context) {
  for (const field of ["dataRole", "acceptedScales"]) if (source[field] !== undefined) {
    target[field] = source[field];
    target.provenance ??= {};
    target.provenance[field] = "llm";
    summary.roleFields++;
  }
  if (source.evidence) target.notes = [...new Set([...(target.notes ?? []), "Semantic evidence: " + source.evidence])];
  // Match scaffold.finish(): semantic fields precede a sorted provenance object, which is always last.
  if (target.provenance) {
    const { provenance, pending, ...rest } = target;
    const sortedProvenance = Object.fromEntries(
      Object.entries(provenance).filter(([key]) => Object.hasOwn(rest, key)).sort(),
    );
    const orderedPending = [...new Set(pending ?? [])].sort();
    for (const key of Object.keys(target)) delete target[key];
    Object.assign(target, rest, { provenance: sortedProvenance });
    if (orderedPending.length > 0) target.pending = orderedPending;
  }
}
async function walk(dir) {
  try { return (await readdir(dir, { withFileTypes: true })).sort((a,b)=>a.name.localeCompare(b.name)).flatMap((entry) => entry.isDirectory() ? [] : entry.name.endsWith(".json") ? [resolve(dir,entry.name)] : []); }
  catch (error) { if (error.code === "ENOENT") return []; throw error; }
}
for (const path of await walk(resolve(overlayRoot, "roles"))) {
  const overlay = await readJson(path); summary.roleFiles++;
  for (const entry of (overlay.functions ?? [overlay])) {
  const specPath = entry.file;
  if (!catalogByFile.has(specPath)) { summary.missing.push({ path: relative(root,path), reason: "function file not in catalog", file: specPath }); continue; }
  const targetPath = resolve(specRoot, specPath);
  const spec = await readJson(targetPath);
  for (const item of entry.overloads ?? []) {
    const overload = spec.contract.overloads.find((entry) => entry.id === item.overload);
    if (!overload) { summary.missing.push({ path: relative(root,path), reason: "overload not found", overload: item.overload }); continue; }
    for (const [key, descriptor] of Object.entries(item.arguments ?? {})) {
      const target = findDescriptor(overload, key);
      if (!target) { summary.missing.push({ path: relative(root,path), reason: "argument/option not found", overload: item.overload, key }); continue; }
      setSemantic(target, descriptor, key);
    }
    for (const [key, descriptor] of Object.entries(item.options ?? {})) {
      const target = findDescriptor(overload, key);
      if (!target) { summary.missing.push({ path: relative(root,path), reason: "option not found", overload: item.overload, key }); continue; }
      setSemantic(target, descriptor, key);
    }
    if (item.columnRoles) {
      const provenance = overload.provenance;
      const pending = overload.pending;
      const rest = Object.fromEntries(Object.entries(overload).filter(([key]) => !["provenance", "pending", "columnRoles"].includes(key)));
      const next = {
        ...rest,
        columnRoles: item.columnRoles.map(({ evidence, ...role }) => ({ ...role, provenance: "llm" })),
      };
      if (provenance !== undefined) next.provenance = provenance;
      const orderedPending = [...new Set(pending ?? [])].sort();
      if (orderedPending.length > 0) next.pending = orderedPending;
      for (const key of Object.keys(overload)) delete overload[key];
      Object.assign(overload, next);
      summary.columnRoles += item.columnRoles.length;
    }
    for (const [key, role] of Object.entries(item.keys ?? {})) {
      const target = findDescriptor(overload, key);
      if (!target) { summary.missing.push({ path: relative(root,path), reason: "map owner not found", overload: item.overload, key }); continue; }
      const assignments = Array.isArray(role) ? role : [{ role }];
      for (const assignment of assignments) {
        const mapKey = (target.keys ?? []).find((entry) => entry.keysFrom === "data" &&
          (assignment.appliesTo === undefined || entry.appliesTo === assignment.appliesTo));
        if (!mapKey) { summary.missing.push({ path: relative(root,path), reason: "data map key not found", overload: item.overload, key, appliesTo: assignment.appliesTo }); continue; }
        mapKey.role = assignment.role;
        mapKey.provenance = "llm";
        summary.keyRoles++;
      }
    }
  }
  await writeJson(targetPath, spec);
  }
}
for (const path of await walk(resolve(overlayRoot, "preflight"))) {
  const overlay = await readJson(path); summary.preflightFiles++;
  for (const entry of (overlay.functions ?? [overlay])) {
  if (!catalogByFile.has(entry.file)) { summary.missing.push({ path: relative(root,path), reason: "function file not in catalog", file: entry.file }); continue; }
  const targetPath = resolve(specRoot, entry.file);
  const spec = await readJson(targetPath);
  for (const item of entry.conditions ?? []) {
    const condition = spec.errors?.conditions?.[item.index];
    if (!condition) { summary.missing.push({ path: relative(root,path), reason: "condition index not found", index: item.index }); continue; }
    if (condition.when !== item.when) { summary.missing.push({ path: relative(root,path), reason: "condition when mismatch", index: item.index, expected: item.when, actual: condition.when }); continue; }
    if (item.preflight && item.preflightUnsupported) { summary.missing.push({ path: relative(root,path), reason: "both preflight and unsupported supplied", index: item.index }); continue; }
    if (item.preflight) { condition.preflight = { ...item.preflight, status: item.preflight.status ?? "pending", provenance: "llm" }; delete condition.preflightUnsupported; summary.conditions++; }
    else if (item.preflightUnsupported) { condition.preflightUnsupported = { ...item.preflightUnsupported, provenance: "llm" }; delete condition.preflight; summary.unsupported++; }
    else summary.missing.push({ path: relative(root,path), reason: "condition has no disposition", index: item.index });
  }
  await writeJson(targetPath, spec);
  }
}
console.log(JSON.stringify(summary, null, 2));
if (summary.missing.length) process.exitCode = 1;
