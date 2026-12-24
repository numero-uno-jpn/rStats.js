#!/usr/bin/env node
/**
 * Build a deterministic inventory of package-visible TypeScript exports.
 * This inventories API shape only; it does not infer runtime or statistical semantics.
 */
import ts from "@typescript/typescript6";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { existsSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { resolve, dirname, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const readJson = async (path) => JSON.parse(await readFile(resolve(root, path), "utf8"));
const packageJson = await readJson("package.json");

function flattenTargets(value, conditionPath = []) {
  if (typeof value === "string") return [{ target: value, conditions: conditionPath }];
  if (!value || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([condition, child]) => flattenTargets(child, [...conditionPath, condition]));
}
function sourcePathForDeclaration(target) {
  if (typeof target !== "string" || !target.startsWith("./dist/") || !target.endsWith(".d.ts")) return null;
  return resolve(root, "src", target.slice("./dist/".length).replace(/\.d\.ts$/, ".ts"));
}
function relativePath(path) {
  return relative(root, path).split(sep).join("/");
}
const entryPoints = [];
for (const [subpath, exportValue] of Object.entries(packageJson.exports ?? {})) {
  if (subpath === "./package.json" || subpath === "./ui-metadata") continue;
  const targets = flattenTargets(exportValue);
  const typeTargets = targets.filter(({ conditions, target }) => conditions.includes("types") || target.endsWith(".d.ts"));
  const preferredType = typeTargets.find(({ conditions }) => conditions.at(-1) === "types") ?? typeTargets[0];
  const sourcePath = preferredType ? sourcePathForDeclaration(preferredType.target) : null;
  const runtimeTargets = targets.filter(({ conditions, target }) =>
    !conditions.includes("types") && !target.endsWith(".d.ts"),
  );
  entryPoints.push({
    subpath,
    targets,
    declarationTarget: preferredType?.target ?? null,
    sourcePath: sourcePath ? relativePath(sourcePath) : null,
    runtimeTargets,
    resolution: sourcePath ? "mapped" : "unresolved",
  });
}
if (!entryPoints.some((entry) => entry.subpath === ".")) throw new Error("Root export '.' is missing.");
const unresolved = entryPoints.filter((entry) => entry.resolution !== "mapped");
if (unresolved.length) {
  throw new Error("Unmapped package declaration entry points: " + unresolved.map((x) => x.subpath).join(", "));
}

const configPath = ts.findConfigFile(root, ts.sys.fileExists, "tsconfig.build.json");
if (!configPath) throw new Error("tsconfig.build.json was not found.");
const configFile = ts.readConfigFile(configPath, ts.sys.readFile);
if (configFile.error) throw new Error(ts.flattenDiagnosticMessageText(configFile.error.messageText, "\n"));
const parsed = ts.parseJsonConfigFileContent(configFile.config, ts.sys, dirname(configPath));
const sourceFiles = entryPoints.map((entry) => resolve(root, entry.sourcePath));
const program = ts.createProgram({
  rootNames: [...new Set([...parsed.fileNames, ...sourceFiles])],
  options: parsed.options,
});
const checker = program.getTypeChecker();

function resolveExport(symbol) {
  return (symbol.flags & ts.SymbolFlags.Alias) !== 0 ? checker.getAliasedSymbol(symbol) : symbol;
}
function declarationKind(node) {
  if (ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node)) return "function";
  if (ts.isClassDeclaration(node) || ts.isClassExpression(node)) return "class";
  if (ts.isInterfaceDeclaration(node)) return "interface";
  if (ts.isTypeAliasDeclaration(node)) return "type";
  if (ts.isEnumDeclaration(node)) return "enum";
  if (ts.isModuleDeclaration(node)) return "namespace";
  if (ts.isVariableDeclaration(node)) return "variable";
  if (ts.isMethodDeclaration(node) || ts.isMethodSignature(node)) return "method";
  if (ts.isPropertyDeclaration(node) || ts.isPropertySignature(node)) return "property";
  if (ts.isEnumMember(node)) return "enum-member";
  if (ts.isConstructorDeclaration(node) || ts.isConstructSignatureDeclaration(node)) return "constructor";
  return ts.SyntaxKind[node.kind] ?? "unknown";
}
function getDeclarationInfo(node) {
  const file = node.getSourceFile();
  const position = file.getLineAndCharacterOfPosition(node.getStart(file));
  return {
    kind: declarationKind(node),
    source: relativePath(file.fileName),
    line: position.line + 1,
    start: node.getStart(file),
    name: node.name && (ts.isIdentifier(node.name) || ts.isStringLiteral(node.name) ? node.name.text : node.name.getText(file)),
  };
}
function publicClassMembers(symbol) {
  const members = [];
  for (const declaration of symbol.declarations ?? []) {
    if (!ts.isClassDeclaration(declaration) && !ts.isClassExpression(declaration)) continue;
    for (const member of declaration.members) {
      if (member.modifiers?.some((modifier) =>
        modifier.kind === ts.SyntaxKind.PrivateKeyword || modifier.kind === ts.SyntaxKind.ProtectedKeyword,
      )) continue;
      if (ts.isConstructorDeclaration(member)) {
        members.push({ ...getDeclarationInfo(member), name: "constructor", static: false });
      } else if (ts.isMethodDeclaration(member) || ts.isPropertyDeclaration(member) || ts.isGetAccessorDeclaration(member) || ts.isSetAccessorDeclaration(member)) {
        const name = member.name && (ts.isIdentifier(member.name) || ts.isStringLiteral(member.name) ? member.name.text : member.name.getText());
        const type = checker.getTypeAtLocation(member);
        members.push({
          ...getDeclarationInfo(member),
          name,
          static: Boolean(member.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.StaticKeyword)),
          signatures: type.getCallSignatures().map((signature, index) => ({
            id: `sig-${String(index + 1).padStart(2, "0")}`,
            text: checker.signatureToString(signature, declaration, ts.TypeFormatFlags.NoTruncation),
          })),
        });
      }
    }
  }
  return members;
}

