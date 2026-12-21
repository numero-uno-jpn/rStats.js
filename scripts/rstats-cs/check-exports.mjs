#!/usr/bin/env node
/**
 * Check that the rStats-CS catalogue matches the public TypeScript API and
 * object-shaped result declarations.
 *
 * This uses the TypeScript Compiler API and the source entry points declared
 * by package.json. It deliberately does not inspect implementation bodies or
 * infer statistical semantics from TypeScript types.
 */
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { loadPublicProgram, root, collectDirectOptionDefaults } from "./lib/ts-program.mjs";
import { canonType, canonSignature, unionMembers } from "./lib/type-text.mjs";

const readJson = async (path) => JSON.parse(await readFile(resolve(root, path), "utf8"));
const catalog = await readJson("spec/rstats-cs/catalog.json");
const sharedTypes = await readJson("spec/rstats-cs/common-types.json");
const started = Date.now();
const verbose = process.argv.includes("--verbose");
// --unverified: list the shape checks that could not be decided statically (context, contract type, why); with
// --unverified-json <file> also as JSON.
const listUnverified = process.argv.includes("--unverified");
const unverifiedJson = process.argv.includes("--unverified-json") ? process.argv[process.argv.indexOf("--unverified-json") + 1] : null;
let passedScaffold = 0;
const { ts, program, checker, entryPoints, exportedFunctions } = loadPublicProgram();

function getCallSignatures(symbol) {
  const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0];
  if (!declaration) return [];
  return checker.getTypeOfSymbolAtLocation(symbol, declaration).getCallSignatures();
}

function isOptionalParameter(parameter) {
  const declaration = parameter.valueDeclaration ?? parameter.declarations?.[0];
  return Boolean(
    (parameter.flags & ts.SymbolFlags.Optional) !== 0 ||
    (declaration && ts.isParameter(declaration) && (declaration.questionToken || declaration.initializer)),
  );
}


function optionContractEntries(argument) {
  return Array.isArray(argument.options) ? argument.options : [];
}

function optionTypeCategory(type) {
  const flags = type.flags;
  if ((flags & ts.TypeFlags.BooleanLike) !== 0) return "boolean";
  if ((flags & ts.TypeFlags.NumberLike) !== 0) return "number";
  if ((flags & ts.TypeFlags.StringLike) !== 0) return "string";
  if ((flags & ts.TypeFlags.Union) !== 0) {
    const categories = new Set(type.types.map(optionTypeCategory).filter(Boolean));
    return categories.size === 1 ? [...categories][0] : null;
  }
  return null;
}

function stringLiteralSet(type) {
  const constituents = (type.flags & ts.TypeFlags.Union) !== 0 ? type.types : [type];
  const values = new Set();
  for (const member of constituents) {
    if ((member.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.Void | ts.TypeFlags.Object)) !== 0) continue;
    if ((member.flags & ts.TypeFlags.StringLiteral) === 0) return null;
    values.add(member.value);
  }
  return values.size > 0 ? values : null;
}

const scalarTypeCategories = new Map([
  ["number", "number"],
  ["integer", "number"],
  ["string", "string"],
  ["boolean", "boolean"],
]);
const vectorElementCategories = new Map(
  sharedTypes.types
    .filter((type) => type.kind === "vector")
    .map((type) => [type.id, scalarTypeCategories.get(type.elementType)])
    .filter(([, category]) => category !== undefined),
);
const matrixElementCategories = new Map(
  sharedTypes.types
    .filter((type) => type.kind === "matrix")
    .map((type) => [type.id, scalarTypeCategories.get(type.elementType)])
    .filter(([, category]) => category !== undefined),
);
const numericTypedArrayNames = new Set([
  "Int8Array", "Uint8Array", "Uint8ClampedArray", "Int16Array", "Uint16Array",
  "Int32Array", "Uint32Array", "Float32Array", "Float64Array",
]);

function isArrayOrTupleType(type) {
  if (checker.isArrayType(type) || checker.isTupleType(type)) return true;
  const symbolName = type.getSymbol()?.getName() ?? type.aliasSymbol?.getName();
  return symbolName === "ReadonlyArray" || symbolName === "Array";
}

function arrayElementCategories(type) {
  if (!isArrayOrTupleType(type)) return null;
  const elements = checker.getTypeArguments(type);
  if (elements.length === 0) return null;
  return elements.map(optionTypeCategory);
}

