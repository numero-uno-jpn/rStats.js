/**
 * The public TypeScript API of the package as the rStats-CS tools see it: the program built from
 * tsconfig.build.json and the package.json entry points, and the runtime value exported under each public name
 * (first entry point wins). Shared by check-exports.mjs and scaffold.mjs so both read the same declarations.
 */
import ts from "@typescript/typescript6";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

function sourcePathForExport(target) {
  if (typeof target !== "string" || !target.startsWith("./dist/")) return null;
  const declarationPath = target.replace(/^\.\/dist\//, "");
  if (!declarationPath.endsWith(".d.ts")) return null;
  return resolve(root, "src", declarationPath.replace(/\.d\.ts$/, ".ts"));
}

export function loadPublicProgram() {
  const packageJson = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
  const entryPoints = new Map();
  for (const [subpath, target] of Object.entries(packageJson.exports ?? {})) {
    if (subpath === "./package.json") continue;
    const declarationTarget = typeof target === "string" ? target : target?.types;
    // JSON metadata exports are package data, not TypeScript callable entry points.
    // Their contents are validated by the dedicated UI metadata workflow.
    if (typeof declarationTarget === "string" && declarationTarget.startsWith("./dist/") &&
        declarationTarget.endsWith(".json")) continue;
    const sourcePath = sourcePathForExport(declarationTarget);
    if (!sourcePath) {
      throw new Error(`Cannot map public export ${subpath} to a TypeScript source entry point (types target: ${String(declarationTarget)})`);
    }
    entryPoints.set(subpath, sourcePath);
  }
  if (!entryPoints.has(".")) {
    throw new Error("package.json exports does not define a root TypeScript entry point");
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
  return { ts, program, checker, entryPoints, exportedFunctions };
}

/** The runtime value `symbol` exported by the module `source` (repository-relative), aliases resolved. */
export function implementationExport({ ts, program, checker }, source, symbol) {
  const file = program.getSourceFile(resolve(root, source));
  const moduleSymbol = file && checker.getSymbolAtLocation(file);
  let found = moduleSymbol
    ? checker.getExportsOfModule(moduleSymbol).find((candidate) => candidate.getName() === symbol)
    : undefined;
  if (found && (found.flags & ts.SymbolFlags.Alias) !== 0) found = checker.getAliasedSymbol(found);
  return found;
}

export function literalValue(expression) {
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

/**
 * Literal defaults the implementation gives to `options.<name>` directly: `const { a = 1 } = options` and
 * `options.a ?? 1`. A name with two different literal defaults is left out (ambiguous).
 */
export function collectDirectOptionDefaults(implementationDeclaration) {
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

/** The function declaration with a body that implements `symbol` (undefined for arrow functions, overloads only). */
export function implementationBody(symbol) {
  return symbol?.declarations?.find((declaration) => ts.isFunctionDeclaration(declaration) && declaration.body);
}