function publicTypeShape(symbol, declaration) {
  if (!symbol || !declaration) return null;
  let type;
  try { type = checker.getDeclaredTypeOfSymbol(symbol); } catch { return null; }
  const typeText = checker.typeToString(type, declaration, ts.TypeFormatFlags.NoTruncation);
  const unionTypes = (type.flags & ts.TypeFlags.Union) !== 0 ? type.types : [];
  const intersectionTypes = (type.flags & ts.TypeFlags.Intersection) !== 0 ? type.types : [];
  const tuple = checker.isTupleType(type);
  const array = checker.isArrayType(type);
  const properties = [];
  if (!array && !tuple && (type.flags & ts.TypeFlags.Object) !== 0) {
    for (const property of checker.getPropertiesOfType(type)) {
      const propertyDeclaration = property.valueDeclaration ?? property.declarations?.[0];
      if (!propertyDeclaration) continue;
      const source = relativePath(propertyDeclaration.getSourceFile().fileName);
      if (!source.startsWith("src/")) continue;
      const propertyType = checker.getTypeOfSymbolAtLocation(property, propertyDeclaration);
      properties.push({
        name: property.getName(),
        optional: (property.flags & ts.SymbolFlags.Optional) !== 0,
        readonly: (property.declarations ?? []).some((item) =>
          item.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ReadonlyKeyword),
        ),
        type: checker.typeToString(propertyType, propertyDeclaration, ts.TypeFormatFlags.NoTruncation),
      });
    }
  }
  const indexSignatures = checker.getIndexInfosOfType(type).map((info) => ({
    keyType: checker.typeToString(info.keyType, declaration, ts.TypeFormatFlags.NoTruncation),
    valueType: checker.typeToString(info.type, declaration, ts.TypeFormatFlags.NoTruncation),
    readonly: info.isReadonly,
  }));
  const typeArguments = (array || tuple) ? checker.getTypeArguments(type).map((item) =>
    checker.typeToString(item, declaration, ts.TypeFormatFlags.NoTruncation),
  ) : [];
  return {
    text: typeText,
    unionVariants: unionTypes.map((item) => checker.typeToString(item, declaration, ts.TypeFormatFlags.NoTruncation)),
    intersectionMembers: intersectionTypes.map((item) => checker.typeToString(item, declaration, ts.TypeFormatFlags.NoTruncation)),
    array,
    tuple,
    typeArguments,
    properties,
    indexSignatures,
    callSignatures: type.getCallSignatures().map((signature) =>
      checker.signatureToString(signature, declaration, ts.TypeFormatFlags.NoTruncation),
    ),
    constructSignatures: type.getConstructSignatures().map((signature) =>
      checker.signatureToString(signature, declaration, ts.TypeFormatFlags.NoTruncation),
    ),
  };
}
function symbolKeyForType(type) {
  for (const symbol of [type?.aliasSymbol, type?.getSymbol?.()]) {
    if (!symbol) continue;
    for (const declaration of symbol.declarations ?? []) {
      const info = getDeclarationInfo(declaration);
      const key = `${info.source}#${info.name ?? symbol.getName()}`;
      if (exportedTypeKeys.has(key)) return key;
    }
  }
  return null;
}
function collectPublicTypeReferences(type, destination, visited = new Set(), depth = 0) {
  if (!type || depth > 12 || visited.has(type)) return;
  visited.add(type);
  const key = symbolKeyForType(type);
  if (key) destination.add(key);
  if ((type.flags & ts.TypeFlags.Union) !== 0 || (type.flags & ts.TypeFlags.Intersection) !== 0) {
    for (const member of type.types) collectPublicTypeReferences(member, destination, visited, depth + 1);
  }
  for (const argument of type.aliasTypeArguments ?? []) {
    collectPublicTypeReferences(argument, destination, visited, depth + 1);
  }
  if (checker.isArrayType(type) || checker.isTupleType(type)) {
    for (const argument of checker.getTypeArguments(type)) {
      collectPublicTypeReferences(argument, destination, visited, depth + 1);
    }
  } else if ((type.flags & ts.TypeFlags.Object) !== 0) {
    for (const property of checker.getPropertiesOfType(type)) {
      const declaration = property.valueDeclaration ?? property.declarations?.[0];
      if (!declaration || !relativePath(declaration.getSourceFile().fileName).startsWith("src/")) continue;
      collectPublicTypeReferences(checker.getTypeOfSymbolAtLocation(property, declaration), destination, visited, depth + 1);
    }
  }
  for (const signature of [...type.getCallSignatures(), ...type.getConstructSignatures()]) {
    for (const parameter of signature.getParameters()) {
      const declaration = parameter.valueDeclaration ?? parameter.declarations?.[0];
      if (declaration) collectPublicTypeReferences(checker.getTypeOfSymbolAtLocation(parameter, declaration), destination, visited, depth + 1);
    }
    collectPublicTypeReferences(signature.getReturnType(), destination, visited, depth + 1);
  }
  for (const info of checker.getIndexInfosOfType(type)) {
    collectPublicTypeReferences(info.type, destination, visited, depth + 1);
  }
}

