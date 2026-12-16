export const PREFLIGHT_UNKNOWN = Symbol("PREFLIGHT_UNKNOWN");

/**
 * A small, non-evaluating expression interpreter for rStats-CS preflight rules.
 * Supported syntax is deliberately limited to literals, input paths, comparisons,
 * boolean operators, parentheses, and a fixed set of aggregate predicates.
 */
const TOKEN = /\s*(?:(\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(<=|>=|==|!=|<|>|[+*/-])|([A-Za-z_$][A-Za-z0-9_$]*(?:\.[A-Za-z_$][A-Za-z0-9_$]*)*)|(\()|(\))|(,))/gy;
const FUNCTIONS = new Set(["length","isFinite","allFinite","allNonNegativeFinite","isInteger","allInteger","sameLength","countDistinct","allMissing","anyMissing","anyDuplicated","countNonZero","countFinite","anyGreater","isGiven"]);
export function parsePreflightExpression(source) {
  if (typeof source !== "string" || !source.trim()) throw new SyntaxError("Expression must be a non-empty string");
  const sourceText = source.trim();
  const tokens = [];
  let offset = 0;
  while (offset < sourceText.length) {
    TOKEN.lastIndex = offset;
    const match = TOKEN.exec(sourceText);
    if (!match) throw new SyntaxError("Unexpected token at " + offset);
    offset = TOKEN.lastIndex;
    const [, number, quoted, operator, identifier, left, right, comma] = match;
    if (number) tokens.push({ type: "literal", value: Number(number) });
    else if (quoted) tokens.push({ type: "literal", value: quoted[0] === '"' ? JSON.parse(quoted) : quoted.slice(1, -1).replace(/\\'/g, "'").replace(/\\\\/g, "\\") });
    else if (operator) tokens.push({ type: "operator", value: operator });
    else if (identifier) tokens.push({ type: "identifier", value: identifier });
    else if (left) tokens.push({ type: "left" });
    else if (right) tokens.push({ type: "right" });
    else if (comma) tokens.push({ type: "comma" });
  }
  let cursor = 0;
  const peek = () => tokens[cursor];
  const take = () => tokens[cursor++];
  const accept = (type, value) => peek()?.type === type && (value === undefined || peek().value === value) ? (take(), true) : false;
  const expect = (type, value) => { if (!accept(type, value)) throw new SyntaxError("Expected " + (value ?? type)); };
  function primary() {
    if (accept("left")) { const node = disjunction(); expect("right"); return node; }
    const token = take();
    if (!token) throw new SyntaxError("Unexpected end of expression");
    if (token.type === "literal") return { kind: "literal", value: token.value };
    if (token.type !== "identifier") throw new SyntaxError("Expected a value");
    if (token.value === "true") return { kind: "literal", value: true };
    if (token.value === "false") return { kind: "literal", value: false };
    if (token.value === "null") return { kind: "literal", value: null };
    if (token.value === "and" || token.value === "or" || token.value === "not") throw new SyntaxError("Unexpected boolean operator");
    if (accept("left")) {
      if (!FUNCTIONS.has(token.value)) throw new SyntaxError("Unsupported predicate: " + token.value);
      const args = [];
      if (!accept("right")) { args.push(disjunction()); while (accept("comma")) args.push(disjunction()); expect("right"); }
      const expected = token.value === "sameLength" || token.value === "anyGreater" ? 2 : 1;
      if (args.length !== expected) throw new SyntaxError(token.value + " expects " + expected + " argument(s)");
      return { kind: "call", name: token.value, arguments: args };
    }
    if (token.value.split(".").some((part) => ["__proto__","prototype","constructor"].includes(part))) throw new SyntaxError("Unsafe input path");
    return { kind: "path", path: token.value };
  }
  function unary() {
    if (accept("identifier","not")) return { kind: "not", value: unary() };
    if (accept("operator","-")) return { kind: "negate", value: unary() };
    return primary();
  }
  function multiplicative() {
    let node = unary();
    while (peek()?.type === "operator" && (peek().value === "*" || peek().value === "/")) {
      node = { kind: "arithmetic", operator: take().value, left: node, right: unary() };
    }
    return node;
  }
  function additive() {
    let node = multiplicative();
    while (peek()?.type === "operator" && (peek().value === "+" || peek().value === "-")) {
      node = { kind: "arithmetic", operator: take().value, left: node, right: multiplicative() };
    }
    return node;
  }
  function comparison() {
    let node = additive();
    if (peek()?.type === "operator" && ["<","<=",">",">=","==","!="].includes(peek().value)) {
      node = { kind: "compare", operator: take().value, left: node, right: additive() };
    }
    return node;
  }
  function conjunction() { let node = comparison(); while (accept("identifier","and")) node = { kind: "and", left: node, right: comparison() }; return node; }
  function disjunction() { let node = conjunction(); while (accept("identifier","or")) node = { kind: "or", left: node, right: conjunction() }; return node; }
  const ast = disjunction();
  if (cursor !== tokens.length) throw new SyntaxError("Unexpected trailing token");
  return ast;
}
function readPath(context, path) {
  let value = context;
  for (const segment of path.split(".")) {
    if (!value || typeof value !== "object" || !Object.hasOwn(value, segment)) return undefined;
    value = value[segment];
  }
  return value;
}
function triNot(value) { return value === undefined ? undefined : !value; }
function anyMissingValue(value) {
  if (value === null || value === undefined || (typeof value === "number" && Number.isNaN(value))) return true;
  if (Array.isArray(value) || ArrayBuffer.isView(value)) {
    let unknown = false;
    for (const item of value) { const result = anyMissingValue(item); if (result === true) return true; if (result === undefined) unknown = true; }
    return unknown ? undefined : false;
  }
  return typeof value === "number" ? false : undefined;
}

function triAnd(a, b) { if (a === false || b === false) return false; if (a === undefined || b === undefined) return undefined; return Boolean(a && b); }
function triOr(a, b) { if (a === true || b === true) return true; if (a === undefined || b === undefined) return undefined; return Boolean(a || b); }
function evaluateNode(node, context) {
  if (node.kind === "literal") return node.value;
  if (node.kind === "path") { const value = readPath(context, node.path); return value === PREFLIGHT_UNKNOWN ? undefined : value; }
  if (node.kind === "not") return triNot(evaluateNode(node.value, context));
  if (node.kind === "negate") {
    const value = evaluateNode(node.value, context);
    return typeof value === "number" && Number.isFinite(value) ? -value : undefined;
  }
  if (node.kind === "arithmetic") {
    const left = evaluateNode(node.left, context), right = evaluateNode(node.right, context);
    if (typeof left !== "number" || typeof right !== "number" || !Number.isFinite(left) || !Number.isFinite(right)) return undefined;
    if (node.operator === "/" && right === 0) return undefined;
    const result = node.operator === "+" ? left + right : node.operator === "-" ? left - right : node.operator === "*" ? left * right : left / right;
    return Number.isFinite(result) ? result : undefined;
  }
  if (node.kind === "and") return triAnd(evaluateNode(node.left, context), evaluateNode(node.right, context));
  if (node.kind === "or") return triOr(evaluateNode(node.left, context), evaluateNode(node.right, context));
  if (node.kind === "compare") {
    const a = evaluateNode(node.left, context), b = evaluateNode(node.right, context);
    if (a === undefined || b === undefined) {
      const undefinedIsNull = (a === undefined && node.right.kind === "literal" && node.right.value === null) || (b === undefined && node.left.kind === "literal" && node.left.value === null);
      if (undefinedIsNull && (node.operator === "==" || node.operator === "!=")) return node.operator === "==";
      return undefined;
    }
    if (a === null || b === null) {
      if (node.operator === "==") return a === b;
      if (node.operator === "!=") return a !== b;
      return undefined;
    }
    switch (node.operator) {
      case "<": return a < b; case "<=": return a <= b; case ">": return a > b; case ">=": return a >= b;
      case "==": return Object.is(a, b); case "!=": return !Object.is(a, b); default: return undefined;
    }
  }
  if (node.kind === "call") {
    if (node.name === "isGiven") {
      const argument = node.arguments[0];
      if (argument.kind !== "path") return undefined;
      if (!hasPath(context, argument.path)) return false;
      return readPath(context, argument.path) !== undefined;
    }
    const values = node.arguments.map((argument) => evaluateNode(argument, context));
    const value = values[0];
    if (value === undefined) return undefined;
    const list = Array.isArray(value) || ArrayBuffer.isView(value) ? Array.from(value) : null;
    const second = values[1];
    const secondList = Array.isArray(second) || ArrayBuffer.isView(second) ? Array.from(second) : null;
    switch (node.name) {
      case "length": return value === null ? undefined : typeof value === "string" || list ? value.length : (typeof value === "number" || typeof value === "boolean" ? 1 : undefined);
      case "countFinite": {
        let count = 0, unknown = false;
        const visit = (item) => {
          if (Array.isArray(item) || ArrayBuffer.isView(item)) { for (const child of item) visit(child); return; }
          if (typeof item === "number") { if (Number.isFinite(item)) count++; return; }
          if (item === null || item === undefined || item === PREFLIGHT_UNKNOWN || (typeof item === "number" && Number.isNaN(item))) { if (item === PREFLIGHT_UNKNOWN) unknown = true; return; }
          unknown = true;
        };
        visit(value);
        return unknown ? undefined : count;
      }
      case "anyGreater": {
        if (!list || !secondList || list.length !== secondList.length) return undefined;
        let unknown = false;
        for (let i = 0; i < list.length; i++) {
          if (typeof list[i] !== "number" || typeof secondList[i] !== "number" || !Number.isFinite(list[i]) || !Number.isFinite(secondList[i])) { unknown = true; continue; }
          if (list[i] > secondList[i]) return true;
        }
        return unknown ? undefined : false;
      }
      case "isFinite": return Number.isFinite(value);
      case "allFinite": return list ? list.every((item) => Array.isArray(item) || ArrayBuffer.isView(item) ? evaluateNode({ kind: "call", name: "allFinite", arguments: [{ kind: "literal", value: item }] }, context) === true : typeof item === "number" && Number.isFinite(item)) : undefined;
      case "allNonNegativeFinite": return typeof value === "number" ? Number.isFinite(value) && value >= 0 : list ? list.every((item) => typeof item === "number" && Number.isFinite(item) && item >= 0) : undefined;
      case "isInteger": return typeof value === "number" ? Number.isInteger(value) : undefined;
      case "allInteger": return list ? list.every((item) => typeof item === "number" && Number.isInteger(item)) : undefined;
      case "sameLength": return list && secondList ? list.length === secondList.length : undefined;
      case "countDistinct": return list ? new Set(list).size : undefined;
      case "countNonZero": return typeof value === "number" ? (!Number.isNaN(value) && value !== 0 ? 1 : 0) : list && list.every((item) => item === null || item === undefined || (typeof item === "number")) ? list.filter((item) => typeof item === "number" && !Number.isNaN(item) && item !== 0).length : undefined;
      case "allMissing": return list ? list.every((item) => item === null || item === undefined || (typeof item === "number" && Number.isNaN(item))) : undefined;
      case "anyMissing": return anyMissingValue(value);
      case "anyDuplicated": {
        if (!list) return undefined;
        const seen = new Set();
        let seenPositiveZero = false;
        let seenNegativeZero = false;
        for (const item of list) {
          if (typeof item === "number" && item === 0) {
            if (Object.is(item, -0)) {
              if (seenNegativeZero) return true;
              seenNegativeZero = true;
            } else {
              if (seenPositiveZero) return true;
              seenPositiveZero = true;
            }
          } else {
            if (seen.has(item)) return true;
            seen.add(item);
          }
        }
        return false;
      }
      default: return undefined;
    }
  }
  return undefined;
}
function hasPath(context, path) {
  let value = context;
  for (const segment of path.split(".")) {
    if (!value || typeof value !== "object" || !Object.hasOwn(value, segment)) return false;
    value = value[segment];
  }
  return true;
}
export function evaluatePreflightExpression(expression, context = {}, options = {}) {
  const ast = typeof expression === "string" ? parsePreflightExpression(expression) : expression;
  // An omitted optional input means its condition cannot apply; an explicitly present but unreadable value stays unknown.
  for (const path of options.requires ?? []) {
    if (!hasPath(context, path)) return false;
    const value = readPath(context, path);
    if (value === PREFLIGHT_UNKNOWN) return undefined;
    if (value === undefined) return false;
  }
  return evaluateNode(ast, context);
}
