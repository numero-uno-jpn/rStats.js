#!/usr/bin/env node
/**
 * rStats-CS scaffold: writes (or updates) one function contract per public function and its catalogue entry, from
 * what can be derived without judgement.
 *
 *   node scripts/rstats-cs/scaffold.mjs [--check] [--accept-drift]
 *
 * Input: spec/rstats-cs/generated/ui-api-metadata.json (npm run spec:ui-metadata; only its TypeScript/TSDoc parts,
 * never the parts it copies from the contracts, so the output does not feed back into itself), the TypeScript program
 * (literal option defaults of the implementation, as check-exports.mjs reads them), test/**\/*.test.ts,
 * test/comparisons.json and test/fixtures/fuzz1351/.
 *
 * Provenance: every object the scaffold writes carries `provenance` ({ field: source }) and, for fields that need
 * judgement, `pending` (field names). Sources typescript, tsdoc and scaffold are machine values and are regenerated on
 * every run; a present field without an entry is human, and human, llm and verified values are kept. The scaffold
 * never adds `pending` to a hand-written object. Arguments, options and overloads are matched by name (overloads by
 * position); one that disappeared from TypeScript is dropped when it holds machine values only, and otherwise reported
 * as drift and the file is left unchanged (--accept-drift drops it and writes the file). A hand-written value that
 * differs from TypeScript (position, required, rest, a literal default) is reported, never overwritten.
 *
 * Result fields (1.47.0 W5): every data property of the record variants of the overloads' return types, from the
 * TypeScript program: id, type (a shared type when one fits, the shared data-usage for `dataUsage`, else
 * typescript-type with its tsType), `required` when it is the same in every overload that has the field, the TSDoc
 * (else "(pending)", pending description) and `overload == "sig-NN" or ...` when only some overloads have it. A return
 * without records (a scalar, an array, a map, a function, a data frame's index signature) has none. check-exports.mjs
 * checks them; a machine list is merged field by field, so a description written later by a person or the LLM stays.
 *
 * Warnings (1.47.0 W5): errors.warnings from spec/rstats-cs/warning-evidence.json (build-warning-evidence.mjs): an item
 * per catalogue ID the function emits in the runtime audit or reaches statically, its `when` from
 * spec/rstats-cs/warning-when.json (fill-warning-when.mjs, one per ID, provenance llm) or pending; an empty list when
 * the implementation reaches no warning machinery; pending when the evidence cannot tell. A machine list is merged item by
 * item; a hand-written list is kept, and an empty one the evidence contradicts is reported (warningListsToReview).
 *
 * --check writes no spec (only generated/scaffold-report.check.json) and exits 1 when a file would change.
 * The report goes to stdout and spec/rstats-cs/generated/scaffold-report.json (git-ignored).
 */
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from "node:fs";
import { resolve, dirname, relative, join } from "node:path";
import { gunzipSync } from "node:zlib";
import {
  loadPublicProgram, root, implementationExport, implementationBody, collectDirectOptionDefaults,
} from "./lib/ts-program.mjs";
import { canonType, canonSignature } from "./lib/type-text.mjs";

const argv = new Set(process.argv.slice(2));
const CHECK = argv.has("--check");
const ACCEPT_DRIFT = argv.has("--accept-drift");
const started = Date.now();

const MACHINE = new Set(["typescript", "tsdoc", "scaffold"]);
const FALLBACK_TYPE = "typescript-type";
const specRoot = resolve(root, "spec/rstats-cs");
const readJson = (path) => JSON.parse(readFileSync(resolve(root, path), "utf8"));
const stringify = (value) => JSON.stringify(value, null, 2) + "\n";
const deepEqual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sortedUnique = (items) => [...new Set(items)].sort();

const metadataPath = "spec/rstats-cs/generated/ui-api-metadata.json";
if (!existsSync(resolve(root, metadataPath))) {
  console.error(`${metadataPath} is missing: run npm run spec:ui-metadata first (npm run spec:scaffold does).`);
  process.exit(2);
}
const metadata = readJson(metadataPath);
const catalog = readJson("spec/rstats-cs/catalog.json");
const commonTypes = readJson("spec/rstats-cs/common-types.json");
const typeById = new Map(commonTypes.types.map((type) => [type.id, type]));
const comparisons = readJson("test/comparisons.json");
// The evidence of the warnings each public function emits (scripts/rstats-cs/build-warning-evidence.mjs); absent: the
// warnings stay pending.
const warningEvidencePath = "spec/rstats-cs/warning-evidence.json";
const warningEvidence = existsSync(resolve(root, warningEvidencePath)) ? readJson(warningEvidencePath) : null;
// The `when` of each catalogue ID (scripts/rstats-cs/fill-warning-when.mjs); an ID without one stays pending.
const warningWhenPath = "spec/rstats-cs/warning-when.json";
const warningWhen = existsSync(resolve(root, warningWhenPath)) ? readJson(warningWhenPath).items : {};

const report = {
  functions: 0, overloads: 0, arguments: 0, options: 0,
  created: [], updated: [], unchanged: 0,
  typeMapping: { argument: {}, option: {}, result: {} },
  fallbackTypeTexts: {},
  drift: [], warnings: [],
  pending: {},
  warningListsToReview: [],
  noVerification: [], noComparison: [], noFuzz: [], noTests: [],
};
const count = (bucket, key) => { bucket[key] = (bucket[key] ?? 0) + 1; };

// ---------------------------------------------------------------------------------------------------------------
// Identity: area, ID and spec path.

/** Package subpath area -> spec directory, ID prefix and area name. Existing hand-written specs set the first four. */
const AREAS = {
  descriptive: { dir: "descriptive", prefix: "descriptive", area: "descriptive" },
  distributions: { dir: "distributions", prefix: "distribution", area: "distributions" },
  tests: { dir: "hypothesis-tests", prefix: "hypothesis", area: "hypothesis-tests" },
  regression: { dir: "models", prefix: "models", area: "regression" },
};
const areaInfo = (area) => AREAS[area] ?? { dir: area, prefix: area, area };

const kebab = (name) => name
  .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
  .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
  .toLowerCase();

const sourceDir = (fn) => fn.declaration.source.split("/")[1];
const singleAreaBySourceDir = new Map();
for (const fn of metadata.functions) {
  const areas = fn.areas.filter((area) => area !== "root");
  if (areas.length !== 1) continue;
  const counts = singleAreaBySourceDir.get(sourceDir(fn)) ?? {};
  count(counts, areas[0]);
  singleAreaBySourceDir.set(sourceDir(fn), counts);
}
/** The package area of a function: its only non-root subpath, else the one most functions of its source directory use. */
function primaryArea(fn) {
  const areas = fn.areas.filter((area) => area !== "root").sort();
  if (areas.length === 0) return "root";
  if (areas.length === 1) return areas[0];
  const counts = singleAreaBySourceDir.get(sourceDir(fn)) ?? {};
  return [...areas].sort((a, b) => (counts[b] ?? 0) - (counts[a] ?? 0) || a.localeCompare(b))[0];
}