function vectorMemberMatches(type, expectedCategory, expectedLength) {
  if ((type.flags & ts.TypeFlags.Union) !== 0) {
    const constituents = type.types.filter((member) => (member.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.Void)) === 0);
    return constituents.length > 0 && constituents.every((member) => vectorMemberMatches(member, expectedCategory, expectedLength));
  }
  const categories = arrayElementCategories(type);
  if (categories) {
    if (expectedLength !== undefined && (!checker.isTupleType(type) || categories.length !== expectedLength)) return false;
    return categories.every((category) => category === expectedCategory);
  }
  if (expectedLength !== undefined) return false;
  const symbolName = type.getSymbol()?.getName() ?? type.aliasSymbol?.getName();
  return expectedCategory === "number" && numericTypedArrayNames.has(symbolName);
}

function matrixMemberMatches(type, expectedCategory) {
  if ((type.flags & ts.TypeFlags.Union) !== 0) {
    const constituents = type.types.filter((member) => (member.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.Void)) === 0);
    return constituents.length > 0 && constituents.every((member) => matrixMemberMatches(member, expectedCategory));
  }
  if (!isArrayOrTupleType(type)) return false;
  const rowType = checker.getTypeArguments(type)[0];
  return Boolean(rowType && vectorMemberMatches(rowType, expectedCategory));
}

function tableMemberMatches(type) {
  const indexType = checker.getIndexTypeOfType(type, ts.IndexKind.String);
  if (!indexType) return null;
  const columns = (indexType.flags & ts.TypeFlags.Union) !== 0 ? indexType.types : [indexType];
  return columns.every((column) => {
    const symbolName = column.getSymbol()?.getName() ?? column.aliasSymbol?.getName();
    if (symbolName === "Float64Array") return true;
    if (!isArrayOrTupleType(column)) return false;
    const elementType = checker.getTypeArguments(column)[0];
    if (!elementType) return false;
    const values = (elementType.flags & ts.TypeFlags.Union) !== 0 ? elementType.types : [elementType];
    return values.length > 0 && values.every((value) =>
      (value.flags & (ts.TypeFlags.NumberLike | ts.TypeFlags.StringLike | ts.TypeFlags.BooleanLike | ts.TypeFlags.Null)) !== 0,
    );
  });
}

const commonTypeById = new Map(sharedTypes.types.map((type) => [type.id, type]));

/** Why the current shape check could not decide (the leaves that returned "unknown"), for --unverified. */
let unknownReasons = [];
function unknown(typeId, type, reason) {
  let text;
  try { text = checker.typeToString(type, undefined, ts.TypeFormatFlags.NoTruncation); } catch { text = "?"; }
  unknownReasons.push(`${typeId}: ${reason} (TypeScript ${text.length > 120 ? text.slice(0, 117) + "..." : text})`);
  return null;
}

