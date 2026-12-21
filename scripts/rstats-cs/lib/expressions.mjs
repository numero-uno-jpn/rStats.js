/**
 * The restricted rStats-CS expression language (constraints, interface conditions, applicability conditions):
 * identifiers, numeric / string / boolean / null literals, comparisons, and / or / not, parentheses and a fixed set of
 * predicates over one identifier. Not JavaScript. parseExpression returns a small syntax tree; evaluate computes it
 * with given identifier values (used only by the A4 verifier, never at runtime).
 */
export const PREDICATES = new Set(["isFinite", "allFinite", "allNonNegativeFinite", "isInteger", "allInteger"]);
/** The value of an option's `conditional` that means "applies in every call" (no condition). */
export const ALWAYS = "always";

export function tokenize(source) {
  const tokens = [];
  let offset = 0;
  while (offset < source.length) {
    if (/\s/.test(source[offset])) { offset += 1; continue; }
    const rest = source.slice(offset);
    const match =
      /^(?:>=|<=|==|!=|>|<)/.exec(rest) ??
      /^(?:and|or|not)\b/.exec(rest) ??
      /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest) ??
      /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(rest) ??
      /^(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/.exec(rest) ??
      /^[(),+-]/.exec(rest);
    if (!match) throw new Error(`unexpected token at offset ${offset}`);
    tokens.push(match[0]);
    offset += match[0].length;
  }
  return tokens;
}

const isIdent = (t) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(t ?? "");

export function parseExpression(source) {
  const tokens = tokenize(source);
  let index = 0;
  const peek = () => tokens[index];
  const take = () => tokens[index++];
  const expect = (value) => { if (take() !== value) throw new Error(`expected "${value}"`); };
  const identifier = () => {
    const token = take();
    if (!isIdent(token)) throw new Error("expected identifier");
    return token;
  };
  function primary() {
    if (peek() === "(") { take(); const e = disjunction(); expect(")"); return e; }
    if (peek() === "+" || peek() === "-") {
      const sign = take();
      if (!peek() || !/^(?:\d|\.)/.test(peek())) throw new Error("unary sign must precede a numeric literal");
      return { lit: (sign === "-" ? -1 : 1) * Number(take()) };
    }
    if (peek() === "true" || peek() === "false") return { lit: take() === "true" };
    if (peek() === "null") { take(); return { lit: null }; }
    if (peek() && /^(?:\d|\.)/.test(peek())) return { lit: Number(take()) };
    if (peek() && /^["']/.test(peek())) return { lit: JSON.parse(`"${take().slice(1, -1).replace(/"/g, '\\"')}"`) };
    const name = identifier();
    if (peek() === "(") {
      if (!PREDICATES.has(name)) throw new Error(`function "${name}" is not allowed`);
      take();
      const arg = identifier();
      expect(")");
      return { pred: name, arg };
    }
    return { id: name };
  }
  function comparison() {
    const left = primary();
    if ([">", ">=", "<", "<=", "==", "!="].includes(peek())) return { op: take(), left, right: primary() };
    return left;
  }
  function negation() {
    if (peek() === "not") { take(); return { not: negation() }; }
    return comparison();
  }
  function conjunction() {
    let e = negation();
    while (peek() === "and") { take(); e = { and: [e, negation()] }; }
    return e;
  }
  function disjunction() {
    let e = conjunction();
    while (peek() === "or") { take(); e = { or: [e, conjunction()] }; }
    return e;
  }
  if (tokens.length === 0) throw new Error("expression is empty");
  const tree = disjunction();
  if (index !== tokens.length) throw new Error(`unexpected token "${peek()}"`);
  return tree;
}

/** The identifiers an expression uses (predicate arguments included). */
export const identifiersOf = (source) => tokenize(source).filter((t) => isIdent(t) && !["and", "or", "not", "true", "false", "null", ...PREDICATES].includes(t));

export function validateConstraintExpression(source) {
  parseExpression(source);
  for (const id of identifiersOf(source)) {
    if (!["value", "family", "link"].includes(id)) throw new Error(`identifier "${id}" is not allowed in a constraint`);
  }
}

export function validateInterfaceCondition(source, overloadIds) {
  parseExpression(source);
  for (const id of identifiersOf(source)) {
    if (id !== "overload" && !overloadIds.includes(id)) throw new Error(`identifier "${id}" is not allowed in an interface condition`);
  }
}

/**
 * An applicability condition (an option's `conditional` written by llm or verified): "always", or an expression over
 * `overload` (compared with an overload ID), `fitClass` (the name of the rStats.js function that produced the
 * fitted-model argument, compared with a string) and the IDs of the function's arguments and option fields.
 */
export function validateApplicability(source, names, overloadIds) {
  if (source === ALWAYS) return;
  parseExpression(source);
  for (const id of identifiersOf(source)) {
    if (id !== "overload" && id !== "fitClass" && !names.includes(id) && !overloadIds.includes(id)) {
      throw new Error(`identifier "${id}" is not allowed in an applicability condition`);
    }
  }
}

/** Evaluate a tree; `env` maps identifiers to values. An identifier missing from env throws (not checkable). */
export function evaluate(tree, env) {
  const get = (id) => {
    if (!Object.hasOwn(env, id)) throw new Error(`no value for ${id}`);
    return env[id];
  };
  const ev = (t) => {
    if ("lit" in t) return t.lit;
    if ("id" in t) return get(t.id);
    if ("not" in t) return !ev(t.not);
    if ("and" in t) return ev(t.and[0]) && ev(t.and[1]);
    if ("or" in t) return ev(t.or[0]) || ev(t.or[1]);
    if ("pred" in t) {
      const v = get(t.arg);
      const all = (f) => (Array.isArray(v) ? v.every(f) : f(v));
      switch (t.pred) {
        case "isFinite": return typeof v === "number" && Number.isFinite(v);
        case "allFinite": return all((x) => typeof x === "number" && Number.isFinite(x));
        case "allNonNegativeFinite": return all((x) => typeof x === "number" && Number.isFinite(x) && x >= 0);
        case "isInteger": return Number.isInteger(v);
        case "allInteger": return all((x) => Number.isInteger(x));
      }
    }
    const l = ev(t.left);
    // a bare identifier on the right of == / != (overload == formula) without a value compares with its name
    const r = ["==", "!="].includes(t.op) && "id" in t.right && !Object.hasOwn(env, t.right.id) ? t.right.id : ev(t.right);
    switch (t.op) {
      case "==": return l === r;
      case "!=": return l !== r;
      case "<": return l < r;
      case "<=": return l <= r;
      case ">": return l > r;
      case ">=": return l >= r;
    }
    throw new Error("bad tree");
  };
  return ev(tree);
}