function documentationFor(symbol) {
  return ts.displayPartsToString(symbol.getDocumentationComment(checker)).trim();
}
/**
 * The text of the /** comment *\/ just before a property of an inline type literal, as in
 * `options: { /** Rate. *\/ rate?: number }`: the compiler attaches no JSDoc to such members, so getDocumentationComment
 * is empty for them. The text before the first block tag, trimmed; "" when there is no such comment.
 */
function leadingDocComment(declaration) {
  const file = declaration.getSourceFile();
  // the trivia before the member (getLeadingCommentRanges skips a comment on the line of the previous token, as in
  // `{ /** doc *\/ sm?: ... }`)
  const trivia = file.text.slice(declaration.pos, declaration.getStart(file));
  const comments = [...trivia.matchAll(/\/\*\*(?!\*)([\s\S]*?)\*\//g)];
  const last = comments.at(-1);
  if (!last || trivia.slice(last.index + last[0].length).trim() !== "") return "";
  const lines = last[1].split(/\r?\n/).map((line) => line.replace(/^\s*\* ?/, ""));
  const tag = lines.findIndex((line) => /^\s*@[A-Za-z]/.test(line));
  return (tag < 0 ? lines : lines.slice(0, tag)).join("\n").trim();
}
/** The TSDoc of a property: its JSDoc, else the comment before it in an inline type literal. */
function propertyDocumentation(property, declaration) {
  return documentationFor(property) || leadingDocComment(declaration);
}
/**
 * The `@param name.member text` tags of a signature's declaration (TSDoc of the members of an inline type literal
 * parameter, as `@param options.rate Rate. Default \`1\`.`): parameter name -> member name -> text.
 */
function dottedParamDocs(declaration) {
  const out = new Map();
  if (!declaration) return out;
  for (const tag of ts.getJSDocTags(declaration)) {
    if (!ts.isJSDocParameterTag(tag) || !ts.isQualifiedName(tag.name) || !ts.isIdentifier(tag.name.left)) continue;
    const text = (ts.getTextOfJSDocComment(tag.comment) ?? "").replace(/^\s*-\s+/, "").trim();
    if (!text) continue;
    const members = out.get(tag.name.left.text) ?? new Map();
    if (!members.has(tag.name.right.text)) members.set(tag.name.right.text, { text, defaults: true });
    out.set(tag.name.left.text, members);
  }
  return out;
}
/**
 * The members an options parameter's @param text documents in the form "`member`: text" (at its start or after a
 * sentence or clause), as `@param options \`tol\`: relative tolerance ... Default: \`1e-7\`.`: member -> its segment.
 * Their defaults are not read (the prose may name other values, "whether the default \`ncol\` is ...").
 */
function proseMemberDocs(text) {
  const out = new Map();
  const starts = [...String(text ?? "").matchAll(/(?:^|(?<=[.;]\s+))`([A-Za-z_$][\w$]*)`:\s+/g)];
  starts.forEach((match, index) => {
    const end = index + 1 < starts.length ? starts[index + 1].index : text.length;
    const segment = text.slice(match.index + match[0].length, end).trim().replace(/;$/, "").trim();
    if (segment && !out.has(match[1])) out.set(match[1], { text: segment, defaults: false });
  });
  return out;
}
/** Whether a parameter's type (undefined and null aside) is an object record (an options bag), not an array. */
function isRecordType(type) {
  const members = (type.flags & ts.TypeFlags.Union) !== 0 ? type.types : [type];
  const active = members.filter((member) => (member.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null)) === 0);
  return active.length > 0 && active.every((member) =>
    (member.flags & (ts.TypeFlags.Object | ts.TypeFlags.Intersection)) !== 0 &&
    !checker.isArrayType(member) && !checker.isTupleType(member) && member.getCallSignatures().length === 0);
}
/**
 * The TSDoc summary of one call signature: the first paragraph of the comment of its own declaration (an overload's
 * TSDoc), "" when the declaration has none.
 */
function signatureSummary(signature) {
  const text = ts.displayPartsToString(signature.getDocumentationComment(checker)).trim();
  return text.split(/\r?\n[ \t]*\r?\n/)[0].trim();
}
function staticLiteral(node) {
  if (!node) return { known: false };
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return { known: true, value: node.text };
  if (ts.isNumericLiteral(node)) return { known: true, value: Number(node.text.replaceAll("_", "")) };
  if (node.kind === ts.SyntaxKind.TrueKeyword) return { known: true, value: true };
  if (node.kind === ts.SyntaxKind.FalseKeyword) return { known: true, value: false };
  if (node.kind === ts.SyntaxKind.NullKeyword) return { known: true, value: null };
  if (ts.isPrefixUnaryExpression(node) &&
      (node.operator === ts.SyntaxKind.MinusToken || node.operator === ts.SyntaxKind.PlusToken)) {
    const inner = staticLiteral(node.operand);
    if (inner.known && typeof inner.value === "number") {
      return { known: true, value: node.operator === ts.SyntaxKind.MinusToken ? -inner.value : inner.value };
    }
  }
  if (ts.isArrayLiteralExpression(node)) {
    const items = node.elements.map(staticLiteral);
    return items.every((item) => item.known)
      ? { known: true, value: items.map((item) => item.value) }
      : { known: false };
  }
  if (ts.isObjectLiteralExpression(node)) {
    const entries = [];
    for (const property of node.properties) {
      if (!ts.isPropertyAssignment(property) ||
          !(ts.isIdentifier(property.name) || ts.isStringLiteral(property.name))) return { known: false };
      const item = staticLiteral(property.initializer);
      if (!item.known) return { known: false };
      entries.push([property.name.text, item.value]);
    }
    return { known: true, value: Object.fromEntries(entries) };
  }
  return { known: false };
}
function documentedDefault(rawDescription, type) {
  // R's default is not this function's ("\`"lp"\` (default) ... R's default "response""): leave such phrases out
  const description = rawDescription.replace(/\bR(?:'s|’s)?\s+(?:own\s+)?defaults?\b[^.;)\n]*/gi, "");
  // several defaults that differ ("readTable's default false, readCsv's and readDelim's true", a type shared by
  // functions with different defaults): none is this function's
  // "the default `from`" names another value's default (densityPlotData's cut: "How many bandwidths beyond the data
  // the default `from` and `to` reach. Default `3`."): a default after an article or a possessive is not a statement
  const ARTICLE = String.raw`(?<!\b(?:the|a|an|its|their|whose)\s+)`;
  // a number is a default only when no expression goes on after it ("Default 2^-39", coxph's tolerChol, is not 2)
  const stated = [...description.matchAll(new RegExp(ARTICLE + String.raw`\bdefault(?:s)?(?:\s+(?:to|is|value))?\s*:?[ \t]+(` + "`[^`]+`" + String.raw`|"[^"]*"|'[^']*'|true|false|null|-?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?(?![\w^*/(]))`, "gi"))]
    .map((match) => match[1].replace(/^`|`$/g, ""));
  if (new Set(stated).size > 1) return { known: false };
  // alternatives ("Default 8 or 4.685", rlm's c by psi function): the default depends on other options
  if (new RegExp(ARTICLE + String.raw`\bdefaults?(?:\s+(?:to|is|value))?\s*:?[ \t]+(?:` + "`[^`]+`" + String.raw`|"[^"]*"|'[^']*'|[^\s,;.)]+)\s*,?\s+or\s`, "i").test(description)) return { known: false };
  // a default for some cases only ("default "J" for DL, else "QP"", stl's "Default 1 with `robust`, otherwise 2"): the
  // default depends on other options (an application that leaves the value out when it equals the default would
  // otherwise compute with the other one; found by rstats-ui's round trip, 1.47.0)
  if (new RegExp(ARTICLE + String.raw`\bdefaults?(?:\s+(?:to|is|value))?\s*:?[ \t]+(?:` + "`[^`]+`" + String.raw`|"[^"]*"|'[^']*'|[^\s,;.)]+)\s+(?:for|with|when|if|under|in)\b[^.;\n]*?\b(?:else|otherwise)\b`, "i").test(description)) return { known: false };
  // another function's default ("readTable's default false"): the default depends on the function
  if (/\b[A-Za-z][\w.]*(?:'s|’s)\s+defaults?\b/.test(description)) return { known: false };
  const explicit = new RegExp(ARTICLE + String.raw`\bdefault(?:s)?(?:\s+(?:to|is|value))?\s*:?[ \t]+` + "`([^`]+)`", "i").exec(description) ??
    new RegExp(ARTICLE + String.raw`\bdefault(?:s)?(?:\s+(?:to|is|value))?\s*:?[ \t]+("[^"]*"|'[^']*'|true|false|null|-?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?(?![\w^*/(]))`, "i").exec(description);
  const quotedBeforeDefault = /["']([^"']+)["']\s*,?\s*\(?\s*default\b/i.exec(description.replace(/`/g, ""));
  const rawValue = explicit?.[1] ?? quotedBeforeDefault?.[1];
  if (!rawValue) return { known: false };
  const raw = rawValue.trim();
  if (/^(?:true|false|null)$/.test(raw)) return { known: true, value: raw === "null" ? null : raw === "true" };
  if (/^-?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(raw)) {
    return { known: true, value: Number(raw) };
  }
  if (raw.startsWith('"') || raw.startsWith("[") || raw.startsWith("{")) {
    try { return { known: true, value: JSON.parse(raw) }; } catch {}
  }
  if (raw.startsWith("'") && raw.endsWith("'")) {
    return { known: true, value: raw.slice(1, -1) };
  }
  const stringChoices = type.flags & ts.TypeFlags.StringLiteral
    ? [type.value]
    : type.flags & ts.TypeFlags.Union && type.types.every((member) => (member.flags & ts.TypeFlags.StringLiteral) !== 0)
      ? type.types.map((member) => member.value)
      : [];
  if (stringChoices.includes(raw)) return { known: true, value: raw };
  return { known: false, expression: raw };
}

/**
 * The string values named in a declared type that also takes other values, in the order they are written: the literals
 * of the type node and of the aliases it refers to. TypeScript itself reduces `DistMethod | string` to string, and
 * orders the members of a union by its own IDs. Undefined when the type takes the named values only, or names none.
 */
function namedStringValues(typeNode, type) {
  if (!typeNode || !type) return undefined;
  const active = (type.flags & ts.TypeFlags.Union) !== 0
    ? type.types.filter((member) => (member.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null)) === 0) : [type];
  if (active.every((member) => (member.flags & ts.TypeFlags.Literal) !== 0)) return undefined;
  const values = new Set();
  const seen = new Set();
  const visit = (node) => {
    if (ts.isParenthesizedTypeNode(node)) return visit(node.type);
    if (ts.isUnionTypeNode(node)) return node.types.forEach(visit);
    const own = checker.getTypeFromTypeNode(node);
    if (ts.isTypeReferenceNode(node)) {
      for (const declaration of own.aliasSymbol?.declarations ?? checker.getSymbolAtLocation(node.typeName)?.declarations ?? []) {
        if (!ts.isTypeAliasDeclaration(declaration) || seen.has(declaration)) continue;
        seen.add(declaration);
        visit(declaration.type);
      }
    }
    const members = (own.flags & ts.TypeFlags.Union) !== 0 ? own.types : [own];
    for (const member of members) if ((member.flags & ts.TypeFlags.StringLiteral) !== 0) values.add(member.value);
  };
  visit(typeNode);
  return values.size > 0 ? [...values] : undefined;
}

/**
 * `memberDocs` (member name -> { text, defaults }, from the parameter's dotted @param tags and "\`member\`: text"
 * prose) documents the members of this type's own object without TSDoc of their own (through unions and
 * intersections), never those of nested objects; `defaults` false: no default is read from the text.
 */
function uiTypeShape(type, location, depth = 0, ancestors = new Set(), memberDocs = undefined) {
  const flags = type.flags;
  const symbolName = type.aliasSymbol?.getName() ?? type.getSymbol?.()?.getName();
  let text = symbolName ?? "complex";
  if (depth < 4) {
    try {
      text = checker.typeToString(type, location, ts.TypeFormatFlags.NoTruncation);
    } catch {
      // Some deeply recursive structural types cannot be safely rendered as text.
    }
  }
  const alias = type.aliasSymbol?.getName();
  const base = { text, ...(alias ? { alias } : {}) };
  if (depth >= 4 && (flags & (ts.TypeFlags.Object | ts.TypeFlags.Union | ts.TypeFlags.Intersection)) !== 0) {
    const kind = (flags & ts.TypeFlags.Union) !== 0 ? "union"
      : (flags & ts.TypeFlags.Intersection) !== 0 ? "intersection" : "object";
    return { ...base, kind, truncated: true };
  }
  if (flags & ts.TypeFlags.Any) return { ...base, kind: "any" };
  if (flags & ts.TypeFlags.Unknown) return { ...base, kind: "unknown" };
  if (flags & ts.TypeFlags.Never) return { ...base, kind: "never" };
  if (flags & ts.TypeFlags.StringLiteral) return { ...base, kind: "string", literalValue: type.value };
  if (flags & ts.TypeFlags.NumberLiteral) return { ...base, kind: "number", literalValue: type.value };
  if (flags & ts.TypeFlags.BooleanLiteral) return { ...base, kind: "boolean", literalValue: type.intrinsicName === "true" };
  if (flags & ts.TypeFlags.StringLike) return { ...base, kind: "string" };
  if (flags & ts.TypeFlags.NumberLike) return { ...base, kind: "number" };
  if (flags & ts.TypeFlags.BooleanLike) return { ...base, kind: "boolean" };
  if (flags & ts.TypeFlags.Null) return { ...base, kind: "null" };
  if (flags & ts.TypeFlags.Undefined) return { ...base, kind: "undefined" };
  if (flags & ts.TypeFlags.Void) return { ...base, kind: "void" };
  if (flags & ts.TypeFlags.TypeParameter) {
    const constraint = checker.getBaseConstraintOfType(type);
    if (constraint && constraint !== type) {
      return { ...uiTypeShape(constraint, location, depth + 1, ancestors), text, ...(alias ? { alias } : {}), typeParameter: true };
    }
    return { ...base, kind: "other", typeParameter: true };
  }
  if (flags & ts.TypeFlags.Union) {
    const allowsUndefined = type.types.some((member) => (member.flags & ts.TypeFlags.Undefined) !== 0);
    const activeTypes = type.types.filter((member) => (member.flags & ts.TypeFlags.Undefined) === 0);
    if (activeTypes.length === 1) {
      return {
        ...uiTypeShape(activeTypes[0], location, depth + 1, ancestors, memberDocs),
        text,
        ...(alias ? { alias } : {}),
        ...(allowsUndefined ? { allowsUndefined: true } : {}),
      };
    }
    const variants = activeTypes.map((member) => uiTypeShape(member, location, depth + 1, ancestors, memberDocs));
    const literalValues = activeTypes.map((member) => {
      if (member.flags & ts.TypeFlags.StringLiteral) return member.value;
      if (member.flags & ts.TypeFlags.NumberLiteral) return member.value;
      if (member.flags & ts.TypeFlags.BooleanLiteral) return member.intrinsicName === "true";
      return undefined;
    });
    return {
      ...base,
      kind: "union",
      variants,
      ...(allowsUndefined ? { allowsUndefined: true } : {}),
      ...(literalValues.every((value) => value !== undefined) ? { acceptedValues: literalValues } : {}),
    };
  }
  if (flags & ts.TypeFlags.Intersection) {
    return { ...base, kind: "intersection", members: type.types.map((member) => uiTypeShape(member, location, depth + 1, ancestors, memberDocs)) };
  }
  if (checker.isTupleType(type)) {
    return { ...base, kind: "tuple", elements: checker.getTypeArguments(type).map((item) => uiTypeShape(item, location, depth + 1, ancestors)) };
  }
  if (checker.isArrayType(type)) {
    return { ...base, kind: "array", element: uiTypeShape(checker.getTypeArguments(type)[0], location, depth + 1, ancestors) };
  }
  if ((flags & ts.TypeFlags.Object) !== 0) {
    const typedArrayNames = new Set([
      "Int8Array", "Uint8Array", "Uint8ClampedArray", "Int16Array", "Uint16Array",
      "Int32Array", "Uint32Array", "Float32Array", "Float64Array", "BigInt64Array", "BigUint64Array",
    ]);
    if (typedArrayNames.has(symbolName)) {
      const elementType = checker.getIndexTypeOfType(type, ts.IndexKind.Number);
      return {
        ...base,
        kind: "array",
        typedArray: true,
        element: elementType ? uiTypeShape(elementType, location, depth + 1, ancestors) : { text: "number", kind: "number" },
      };
    }
    const symbol = type.aliasSymbol ?? type.getSymbol?.();
    const typeProperties = checker.getPropertiesOfType(type);
    const hasSourceDataProperty = typeProperties.some((property) =>
      (property.declarations ?? []).some((item) =>
        relativePath(item.getSourceFile().fileName).startsWith("src/") &&
        (ts.isPropertyDeclaration(item) || ts.isPropertySignature(item))));
    const sourceDefined = (symbol?.declarations ?? []).some((item) =>
      relativePath(item.getSourceFile().fileName).startsWith("src/")) || hasSourceDataProperty;
    const indexInfos = checker.getIndexInfosOfType(type);
    if (!sourceDefined && indexInfos.length > 0) {
      const index = indexInfos[0];
      const keyType = checker.typeToString(index.keyType, location, ts.TypeFormatFlags.NoTruncation);
      const valueShape = uiTypeShape(index.type, location, depth + 1, ancestors);
      if (keyType === "number") {
        return { ...base, kind: "array", element: valueShape, arrayLike: true };
      }
      if (keyType === "string" && valueShape.kind === "never") {
        return { ...base, kind: "object", properties: [], indexSignatures: [{ keyType, value: valueShape }] };
      }
      return { ...base, kind: "record", keyType, value: valueShape };
    }
    if (!sourceDefined) return { ...base, kind: "opaque" };
    if (ancestors.has(type)) return { ...base, kind: "object", recursive: true };
    const next = new Set(ancestors);
    next.add(type);
    const properties = typeProperties.flatMap((property) => {
      const declarations = property.declarations ?? [];
      const declaration = property.valueDeclaration ?? declarations.find((item) =>
        ts.isPropertyDeclaration(item) || ts.isPropertySignature(item));
      if (!declaration || !relativePath(declaration.getSourceFile().fileName).startsWith("src/") ||
          (!ts.isPropertyDeclaration(declaration) && !ts.isPropertySignature(declaration))) return [];
      const propertyType = checker.getTypeOfSymbolAtLocation(property, declaration);
      const namedValues = namedStringValues(declaration.type, propertyType);
      const initializer = ts.isPropertyDeclaration(declaration) ? staticLiteral(declaration.initializer) : { known: false };
      const own = propertyDocumentation(property, declaration);
      const fromParameter = own ? undefined : memberDocs?.get(property.getName());
      const description = own || fromParameter?.text || "";
      const docDefault = fromParameter && !fromParameter.defaults ? { known: false } : documentedDefault(description, propertyType);
      return [{
        name: property.getName(),
        optional: (property.flags & ts.SymbolFlags.Optional) !== 0,
        readonly: declarations.some((item) => item.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ReadonlyKeyword)),
        type: { ...uiTypeShape(propertyType, declaration, depth + 1, next), ...(namedValues ? { namedValues } : {}) },
        description,
        ...(initializer.known ? { defaultValue: initializer.value } : {}),
        ...(!initializer.known && docDefault.known ? { documentedDefaultValue: docDefault.value } : {}),
        ...(!initializer.known && !docDefault.known && docDefault.expression ? { defaultExpression: docDefault.expression } : {}),
      }];
    });
    const indexSignatures = indexInfos.map((info) => ({
      keyType: checker.typeToString(info.keyType, location, ts.TypeFormatFlags.NoTruncation),
      value: uiTypeShape(info.type, location, depth + 1, next),
    }));
    return { ...base, kind: "object", properties, indexSignatures };
  }
  return { ...base, kind: "other" };
}

const exports = [];
for (const entry of entryPoints) {
  const sourcePath = resolve(root, entry.sourcePath);
  const sourceFile = program.getSourceFile(sourcePath);
  if (!sourceFile) throw new Error(`Entry source not found: ${entry.sourcePath}`);
  const moduleSymbol = checker.getSymbolAtLocation(sourceFile);
  if (!moduleSymbol) throw new Error(`Entry source is not a module: ${entry.sourcePath}`);
  for (const exported of checker.getExportsOfModule(moduleSymbol)) {
    const resolved = resolveExport(exported);
    const declarations = (resolved.declarations ?? exported.declarations ?? []).map(getDeclarationInfo);
    const primary = declarations[0] ?? null;
    const symbolKey = primary ? `${primary.source}#${primary.name ?? exported.getName()}` : null;
    const valueExport = (resolved.flags & ts.SymbolFlags.Value) !== 0;
    const typeExport = (resolved.flags & ts.SymbolFlags.Type) !== 0;
    const declaration = resolved.valueDeclaration ?? resolved.declarations?.[0] ?? exported.valueDeclaration ?? exported.declarations?.[0];
    let callSignatures = [];
    let constructSignatures = [];
    if (valueExport && declaration) {
      const type = checker.getTypeOfSymbolAtLocation(resolved, declaration);
      callSignatures = type.getCallSignatures().map((signature, index) => {
        const memberDocs = dottedParamDocs(signature.getDeclaration());
        const summary = signatureSummary(signature);
        return {
        id: `sig-${String(index + 1).padStart(2, "0")}`,
        ...(summary ? { description: summary } : {}),
        parameters: signature.getParameters().map((parameter, position) => {
          const parameterDeclaration = parameter.valueDeclaration ?? parameter.declarations?.[0];
          return {
            name: parameter.getName(),
            position: position + 1,
            optional: Boolean((parameter.flags & ts.SymbolFlags.Optional) !== 0 ||
              (parameterDeclaration && ts.isParameter(parameterDeclaration) &&
                (parameterDeclaration.questionToken || parameterDeclaration.initializer))),
            rest: Boolean(parameterDeclaration && ts.isParameter(parameterDeclaration) && parameterDeclaration.dotDotDotToken),
            type: parameterDeclaration
              ? checker.typeToString(checker.getTypeOfSymbolAtLocation(parameter, parameterDeclaration), parameterDeclaration, ts.TypeFormatFlags.NoTruncation)
              : "unknown",
            description: documentationFor(parameter),
            ...(parameterDeclaration && ts.isParameter(parameterDeclaration)
              ? (() => {
                  const literal = staticLiteral(parameterDeclaration.initializer);
                  const parameterType = checker.getTypeOfSymbolAtLocation(parameter, parameterDeclaration);
                  // an options bag's @param text states its members' defaults ("\`naAction\`: \`"omit"\` (default)"),
                  // never one for the bag itself (other than an object literal)
                  const stated = documentedDefault(documentationFor(parameter), parameterType);
                  const docDefault = isRecordType(parameterType) &&
                    !(stated.known && stated.value !== null && typeof stated.value === "object" && !Array.isArray(stated.value))
                    ? { known: false } : stated;
                  return {
                    ...(literal.known ? { defaultValue: literal.value } : {}),
                    ...(!literal.known && docDefault.known ? { documentedDefaultValue: docDefault.value } : {}),
                    ...(!literal.known && !docDefault.known && docDefault.expression ? { defaultExpression: docDefault.expression } : {}),
                  };
                })()
              : {}),
            uiType: parameterDeclaration
              ? (() => {
                  const parameterType = checker.getTypeOfSymbolAtLocation(parameter, parameterDeclaration);
                  const namedValues = namedStringValues(parameterDeclaration.type, parameterType);
                  return {
                    ...uiTypeShape(parameterType, parameterDeclaration, 0, new Set(),
                      new Map([...proseMemberDocs(documentationFor(parameter)), ...(memberDocs.get(parameter.getName()) ?? [])])),
                    ...(namedValues ? { namedValues } : {}),
                  };
                })()
              : { kind: "unknown", text: "unknown" },
          };
        }),
        typeParameters: (signature.getTypeParameters() ?? []).map((parameter) => ({
          name: parameter.symbol?.getName() ?? "T",
          constraint: checker.getBaseConstraintOfType(parameter)
            ? checker.typeToString(checker.getBaseConstraintOfType(parameter), declaration, ts.TypeFormatFlags.NoTruncation)
            : null,
        })),
        returnType: checker.typeToString(signature.getReturnType(), declaration, ts.TypeFormatFlags.NoTruncation),
        text: checker.signatureToString(signature, declaration, ts.TypeFormatFlags.NoTruncation),
        };
      });
      constructSignatures = type.getConstructSignatures().map((signature, index) => ({
        id: `ctor-${String(index + 1).padStart(2, "0")}`,
        text: checker.signatureToString(signature, declaration, ts.TypeFormatFlags.NoTruncation),
      }));
    }
    const kinds = [...new Set(declarations.map((item) => item.kind))];
    let kind = "other";
    if (kinds.includes("class")) kind = "class";
    else if (kinds.includes("enum")) kind = "enum";
    else if (kinds.includes("namespace")) kind = "namespace";
    else if (callSignatures.length > 0) kind = "function";
    else if (valueExport && kinds.includes("variable")) kind = "constant-or-variable";
    else if (typeExport && kinds.includes("interface")) kind = "interface";
    else if (typeExport && kinds.includes("type")) kind = "type";
    else if (valueExport) kind = "value";
    else if (typeExport) kind = "type";
    exports.push({
      apiId: `${entry.subpath}#${exported.getName()}`,
      subpath: entry.subpath,
      exportName: exported.getName(),
      kind,
      valueExport,
      typeExport,
      alias: (exported.flags & ts.SymbolFlags.Alias) !== 0,
      symbolKey,
      declarations,
      description: documentationFor(resolved),
      documentationTags: (resolved.getJsDocTags(checker) ?? []).map((tag) => ({
        name: tag.name,
        text: typeof tag.text === "string" ? tag.text.trim() : ts.displayPartsToString(tag.text ?? []).trim(),
      })),
      overloads: callSignatures,
      constructors: constructSignatures,
      members: kind === "class" ? publicClassMembers(resolved) : [],
      typeShape: typeExport ? publicTypeShape(resolved, declaration) : null,
      _resolvedSymbol: resolved,
    });
  }
}
const exportedTypeKeys = new Set(exports.filter((item) => item.typeExport && item.symbolKey).map((item) => item.symbolKey));
for (const item of exports) {
  const referenced = new Set();
  const symbol = item._resolvedSymbol;
  const declaration = symbol?.valueDeclaration ?? symbol?.declarations?.[0];
  if (item.kind === "function" && declaration) {
    const type = checker.getTypeOfSymbolAtLocation(symbol, declaration);
    for (const signature of type.getCallSignatures()) {
      for (const parameter of signature.getParameters()) {
        const parameterDeclaration = parameter.valueDeclaration ?? parameter.declarations?.[0];
        if (parameterDeclaration) {
          collectPublicTypeReferences(checker.getTypeOfSymbolAtLocation(parameter, parameterDeclaration), referenced);
        }
      }
      collectPublicTypeReferences(signature.getReturnType(), referenced);
    }
  } else if (item.typeExport && declaration) {
    try { collectPublicTypeReferences(checker.getDeclaredTypeOfSymbol(symbol), referenced); } catch {}
  }
  item.referencedTypes = [...referenced].filter((key) => key !== item.symbolKey).sort();
  delete item._resolvedSymbol;
}
exports.sort((a, b) => a.subpath.localeCompare(b.subpath) || a.exportName.localeCompare(b.exportName));
const inventory = {
  formatVersion: "1.0.0",
  package: { name: packageJson.name, version: packageJson.version },
  generatedFrom: "package.json exports + TypeScript Compiler API",
  limitations: [
    "This inventory records TypeScript declarations reachable from package export entry points; it does not prove runtime export parity.",
    "Type strings and signatures are compiler renderings for diagnostics, not language-neutral contracts.",
    "uiType is a structural extraction aid for UI generation; it does not infer statistical meaning or a widget choice.",
    "defaultValue is emitted only when a parameter/property initializer is a supported static literal expression.",
    "Statistical semantics, runtime defaults, thrown errors, warnings, and numerical behavior require separate evidence.",
    "Inherited class members are not expanded; direct public members declared on exported classes are listed.",
  ],
  entryPoints,
  exportCount: exports.length,
  exports,
};
const outDir = resolve(root, "spec/rstats-cs/generated");
await mkdir(outDir, { recursive: true });
const outPath = resolve(outDir, "public-api-inventory.json");
await writeFile(outPath, JSON.stringify(inventory, null, 2) + "\n");
console.log(`Wrote ${relative(root, outPath)} (${entryPoints.length} entry points, ${exports.length} export-path entries).`);