function matchesCommonType(type, typeId, active = new Set()) {
  if ((type.flags & ts.TypeFlags.Conditional) !== 0) {
    // a conditional type (VectorResult<T>: number, Float64Array or number[] by the input): every branch must match
    const node = type.root?.node;
    if (!node) return unknown(typeId, type, "a conditional type");
    const results = [node.trueType, node.falseType].map((branch) => matchesCommonType(checker.getTypeFromTypeNode(branch), typeId, active));
    return results.includes(false) ? false : results.includes(null) ? null : true;
  }
  if ((type.flags & ts.TypeFlags.TypeParameter) !== 0) {
    const constraint = checker.getBaseConstraintOfType(type);
    if (constraint && constraint !== type) return matchesCommonType(constraint, typeId, active);
  }
  const definition = commonTypeById.get(typeId);
  // A type met again inside its own check with the same TypeScript type matches (the outer check decides: a
  // coinductive check of recursive records such as data-usage's parts and the syntax trees, 1.46.0); with another
  // TypeScript type it is unverified, as before
  if (definition && active.has(`${typeId}#${type.id}`)) return true;
  // the same named type met again through another TypeScript type object (the alias Expr inside its own nodes)
  // (anonymous object types share the symbol name __type: not a name)
  const named = (t) => [t.aliasSymbol?.getName(), t.getSymbol?.()?.getName()].find((name) => name && !name.startsWith("__"));
  const aliasName = named(type) ?? ((type.flags & ts.TypeFlags.Union) !== 0 ? named(checker.getNonNullableType(type)) : undefined);
  if (definition && aliasName && active.has(`${typeId}@${aliasName}`)) return true;
  if (!definition) return unknown(typeId, type, "no such shared type");
  if (active.has(typeId)) return unknown(typeId, type, "met again inside itself with another TypeScript type");
  if (definition.kind === "scalar") {
    if (typeId === "undefined") return (type.flags & ts.TypeFlags.Undefined) !== 0;
    if (typeId === "null") return (type.flags & ts.TypeFlags.Null) !== 0;
    const expected = scalarTypeCategories.get(typeId);
    return expected ? optionTypeCategory(type) === expected : unknown(typeId, type, "a scalar type without a category");
  }
  if (definition.kind === "vector") {
    if (definition.itemType) {
      if ((type.flags & ts.TypeFlags.Union) !== 0) {
        const constituents = type.types.filter((member) => (member.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.Void)) === 0);
        if (constituents.length === 0) return false;
        const results = constituents.map((member) => matchesCommonType(member, typeId, active));
        return results.includes(false) ? false : results.includes(null) ? null : true;
      }
      if (!isArrayOrTupleType(type)) {
        const symbolName = type.getSymbol()?.getName() ?? type.aliasSymbol?.getName();
        const itemDefinition = commonTypeById.get(definition.itemType);
        if (numericTypedArrayNames.has(symbolName) &&
            (itemDefinition?.id === "number" ||
              (itemDefinition?.kind === "semantic" && itemDefinition.variants?.includes("number")))) return true;
        return false;
      }
      const item = checker.getTypeArguments(type)[0];
      if (!item) return unknown(typeId, type, "an array without an element type");
      const nextActive = new Set(active);
      nextActive.add(typeId);
      nextActive.add(`${typeId}#${type.id}`);
      if (aliasName) nextActive.add(`${typeId}@${aliasName}`);
      return matchesCommonType(item, definition.itemType, nextActive);
    }
    const expected = vectorElementCategories.get(typeId);
    return expected ? vectorMemberMatches(type, expected, definition.length) : unknown(typeId, type, "a vector type without a scalar element type");
  }
  if (definition.kind === "matrix") {
    const expected = matrixElementCategories.get(typeId);
    return expected ? matrixMemberMatches(type, expected) : unknown(typeId, type, "a matrix type without a scalar element type");
  }
  if (definition.kind === "formula") {
    const category = optionTypeCategory(type);
    return category === "string" ? true : category === null ? unknown(typeId, type, "a formula given a type that is not one primitive") : false;
  }
  if (definition.kind === "table") {
    if ((type.flags & ts.TypeFlags.Union) !== 0) {
      const constituents = type.types.filter((member) => (member.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.Void)) === 0);
      if (constituents.length === 0) return false;
      const results = constituents.map((member) => tableMemberMatches(member) ?? unknown(typeId, member, "a table without a string index signature"));
      return results.includes(false) ? false : results.includes(null) ? null : true;
    }
    return tableMemberMatches(type) ?? unknown(typeId, type, "a table without a string index signature");
  }
  if (definition.kind === "map") {
    if ((type.flags & ts.TypeFlags.Union) !== 0) {
      const constituents = type.types.filter((member) => (member.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.Void)) === 0);
      if (constituents.length === 0) return false;
      const results = constituents.map((member) => matchesCommonType(member, typeId, active));
      return results.includes(false) ? false : results.includes(null) ? null : true;
    }
    const valueType = checker.getIndexTypeOfType(type, ts.IndexKind.String);
    if (!valueType) return unknown(typeId, type, "a map without a string index signature");
    const nextActive = new Set(active);
    nextActive.add(typeId);
    nextActive.add(`${typeId}#${type.id}`);
    if (aliasName) nextActive.add(`${typeId}@${aliasName}`);
    return matchesCommonType(valueType, definition.valueType, nextActive);
  }
  if (definition.kind === "record" && Array.isArray(definition.fields)) {
    if ((type.flags & ts.TypeFlags.Union) !== 0) {
      const constituents = type.types.filter((member) => (member.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.Void)) === 0);
      return constituents.length > 0 && constituents.every((member) => matchesCommonType(member, typeId, active));
    }
    const nextActive = new Set(active);
    nextActive.add(typeId);
    nextActive.add(`${typeId}#${type.id}`);
    if (aliasName) nextActive.add(`${typeId}@${aliasName}`);
    const properties = checker.getPropertiesOfType(type);
    const actualByName = new Map(properties.map((property) => [property.getName(), property]));
    let hasUnverifiedField = false;
    for (const field of definition.fields) {
      const property = actualByName.get(field.id);
      if (!property || ((property.flags & ts.SymbolFlags.Optional) === 0) !== field.required) return false;
      const declaration = property.valueDeclaration ?? property.declarations?.[0];
      const propertyType = checker.getTypeOfSymbolAtLocation(property, declaration ?? type.symbol?.valueDeclaration);
      const fieldMatch = matchesCommonType(propertyType, field.type, nextActive);
      if (fieldMatch === false) return false;
      if (fieldMatch === null) hasUnverifiedField = true;
    }
    if (properties.some((property) => !definition.fields.some((field) => field.id === property.getName()))) return false;
    return hasUnverifiedField ? null : true;
  }
  if (definition.kind !== "semantic") return unknown(typeId, type, `a ${definition.kind} type (not checked structurally)`);
  if (Array.isArray(definition.acceptedValues)) {
    const values = stringLiteralSet(type);
    if (values) {
      if ((type.flags & ts.TypeFlags.Union) === 0 && values.size === 1) {
        return definition.acceptedValues.includes([...values][0]);
      }
      return definition.acceptedValues.every((value) => values.has(value));
    }
    if (!Array.isArray(definition.variants)) {
      // a finite string domain without variants: an open string ("a" | "b" | (string & {}), as pAdjust's method,
      // whose abbreviations the contract accepts) holds every value; a TypeScript type that is not a string (an
      // object variant tried against this one) holds none
      const members = ((type.flags & ts.TypeFlags.Union) !== 0 ? type.types : [type])
        .filter((member) => (member.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.Void)) === 0);
      const openString = (member) => (member.flags & ts.TypeFlags.String) !== 0 ||
        ((member.flags & ts.TypeFlags.Intersection) !== 0 && member.types.some((part) => (part.flags & ts.TypeFlags.String) !== 0));
      const stringLike = (member) => openString(member) || (member.flags & ts.TypeFlags.StringLiteral) !== 0;
      if (members.length > 0 && members.every(stringLike) && members.some(openString)) return true;
      if (members.length > 0 && members.every((member) => !stringLike(member))) return false;
    }
  }
  if (!Array.isArray(definition.variants)) return unknown(typeId, type, "a semantic type without variants (prose only)");

  const nextActive = new Set(active);
  nextActive.add(typeId);
  nextActive.add(`${typeId}#${type.id}`);
  if (aliasName) nextActive.add(`${typeId}@${aliasName}`);
  // the constituents of a named union (Expr) are checked against the variants: that named type met again against a
  // variant is this same question
  if (aliasName) for (const variantId of definition.variants) nextActive.add(`${variantId}@${aliasName}`);
  const allowsNullish = definition.variants.some((variantId) => variantId === "undefined" || variantId === "null");
  const constituents = (type.flags & ts.TypeFlags.Union) !== 0
    ? type.types.filter((member) => allowsNullish || (member.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.Void)) === 0)
    : [type];
  if (constituents.length === 0) return false;
  const outcomes = constituents.map((member) => {
    const results = definition.variants.map((variantId) => matchesCommonType(member, variantId, nextActive));
    if (results.includes(true)) return true;
    return results.includes(null) ? null : false;
  });
  if (outcomes.includes(false)) return false;
  return outcomes.includes(null) ? null : true;
}