const catalogByName = new Map(catalog.catalog.map((entry) => [entry.name, entry]));
const identities = new Map();
{
  const byId = new Map();
  for (const fn of metadata.functions) {
    const existing = catalogByName.get(fn.name);
    if (existing) {
      identities.set(fn.name, { id: existing.id, area: existing.area, spec: existing.spec, existing: true });
      byId.set(existing.id, [...(byId.get(existing.id) ?? []), fn.name]);
      continue;
    }
    const info = areaInfo(primaryArea(fn));
    const id = `rstats.${info.prefix}.${kebab(fn.name)}`;
    identities.set(fn.name, { id, area: info.area, dir: info.dir });
    byId.set(id, [...(byId.get(id) ?? []), fn.name]);
  }
  // Names that differ only in case (anova/Anova, icc/ICC) would share an ID and, on a case-insensitive file system,
  // a file: the name that is not all lower case gets the suffix -upper.
  for (const [id, names] of byId) {
    if (names.length < 2) continue;
    const renamed = names.filter((name) => name !== name.toLowerCase() && !identities.get(name).existing);
    if (renamed.length !== names.length - 1) throw new Error(`Cannot separate the IDs of ${names.join(", ")} (${id})`);
    for (const name of renamed) identities.get(name).id = `${id}-upper`;
  }
  for (const [name, identity] of identities) {
    if (!identity.spec) identity.spec = `functions/${identity.dir}/${identity.id.split(".").pop()}.json`;
    identity.name = name;
  }
  const paths = new Map();
  for (const identity of identities.values()) {
    const key = identity.spec.toLowerCase();
    if (paths.has(key)) throw new Error(`Spec paths collide (case-insensitive): ${paths.get(key)} and ${identity.spec}`);
    paths.set(key, identity.spec);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Existing specs, and the TypeScript -> shared type pairs their authors chose (hand-written type fields only).

const existingSpecs = new Map();
for (const entry of catalog.catalog) {
  const path = resolve(specRoot, entry.spec);
  if (existsSync(path)) existingSpecs.set(entry.name, { text: readFileSync(path, "utf8"), spec: JSON.parse(readFileSync(path, "utf8")) });
}
const metadataByName = new Map(metadata.functions.map((fn) => [fn.name, fn]));

const stripUndefinedText = (text) => text.replace(/ \| undefined$/, "");
const typeKey = (text, shape) => stripUndefinedText(text) + (shape?.typeParameter ? `::${shape.alias ?? ""}` : "");
const PRIMITIVE_TEXTS = new Set(["number", "string", "boolean"]);

const learned = { argument: new Map(), result: new Map() };
for (const [name, { spec }] of existingSpecs) {
  const fn = metadataByName.get(name);
  if (!fn) continue;
  (spec.contract?.overloads ?? []).forEach((overload, index) => {
    const tsOverload = fn.overloads[index];
    if (!tsOverload) return;
    for (const argument of overload.arguments ?? []) {
      if (argument.provenance?.type) continue;
      const parameter = tsOverload.parameters.find((item) => item.name === argument.id);
      if (!parameter || PRIMITIVE_TEXTS.has(stripUndefinedText(parameter.typeText))) continue;
      const key = typeKey(parameter.typeText, parameter.shape);
      learned.argument.set(key, new Set([...(learned.argument.get(key) ?? []), argument.type]));
    }
    if (!spec.result?.provenance?.type && !overload.provenance?.resultType) {
      const key = stripUndefinedText(tsOverload.returnType);
      if (!PRIMITIVE_TEXTS.has(key)) {
        learned.result.set(key, new Set([...(learned.result.get(key) ?? []), overload.resultType ?? spec.result.type]));
      }
    }
  });
}
const unanimous = (map) => new Map([...map].filter(([, ids]) => ids.size === 1).map(([key, ids]) => [key, [...ids][0]]));
const learnedArgument = unanimous(learned.argument);
const learnedResult = unanimous(learned.result);

// ---------------------------------------------------------------------------------------------------------------
// Type mapping.

function stripUndefinedShape(shape) {
  if (shape?.kind !== "union" || !Array.isArray(shape.variants)) return shape;
  const variants = shape.variants.filter((variant) => !["undefined", "void"].includes(variant.kind));
  if (variants.length === shape.variants.length) return shape;
  if (variants.length === 1) return variants[0];
  const literals = variants.every((variant) => typeof variant.literalValue === "string")
    ? variants.map((variant) => variant.literalValue) : undefined;
  return { ...shape, variants, ...(literals ? { acceptedValues: literals } : {}) };
}

/**
 * The structural category of a shape: number, string, boolean, null, numvec, strvec, boolvec, labelvec, matrix, or a
 * union of them written "a|b" (sorted); null when the shape is not one of these.
 */
function structuralCategory(shape) {
  if (!shape) return null;
  if (shape.kind === "number" || shape.kind === "string" || shape.kind === "boolean" || shape.kind === "null") return shape.kind;
  if (shape.kind === "union" && Array.isArray(shape.variants)) {
    const parts = new Set(shape.variants.filter((variant) => variant.kind !== "undefined").map(structuralCategory));
    if (parts.has(null) || parts.size === 0) return null;
    return parts.size === 1 ? [...parts][0] : [...parts].sort().join("|");
  }
  if (shape.kind === "array" && shape.element && !shape.arrayLike &&
      !(shape.typedArray && !String(shape.text).startsWith("Float64Array"))) {
    const inner = structuralCategory(stripUndefinedShape(shape.element));
    return { number: "numvec", string: "strvec", boolean: "boolvec", numvec: "matrix", "number|string": "labelvec" }[inner] ?? null;
  }
  return null;
}
const CATEGORY_TYPES = {
  number: "number", string: "string", boolean: "boolean", null: "null",
  numvec: "numeric-vector", strvec: "string-vector", boolvec: "boolean-vector", matrix: "matrix", labelvec: "label-vector",
  "number|numvec": "numeric-scalar-or-vector", "string|strvec": "string-scalar-or-vector",
  "matrix|numvec": "numeric-vector-or-rows", "null|number": "number-or-null", "boolean|null": "boolean-or-null",
  "number|string": "string-or-number",
};
const semanticByValues = new Map();
for (const type of commonTypes.types) {
  if (type.kind !== "semantic" || !Array.isArray(type.acceptedValues)) continue;
  const key = [...type.acceptedValues].sort().join("\u0000");
  semanticByValues.set(key, semanticByValues.has(key) ? null : type.id); // null: two types share the domain
}

const CONTRACT_ALIAS_TYPES = { VectorOrMatrix: "numeric-vector-or-rows" };

/** { type, via, acceptedValues? } for a parameter or property shape. */
function mapShape(shape, text) {
  const key = typeKey(text, shape);
  if (learnedArgument.has(key) && typeById.has(learnedArgument.get(key))) return { type: learnedArgument.get(key), via: "learned" };
  if (learnedResult.has(key) && typeById.has(learnedResult.get(key))) return { type: learnedResult.get(key), via: "learned" };
  const s = stripUndefinedShape(shape);
  // An open string with suggested values ("a" | "b" | (string & {})): any string is accepted.
  if (s?.kind === "union" && Array.isArray(s.variants) && s.variants.some((variant) => variant.text === "string & {}") &&
      s.variants.every((variant) => variant.text === "string & {}" || variant.kind === "string" || structuralCategory(variant) === "string")) {
    return { type: "string", via: "open-string" };
  }
  if ((s?.kind === "union" && Array.isArray(s.variants)) || (s?.kind === "string" && typeof s.literalValue === "string")) {
    const variants = s.kind === "union" ? s.variants : [s];
    if (variants.every((variant) => typeof variant.literalValue === "string")) {
      const values = variants.map((variant) => variant.literalValue);
      const semantic = semanticByValues.get([...values].sort().join("\u0000"));
      return semantic
        ? { type: semantic, via: "semantic-values", acceptedValues: values }
        : { type: "string", via: "string-literals", acceptedValues: values };
    }
  }
  const category = structuralCategory(s);
  if (category !== null && CATEGORY_TYPES[category] && typeById.has(CATEGORY_TYPES[category])) {
    return { type: CATEGORY_TYPES[category], via: PRIMITIVE_TEXTS.has(category) ? "primitive" : "structural" };
  }
  // The UI presets (ui-presets.json) after the structural rules. Their commonType is a UI convention: VectorOrMatrix
  // is shown with a matrix picker but accepts a vector too, so the contract type overrides it.
  const alias = shape?.alias ?? s?.alias;
  if (CONTRACT_ALIAS_TYPES[alias]) return { type: CONTRACT_ALIAS_TYPES[alias], via: "preset" };
  const preset = shape?.preset?.commonType ?? s?.preset?.commonType;
  if (preset && typeById.has(preset)) return { type: preset, via: "preset" };
  if (s?.kind === "tuple" && s.elements?.length === 2 && s.elements.every((item) => item.kind === "number")) {
    return { type: "number-pair", via: "structural" };
  }
  if (s?.kind === "null") return { type: "null", via: "primitive" };
  return { type: FALLBACK_TYPE, via: "fallback" };
}

const RESULT_TYPES = new Map([
  ["number", "number"], ["string", "string"], ["boolean", "boolean"], ["void", "undefined"], ["undefined", "undefined"],
  ["number[]", "numeric-vector"], ["readonly number[]", "numeric-vector"], ["Float64Array<ArrayBufferLike>", "numeric-vector"],
  ["Float64Array", "numeric-vector"], ["string[]", "string-vector"], ["boolean[]", "boolean-vector"],
  ["number[][]", "matrix"], ["[number, number]", "number-pair"], ["DataFrame", "data-frame"], ["null", "null"],
  ["number | number[]", "numeric-scalar-or-vector"], ["string | string[]", "string-scalar-or-vector"],
  ["number[] | number[][]", "numeric-vector-or-rows"], ["number | null", "number-or-null"],
  ["(string | number)[]", "label-vector"], ["boolean | null", "boolean-or-null"],
]);
function mapResult(text) {
  const key = stripUndefinedText(text);
  if (RESULT_TYPES.has(key)) return { type: RESULT_TYPES.get(key), via: PRIMITIVE_TEXTS.has(key) ? "primitive" : "structural" };
  if (learnedResult.has(key) && typeById.has(learnedResult.get(key))) return { type: learnedResult.get(key), via: "learned" };
  return { type: FALLBACK_TYPE, via: "fallback" };
}
/** Result types that have no fields to describe. */
const SCALAR_RESULTS = new Set(Object.values(CATEGORY_TYPES).concat(["undefined", "number-pair", "numeric-result", "numeric-input"]));

/** Whether `value` is a default validate.mjs accepts for `type` (scalars are checked, other types are not). */
function representableDefault(type, acceptedValues, value) {
  if (type === "number") return typeof value === "number" && Number.isFinite(value);
  if (type === "integer") return typeof value === "number" && Number.isInteger(value);
  if (type === "boolean") return typeof value === "boolean";
  if (type === "string") return typeof value === "string" && (!acceptedValues || acceptedValues.includes(value));
  if (Array.isArray(acceptedValues) && typeof value === "string") return acceptedValues.includes(value);
  return value !== undefined;
}

// ---------------------------------------------------------------------------------------------------------------
// Fresh (machine) view of a function.

const isOptionsLike = (name, text) => /options$/i.test(name) || /(?:Options|Control|Params)\b/.test(text);

/** The one object variant of a shape (intersections merged), or null. */
function objectShape(shape) {
  const s = stripUndefinedShape(shape);
  if (!s) return null;
  if (s.kind === "object" && !s.recursive && !s.truncated && (s.properties?.length ?? 0) > 0) return s;
  if (s.kind === "intersection") {
    const parts = (s.members ?? []).map(objectShape);
    if (parts.some((part) => part === null)) return null;
    // A property in several members is required when any member requires it; its type is the later member's (the
    // narrowing one in the usual Base & { narrowed } pattern; check-exports.mjs verifies the result).
    const properties = [];
    for (const part of parts) for (const property of part.properties) {
      const index = properties.findIndex((item) => item.name === property.name);
      if (index < 0) properties.push(property);
      else {
        const previous = properties[index];
        properties[index] = {
          ...previous, ...property, optional: previous.optional && property.optional,
          description: property.description || previous.description,
        };
      }
    }
    return { ...s, kind: "object", properties };
  }
  if (s.kind === "union" && Array.isArray(s.variants)) {
    const objects = s.variants.map(objectShape).filter(Boolean);
    return objects.length === 1 ? objects[0] : null;
  }
  return null;
}

function withMeta(node, provenance, pending) {
  const out = { ...node };
  out.provenance = Object.fromEntries(Object.entries(provenance).filter(([key]) => Object.hasOwn(node, key)).sort());
  if (pending.length > 0) out.pending = sortedUnique(pending);
  return out;
}

function buildOptions(shape, context, depth, implDefaults) {
  const object = objectShape(shape);
  if (!object) return null;
  return object.properties.map((property) => {
    const mapped = mapShape(property.type, property.type.text);
    count(report.typeMapping.option, mapped.via);
    if (mapped.type === FALLBACK_TYPE) count(report.fallbackTypeTexts, stripUndefinedText(property.type.text));
    report.options += 1;
    const node = { id: property.name, type: mapped.type, required: !property.optional, tsType: canonType(property.type.text) };
    const provenance = { id: "typescript", type: "typescript", required: "typescript", tsType: "typescript" };
    const pending = ["conditional", "constraints"];
    // A required option has no default: an implementation literal belongs to the overloads where it is optional (as
    // glmnet's family "gaussian" for its overload with `family: "binomial"`).
    const implemented = property.optional ? implDefaults?.get(property.name) : undefined;
    const documented = property.optional && Object.hasOwn(property, "documentedDefaultValue") ? property.documentedDefaultValue : undefined;
    if (implemented !== undefined && documented !== undefined && !Object.is(implemented, documented)) {
      report.warnings.push(`${context}.${property.name}: TSDoc default ${JSON.stringify(documented)} differs from the implementation literal ${JSON.stringify(implemented)} (the implementation's is used)`);
    }
    const [value, source] = implemented !== undefined ? [implemented, "typescript"] : [documented, "tsdoc"];
    if (value !== undefined) {
      if (representableDefault(mapped.type, mapped.acceptedValues, value)) {
        node.default = value;
        provenance.default = source;
      } else if (source === "typescript" && value === null) {
        // `options.x ?? null` where x cannot be null: null is the implementation's "not given" (ets's lambda: no
        // transformation, netmeta's referenceGroup: none); the option has no default value
        report.warnings.push(`${context}.${property.name}: the implementation literal null is its "not given"; no default`);
      } else if (source === "tsdoc") {
        // the TSDoc states what omission does, not a value of the option's type (tmerge's tstart, a column name:
        // "default 0", each subject starts at 0)
        report.warnings.push(`${context}.${property.name}: TSDoc default ${JSON.stringify(value)} is not a ${mapped.type} value; no default (the description says what omission does)`);
      } else {
        report.warnings.push(`${context}.${property.name}: default ${JSON.stringify(value)} (${source}) is not a valid ${mapped.type} default; left pending`);
        pending.push("default");
      }
    } else if (property.defaultExpression) {
      node.defaultExpression = property.defaultExpression;
      provenance.defaultExpression = "tsdoc";
    }
    if (property.description?.trim()) {
      node.description = property.description.trim();
      provenance.description = "tsdoc";
    } else pending.push("description");
    if (mapped.acceptedValues) {
      node.acceptedValues = mapped.acceptedValues;
      provenance.acceptedValues = "typescript";
    }
    if (depth < 2 && isOptionsLike(property.name, property.type.text)) {
      const nested = buildOptions(property.type, `${context}.${property.name}`, depth + 1, null);
      if (nested) {
        node.options = nested;
        provenance.options = "typescript";
      }
    }
    return withMeta(node, provenance, pending);
  });
}

/**
 * `otherDocs`: parameter name -> the TSDoc of the parameter of that name in the function's other overloads (the first
 * overload that documents it), for an overload whose own comment lacks the @param (or that has no comment).
 */
function buildArgument(parameter, context, implDefaults, otherDocs) {
  const mapped = mapShape(parameter.shape, parameter.typeText);
  const node = { id: parameter.name, position: parameter.position, type: mapped.type, required: parameter.required };
  const provenance = { id: "typescript", position: "typescript", type: "typescript", required: "typescript", rest: "typescript", tsType: "typescript" };
  const pending = [];
  if (parameter.rest) node.rest = true;
  node.tsType = canonType(parameter.typeText);
  if (Object.hasOwn(parameter, "defaultValue")) {
    if (representableDefault(mapped.type, mapped.acceptedValues, parameter.defaultValue)) {
      node.default = parameter.defaultValue;
      provenance.default = "typescript";
    } else {
      report.warnings.push(`${context}: initializer ${JSON.stringify(parameter.defaultValue)} is not a valid ${mapped.type} default; left pending`);
      pending.push("default");
    }
  } else if (Object.hasOwn(parameter, "documentedDefaultValue")) {
    if (representableDefault(mapped.type, mapped.acceptedValues, parameter.documentedDefaultValue)) {
      node.default = parameter.documentedDefaultValue;
      provenance.default = "tsdoc";
    } else {
      report.warnings.push(`${context}: TSDoc default ${JSON.stringify(parameter.documentedDefaultValue)} is not a valid ${mapped.type} default; left pending`);
      pending.push("default");
    }
  } else if (parameter.defaultExpression) {
    node.defaultExpression = parameter.defaultExpression;
    provenance.defaultExpression = "tsdoc";
  }
  const description = parameter.description?.trim() || otherDocs?.get(parameter.name);
  if (description) {
    node.description = description;
    provenance.description = "tsdoc";
  } else pending.push("description");
  if (mapped.acceptedValues) {
    node.acceptedValues = mapped.acceptedValues;
    provenance.acceptedValues = "typescript";
  }
  let options = null;
  if (isOptionsLike(parameter.name, parameter.typeText)) {
    options = buildOptions(parameter.shape, context, 1, parameter.name === "options" ? implDefaults : null);
  }
  if (options) {
    // A shared record type fixes the option set; when TypeScript's differs, the record does not fit.
    const record = typeById.get(node.type);
    if (record?.kind === "record") {
      const fieldIds = record.fields.map((field) => field.id).sort();
      if (!deepEqual(fieldIds, options.map((option) => option.id).sort())) {
        node.type = FALLBACK_TYPE;
        mapped.via = "fallback";
      } else {
        for (const option of options) option.type = record.fields.find((field) => field.id === option.id).type;
      }
    }
    node.options = options;
    provenance.options = "typescript";
  } else {
    pending.push("constraints");
  }
  count(report.typeMapping.argument, node.type === FALLBACK_TYPE && options ? "fallback-with-options" : mapped.via);
  if (node.type === FALLBACK_TYPE && !options) count(report.fallbackTypeTexts, stripUndefinedText(parameter.typeText));
  report.arguments += 1;
  return withMeta(node, provenance, pending);
}

const DOC_TAGS = { category: "category", example: "examples", returns: "returns", throws: "throws", remarks: "remarks", see: "see" };

/** The result fields every test and fit shares, by property name, with their shared types (1.46.0) */
const SHARED_RESULT_FIELDS = new Map([["dataUsage", "data-usage"]]);
/** Object types that are containers or built-ins, not result records with fields. */
const CONTAINER_SYMBOLS = new Set(["Int8Array", "Uint8Array", "Uint8ClampedArray", "Int16Array", "Uint16Array", "Int32Array",
  "Uint32Array", "Float32Array", "Float64Array", "BigInt64Array", "BigUint64Array", "Map", "Set", "WeakMap", "Date",
  "Promise", "Array", "ReadonlyArray"]);

/** The contract type of a result field's TypeScript type (as mapResult, plus string domains and primitives). */
function resultFieldType({ ts, checker }, type, location) {
  const text = stripUndefinedText(checker.typeToString(type, location, ts.TypeFormatFlags.NoTruncation));
  if (RESULT_TYPES.has(text)) return RESULT_TYPES.get(text);
  for (const learnedMap of [learnedResult, learnedArgument]) {
    if (learnedMap.has(text) && typeById.has(learnedMap.get(text))) return learnedMap.get(text);
  }
  const members = ((type.flags & ts.TypeFlags.Union) !== 0 ? type.types : [type])
    .filter((member) => (member.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Void)) === 0);
  if (members.length > 0 && members.every((member) => (member.flags & ts.TypeFlags.StringLiteral) !== 0)) {
    return semanticByValues.get(members.map((member) => member.value).sort().join("\u0000")) ?? "string";
  }
  if (members.length > 0 && members.every((member) => (member.flags & ts.TypeFlags.BooleanLike) !== 0)) return "boolean";
  if (members.length === 1 && (members[0].flags & ts.TypeFlags.NumberLike) !== 0) return "number";
  if (members.length === 1 && (members[0].flags & ts.TypeFlags.StringLike) !== 0) return "string";
  return FALLBACK_TYPE;
}

/**
 * The result fields the TypeScript return types determine (W5, 1.47.0): every data property, declared in src/, of the
 * record variants of every overload's return type (arrays, typed arrays, maps, functions and other built-ins have
 * none; a type with only an index signature, as DataFrame, has none). For each field: its id, its type (a shared
 * type when the TypeScript type maps to one, else typescript-type with its tsType), `required` when it is the same in
 * every overload that has the field (present and not optional in every record variant of the overload), its TSDoc
 * (else "(pending)", pending description) and, when only some overloads have it, the condition naming them.
 * Returns null when the function has no call signature.
 */
function resultFields(program, found, overloadIds) {
  if (!found) return null;
  const { ts, checker } = program;
  const declaration = found.symbol.valueDeclaration ?? found.symbol.declarations?.[0];
  if (!declaration) return null;
  const signatures = checker.getTypeOfSymbolAtLocation(found.symbol, declaration).getCallSignatures();
  if (signatures.length === 0) return null;
  const inSource = (node) => relative(root, node.getSourceFile().fileName).startsWith("src/");
  const isRecord = (type) => (type.flags & (ts.TypeFlags.Object | ts.TypeFlags.Intersection)) !== 0 &&
    !checker.isArrayType(type) && !checker.isTupleType(type) && !CONTAINER_SYMBOLS.has(type.getSymbol?.()?.getName()) &&
    type.getCallSignatures().length === 0 && type.getConstructSignatures().length === 0;
  const byId = new Map(); // id -> { occurrences: [{ overload, required, typeId, text, description }] }
  signatures.forEach((signature, index) => {
    let returned = signature.getReturnType();
    if ((returned.flags & ts.TypeFlags.TypeParameter) !== 0) returned = checker.getBaseConstraintOfType(returned) ?? returned;
    const records = ((returned.flags & ts.TypeFlags.Union) !== 0 ? returned.types : [returned]).filter(isRecord);
    const seen = new Map(); // this overload: id -> { present in how many variants, all required, ... }
    for (const record of records) {
      for (const property of checker.getPropertiesOfType(record)) {
        const declarations = property.declarations ?? [];
        if (declarations.length === 0 || !declarations.some(inSource)) continue;
        if (declarations.every((item) => ts.isMethodDeclaration(item) || ts.isMethodSignature(item))) continue;
        const location = property.valueDeclaration ?? declarations[0];
        const type = checker.getTypeOfSymbolAtLocation(property, location);
        const id = property.getName();
        const entry = seen.get(id) ?? { count: 0, required: true, types: new Set(), texts: new Set(), description: "" };
        entry.count += 1;
        if ((property.flags & ts.SymbolFlags.Optional) !== 0) entry.required = false;
        entry.types.add(SHARED_RESULT_FIELDS.get(id) ?? resultFieldType(program, type, location));
        entry.texts.add(canonType(checker.typeToString(type, location, ts.TypeFormatFlags.NoTruncation)));
        if (!entry.description) {
          entry.description = ts.displayPartsToString(property.getDocumentationComment(checker)).trim() ||
            leadingDocComment(ts, location);
        }
        seen.set(id, entry);
      }
    }
    for (const [id, entry] of seen) {
      const field = byId.get(id) ?? { occurrences: [] };
      field.occurrences.push({ overload: overloadIds[index], required: entry.required && entry.count === records.length,
        types: entry.types, texts: entry.texts, description: entry.description });
      byId.set(id, field);
    }
  });
  const fields = [];
  for (const [id, { occurrences }] of byId) {
    const types = new Set(occurrences.flatMap((item) => [...item.types]));
    const texts = new Set(occurrences.flatMap((item) => [...item.texts]));
    const type = types.size === 1 ? [...types][0] : FALLBACK_TYPE;
    const node = { id, type };
    const provenance = { id: "typescript", type: types.size === 1 && SHARED_RESULT_FIELDS.has(id) ? "scaffold" : "typescript" };
    const pending = [];
    // the TypeScript text; where overloads or variants differ, the union of their texts (check-exports.mjs accepts
    // each overload's text when its members are among the union's)
    node.tsType = texts.size === 1 ? [...texts][0] : canonType([...texts].join(" | "));
    provenance.tsType = "typescript";
    const description = occurrences.map((item) => item.description).find(Boolean);
    node.description = description || "(pending)";
    provenance.description = "tsdoc";
    if (!description) pending.push("description");
    const required = new Set(occurrences.map((item) => item.required));
    if (required.size === 1) {
      node.required = [...required][0];
      provenance.required = "typescript";
    }
    if (occurrences.length < signatures.length) {
      node.conditional = occurrences.map((item) => `overload == ${JSON.stringify(item.overload)}`).join(" or ");
      provenance.conditional = "typescript";
    }
    fields.push(withMeta(node, provenance, pending));
  }
  return fields;
}

/** The text of the /** comment *\/ just before a member that the compiler attaches no JSDoc to (inline literals). */
function leadingDocComment(ts, declaration) {
  const file = declaration.getSourceFile();
  const trivia = file.text.slice(declaration.pos, declaration.getStart(file));
  const comments = [...trivia.matchAll(/\/\*\*(?!\*)([\s\S]*?)\*\//g)];
  const last = comments.at(-1);
  if (!last || trivia.slice(last.index + last[0].length).trim() !== "") return "";
  const lines = last[1].split(/\r?\n/).map((line) => line.replace(/^\s*\* ?/, ""));
  const tag = lines.findIndex((line) => /^\s*@[A-Za-z]/.test(line));
  return (tag < 0 ? lines : lines.slice(0, tag)).join("\n").trim();
}

/**
 * errors.warnings from the warning evidence (1.47.0 W5): one item per catalogue ID the function emits in the
 * runtime audit or reaches statically (`evidence`: runtime, static), with the catalogue's English template as the
 * message, and one per uncatalogued message the audit saw (its shape); `when` from warning-when.json, else pending
 * (the condition needs judgement). An empty list when the implementation reaches no warning machinery at all; null
 * (pending) when the evidence names no warning but cannot rule them out, or there is no evidence.
 */
function warningItems(name) {
  const evidence = warningEvidence?.functions?.[name];
  if (!evidence) return null;
  if (evidence.noWarnings) return [];
  const ids = sortedUnique([...evidence.runtime, ...evidence.static]);
  const items = ids.map((id) => {
    const when = Object.hasOwn(warningWhen, id) ? warningWhen[id] : undefined;
    return withMeta({
      id, when: when ?? "(pending)", message: warningEvidence.catalogue[id] ?? id,
      evidence: ["runtime", "static"].filter((kind) => evidence[kind].includes(id)),
    }, { id: "scaffold", when: when === undefined ? "scaffold" : "llm", message: "scaffold", evidence: "scaffold" },
    when === undefined ? ["when"] : []);
  });
  for (const shape of evidence.uncatalogued ?? []) {
    items.push(withMeta({ when: "(pending)", message: shape, evidence: ["runtime"] },
      { when: "scaffold", message: "scaffold", evidence: "scaffold" }, ["when"]));
  }
  return items.length > 0 ? items : null;
}

function buildFresh(fn, identity, verification) {
  const program = publicProgram;
  const found = program.exportedFunctions.get(fn.name);
  const implementation = implementationExport(program, fn.declaration.source, fn.declaration.name);
  const implDefaults = collectDirectOptionDefaults(implementationBody(implementation ?? found?.symbol));

  const results = fn.overloads.map((overload) => mapResult(overload.returnType));
  const parameterDocs = new Map();
  for (const overload of fn.overloads) {
    for (const parameter of overload.parameters) {
      const text = parameter.description?.trim();
      if (text && !parameterDocs.has(parameter.name)) parameterDocs.set(parameter.name, text);
    }
  }
  const resultNodes = fn.overloads.map((overload, index) => {
    const context = `${identity.id}/${overload.id}`;
    const result = results[index];
    const node = { id: overload.id };
    const provenance = { id: "scaffold", arguments: "typescript", resultType: "typescript", tsSignature: "typescript" };
    const pending = [];
    // An overload of a function with several: its own TSDoc summary (the first paragraph of its comment).
    if (fn.overloads.length > 1) {
      if (overload.description?.trim()) {
        node.description = overload.description.trim();
        provenance.description = "tsdoc";
      } else pending.push("description");
    }
    node.arguments = overload.parameters.map((parameter) =>
      buildArgument(parameter, `${context}.${parameter.name}`, implDefaults, parameterDocs));
    if (result.type !== results[0].type) node.resultType = result.type;
    node.tsSignature = canonSignature(overload.signature);
    count(report.typeMapping.result, result.via);
    if (result.type === FALLBACK_TYPE) count(report.fallbackTypeTexts, `(return) ${stripUndefinedText(overload.returnType)}`);
    return withMeta(node, provenance, pending);
  });
  report.overloads += resultNodes.length;

  const objectResult = results.some((result) => !SCALAR_RESULTS.has(result.type));
  const fields = resultFields(program, found, resultNodes.map((node) => node.id));
  const warnings = warningItems(fn.name);
  const description = fn.description?.trim();
  const docs = {};
  for (const tag of fn.documentationTags ?? []) {
    const key = DOC_TAGS[tag.name];
    if (!key || !tag.text?.trim()) continue;
    docs[key] = [...(docs[key] ?? [])];
    if (!docs[key].includes(tag.text.trim())) docs[key].push(tag.text.trim());
  }
  const sortedDocs = Object.fromEntries(Object.values(DOC_TAGS).filter((key) => docs[key]).map((key) => [key, docs[key]]));

  const spec = {
    formatVersion: "0.1.0",
    function: withMeta({ id: identity.id, name: fn.name, area: identity.area },
      { id: "scaffold", name: "typescript", area: "scaffold" }, []),
    contract: { overloads: resultNodes },
    semantics: withMeta(
      { summary: description || "(pending)", details: [] },
      { summary: "tsdoc", details: "scaffold" },
      description ? ["details"] : ["details", "summary"],
    ),
    // fields: those the TypeScript return types determine (none for a scalar, an array or a map); pending only when
    // there is no signature to read
    result: withMeta({ type: results[0].type, fields: fields ?? [] }, { type: "typescript", fields: "scaffold" },
      objectResult && fields === null ? ["fields"] : []),
    errors: withMeta({ conditions: [], warnings: warnings ?? [] }, { conditions: "scaffold", warnings: "scaffold" },
      warnings === null ? ["conditions", "warnings"] : ["conditions"]),
    interface: withMeta({ controls: [] }, { controls: "scaffold" }, ["controls"]),
    implementations: {
      typescript: withMeta(
        { status: "implemented", symbol: fn.name, source: fn.declaration.source, subpaths: [...fn.subpaths].sort() },
        { status: "typescript", symbol: "typescript", source: "typescript", subpaths: "typescript" }, []),
    },
    ...(Object.keys(sortedDocs).length > 0
      ? { documentation: withMeta({ tsdoc: sortedDocs }, { tsdoc: "tsdoc" }, []) }
      : {}),
    verification,
  };
  if (fn.declaration.name !== fn.name) {
    report.warnings.push(`${identity.id}: exported as ${fn.name} but declared as ${fn.declaration.name}`);
  }
  return spec;
}

// ---------------------------------------------------------------------------------------------------------------
// Verification references.

function walkFiles(dir, predicate, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "fixtures" || entry.name === "__snapshots__" || entry.name === "node_modules") continue;
      walkFiles(path, predicate, out);
    } else if (predicate(entry.name)) out.push(path);
  }
  return out;
}

