/**
 * A small, non-evaluating expression interpreter for rStats-CS preflight rules.
 * Supported syntax is deliberately limited to literals, input paths, comparisons,
 * boolean operators, parentheses, and a fixed set of aggregate predicates.
 */
const TOKEN = /\s*(?:([+-]?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(<=|>=|==|!=|<|>)|([A-Za-z_$][A-Za-z0-9_$]*(?:\.[A-Za-z_$][A-Za-z0-9_$]*)*)|(\()|(\))|(,))/gy;
const FUNCTIONS = new Set(["length","isFinite","allFinite","allNonNegativeFinite","isInteger","allInteger"]);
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
      if (args.length !== 1) throw new SyntaxError(token.value + " expects one argument");
      return { kind: "call", name: token.value, argument: args[0] };
    }
    if (token.value.split(".").some((part) => ["__proto__","prototype","constructor"].includes(part))) throw new SyntaxError("Unsafe input path");
    return { kind: "path", path: token.value };
  }
  function unary() { return accept("identifier","not") ? { kind: "not", value: unary() } : primary(); }
  function comparison() {
    let node = unary();
    if (peek()?.type === "operator") node = { kind: "compare", operator: take().value, left: node, right: unary() };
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
function triAnd(a, b) { if (a === false || b === false) return false; if (a === undefined || b === undefined) return undefined; return Boolean(a && b); }
function triOr(a, b) { if (a === true || b === true) return true; if (a === undefined || b === undefined) return undefined; return Boolean(a || b); }
function evaluateNode(node, context) {
  if (node.kind === "literal") return node.value;
  if (node.kind === "path") return readPath(context, node.path);
  if (node.kind === "not") return triNot(evaluateNode(node.value, context));
  if (node.kind === "and") return triAnd(evaluateNode(node.left, context), evaluateNode(node.right, context));
  if (node.kind === "or") return triOr(evaluateNode(node.left, context), evaluateNode(node.right, context));
  if (node.kind === "compare") {
    const a = evaluateNode(node.left, context), b = evaluateNode(node.right, context);
    if (a === undefined || b === undefined || a === null || b === null) return undefined;
    switch (node.operator) {
      case "<": return a < b; case "<=": return a <= b; case ">": return a > b; case ">=": return a >= b;
      case "==": return Object.is(a, b); case "!=": return !Object.is(a, b); default: return undefined;
    }
  }
  if (node.kind === "call") {
    const value = evaluateNode(node.argument, context);
    if (value === undefined || value === null) return undefined;
    const list = Array.isArray(value) || ArrayBuffer.isView(value) ? Array.from(value) : null;
    switch (node.name) {
      case "length": return typeof value === "string" || list ? value.length : undefined;
      case "isFinite": return typeof value === "number" ? Number.isFinite(value) : undefined;
      case "allFinite": return list ? list.every((item) => typeof item === "number" && Number.isFinite(item)) : undefined;
      case "allNonNegativeFinite": return list ? list.every((item) => typeof item === "number" && Number.isFinite(item) && item >= 0) : undefined;
      case "isInteger": return typeof value === "number" ? Number.isInteger(value) : undefined;
      case "allInteger": return list ? list.every((item) => typeof item === "number" && Number.isInteger(item)) : undefined;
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
  if ((options.requires ?? []).some((path) => !hasPath(context, path))) return false;
  return evaluateNode(ast, context);
}