let unverifiedShapeChecks = 0;
const unverifiedShapes = [];

function checkDeclaredShape(type, typeId, context) {
  const definition = commonTypeById.get(typeId);

  if (!definition || !["vector", "matrix", "table", "map", "formula", "record", "semantic"].includes(definition.kind)) return 0;
  unknownReasons = [];
  const matches = matchesCommonType(type, typeId);
  if (matches === true) return 0;
  if (matches === null) {
    unverifiedShapeChecks += 1;
    unverifiedShapes.push({ context, type: typeId, reasons: [...new Set(unknownReasons)] });
    return 0;
  }
  console.error(`FAIL ${context}: TypeScript shape does not match contract type "${typeId}"`);
  return 1;
}

function checkOptionObjectType(optionType, expected, context) {
  const constituents = (optionType.flags & ts.TypeFlags.Union) !== 0 ? optionType.types : [optionType];
  const objectTypes = constituents.filter((type) => (type.flags & ts.TypeFlags.Object) !== 0);
  if (objectTypes.length !== 1) return 0; // Do not merge distinct discriminated object variants.
  let count = 0;
  const actualProperties = new Map();
  for (const type of objectTypes) {
    for (const property of checker.getPropertiesOfType(type)) {
      if (!actualProperties.has(property.getName())) actualProperties.set(property.getName(), property);
    }
  }
  for (const option of expected) {
    const actual = actualProperties.get(option.id);
    if (!actual) {
      count += 1;
      console.error(`FAIL ${context}: nested option "${option.id}" is absent from the TypeScript object type`);
      continue;
    }
    const declaration = actual.valueDeclaration ?? actual.declarations?.[0];
    const required = (actual.flags & ts.SymbolFlags.Optional) === 0;
    if (required !== (option.required ?? false)) {
      count += 1;
      console.error(`FAIL ${context}: nested option "${option.id}" requiredness differs (spec: ${option.required}; TypeScript: ${required})`);
    }
    const actualType = checker.getTypeOfSymbolAtLocation(actual, declaration ?? objectTypes[0]);
    const category = optionTypeCategory(actualType);
    const expectedCategory = option.type === "integer" ? "number" : option.type;
    if (["number", "boolean", "string"].includes(expectedCategory) && category && category !== expectedCategory) {
      count += 1;
      console.error(`FAIL ${context}: nested option "${option.id}" type differs (spec: ${option.type}; TypeScript: ${category})`);
    }
    count += checkDeclaredShape(actualType, option.type, `${context}.${option.id}`);
    if (Array.isArray(option.acceptedValues)) {
      const literalValues = stringLiteralSet(actualType);
      if (literalValues) {
        for (const value of option.acceptedValues) {
          if (!literalValues.has(value)) {
            count += 1;
            console.error(`FAIL ${context}: nested option "${option.id}" accepts "${value}" in the contract but not in TypeScript`);
          }
        }
        if (!option.acceptsUnambiguousAbbreviations) {
          for (const value of literalValues) {
            if (!option.acceptedValues.includes(value)) {
              count += 1;
              console.error(`FAIL ${context}: TypeScript nested option "${option.id}" accepts undocumented value "${value}"`);
            }
          }
        }
      }
    }
    if (Array.isArray(option.options) && option.options.length > 0) {
      count += checkOptionObjectType(actualType, option.options, `${context}.${option.id}`);
    }
  }
  const expectedNames = new Set(expected.map((option) => option.id));
  for (const name of actualProperties.keys()) {
    if (!expectedNames.has(name)) {
      count += 1;
      console.error(`FAIL ${context}: TypeScript nested options type has undocumented option "${name}"`);
    }
  }
  return count;
}

