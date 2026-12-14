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
  if (subpath === "./package.json") continue;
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

const compilerOptions = {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.NodeNext,
  moduleResolution: ts.ModuleResolutionKind.NodeNext,
  strict: true,
  noUncheckedIndexedAccess: true,
  exactOptionalPropertyTypes: true,
  declaration: true,
  sourceMap: false,
  rootDir: resolve(root, "src"),
  outDir: resolve(root, "dist"),
  skipLibCheck: true,
  resolveJsonModule: true,
  noEmit: true,
};
function walkTypeScript(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) return walkTypeScript(path);
    return entry.isFile() && /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}
const sourceFiles = [...new Set([...walkTypeScript(resolve(root, "src")), ...entryPoints.map((entry) => resolve(root, entry.sourcePath))])];
const compilerHost = {
  getSourceFile(fileName, languageVersion) {
    if (!existsSync(fileName)) return undefined;
    try {
      return ts.createSourceFile(fileName, readFileSync(fileName, "utf8"), languageVersion, true);
    } catch {
      return undefined;
    }
  },
  getDefaultLibFileName: (options) => ts.getDefaultLibFileName(options),
  writeFile: () => {},
  getCurrentDirectory: () => root,
  getDirectories: (directory) => {
    try {
      return readdirSync(directory, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => resolve(directory, entry.name));
    } catch {
      return [];
    }
  },
  fileExists: (fileName) => existsSync(fileName),
  readFile: (fileName) => {
    try { return readFileSync(fileName, "utf8"); } catch { return undefined; }
  },
  directoryExists: (directory) => {
    try { return existsSync(directory) && readdirSync(directory).length >= 0; } catch { return false; }
  },
  realpath: (path) => {
    try { return realpathSync(path); } catch { return path; }
  },
  getCanonicalFileName: (fileName) => fileName,
  useCaseSensitiveFileNames: () => true,
  getNewLine: () => "\n",
};
const program = ts.createProgram({ rootNames: sourceFiles, options: compilerOptions, host: compilerHost });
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
      callSignatures = type.getCallSignatures().map((signature, index) => ({
        id: `sig-${String(index + 1).padStart(2, "0")}`,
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
      }));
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
