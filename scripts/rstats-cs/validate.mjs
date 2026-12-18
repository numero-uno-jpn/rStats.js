#!/usr/bin/env node
/**
 * Bootstrap checks for the experimental rStats-CS catalogue.
 *
 * This dependency-free layer checks rStats-CS cross-file invariants. Full Draft
 * 2020-12 JSON Schema validation is performed separately by the pinned Ajv CLI
 * command in package.json.
 */
import { readFile, access, realpath, stat } from "node:fs/promises";
import { resolve, dirname, join, relative, isAbsolute, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../spec/rstats-cs");
const repoRoot = resolve(root, "../..");
const realRepoRoot = await realpath(repoRoot);
const readJson = async (relativePath) => {
  const fullPath = resolve(root, relativePath);
  const fromRoot = relative(root, fullPath);
  if (fromRoot === ".." || fromRoot.startsWith(`..${sep}`) || isAbsolute(fromRoot)) {
    throw new Error(`Path escapes spec root: ${relativePath}`);
  }
  return JSON.parse(await readFile(fullPath, "utf8"));
};

const primitiveDefaultTypes = new Map([
  ["number", "number"],
  ["integer", "integer"],
  ["boolean", "boolean"],
  ["string", "string"],
]);
const validateDefault = (descriptor, context) => {
  if (!Object.hasOwn(descriptor, "default")) return;
  const expected = primitiveDefaultTypes.get(descriptor.type);
  const value = descriptor.default;
  if (expected === "number" && (typeof value !== "number" || !Number.isFinite(value))) {
    fail(`${context}: default must be a finite number`);
  } else if (expected === "integer" && (typeof value !== "number" || !Number.isInteger(value))) {
    fail(`${context}: default must be an integer`);
  } else if (expected === "boolean" && typeof value !== "boolean") {
    fail(`${context}: default must be a boolean`);
  } else if (expected === "string" && typeof value !== "string") {
    fail(`${context}: default must be a string`);
  }
  if (Array.isArray(descriptor.acceptedValues) && !descriptor.acceptedValues.includes(value)) {
    fail(`${context}: default is not included in acceptedValues`);
  }
};

const fail = (message) => {
  console.error(`rStats-CS: ${message}`);
  process.exitCode = 1;
};

const referenceCache = new Map();
/** Check that a verification reference is a file under its category directory (test/, test/fixtures/, oracle/). */
async function checkReference(specPath, kind, reference, label = kind) {
  const expectedPrefix = kind === "tests" ? "test/" : kind === "fixtures" ? "test/fixtures/" : "oracle/";
  if (typeof reference !== "string" || !reference.startsWith(expectedPrefix)) {
    fail(`${specPath}: verification.${label} path must be under ${expectedPrefix}: ${reference}`);
    return;
  }
  const key = `${kind}\u0000${reference}`;
  if (!referenceCache.has(key)) referenceCache.set(key, await referenceProblem(kind, reference, expectedPrefix));
  const problem = referenceCache.get(key);
  if (problem) fail(`${specPath}: ${problem.replace("{label}", label)}: ${reference}`);
}

async function referenceProblem(kind, reference, expectedPrefix) {
  const resolvedPath = resolve(repoRoot, reference);
  const fromRepoRoot = relative(repoRoot, resolvedPath);
  if (fromRepoRoot === ".." || fromRepoRoot.startsWith(`..${sep}`) || isAbsolute(fromRepoRoot)) {
    return "verification path escapes repository root";
  }
  try {
    const actualPath = await realpath(resolvedPath);
    const actualRelative = relative(realRepoRoot, actualPath);
    if (actualRelative === ".." || actualRelative.startsWith(`..${sep}`) || isAbsolute(actualRelative)) {
      return "verification symlink escapes repository root";
    }
    const realCategoryRoot = await realpath(resolve(repoRoot, expectedPrefix));
    const actualCategoryRelative = relative(realCategoryRoot, actualPath);
    if (actualCategoryRelative === ".." || actualCategoryRelative.startsWith(`..${sep}`) || isAbsolute(actualCategoryRelative)) {
      return `verification path escapes its ${kind} directory`;
    }
    if (!(await stat(actualPath)).isFile()) return "verification path is not a file";
  } catch {
    return "verification file not found";
  }
  return null;
}

const MACHINE_SOURCES = new Set(["typescript", "tsdoc", "scaffold"]);
/**
 * Provenance and pending markers (scaffold.mjs): a provenance entry names a present field; a pending field has no
 * value from a person, the LLM or verification (it is absent or a machine placeholder); typescript-type carries tsType.
 */
function checkProvenance(node, specPath, path) {
  if (Array.isArray(node)) {
    node.forEach((item, index) => checkProvenance(item, specPath, `${path}[${index}]`));
    return;
  }
  if (!node || typeof node !== "object") return;
  const provenance = node.provenance;
  if (provenance && typeof provenance === "object" && !Array.isArray(provenance)) {
    for (const key of Object.keys(provenance)) {
      if (!Object.hasOwn(node, key) || key === "provenance" || key === "pending") {
        fail(`${specPath}: ${path || "/"} provenance names absent field "${key}"`);
      }
    }
  }
  for (const key of Array.isArray(node.pending) ? node.pending : []) {
    if (!Object.hasOwn(node, key)) continue;
    const source = provenance?.[key] ?? "human";
    if (!MACHINE_SOURCES.has(source)) fail(`${specPath}: ${path || "/"} field "${key}" is pending but has a ${source} value`);
  }
  if (node.type === "typescript-type" && Object.hasOwn(node, "id") && typeof node.tsType !== "string") {
    fail(`${specPath}: ${path || "/"} uses the fallback type typescript-type without tsType`);
  }
  for (const [key, value] of Object.entries(node)) {
    if (key !== "provenance" && key !== "pending") checkProvenance(value, specPath, `${path}/${key}`);
  }
}

try {
  const catalog = await readJson("catalog.json");
  if (catalog.formatVersion !== "0.1.0" || !Array.isArray(catalog.catalog)) {
    throw new Error("catalog.json must declare formatVersion 0.1.0 and a catalog array");
  }

  const sharedTypes = await readJson("common-types.json");
  // The warning catalogue as the evidence file records it (build-warning-evidence.mjs): warning IDs must be its keys.
  const warningCatalogue = existsSync(join(root, "warning-evidence.json")) ? (await readJson("warning-evidence.json")).catalogue : null;
  if (sharedTypes.formatVersion !== catalog.formatVersion || !Array.isArray(sharedTypes.types)) {
    throw new Error("common-types.json must declare the catalogue formatVersion and a types array");
  }
  const typeIds = new Set();
  const sharedTypeById = new Map();
  for (const type of sharedTypes.types) {
    if (!type.id || !type.kind || !type.description) fail("shared type is missing id, kind, or description");
    if (typeIds.has(type.id)) fail(`duplicate shared type ID: ${type.id}`);
    typeIds.add(type.id);
    sharedTypeById.set(type.id, type);
  }
  const typeVisitState = new Map();
  const visitTypeReferences = (typeId, trail = []) => {
    const state = typeVisitState.get(typeId) ?? 0;
    if (state === 2) return;
    if (state === 1) {
      fail(`cyclic semantic variant reference: ${[...trail, typeId].join(" -> ")}`);
      return;
    }
    const type = sharedTypeById.get(typeId);
    if (!type) return;
    typeVisitState.set(typeId, 1);
    const references = Array.isArray(type.variants) ? type.variants : [];
    for (const childId of references) {
      visitTypeReferences(childId, [...trail, typeId]);
    }
    typeVisitState.set(typeId, 2);
  };
  for (const type of sharedTypes.types) visitTypeReferences(type.id);

  const recordDefinitionsFor = (typeId, seen = new Set()) => {
    if (seen.has(typeId)) return [];
    const type = sharedTypeById.get(typeId);
    if (!type) return [];
    const nextSeen = new Set(seen);
    nextSeen.add(typeId);
    if (type.kind === "record") return [type];
    if (type.kind !== "semantic") return [];
    return (type.variants ?? []).flatMap((variantId) => recordDefinitionsFor(variantId, nextSeen));
  };
  const acceptedValueDomainsFor = (typeId, seen = new Set()) => {
    if (seen.has(typeId)) return [];
    const type = sharedTypeById.get(typeId);
    if (!type || type.kind !== "semantic") return [];
    if (Array.isArray(type.acceptedValues)) return [type.acceptedValues];
    const nextSeen = new Set(seen);
    nextSeen.add(typeId);
    return (type.variants ?? []).flatMap((variantId) => acceptedValueDomainsFor(variantId, nextSeen));
  };
  const checkOptionDescriptors = (typeId, options, context) => {
    const records = recordDefinitionsFor(typeId).filter((type) => Array.isArray(type.fields));
    if (records.length === 0) return;
    for (const option of options ?? []) {
      const candidates = records.flatMap((record) => record.fields.filter((field) =>
        field && typeof field === "object" && field.id === option.id,
      ));
      if (candidates.length === 0) {
        fail(`${context}: option "${option.id}" is not declared by shared record type "${typeId}"`);
        continue;
      }
      const expectedRequired = option.required ?? false;
      const matching = candidates.find((field) => field.type === option.type && field.required === expectedRequired);
      if (!matching) {
        fail(`${context}: option "${option.id}" differs from shared record metadata (type: ${candidates.map((field) => field.type).join("/")}; required: ${candidates.map((field) => field.required).join("/")})`);
        continue;
      }
      if (Array.isArray(option.acceptedValues)) {
        const domains = acceptedValueDomainsFor(matching.type);
        if (domains.length > 0 && !domains.some((values) =>
          values.length === option.acceptedValues.length && values.every((value, index) => value === option.acceptedValues[index]),
        )) {
          fail(`${context}: option "${option.id}" acceptedValues differ from the shared semantic type domain`);
        }
      }
      if (Array.isArray(option.options) && option.options.length > 0) {
        checkOptionDescriptors(matching.type, option.options, `${context}.${option.id}`);
      }
    }
  };

  // Parameterized shared types (level-list): the type itself, or the semantic variants that are, reachable from typeId.
  const parameterizedTypesFor = (typeId, seen = new Set()) => {
    const type = sharedTypeById.get(typeId);
    if (!type || seen.has(typeId)) return [];
    if (Array.isArray(type.parameters)) return [type];
    if (type.kind !== "semantic") return [];
    const nextSeen = new Set(seen).add(typeId);
    return (type.variants ?? []).flatMap((variantId) => parameterizedTypesFor(variantId, nextSeen));
  };
  const mapTypesFor = (typeId, seen = new Set()) => {
    const type = sharedTypeById.get(typeId);
    if (!type || seen.has(typeId)) return [];
    if (type.kind === "map") return [type];
    if (type.kind !== "semantic") return [];
    const nextSeen = new Set(seen).add(typeId);
    return (type.variants ?? []).flatMap((variantId) => mapTypesFor(variantId, nextSeen));
  };
  /**
   * Whether a dotted input path (an argument ID, then option or record-field IDs) names an input of the overload. A
   * segment below an argument whose structure the contract does not describe (no options, no record fields) is taken
   * as given.
   */
  const inputPathExists = (overload, path) => {
    const [head, ...rest] = path.split(".");
    const argument = (overload.arguments ?? []).find((arg) => arg.id === head);
    if (!argument) return false;
    let options = argument.options;
    let typeId = argument.type;
    for (const segment of rest) {
      if (Array.isArray(options) && options.length > 0) {
        const option = options.find((item) => item.id === segment);
        if (!option) return false;
        options = option.options;
        typeId = option.type;
        continue;
      }
      const records = recordDefinitionsFor(typeId).filter((type) => Array.isArray(type.fields));
      if (records.length === 0) return true;
      const field = records.flatMap((record) => record.fields).find((item) => item?.id === segment);
      if (!field) return false;
      options = undefined;
      typeId = field.type;
    }
    return true;
  };
  const checkTypeParameters = (typeId, parameters, overload, context) => {
    const declaring = parameterizedTypesFor(typeId);
    if (declaring.length === 0) {
      fail(`${context}: typeParameters given for type "${typeId}", which declares no parameters`);
      return;
    }
    const declared = new Map(declaring.flatMap((type) => type.parameters.map((parameter) => [parameter.id, parameter])));
    const names = declaring.map((type) => type.id).join("/");
    for (const [id, value] of Object.entries(parameters ?? {})) {
      const parameter = declared.get(id);
      if (!parameter) fail(`${context}: typeParameters.${id} is not a parameter of "${names}"`);
      else if (Array.isArray(parameter.acceptedValues) && !parameter.acceptedValues.includes(value)) {
        fail(`${context}: typeParameters.${id} "${value}" is not one of ${parameter.acceptedValues.join(", ")}`);
      }
    }
    for (const parameter of declared.values()) {
      if (parameter.required && parameters?.[parameter.id] === undefined) fail(`${context}: typeParameters.${parameter.id} is required by "${names}"`);
    }
    // level-list: a binary coding lists exactly two values
    if (parameters?.meaning === "binary" && parameters.count !== 2) fail(`${context}: a binary level list has count 2`);
    if (typeof parameters?.valuesFrom === "string" && !inputPathExists(overload, parameters.valuesFrom)) {
      fail(`${context}: typeParameters.valuesFrom names no input of overload "${overload.id}": ${parameters.valuesFrom}`);
    }
  };
  /** typeParameters and keys of an option (or argument) whose type is, or holds, a parameterized type. */
  const checkTypeUse = (node, overload, context) => {
    if (node.typeParameters !== undefined) checkTypeParameters(node.type, node.typeParameters, overload, context);
    else if (parameterizedTypesFor(node.type).length > 0) fail(`${context}: type "${node.type}" needs typeParameters`);
    const maps = mapTypesFor(node.type);
    if (node.keys === undefined) {
      if (maps.some((map) => parameterizedTypesFor(map.valueType).length > 0)) fail(`${context}: a map of "${maps.map((map) => map.valueType).join("/")}" lists its keys`);
      return;
    }
    if (maps.length === 0) {
      fail(`${context}: keys given for type "${node.type}", which is not a map`);
      return;
    }
    const seen = new Set();
    for (const key of node.keys) {
      const name = key.key ?? `keys from ${key.keysFrom}`;
      const signature = `${name}|${key.appliesTo ?? ""}`;
      if (seen.has(signature)) fail(`${context}: duplicate key ${name}${key.appliesTo ? ` (${key.appliesTo})` : ""}`);
      seen.add(signature);
      if (!maps.some((map) => map.valueType === key.type)) fail(`${context}: key ${name} has type "${key.type}", not the value type of "${maps.map((map) => map.id).join("/")}"`);
      if (typeof key.keysFrom === "string" && !inputPathExists(overload, key.keysFrom)) fail(`${context}: keysFrom names no input of overload "${overload.id}": ${key.keysFrom}`);
      if (key.typeParameters !== undefined) checkTypeParameters(key.type, key.typeParameters, overload, `${context} key ${name}`);
      else if (parameterizedTypesFor(key.type).length > 0) fail(`${context} key ${name}: type "${key.type}" needs typeParameters`);
    }
  };

  for (const type of sharedTypes.types) {
    if (Object.hasOwn(type, "parameters")) {
      if (!Array.isArray(type.parameters) || type.parameters.length === 0 ||
          type.parameters.some((parameter) => !parameter || typeof parameter.id !== "string" || typeof parameter.required !== "boolean")) {
        fail(`shared type "${type.id}" parameters must be a non-empty list of { id, required, description }`);
      } else if (new Set(type.parameters.map((parameter) => parameter.id)).size !== type.parameters.length) {
        fail(`shared type "${type.id}" has duplicate parameter IDs`);
      }
    }
    if (Object.hasOwn(type, "acceptedValues") && type.kind !== "semantic") {
      fail(`shared type "${type.id}" may declare acceptedValues only when kind is semantic`);
    }
    if (Object.hasOwn(type, "fields")) {
      if (type.kind !== "record" || !Array.isArray(type.fields) || type.fields.length === 0) {
        fail(`shared type "${type.id}" fields must be a non-empty list declared only for records`);
      } else {
        const fieldIds = new Set();
        for (const field of type.fields) {
          if (!field || typeof field !== "object" || Array.isArray(field) ||
              typeof field.id !== "string" || field.id.length === 0 ||
              typeof field.type !== "string" || field.type.length === 0 ||
              typeof field.required !== "boolean") {
            fail(`shared record type "${type.id}" has a malformed field descriptor`);
            continue;
          }
          if (fieldIds.has(field.id)) fail(`shared record type "${type.id}" has duplicate field ID: ${field.id}`);
          fieldIds.add(field.id);
          if (!sharedTypeById.has(field.type)) fail(`shared record type "${type.id}" references unknown field type: ${field.type}`);
        }
      }
    }
        if (Object.hasOwn(type, "variants")) {
      if (type.kind !== "semantic") {
        fail(`shared type "${type.id}" may declare variants only when kind is semantic`);
      } else if (!Array.isArray(type.variants) || type.variants.length < 2) {
        fail(`shared semantic type "${type.id}" must declare at least two variants`);
      } else {
        for (const variantId of type.variants) {
          if (!sharedTypeById.has(variantId)) {
            fail(`shared semantic type "${type.id}" references unknown variant: ${variantId}`);
          }
        }
      }
    }
    if (Object.hasOwn(type, "length") && (type.kind !== "vector" || !Number.isInteger(type.length) || type.length < 1)) {
      fail(`shared type "${type.id}" length must be a positive integer declared only for vectors`);
    }
    if (type.kind === "matrix" || (type.kind === "vector" && !Object.hasOwn(type, "itemType"))) {
      if (typeof type.elementType !== "string") fail(`shared type "${type.id}" must declare an elementType`);
      else if (sharedTypeById.get(type.elementType)?.kind !== "scalar") fail(`shared type "${type.id}" elementType must reference a registered scalar type: ${type.elementType}`);
    }
    if (type.kind === "vector" && Object.hasOwn(type, "itemType") && !sharedTypeById.has(type.itemType)) {
      fail(`shared vector type "${type.id}" references unknown itemType: ${type.itemType}`);
    }
    if (type.kind !== "vector" && Object.hasOwn(type, "itemType")) fail(`shared type "${type.id}" may declare itemType only for vectors`);
    if (type.kind === "map") {
      if (typeof type.valueType !== "string" || !sharedTypeById.has(type.valueType)) fail(`shared map type "${type.id}" must reference a registered valueType`);
    } else if (Object.hasOwn(type, "valueType")) fail(`shared type "${type.id}" may declare valueType only for maps`);
    if (type.kind !== "vector" && type.kind !== "matrix" && Object.hasOwn(type, "elementType")) {
      fail(`shared type "${type.id}" may declare elementType only when kind is vector or matrix`);
    }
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
    if (spec.function?.name !== entry.name) {
      fail(`${entry.spec}: function.name does not match catalogue name ${entry.name}`);
    }
    const verification = spec.verification;
    if (verification !== undefined) {
      if (!verification || typeof verification !== "object" || Array.isArray(verification)) {
        fail(`${entry.spec}: verification must be an object`);
      } else {
        for (const kind of ["tests", "fixtures", "oracle"]) {
          const references = verification[kind] ?? [];
          if (!Array.isArray(references)) {
            fail(`${entry.spec}: verification.${kind} must be an array`);
            continue;
          }
          const seenReferences = new Set();
          for (const reference of references) {
            if (typeof reference !== "string" || reference.length === 0) {
              fail(`${entry.spec}: verification.${kind} entries must be non-empty paths`);
              continue;
            }
            if (seenReferences.has(reference)) {
              fail(`${entry.spec}: duplicate verification path in ${kind}: ${reference}`);
              continue;
            }
            seenReferences.add(reference);
            await checkReference(entry.spec, kind, reference);
          }
        }
        // Entries of test/comparisons.json and fuzz1351 cases (scaffold.mjs): their files must exist.
        for (const [index, item] of (Array.isArray(verification.comparisons) ? verification.comparisons : []).entries()) {
          await checkReference(entry.spec, "tests", item.test, `comparisons[${index}].test`);
          await checkReference(entry.spec, "fixtures", String(item.fixture).split("#")[0], `comparisons[${index}].fixture`);
          if (item.via !== undefined) await checkReference(entry.spec, "tests", item.via, `comparisons[${index}].via`);
        }
        for (const [index, item] of (Array.isArray(verification.fuzz) ? verification.fuzz : []).entries()) {
          await checkReference(entry.spec, "fixtures", item.fixture, `fuzz[${index}].fixture`);
        }
        for (const key of Object.keys(verification)) {
          if (!["tests", "fixtures", "oracle", "comparisons", "comparisonExempt", "fuzz", "provenance", "pending"].includes(key)) {
            fail(`${entry.spec}: unknown verification category ${key}`);
          }
        }
      }
    }
    checkProvenance(spec, entry.spec, "");
    const typescriptImplementation = spec.implementations?.typescript;
    if (typescriptImplementation?.status === "implemented") {
      if (typescriptImplementation.symbol !== entry.name) {
        fail(`${entry.spec}: TypeScript implementation symbol does not match catalogue name ${entry.name}`);
      }
      if (typeof typescriptImplementation.source !== "string") {
        fail(`${entry.spec}: implemented TypeScript entry is missing its source path`);
      } else {
        const sourcePath = resolve(repoRoot, typescriptImplementation.source);
        const fromRepoRoot = relative(repoRoot, sourcePath);
        if (fromRepoRoot === ".." || fromRepoRoot.startsWith(`..${sep}`) || isAbsolute(fromRepoRoot)) {
          fail(`${entry.spec}: TypeScript source path escapes repository root`);
        } else {
          try {
            await access(sourcePath);
          } catch {
            fail(`${entry.spec}: TypeScript source file not found: ${typescriptImplementation.source}`);
          }
        }
      }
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
    const overloadIds = new Set();
    for (const [index, overload] of (spec.contract?.overloads ?? []).entries()) {
      if (!overload.id) fail(`${entry.spec}: overload ${index + 1} is missing an ID`);
      if (overload.resultType !== undefined && !typeIds.has(overload.resultType)) {
        fail(`${entry.spec}: overload "${overload.id}" references unknown result type ID: ${overload.resultType}`);
      }
      if (overloadIds.has(overload.id)) fail(`${entry.spec}: duplicate overload ID ${overload.id}`);
      overloadIds.add(overload.id);
      const positions = new Set();
      const argumentIds = new Set((overload.arguments ?? []).map((arg) => arg.id));
      const seenArgumentIds = new Set();
      for (const [argumentIndex, arg] of (overload.arguments ?? []).entries()) {
        if (arg.position !== argumentIndex + 1) {
          fail(`${entry.spec}: argument ${arg.id} in overload ${index + 1} must have position ${argumentIndex + 1}`);
        }
        if (positions.has(arg.position)) fail(`${entry.spec}: duplicate argument position ${arg.position} in overload ${index + 1}`);
        positions.add(arg.position);
        if (seenArgumentIds.has(arg.id)) fail(`${entry.spec}: duplicate argument ID ${arg.id} in overload ${index + 1}`);
        seenArgumentIds.add(arg.id);
        if (!typeIds.has(arg.type)) fail(`${entry.spec}: unknown argument type ID: ${arg.type}`);
        else checkTypeUse(arg, overload, `${entry.spec}: overload "${overload.id}" argument "${arg.id}"`);
        if (Array.isArray(arg.options) && arg.options.length > 0) {
          checkOptionDescriptors(arg.type, arg.options, `${entry.spec}: overload "${overload.id}" argument "${arg.id}"`);
        }
        validateDefault(arg, `${entry.spec}: argument "${arg.id}"`);
        const checkOptions = (options, scope) => {
          const optionIds = new Set();
          for (const option of options ?? []) {
            if (optionIds.has(option.id)) fail(`${entry.spec}: duplicate option ID ${option.id} in ${scope}`);
            optionIds.add(option.id);
            if (!typeIds.has(option.type)) fail(`${entry.spec}: unknown option type ID: ${option.type}`);
            else checkTypeUse(option, overload, `${entry.spec}: overload "${overload.id}" ${scope} option "${option.id}"`);
            validateDefault(option, `${entry.spec}: option "${option.id}"`);
            if (typeof option.requires === "string" && !argumentIds.has(option.requires)) {
              fail(`${entry.spec}: option "${option.id}" requires unknown argument "${option.requires}" in overload ${overload.id}`);
            }
            checkOptions(option.options, `${scope}.${option.id}`);
          }
        };
        checkOptions(arg.options, `argument ${arg.id}`);
      }
    }
    const validControlArguments = new Set();
    const optionDescriptors = new Map();
    const addControlOptions = (options, prefix = "options") => {
      for (const option of options ?? []) {
        const optionPath = `${prefix}.${option.id}`;
        validControlArguments.add(optionPath);
        if (!optionDescriptors.has(optionPath)) optionDescriptors.set(optionPath, []);
        optionDescriptors.get(optionPath).push(option);
        addControlOptions(option.options, optionPath);
      }
    };
    for (const overload of spec.contract?.overloads ?? []) {
      for (const arg of overload.arguments ?? []) {
        validControlArguments.add(arg.id);
        // the options of any options-bearing argument (options, control, maybeOptions, ...) are controls under its name
        if (Array.isArray(arg.options)) {
          addControlOptions(arg.options, arg.id);
        }
      }
    }
    for (const control of spec.interface?.controls ?? []) {
      if (!validControlArguments.has(control.argument)) {
        fail(`${entry.spec}: interface control references unknown argument or option "${control.argument}"`);
        continue;
      }
      const descriptors = optionDescriptors.get(control.argument) ?? [];
      if (Array.isArray(control.options)) {
        for (const option of descriptors) {
          if (!Array.isArray(option.acceptedValues)) continue;
          const uiValues = control.options;
          const acceptedValues = option.acceptedValues;
          if (uiValues.length !== acceptedValues.length ||
              uiValues.some((value, index) => value !== acceptedValues[index])) {
            fail(`${entry.spec}: interface choices for "${control.argument}" differ from its acceptedValues contract in at least one overload`);
            break;
          }
        }
      }
    }

    const warningKeys = new Set();
    for (const warning of spec.errors?.warnings ?? []) {
      const key = warning.id ?? `message:${warning.message}`;
      if (warningKeys.has(key)) fail(`${entry.spec}: duplicate warning: ${key}`);
      warningKeys.add(key);
      if (warning.id !== undefined && warningCatalogue && !Object.hasOwn(warningCatalogue, warning.id)) {
        fail(`${entry.spec}: warning ID ${warning.id} is not in the warning catalogue`);
      }
    }

    const resultIds = new Set();
    for (const field of spec.result?.fields ?? []) {
      if (resultIds.has(field.id)) fail(`${entry.spec}: duplicate result field ID: ${field.id}`);
      resultIds.add(field.id);
      if (!typeIds.has(field.type)) fail(`${entry.spec}: unknown result field type ID: ${field.type}`);
    }
  }


  const DATA_ROLES = new Set(["response","predictor","covariate","group","time","event","strata","subject","cluster","weight","offset","exposure","frequency","success-count","failure-count"]);
  const DATA_SCALES = new Set(["continuous","ordinal","binary","count","nominal","survival-time"]);
  const checkSemanticDescriptor = (node, context) => {
    if (node.dataRole !== undefined && !DATA_ROLES.has(node.dataRole)) fail(`${context}: unknown dataRole ${node.dataRole}`);
    if (node.acceptedScales !== undefined && (!Array.isArray(node.acceptedScales) || node.acceptedScales.length === 0 || new Set(node.acceptedScales).size !== node.acceptedScales.length || node.acceptedScales.some((value) => !DATA_SCALES.has(value)))) fail(`${context}: acceptedScales must be a non-empty unique list of known data-scale IDs`);
    for (const option of node.options ?? []) checkSemanticDescriptor(option, context + "." + option.id);
  };
  for (const entry of catalog.catalog) {
    const spec = await readJson(entry.spec);
    for (const overload of spec.contract?.overloads ?? []) {
      for (const arg of overload.arguments ?? []) checkSemanticDescriptor(arg, entry.spec + "/" + overload.id + "/" + arg.id);
      const args = overload.arguments ?? [];
      const hasFormulaIdWithDataFrame = args.some((arg) => arg.id === "formula") && args.some((arg) => arg.type === "data-frame");
      const formulaArguments = args.filter((arg) => arg.type === "formula" || (arg.type === "string" && /formula/i.test(arg.description ?? "")) || (arg.id === "formula" && hasFormulaIdWithDataFrame));
      if ((overload.columnRoles?.length ?? 0) > 0 && formulaArguments.length === 0) fail(`${entry.spec}/${overload.id}: columnRoles requires a formula argument`);
      for (const role of overload.columnRoles ?? []) {
        if (!DATA_ROLES.has(role.role)) fail(`${entry.spec}/${overload.id}: unknown column role ${role.role}`);
        if (!Array.isArray(role.acceptedScales) || role.acceptedScales.length === 0 || new Set(role.acceptedScales).size !== role.acceptedScales.length || role.acceptedScales.some((scale) => !DATA_SCALES.has(scale))) fail(`${entry.spec}/${overload.id}: invalid column acceptedScales`);
      }
      const keyNodes = [];
      const walk = (items) => { for (const item of items ?? []) { keyNodes.push(...(item.keys ?? [])); walk(item.options); } };
      walk(overload.arguments);
      for (const key of keyNodes) {
        if (key.role !== undefined && key.keysFrom !== "data") fail(`${entry.spec}/${overload.id}: mapKey.role is allowed only with keysFrom=data`);
        if (key.role !== undefined && !DATA_ROLES.has(key.role)) fail(`${entry.spec}/${overload.id}: unknown mapKey role ${key.role}`);
        if (key.role !== undefined && !(overload.columnRoles ?? []).some((item) => item.role === key.role)) fail(`${entry.spec}/${overload.id}: mapKey role ${key.role} has no matching columnRoles entry`);
      }
    }
    for (const [index, condition] of (spec.errors?.conditions ?? []).entries()) {
      if (condition.preflight && condition.preflightUnsupported) fail(`${entry.spec}: condition ${index} has both preflight and preflightUnsupported`);
      if (condition.preflight) {
        const p = condition.preflight;
        if (!Array.isArray(p.overloads) || p.overloads.length === 0 || p.overloads.some((id) => !(spec.contract?.overloads ?? []).some((item) => item.id === id))) fail(`${entry.spec}: condition ${index} references an unknown overload`);
        for (const required of p.requires ?? []) if (!p.overloads.every((id) => { const target = spec.contract.overloads.find((item) => item.id === id); return target && inputPathExists(target, required); })) fail(`${entry.spec}: condition ${index} requires unknown input path ${required}`);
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