function checkOptionProperties(parameter, argument, context, knownOptionNames = new Set()) {
  const expected = optionContractEntries(argument);
  if (expected.length === 0) return 0;
  const declaration = parameter.valueDeclaration ?? parameter.declarations?.[0];
  if (!declaration) return 0;
  const optionType = checker.getTypeOfSymbolAtLocation(parameter, declaration);
  const nonNullableOptionType = checker.getNonNullableType(optionType);
  const constituents = (nonNullableOptionType.flags & ts.TypeFlags.Union) !== 0
    ? nonNullableOptionType.types
    : [nonNullableOptionType];
  const expectedNames = new Set(expected.map((option) => option.id));
  const objectTypes = constituents.filter((type) =>
    (type.flags & (ts.TypeFlags.Object | ts.TypeFlags.Intersection)) !== 0 &&
    checker.getPropertiesOfType(type).some((property) => expectedNames.has(property.getName())),
  );
  if (objectTypes.length !== 1) return 0; // Do not merge multiple object variants or infer properties from primitive alternatives.
  const actualProperties = checker.getPropertiesOfType(objectTypes[0]);
  const actualByName = new Map(actualProperties.map((property) => [property.getName(), property]));
  let count = 0;

  for (const option of expected) {
    const actual = actualByName.get(option.id);
    if (!actual) {
      count += 1;
      console.error(`FAIL ${context}: option "${option.id}" is absent from the TypeScript options type`);
      continue;
    }
    const actualDeclaration = actual.valueDeclaration ?? actual.declarations?.[0];
    const actualRequired = (actual.flags & ts.SymbolFlags.Optional) === 0;
    if (actualRequired !== (option.required ?? false)) {
      count += 1;
      console.error(
        `FAIL ${context}: option "${option.id}" requiredness differs (spec: ${option.required}; TypeScript: ${actualRequired})`,
      );
    }
    const actualType = checker.getTypeOfSymbolAtLocation(actual, actualDeclaration ?? declaration);
    count += checkTypeText(option.tsType, typeText(actualType, actualDeclaration ?? declaration), `${context}.${option.id}`);
    const category = optionTypeCategory(actualType);
    const expectedCategory = option.type === "integer" ? "number" : option.type;
    if (["number", "boolean", "string"].includes(expectedCategory) && category && category !== expectedCategory) {
      count += 1;
      console.error(
        `FAIL ${context}: option "${option.id}" type differs (spec: ${option.type}; TypeScript category: ${category})`,
      );
    }
    count += checkDeclaredShape(actualType, option.type, `${context}.${option.id}`);
    if (Array.isArray(option.acceptedValues)) {
      const literalValues = stringLiteralSet(actualType);
      if (literalValues) {
        for (const value of option.acceptedValues) {
          if (!literalValues.has(value)) {
            count += 1;
            console.error(`FAIL ${context}: option "${option.id}" accepts "${value}" in the contract but not in TypeScript`);
          }
        }
        if (!option.acceptsUnambiguousAbbreviations) {
          for (const value of literalValues) {
            if (!option.acceptedValues.includes(value)) {
              count += 1;
              console.error(`FAIL ${context}: TypeScript option "${option.id}" accepts undocumented value "${value}"`);
            }
          }
        }
      }
    }
    if (Array.isArray(option.options) && option.options.length > 0) {
      count += checkOptionObjectType(actualType, option.options, `${context}.${option.id}`);
    }
  }

  for (const actual of actualProperties) {
    if (!expectedNames.has(actual.getName()) && !knownOptionNames.has(actual.getName())) {
      count += 1;
      console.error(`FAIL ${context}: TypeScript options type has undocumented option "${actual.getName()}"`);
    }
  }
  return count;
}


