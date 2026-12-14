#!/usr/bin/env node
/**
 * Check that the rStats-CS catalogue matches the public TypeScript API and
 * object-shaped result declarations.
 *
 * This uses the TypeScript Compiler API and the source entry points declared
 * by package.json. It deliberately does not inspect implementation bodies or
 * infer statistical semantics from TypeScript types.
 */
import ts from "@typescript/typescript6";
import { readFile } from "node:fs/promises";
import { existsSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { resolve, dirname, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const readJson = async (path) => JSON.parse(await readFile(resolve(root, path), "utf8"));
const packageJson = await readJson("package.json");
const catalog = await readJson("spec/rstats-cs/catalog.json");
const sharedTypes = await readJson("spec/rstats-cs/common-types.json");

function sourcePathForExport(target) {
  if (typeof target !== "string" || !target.startsWith("./dist/")) return null;
  const declarationPath = target.replace(/^\.\/dist\//, "");
  if (!declarationPath.endsWith(".d.ts")) return null;
  const sourcePath = declarationPath
    .replace(/\.d\.ts$/, ".ts")
    .replace(/^index\.ts$/, "index.ts");
  return resolve(root, "src", sourcePath);
}

const entryPoints = new Map();
for (const [subpath, target] of Object.entries(packageJson.exports ?? {})) {
  if (subpath === "./package.json") continue;
  const declarationTarget = typeof target === "string" ? target : target?.types;
  const sourcePath = sourcePathForExport(declarationTarget);
  if (!sourcePath) {
    throw new Error(`Cannot map public export ${subpath} to a TypeScript source entry point (types target: ${String(declarationTarget)})`);
  }
  entryPoints.set(subpath, sourcePath);
}

if (!entryPoints.has(".")) {
  throw new Error("package.json exports does not define a root TypeScript entry point");
}
if (entryPoints.size === 0) {
  throw new Error("No TypeScript package entry points could be derived from package.json exports");
}

const configPath = ts.findConfigFile(root, ts.sys.fileExists, "tsconfig.build.json");
if (!configPath) throw new Error("tsconfig.build.json was not found");
const configFile = ts.readConfigFile(configPath, ts.sys.readFile);
if (configFile.error) throw new Error(ts.flattenDiagnosticMessageText(configFile.error.messageText, "\n"));
const parsed = ts.parseJsonConfigFileContent(configFile.config, ts.sys, dirname(configPath));
const program = ts.createProgram({
  rootNames: [...new Set([...parsed.fileNames, ...entryPoints.values()])],
  options: parsed.options,
});
const checker = program.getTypeChecker();

const exportedFunctions = new Map();
for (const [subpath, sourcePath] of entryPoints) {
  const sourceFile = program.getSourceFile(sourcePath);
  if (!sourceFile) throw new Error(`Public TypeScript entry point source file not found: ${sourcePath}`);
  const moduleSymbol = checker.getSymbolAtLocation(sourceFile);
  if (!moduleSymbol) throw new Error(`Public TypeScript entry point is not a module: ${sourcePath}`);
  for (const exported of checker.getExportsOfModule(moduleSymbol)) {
    let resolved = exported;
    if ((exported.flags & ts.SymbolFlags.Alias) !== 0) {
      resolved = checker.getAliasedSymbol(exported);
    }
    if ((resolved.flags & ts.SymbolFlags.Value) !== 0 && !exportedFunctions.has(exported.getName())) {
      exportedFunctions.set(exported.getName(), { symbol: resolved, subpath });
    }
  }
}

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

function matchesCommonType(type, typeId, active = new Set()) {
  if ((type.flags & ts.TypeFlags.Conditional) !== 0) return null;
  if ((type.flags & ts.TypeFlags.TypeParameter) !== 0) {
    const constraint = checker.getBaseConstraintOfType(type);
    if (constraint && constraint !== type) return matchesCommonType(constraint, typeId, active);
  }
  const definition = commonTypeById.get(typeId);
  if (!definition || active.has(typeId)) return null;
  if (definition.kind === "scalar") {
    if (typeId === "undefined") return (type.flags & ts.TypeFlags.Undefined) !== 0;
    if (typeId === "null") return (type.flags & ts.TypeFlags.Null) !== 0;
    const expected = scalarTypeCategories.get(typeId);
    return expected ? optionTypeCategory(type) === expected : null;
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
      if (!item) return null;
      const nextActive = new Set(active);
      nextActive.add(typeId);
      return matchesCommonType(item, definition.itemType, nextActive);
    }
    const expected = vectorElementCategories.get(typeId);
    return expected ? vectorMemberMatches(type, expected, definition.length) : null;
  }
  if (definition.kind === "matrix") {
    const expected = matrixElementCategories.get(typeId);
    return expected ? matrixMemberMatches(type, expected) : null;
  }
  if (definition.kind === "formula") {
    const category = optionTypeCategory(type);
    return category === "string" ? true : category === null ? null : false;
  }
  if (definition.kind === "table") {
    if ((type.flags & ts.TypeFlags.Union) !== 0) {
      const constituents = type.types.filter((member) => (member.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.Void)) === 0);
      if (constituents.length === 0) return false;
      const results = constituents.map((member) => tableMemberMatches(member));
      return results.includes(false) ? false : results.includes(null) ? null : true;
    }
    return tableMemberMatches(type);
  }
  if (definition.kind === "map") {
    if ((type.flags & ts.TypeFlags.Union) !== 0) {
      const constituents = type.types.filter((member) => (member.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.Void)) === 0);
      if (constituents.length === 0) return false;
      const results = constituents.map((member) => matchesCommonType(member, typeId, active));
      return results.includes(false) ? false : results.includes(null) ? null : true;
    }
    const valueType = checker.getIndexTypeOfType(type, ts.IndexKind.String);
    if (!valueType) return null;
    const nextActive = new Set(active);
    nextActive.add(typeId);
    return matchesCommonType(valueType, definition.valueType, nextActive);
  }
  if (definition.kind === "record" && Array.isArray(definition.fields)) {
    if ((type.flags & ts.TypeFlags.Union) !== 0) {
      const constituents = type.types.filter((member) => (member.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.Void)) === 0);
      return constituents.length > 0 && constituents.every((member) => matchesCommonType(member, typeId, active));
    }
    const nextActive = new Set(active);
    nextActive.add(typeId);
    const properties = checker.getPropertiesOfType(type);
    const actualByName = new Map(properties.map((property) => [property.getName(), property]));
    let hasUnverifiedField = false;
    for (const field of definition.fields) {
      const property = actualByName.get(field.id);
      if (!property || ((property.flags & ts.SymbolFlags.Optional) === 0) !== field.required) return false;
      const declaration = property.valueDeclaration ?? property.declarations?.[0];
      const propertyType = checker.getTypeOfSymbolAtLocation(property, declaration ?? type.symbol?.valueDeclaration);
      const fieldMatch = matchesCommonType(propertyType, field.type, nextActive);
      if (typeId === "cor-options") console.error("DEBUG cor-field", JSON.stringify({ field: field.id, actual: checker.typeToString(propertyType), fieldMatch, required: field.required, actualRequired: (property.flags & ts.SymbolFlags.Optional) === 0 }));
      if (fieldMatch === false) return false;
      if (fieldMatch === null) hasUnverifiedField = true;
    }
    if (properties.some((property) => !definition.fields.some((field) => field.id === property.getName()))) return false;
    return hasUnverifiedField ? null : true;
  }
  if (definition.kind !== "semantic") return null;
  if (Array.isArray(definition.acceptedValues)) {
    const values = stringLiteralSet(type);
    if (values) {
      if ((type.flags & ts.TypeFlags.Union) === 0 && values.size === 1) {
        return definition.acceptedValues.includes([...values][0]);
      }
      return definition.acceptedValues.every((value) => values.has(value));
    }
  }
  if (!Array.isArray(definition.variants)) return null;

  const nextActive = new Set(active);
  nextActive.add(typeId);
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