const exportNames = new Set(metadata.functions.map((fn) => fn.name));
const testFiles = walkFiles(resolve(root, "test"), (name) => name.endsWith(".test.ts"));
const testTexts = new Map(testFiles.map((path) => [relative(root, path), readFileSync(path, "utf8")]));

/** local name -> export name, and namespace names, of the imports of rStats.js source in a test file. */
function sourceImports(text) {
  const locals = new Map();
  const namespaces = new Set();
  const importPattern = /import\s+(?:type\s+)?\{([^}]*)\}\s+from\s+"((?:\.\.\/)+src\/[^"]*)"/g;
  for (const match of text.matchAll(importPattern)) {
    for (const raw of match[1].split(",")) {
      const item = raw.trim();
      if (!item || item.startsWith("type ")) continue;
      const [imported, local] = item.split(/\s+as\s+/).map((part) => part.trim());
      if (exportNames.has(imported)) locals.set(local ?? imported, imported);
    }
  }
  for (const match of text.matchAll(/import\s+\*\s+as\s+([\w$]+)\s+from\s+"(?:\.\.\/)+src\/[^"]*"/g)) namespaces.add(match[1]);
  return { locals, namespaces };
}

const testsByFunction = new Map();
const importsByTest = new Map();
for (const [path, text] of testTexts) {
  const imports = sourceImports(text);
  importsByTest.set(path, imports);
  const body = text.replace(/import\s+(?:type\s+)?\{[^}]*\}\s+from\s+"[^"]*";?/g, "");
  const add = (name) => testsByFunction.set(name, new Set([...(testsByFunction.get(name) ?? []), path]));
  for (const [local, imported] of imports.locals) {
    if (new RegExp(`(?<![\\w$.])${local.replace(/\$/g, "\\$")}(?![\\w$])`).test(body)) add(imported);
  }
  for (const namespace of imports.namespaces) {
    for (const match of body.matchAll(new RegExp(`(?<![\\w$.])${namespace}\\.([\\w$]+)`, "g"))) {
      if (exportNames.has(match[1])) add(match[1]);
    }
  }
}