let pendingDefaults = 0;
let typeTextChecks = 0;
const typeText = (type, location) => checker.typeToString(type, location, ts.TypeFormatFlags.NoTruncation);

function checkTypeText(spec, actual, context, canon = canonType) {
  if (spec === undefined) return 0;
  typeTextChecks += 1;
  if (canon(spec) === canon(actual)) return 0;
  console.error(`FAIL ${context}: tsType differs (spec: ${spec}; TypeScript: ${actual})`);
  return 1;
}

let notGivenDefaults = 0;
function checkOptionDefaults(defaults, argument, context) {
  let count = 0;
  for (const option of optionContractEntries(argument)) {
    if (!defaults.has(option.id)) continue; // Defaults supplied through helpers or computed expressions are not inferred.
    // A required option has no default: the literal belongs to the overloads where the option is optional.
    if (option.required === true) continue;
    if (option.pending?.includes("default")) {
      pendingDefaults += 1; // acknowledged: the literal does not fit the option's type yet
      continue;
    }
    const actual = defaults.get(option.id);
    if (actual === null && !Object.hasOwn(option, "default")) {
      notGivenDefaults += 1; // `options.x ?? null`: null is the implementation's "not given", no default value
      continue;
    }
    if (!Object.hasOwn(option, "default")) {
      count += 1;
      console.error(`FAIL ${context}: TypeScript supplies a literal default for option "${option.id}" but the contract omits it`);
    } else if (!Object.is(option.default, actual)) {
      count += 1;
      console.error(`FAIL ${context}: option "${option.id}" default differs (spec: ${JSON.stringify(option.default)}; TypeScript: ${JSON.stringify(actual)})`);
    }
  }
  return count;
}

let resultFieldChecks = 0;
function checkResultFields(signature, resultSpec, context, overloadId) {
  const expected = resultSpec?.fields ?? [];
  if (expected.length === 0) return 0;
  const returnType = signature.getReturnType();
  const constituents = (returnType.flags & ts.TypeFlags.Union) !== 0 ? returnType.types : [returnType];
  const objectConstituents = constituents.filter((type) => (type.flags & (ts.TypeFlags.Object | ts.TypeFlags.Intersection)) !== 0);
  if (objectConstituents.length !== 1) return 0; // Skip scalar/vector and multi-variant object returns.

  let count = 0;
  for (const field of expected) {
    if (field.conditional) {
      // The overload selector: `overload == name`, or `overload == "id"` alternatives joined by "or" (the scaffold's
      // fields that only some overloads return). Other conditions are not interpreted here.
      const alternatives = field.conditional.split(/\s+or\s+/).map((part) =>
        /^overload\s*==\s*(?:([A-Za-z0-9_-]+)|"([A-Za-z0-9_-]+)")$/.exec(part.trim()));
      if (alternatives.some((match) => !match) || !alternatives.some((match) => (match[1] ?? match[2]) === overloadId)) continue;
    }
    const matches = objectConstituents.flatMap((type) =>
      checker.getPropertiesOfType(type).filter((property) => property.getName() === field.id),
    );
    if (matches.length === 0) {
      count += 1;
      console.error(`FAIL ${context}: result field "${field.id}" is absent from the TypeScript return type`);
      continue;
    }
    if (typeof field.required === "boolean") {
      const actualRequired = matches.some((property) => (property.flags & ts.SymbolFlags.Optional) === 0);
      if (actualRequired !== field.required) {
        count += 1;
        console.error(`FAIL ${context}: result field "${field.id}" requiredness differs (spec: ${field.required}; TypeScript: ${actualRequired})`);
      }
    }
    const expectedCategory = field.type === "integer" ? "number" : field.type;
    if (["number", "boolean", "string"].includes(expectedCategory)) {
      const categories = matches.map((property) => {
        const declaration = property.valueDeclaration ?? property.declarations?.[0];
        return optionTypeCategory(checker.getTypeOfSymbolAtLocation(property, declaration ?? signature.declaration));
      }).filter(Boolean);
      if (categories.length > 0 && !categories.includes(expectedCategory)) {
        count += 1;
        console.error(
          `FAIL ${context}: result field "${field.id}" type differs (spec: ${field.type}; TypeScript: ${[...new Set(categories)].join("/")})`,
        );
      }
    }
    for (const property of matches) {
      const declaration = property.valueDeclaration ?? property.declarations?.[0];
      const actualType = checker.getTypeOfSymbolAtLocation(property, declaration ?? signature.declaration);
      count += checkDeclaredShape(actualType, field.type, `${context}.${field.id}`);
      // a field whose type differs between overloads or record variants has the union of their texts as tsType
      const actualText = typeText(actualType, declaration ?? signature.declaration);
      const specMembers = field.tsType === undefined ? null : new Set(unionMembers(field.tsType));
      if (specMembers && canonType(field.tsType) !== canonType(actualText) &&
          unionMembers(actualText).every((member) => specMembers.has(member))) {
        typeTextChecks += 1;
      } else {
        count += checkTypeText(field.tsType, actualText, `${context}.${field.id}`);
      }
    }
    resultFieldChecks += 1;
  }
  return count;
}