function checkDeclaredShape(type, typeId, context) {
  const definition = commonTypeById.get(typeId);
  if (typeId === "cor-options") {
    const members = (type.flags & ts.TypeFlags.Union) !== 0
      ? type.types.filter((member) => (member.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.Void)) === 0)
      : [type];
    console.error("DEBUG cor-options", JSON.stringify({
      context,
      type: checker.typeToString(type),
      members: members.map((member) => ({
        type: checker.typeToString(member),
        properties: checker.getPropertiesOfType(member).map((property) => ({
          name: property.getName(),
          optional: (property.flags & ts.SymbolFlags.Optional) !== 0,
          type: checker.typeToString(checker.getTypeOfSymbolAtLocation(property, property.valueDeclaration ?? property.declarations?.[0])),
        })),
      })),
      fields: definition?.fields,
    }));
  }
  if (!definition || !["vector", "matrix", "table", "map", "formula", "record", "semantic"].includes(definition.kind)) return 0;
  const matches = matchesCommonType(type, typeId);
  if (matches === true) return 0;
  if (matches === null) {
    unverifiedShapeChecks += 1;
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

function literalValue(expression) {
  if (ts.isStringLiteral(expression) || ts.isNoSubstitutionTemplateLiteral(expression)) return expression.text;
  if (ts.isNumericLiteral(expression)) return Number(expression.text.replaceAll("_", ""));
  if (expression.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (expression.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (expression.kind === ts.SyntaxKind.NullKeyword) return null;
  if (ts.isPrefixUnaryExpression(expression) &&
      (expression.operator === ts.SyntaxKind.MinusToken || expression.operator === ts.SyntaxKind.PlusToken) &&
      ts.isNumericLiteral(expression.operand)) {
    const value = Number(expression.operand.text.replaceAll("_", ""));
    return expression.operator === ts.SyntaxKind.MinusToken ? -value : value;
  }
  return undefined;
}

function collectDirectOptionDefaults(implementationDeclaration) {
  const defaults = new Map();
  const ambiguous = new Set();
  const add = (name, value) => {
    if (value === undefined) return;
    if (defaults.has(name) && !Object.is(defaults.get(name), value)) {
      defaults.delete(name);
      ambiguous.add(name);
    } else if (!ambiguous.has(name)) {
      defaults.set(name, value);
    }
  };
  const body = implementationDeclaration?.body;
  if (!body) return defaults;
  const visit = (node) => {
    if (node !== body && ts.isFunctionDeclaration(node)) return;
    if (ts.isVariableDeclaration(node) && ts.isObjectBindingPattern(node.name) &&
        node.initializer && ts.isIdentifier(node.initializer) && node.initializer.text === "options") {
      for (const element of node.name.elements) {
        if (element.dotDotDotToken || !element.initializer) continue;
        const key = element.propertyName ?? element.name;
        if (!ts.isIdentifier(key) && !ts.isStringLiteral(key)) continue;
        add(key.text, literalValue(element.initializer));
      }
    }
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken) {
      const left = node.left;
      if (ts.isPropertyAccessExpression(left) &&
          ts.isIdentifier(left.expression) && left.expression.text === "options") {
        add(left.name.text, literalValue(node.right));
      } else if (ts.isElementAccessExpression(left) &&
                 ts.isIdentifier(left.expression) && left.expression.text === "options" &&
                 left.argumentExpression && (ts.isStringLiteral(left.argumentExpression) || ts.isNumericLiteral(left.argumentExpression))) {
        add(left.argumentExpression.text, literalValue(node.right));
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(body);
  return defaults;
}

function checkOptionDefaults(defaults, argument, context) {
  let count = 0;
  for (const option of optionContractEntries(argument)) {
    if (!defaults.has(option.id)) continue; // Defaults supplied through helpers or computed expressions are not inferred.
    const actual = defaults.get(option.id);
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
      const overloadCondition = /^overload\s*==\s*([A-Za-z0-9_-]+)$/.exec(field.conditional);
      // Conditions outside the explicitly supported overload selector are not interpreted here.
      if (!overloadCondition || overloadCondition[1] !== overloadId) continue;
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
    }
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
  const knownOptionNames = new Set(overloads.flatMap((overload) =>
    (overload.arguments ?? []).filter((argument) => argument.id === "options")
      .flatMap((argument) => optionContractEntries(argument).map((option) => option.id)),
  ));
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
      }
      if (argument.id === "options") {
        functionFailures += checkOptionDefaults(directOptionDefaults, argument, `${entry.id}/${overloads[index].id}`);
        functionFailures += checkOptionProperties(
          parameter,
          argument,
          `${entry.id}/${overloads[index].id}`,
          knownOptionNames,
        );
      }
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
  } else {
    console.log(
      `PASS ${entry.id}: ${entry.name} from ${found.subpath}; ${signatures.length} overload(s), arguments/options/results checked`,
    );
  }
}

if (failures > 0) {
  console.error(`rStats-CS TypeScript API check failed (${failures} mismatch(es)).`);
  process.exitCode = 1;
} else {
  console.log(
    `rStats-CS TypeScript API check passed (${catalog.catalog.length} functions; ${entryPoints.size} public entry points; arguments, options, and object-result fields checked; ${unverifiedShapeChecks} shape check(s) not statically expressible).`,
  );
}