// fuzz1351: experiments and the number of cases per R function (fn), base file and -large companion together.
const fuzzDir = resolve(root, "test/fixtures/fuzz1351");
const fuzzExperiments = new Map(); // experiment -> { fixture, counts: Map(fn -> n) }
if (existsSync(fuzzDir)) {
  for (const file of readdirSync(fuzzDir).sort()) {
    if (!/\.json(\.gz)?$/.test(file)) continue;
    const area = file.replace(/(-large)?\.json(\.gz)?$/, "");
    const fixture = existsSync(join(fuzzDir, `${area}.json`)) ? `test/fixtures/fuzz1351/${area}.json` : `test/fixtures/fuzz1351/${area}.json.gz`;
    let buffer = readFileSync(join(fuzzDir, file));
    if (file.endsWith(".gz")) buffer = gunzipSync(buffer);
    for (const [experiment, value] of Object.entries(JSON.parse(buffer).experiments ?? {})) {
      const record = fuzzExperiments.get(experiment) ?? { fixture, counts: new Map() };
      for (const item of value.cases ?? []) record.counts.set(item.fn, (record.counts.get(item.fn) ?? 0) + 1);
      fuzzExperiments.set(experiment, record);
    }
  }
}

/** In the fuzz1351 tests: which exported functions each (experiment, fn) dispatches to. */
function fuzzDispatch() {
  const { ts } = publicProgram;
  const links = new Map(); // `${experiment}\u0000${fn}` -> Set(export)
  for (const [path, text] of testTexts) {
    if (!text.includes("fuzz1351-")) continue;
    const experiments = [...new Set([...text.matchAll(/"(fuzz1351-[\w-]+)"/g)].map((match) => match[1]))]
      .filter((name) => fuzzExperiments.has(name));
    if (experiments.length === 0) continue;
    const fns = new Set(experiments.flatMap((name) => [...fuzzExperiments.get(name).counts.keys()]));
    const { locals, namespaces } = importsByTest.get(path);
    const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
    const collect = (node, into) => {
      const visit = (child) => {
        if (ts.isIdentifier(child) && locals.has(child.text) &&
            !(ts.isPropertyAccessExpression(child.parent) && child.parent.name === child) &&
            !ts.isImportSpecifier(child.parent)) into.add(locals.get(child.text));
        if (ts.isPropertyAccessExpression(child) && ts.isIdentifier(child.expression) &&
            namespaces.has(child.expression.text) && exportNames.has(child.name.text)) into.add(child.name.text);
        ts.forEachChild(child, visit);
      };
      visit(node);
    };
    const literalOf = (expression) => {
      let node = expression;
      while (node && ts.isParenthesizedExpression(node)) node = node.expression;
      if (node && ts.isBinaryExpression(node) &&
          [ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.EqualsEqualsToken].includes(node.operatorToken.kind)) {
        const literal = [node.left, node.right].find((side) => ts.isStringLiteral(side));
        return literal?.text;
      }
      return undefined;
    };
    const perFn = new Map();
    const into = (fn) => {
      if (!perFn.has(fn)) perFn.set(fn, new Set());
      return perFn.get(fn);
    };
    const visit = (node) => {
      if (ts.isPropertyAssignment(node) && (ts.isIdentifier(node.name) || ts.isStringLiteral(node.name)) && fns.has(node.name.text)) {
        collect(node.initializer, into(node.name.text));
      } else if (ts.isCaseClause(node) && ts.isStringLiteral(node.expression) && fns.has(node.expression.text)) {
        for (const statement of node.statements) collect(statement, into(node.expression.text));
      } else if (ts.isConditionalExpression(node) && fns.has(literalOf(node.condition))) {
        collect(node.whenTrue, into(literalOf(node.condition)));
      } else if (ts.isIfStatement(node) && fns.has(literalOf(node.expression))) {
        collect(node.thenStatement, into(literalOf(node.expression)));
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
    for (const experiment of experiments) {
      for (const [fn, names] of perFn) {
        if (!fuzzExperiments.get(experiment).counts.has(fn)) continue;
        const key = `${experiment}\u0000${fn}`;
        links.set(key, new Set([...(links.get(key) ?? []), ...names]));
      }
    }
  }
  const camel = (name) => name.replace(/[._]+([a-zA-Z0-9])/g, (_, char) => char.toUpperCase());
  const byFunction = new Map();
  for (const [experiment, { fixture, counts }] of fuzzExperiments) {
    for (const [fn, cases] of counts) {
      const names = new Set(links.get(`${experiment}\u0000${fn}`) ?? []);
      if (exportNames.has(fn)) names.add(fn);
      if (exportNames.has(camel(fn))) names.add(camel(fn));
      for (const name of names) {
        byFunction.set(name, [...(byFunction.get(name) ?? []), { fixture, experiment, rFunction: fn, cases }]);
      }
    }
  }
  for (const list of byFunction.values()) {
    list.sort((a, b) => a.fixture.localeCompare(b.fixture) || a.experiment.localeCompare(b.experiment) ||
      a.rFunction.localeCompare(b.rFunction));
  }
  return byFunction;
}

function buildVerification(name) {
  const compared = comparisons.compared?.[name] ?? [];
  const exempt = comparisons.exempt?.[name];
  const fuzz = fuzzByFunction.get(name) ?? [];
  const tests = sortedUnique([...(testsByFunction.get(name) ?? []), ...compared.map((item) => item.test)])
    .filter((path) => existsSync(resolve(root, path)));
  const fixtures = sortedUnique([
    ...compared.map((item) => item.fixture.split("#")[0]),
    ...fuzz.map((item) => item.fixture),
  ]).filter((path) => existsSync(resolve(root, path)));
  const node = { tests, fixtures, oracle: [] };
  const provenance = { tests: "scaffold", fixtures: "scaffold", oracle: "scaffold" };
  if (compared.length > 0) {
    node.comparisons = compared.map(({ test, fixture, via }) => ({ test, fixture, ...(via ? { via } : {}) }));
    provenance.comparisons = "scaffold";
  }
  if (typeof exempt === "string") {
    node.comparisonExempt = exempt;
    provenance.comparisonExempt = "scaffold";
  }
  if (fuzz.length > 0) {
    node.fuzz = fuzz;
    provenance.fuzz = "scaffold";
  }
  if (tests.length === 0) report.noTests.push(name);
  if (compared.length === 0 && exempt === undefined) report.noComparison.push(name);
  if (fuzz.length === 0) report.noFuzz.push(name);
  if (tests.length === 0 && fixtures.length === 0) report.noVerification.push(name);
  return withMeta(node, provenance, []);
}

// ---------------------------------------------------------------------------------------------------------------
// Merge.

const sourceOf = (node, key) => (Object.hasOwn(node, key) ? (node.provenance?.[key] ?? "human") : undefined);
/** The pending names buildFresh sets: on a machine object, the fresh list is the whole truth about them. */
const SCAFFOLD_PENDING = new Set(["default", "description", "constraints", "conditional", "summary", "details", "fields",
  "conditions", "warnings", "controls"]);
const STRUCTURAL = new Set(["position", "required", "rest"]);
/** Fields the scaffold adds to hand-written objects too: traces of the declaration and of the verification material. */
const TRACE_FIELDS = new Set(["tsType", "tsSignature", "rest", "subpaths", "comparisons", "comparisonExempt", "fuzz"]);

/** Whether a node holds machine values only (it can be dropped and regenerated without losing anything). */
function machineOnly(node) {
  if (!node || typeof node !== "object") return true;
  for (const [key, value] of Object.entries(node)) {
    if (key === "provenance" || key === "pending") continue;
    if (!MACHINE.has(node.provenance?.[key])) return false;
    if (Array.isArray(value) && value.some((item) => item && typeof item === "object" && !machineOnly(item))) return false;
  }
  return true;
}

function finish(node) {
  const { provenance, pending, ...rest } = node;
  const out = rest;
  if (provenance && Object.keys(provenance).length > 0) {
    out.provenance = Object.fromEntries(Object.entries(provenance).filter(([key]) => Object.hasOwn(rest, key)).sort());
  }
  if (pending && pending.length > 0) out.pending = sortedUnique(pending);
  return out;
}

/**
 * Merge one object. `children` maps a key to a merger for nested lists. An argument or option the scaffold did not
 * create (no machine id) never gets a machine options list.
 */
function mergeNode(old, fresh, context, drift, children = {}) {
  if (old === undefined) return fresh;
  const freshProvenance = fresh.provenance ?? {};
  const out = { ...old };
  const provenance = { ...(old.provenance ?? {}) };
  let pending = [...(old.pending ?? [])];
  // A hand-written object (no machine provenance besides the trace fields) only gains the trace fields: the scaffold
  // does not fill its other absent fields (a default, a description, a result type) from TypeScript or TSDoc.
  const humanNode = !Object.entries(old.provenance ?? {}).some(([key, source]) => MACHINE.has(source) && !TRACE_FIELDS.has(key));
  for (const [key, value] of Object.entries(fresh)) {
    if (key === "provenance" || key === "pending") continue;
    const source = sourceOf(old, key);
    if (children[key]) {
      if (old[key] === undefined && humanNode && key === "options") continue; // no options list for a hand-written argument
      out[key] = children[key](old[key], value, `${context}.${key}`, drift, humanNode);
      if ((source === undefined || MACHINE.has(source)) && freshProvenance[key]) provenance[key] = freshProvenance[key];
      continue;
    }
    if (source === undefined && humanNode && !TRACE_FIELDS.has(key)) continue;
    if (source === undefined || MACHINE.has(source)) {
      out[key] = value;
      if (freshProvenance[key]) provenance[key] = freshProvenance[key];
      continue;
    }
    if (STRUCTURAL.has(key) && !deepEqual(old[key], value)) {
      drift.push({ level: "warning", context, message: `${key} is ${JSON.stringify(old[key])} (${source}) but TypeScript has ${JSON.stringify(value)}` });
    }
    if (key === "default" && freshProvenance.default === "typescript" && !deepEqual(old[key], value)) {
      drift.push({ level: "warning", context, message: `default is ${JSON.stringify(old[key])} (${source}) but TypeScript has ${JSON.stringify(value)}` });
    }
  }
  for (const key of Object.keys(old)) {
    if (key === "provenance" || key === "pending" || Object.hasOwn(fresh, key) || children[key]) continue;
    if (key === "rest" && !MACHINE.has(sourceOf(old, key))) {
      drift.push({ level: "warning", context, message: `rest is set (${sourceOf(old, key)}) but TypeScript has no rest parameter` });
    }
    if (MACHINE.has(old.provenance?.[key])) {
      delete out[key];
      delete provenance[key];
    }
  }
  // Pending: a field stays (or becomes) pending while it is absent or holds a machine value; writing it with source
  // human, llm or verified is the only way to settle it. A hand-written object gets no new pending fields, and a
  // pending name the scaffold does not know is kept while its field is absent.
  const unsettled = (key) => !Object.hasOwn(out, key) || MACHINE.has(provenance[key]);
  const freshPending = fresh.pending ?? [];
  pending = [
    ...(humanNode ? [] : freshPending.filter(unsettled)),
    // on a machine object the fresh list decides the names the scaffold sets (a default it no longer marks is no
    // longer pending); other names, and every name on a hand-written object, are kept while the field is absent
    ...pending.filter((key) => !freshPending.includes(key) && !Object.hasOwn(out, key) &&
      (humanNode || !SCAFFOLD_PENDING.has(key))),
  ];
  return finish({ ...out, provenance, pending });
}

/** Merge a list of nodes keyed by id (`byIndex` for overloads). */
function mergeList(itemMerger, { byIndex = false, label, keyOf = (item) => item.id }) {
  return (oldList, freshList, context, drift, humanParent) => {
    if (!Array.isArray(oldList)) return freshList;
    const key = (item, index) => (byIndex ? String(index) : keyOf(item));
    const oldByKey = new Map(oldList.map((item, index) => [key(item, index), item]));
    const freshKeys = new Set(freshList.map(key));
    const out = [];
    const merged = new Map();
    freshList.forEach((item, index) => {
      const previous = oldByKey.get(key(item, index));
      if (previous) merged.set(key(item, index), itemMerger(previous, item, `${context}[${key(item, index)}]`, drift));
      else if (humanParent && label === "option") {
        drift.push({ level: "warning", context, message: `TypeScript ${label} "${item.id}" is not in the hand-written list (not added)` });
      } else merged.set(key(item, index), item);
    });
    if (humanParent) {
      // A hand-written list keeps its order; new TypeScript items follow it.
      oldList.forEach((item, index) => { if (merged.has(key(item, index))) out.push(merged.get(key(item, index))); });
      for (const [itemKey, item] of merged) if (!oldByKey.has(itemKey)) out.push(item);
    } else {
      freshList.forEach((item, index) => { if (merged.has(key(item, index))) out.push(merged.get(key(item, index))); });
    }
    oldList.forEach((item, index) => {
      if (freshKeys.has(key(item, index))) return;
      if (machineOnly(item)) return; // regenerated: TypeScript no longer has it
      drift.push({ level: "error", context, message: `${label} "${item.id}" is no longer in TypeScript but holds non-machine fields` });
      if (!ACCEPT_DRIFT) out.push(item);
    });
    return out;
  };
}

const mergeOption = (old, fresh, context, drift) =>
  mergeNode(old, fresh, context, drift, { options: mergeList(mergeOption, { label: "option" }) });
const mergeArgument = (old, fresh, context, drift) =>
  mergeNode(old, fresh, context, drift, { options: mergeList(mergeOption, { label: "option" }) });
const mergeOverload = (old, fresh, context, drift) => {
  if (old.tsSignature !== undefined && old.tsSignature !== fresh.tsSignature && !machineOnly(old)) {
    drift.push({ level: "warning", context, message: `signature changed from ${old.tsSignature} to ${fresh.tsSignature}; review its non-machine fields` });
  }
  return mergeNode(old, fresh, context, drift, { arguments: mergeList(mergeArgument, { label: "argument" }) });
};

function mergeSpec(old, fresh, drift) {
  if (!old) return fresh;
  const out = {};
  const context = fresh.function.id;
  for (const key of new Set([...Object.keys(old), ...Object.keys(fresh)])) {
    if (!Object.hasOwn(fresh, key)) { out[key] = old[key]; continue; }
    if (!Object.hasOwn(old, key)) { out[key] = fresh[key]; continue; }
    switch (key) {
      case "contract":
        out.contract = {
          ...old.contract,
          overloads: mergeList(mergeOverload, { byIndex: true, label: "overload" })(
            old.contract.overloads, fresh.contract.overloads, `${context}.overloads`, drift, false),
        };
        break;
      case "implementations":
        out.implementations = {
          ...old.implementations,
          typescript: mergeNode(old.implementations.typescript, fresh.implementations.typescript, `${context}.implementation`, drift),
        };
        break;
      case "result": {
        out.result = mergeNode(old.result, fresh.result, `${context}.result`, drift);
        // a machine list of fields is merged field by field (a description a person or the LLM wrote is kept); a
        // hand-written list is left as it is
        const listSource = sourceOf(old.result, "fields");
        if (listSource === undefined || MACHINE.has(listSource)) {
          out.result.fields = mergeList(mergeNode, { label: "result field" })(
            old.result.fields, fresh.result.fields, `${context}.result.fields`, drift, false);
        }
        break;
      }
      case "errors": {
        out.errors = mergeNode(old.errors, fresh.errors, `${context}.errors`, drift);
        // a machine list of warnings is merged item by item (a `when` a person or the LLM wrote stays)
        const listSource = sourceOf(old.errors, "warnings");
        if (listSource === undefined || MACHINE.has(listSource)) {
          out.errors.warnings = mergeList(mergeNode, { label: "warning", keyOf: (item) => item.id ?? `message:${item.message}` })(
            old.errors.warnings, fresh.errors.warnings, `${context}.errors.warnings`, drift, false);
        } else if (warningEvidence) {
          const evidence = warningEvidence.functions?.[fresh.function.name];
          const ids = evidence ? sortedUnique([...evidence.runtime, ...evidence.static]) : [];
          if (old.errors.warnings.length === 0 && ids.length > 0) {
            report.warningListsToReview.push(`${fresh.function.name}: the hand-written list is empty, the evidence names ${ids.length} (${ids.slice(0, 3).join(", ")}${ids.length > 3 ? ", ..." : ""})`);
          }
        }
        break;
      }
      case "function": case "semantics": case "interface": case "documentation": case "verification":
        out[key] = mergeNode(old[key], fresh[key], `${context}.${key}`, drift);
        break;
      default:
        out[key] = old[key];
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Run.

const publicProgram = loadPublicProgram();
const fuzzByFunction = fuzzDispatch();

const newEntries = [];
let changedFiles = 0;
for (const fn of [...metadata.functions].sort((a, b) => a.name.localeCompare(b.name))) {
  const identity = identities.get(fn.name);
  const path = resolve(specRoot, identity.spec);
  const previous = existingSpecs.get(fn.name) ?? (existsSync(path)
    ? { text: readFileSync(path, "utf8"), spec: JSON.parse(readFileSync(path, "utf8")) } : undefined);
  const fresh = buildFresh(fn, identity, buildVerification(fn.name));
  const drift = [];
  const merged = mergeSpec(previous?.spec, fresh, drift);
  report.functions += 1;
  for (const item of drift) report.drift.push({ ...item, function: fn.name });
  const blocked = drift.some((item) => item.level === "error") && !ACCEPT_DRIFT;
  const text = stringify(merged);
  if (!catalogByName.has(fn.name)) {
    newEntries.push({ id: identity.id, name: fn.name, area: identity.area, spec: identity.spec, status: "scaffold" });
  }
  const collectPending = (node, where) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) { node.forEach((item) => collectPending(item, where)); return; }
    for (const key of node.pending ?? []) count(report.pending, `${where}.${key}`);
    for (const [key, value] of Object.entries(node)) {
      if (key === "provenance" || key === "pending") continue;
      const next = key === "overloads" ? "overload" : key === "arguments" ? "argument" : key === "options" ? "option" : where === "spec" ? key : where;
      collectPending(value, next);
    }
  };
  collectPending(merged, "spec");
  if (blocked) {
    report.warnings.push(`${identity.spec}: not written because of drift (rerun with --accept-drift after review)`);
    continue;
  }
  if (previous?.text === text) { report.unchanged += 1; continue; }
  changedFiles += 1;
  (previous ? report.updated : report.created).push(identity.spec);
  if (!CHECK) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  }
}

for (const entry of catalog.catalog) {
  if (!metadataByName.has(entry.name)) {
    report.drift.push({ level: "error", function: entry.name, context: entry.id, message: "catalogued function is no longer exported (spec kept)" });
  }
}
newEntries.sort((a, b) => a.spec.localeCompare(b.spec));
const catalogText = stringify({ ...catalog, catalog: [...catalog.catalog, ...newEntries] });
const catalogPath = resolve(specRoot, "catalog.json");
const catalogChanged = readFileSync(catalogPath, "utf8") !== catalogText;
if (catalogChanged && !CHECK) writeFileSync(catalogPath, catalogText);

const fallbackTexts = Object.entries(report.fallbackTypeTexts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
const output = {
  ...report,
  created: report.created.length, updated: report.updated, fallbackTypeTexts: Object.fromEntries(fallbackTexts),
  learnedTypes: { argument: Object.fromEntries([...learnedArgument].sort()), result: Object.fromEntries([...learnedResult].sort()) },
};
mkdirSync(resolve(specRoot, "generated"), { recursive: true });
writeFileSync(resolve(specRoot, CHECK ? "generated/scaffold-report.check.json" : "generated/scaffold-report.json"), stringify(output));

const errors = report.drift.filter((item) => item.level === "error");
const sum = (bucket) => Object.values(bucket).reduce((a, b) => a + b, 0);
console.log(`rStats-CS scaffold: ${report.functions} functions, ${report.overloads} overloads, ${report.arguments} arguments, ${report.options} options`);
console.log(`  files: ${report.created.length} created, ${report.updated.length} updated, ${report.unchanged} unchanged; catalogue ${catalogChanged ? "updated" : "unchanged"} (+${newEntries.length})`);
for (const kind of ["argument", "option", "result"]) {
  const bucket = report.typeMapping[kind];
  console.log(`  ${kind} types: ${Object.entries(bucket).sort().map(([via, n]) => `${via} ${n}`).join(", ")} (fallback ${bucket.fallback ?? 0} of ${sum(bucket)})`);
}
console.log(`  no test file: ${report.noTests.length}; no comparisons.json entry: ${report.noComparison.length}; no fuzz1351 case: ${report.noFuzz.length}; no test or fixture: ${report.noVerification.length}`);
console.log(`  drift: ${errors.length} error(s), ${report.drift.length - errors.length} warning(s); other warnings: ${report.warnings.length}`);
if (report.warningListsToReview.length > 0) {
  console.log(`  ${report.warningListsToReview.length} hand-written empty warning list(s) the warning evidence contradicts (report: warningListsToReview)`);
}
for (const item of report.drift) console.log(`  DRIFT ${item.level} ${item.context}: ${item.message}`);
console.log(`  (${Date.now() - started} ms; report in spec/rstats-cs/generated/scaffold-report.json)`);
if (CHECK && (changedFiles > 0 || catalogChanged)) {
  console.error(`scaffold --check: ${changedFiles} spec file(s)${catalogChanged ? " and the catalogue" : ""} would change`);
  process.exitCode = 1;
}
if (errors.length > 0 && !ACCEPT_DRIFT) process.exitCode = 1;