let failures = 0;
for (const entry of catalog.catalog ?? []) {
  const specPath = resolve(root, "spec/rstats-cs", entry.spec);
  const spec = JSON.parse(await readFile(specPath, "utf8"));
  const found = exportedFunctions.get(entry.name);
  if (!found) {
    failures += 1;
    console.error(`FAIL ${entry.id}: runtime export "${entry.name}" not found in package entry points`);
    continue;
  }

  let functionFailures = 0;
  const implementation = spec.implementations?.typescript;
  let resolvedImplementationExport;
  if (implementation?.status === "implemented" && typeof implementation.source === "string") {
    const implementationPath = resolve(root, implementation.source);
    const implementationFile = program.getSourceFile(implementationPath);
    const implementationModule = implementationFile && checker.getSymbolAtLocation(implementationFile);
    const implementationExport = implementationModule
      ? checker.getExportsOfModule(implementationModule).find((symbol) => symbol.getName() === implementation.symbol)
      : undefined;
    resolvedImplementationExport = implementationExport;
    if (resolvedImplementationExport && (resolvedImplementationExport.flags & ts.SymbolFlags.Alias) !== 0) {
      resolvedImplementationExport = checker.getAliasedSymbol(resolvedImplementationExport);
    }
    if (!resolvedImplementationExport || (resolvedImplementationExport.flags & ts.SymbolFlags.Value) === 0) {
      functionFailures += 1;
      console.error(
        `FAIL ${entry.id}: implementation source ${implementation.source} does not export runtime value "${implementation.symbol}"`,
      );
    }
    if (resolvedImplementationExport && resolvedImplementationExport !== found.symbol) {
      functionFailures += 1;
      console.error(
        `FAIL ${entry.id}: public package export does not resolve to the declared implementation symbol from ${implementation.source}`,
      );
    }
  }

  const signatures = getCallSignatures(found.symbol);
  const implementationDeclaration = resolvedImplementationExport?.declarations?.find((declaration) => ts.isFunctionDeclaration(declaration) && declaration.body);
  const directOptionDefaults = collectDirectOptionDefaults(implementationDeclaration);
  const overloads = spec.contract?.overloads ?? [];
  const knownOptionNames = new Map();
  for (const overload of overloads) {
    for (const argument of overload.arguments ?? []) {
      const names = knownOptionNames.get(argument.id) ?? new Set();
      for (const option of optionContractEntries(argument)) names.add(option.id);
      knownOptionNames.set(argument.id, names);
    }
  }
  const signatureDeclaration = found.symbol.valueDeclaration ?? found.symbol.declarations?.[0];
  if (signatures.length !== overloads.length) {
    functionFailures += 1;
    console.error(
      `FAIL ${entry.id}: contract has ${overloads.length} overload(s), TypeScript exposes ${signatures.length}`,
    );
  }

  for (let index = 0; index < Math.min(signatures.length, overloads.length); index += 1) {
    const parameters = signatures[index].getParameters();
    const argumentsInSpec = overloads[index].arguments ?? [];
    if (parameters.length !== argumentsInSpec.length) {
      functionFailures += 1;
      console.error(
        `FAIL ${entry.id}/${overloads[index].id}: contract has ${argumentsInSpec.length} argument(s), TypeScript exposes ${parameters.length}`,
      );
      continue;
    }

    for (let position = 0; position < parameters.length; position += 1) {
      const parameter = parameters[position];
      const argument = argumentsInSpec[position];
      const actualName = parameter.getName();
      const actualPosition = position + 1;
      const actualRequired = !isOptionalParameter(parameter);
      if (
        argument.id !== actualName ||
        argument.position !== actualPosition ||
        argument.required !== actualRequired
      ) {
        functionFailures += 1;
        console.error(
          `FAIL ${entry.id}/${overloads[index].id}: argument ${actualPosition} differs (spec: ${argument.id}, required=${argument.required}; TypeScript: ${actualName}, required=${actualRequired})`,
        );
      }
      const parameterDeclaration = parameter.valueDeclaration ?? parameter.declarations?.[0];
      if (parameterDeclaration) {
        const actualArgumentType = checker.getTypeOfSymbolAtLocation(parameter, parameterDeclaration);
        functionFailures += checkDeclaredShape(actualArgumentType, argument.type, `${entry.id}/${overloads[index].id}.${argument.id}`);
        functionFailures += checkTypeText(argument.tsType, typeText(actualArgumentType, parameterDeclaration),
          `${entry.id}/${overloads[index].id}.${argument.id}`);
        const actualRest = Boolean(ts.isParameter(parameterDeclaration) && parameterDeclaration.dotDotDotToken);
        if ((argument.rest ?? false) !== actualRest) {
          functionFailures += 1;
          console.error(`FAIL ${entry.id}/${overloads[index].id}.${argument.id}: rest differs (spec: ${argument.rest ?? false}; TypeScript: ${actualRest})`);
        }
      }
      if (argument.id === "options") {
        functionFailures += checkOptionDefaults(directOptionDefaults, argument, `${entry.id}/${overloads[index].id}`);
      }
      if (optionContractEntries(argument).length > 0) {
        functionFailures += checkOptionProperties(
          parameter,
          argument,
          `${entry.id}/${overloads[index].id}`,
          knownOptionNames.get(argument.id),
        );
      }
    }
    if (overloads[index].tsSignature !== undefined && signatureDeclaration) {
      functionFailures += checkTypeText(overloads[index].tsSignature,
        checker.signatureToString(signatures[index], signatureDeclaration, ts.TypeFormatFlags.NoTruncation),
        `${entry.id}/${overloads[index].id} signature`, canonSignature);
    }
    functionFailures += checkDeclaredShape(
      signatures[index].getReturnType(),
      overloads[index].resultType ?? spec.result?.type,
      `${entry.id}/${overloads[index].id}.return`,
    );
    functionFailures += checkResultFields(
      signatures[index],
      spec.result,
      `${entry.id}/${overloads[index].id}`,
      overloads[index].id,
    );
  }

  if (functionFailures > 0) {
    failures += functionFailures;
  } else if (entry.status !== "scaffold" || verbose) {
    console.log(
      `PASS ${entry.id}: ${entry.name} from ${found.subpath}; ${signatures.length} overload(s), arguments/options/results checked`,
    );
  } else {
    passedScaffold += 1;
  }
}

// Every public function has a contract (the scaffold writes one for each: npm run spec:scaffold).
const catalogued = new Set((catalog.catalog ?? []).map((entry) => entry.name));
const uncatalogued = [...exportedFunctions].filter(([name, { symbol }]) => !catalogued.has(name) && getCallSignatures(symbol).length > 0)
  .map(([name]) => name).sort();
for (const name of uncatalogued) {
  failures += 1;
  console.error(`FAIL ${name}: public function has no rStats-CS contract (run npm run spec:scaffold)`);
}

if (listUnverified) {
  for (const item of unverifiedShapes) {
    console.log(`UNVERIFIED ${item.context}: ${item.type}; ${item.reasons.join("; ") || "(no reason recorded)"}`);
  }
}
if (unverifiedJson) {
  const { writeFile } = await import("node:fs/promises");
  await writeFile(resolve(root, unverifiedJson), JSON.stringify(unverifiedShapes, null, 2) + "\n");
}

if (failures > 0) {
  console.error(`rStats-CS TypeScript API check failed (${failures} mismatch(es)).`);
  process.exitCode = 1;
} else {
  console.log(
    `rStats-CS TypeScript API check passed (${catalog.catalog.length} functions, every public function; ${passedScaffold} scaffold contract(s) passed without a PASS line (--verbose prints them); ${entryPoints.size} public entry points; arguments, options, and object-result fields checked (${resultFieldChecks} result field(s) of single-record overloads); ${typeTextChecks} TypeScript type/signature text(s) compared; ${pendingDefaults} option default(s) pending; ${notGivenDefaults} option(s) whose literal null means "not given" (no default); ${unverifiedShapeChecks} shape check(s) not statically expressible (--unverified lists them); ${Date.now() - started} ms).`,
  );
}
