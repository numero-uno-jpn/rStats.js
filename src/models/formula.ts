// Model formulas: parsing `response ~ right-hand side` and expanding the right-hand side into terms, as R's terms().
//
// Written for rStats.js (no ported code) from oracle/anova-behaviour.md ("Formulas" and "Coding"). The parser is an
// operator-precedence parser with R's precedences (^, then unary - and +, then :, then %in%, then * and /, then binary
// + and -). The expansion follows the rules listed there: + concatenates, : forms the unions of pairs, * is a + b + a:b,
// ^n the unions of n terms (n truncated towards zero), / and %in% nest, - removes terms (and in its right operand 0
// and 1 swap meanings); *, / and %in% with a left operand that expands to no terms give no terms. The
// terms are then sorted stably by degree, and the variables of each term listed in order of first appearance in the
// formula. `codes` gives R's "factors" attribute (1: contrasts, 2: indicators) from the rule on earlier terms.
//
// Random-effects terms `(lhs | group)` and `(lhs || group)` of linear mixed models (oracle/lmer-behaviour.md,
// "Formulas with random-effects terms") are parsed only when asked for: `|` and `||` bind more loosely than every
// other operator, `splitBarTerms` separates them from the fixed-effects part, and `deparseFormula` prints a node as
// R deparses it (for the terms' labels).
//
// The two-column binomial response of generalised linear mixed models, `cbind(successes, failures) ~ ...`, is parsed
// only when asked for, as the one function call allowed, on the left-hand side and with two column names (rStats.js's
// choice G1 in oracle/glmer-behaviour.md; R evaluates any expression there).

import { formatR } from "../htest/core/simulate.js";
import { checkFunctions, deparseExpr, exprVariables, NAME as EXPR_NAME, parseExpr, TreeDepth, type Expr } from "./formulaExpr.js";

/** A node of a parsed formula. */
export type FormulaNode =
  /**
   * A variable: a column, or a call such as `log(x)` (`expr`, the name being its label as R deparses it); `special`
   * marks `offset()`, `strata()` and `cluster()`
   */
  | { type: "var"; name: string; expr?: Expr; special?: "offset" | "strata" | "cluster" | "frailty" }
  | { type: "dot" }
  | { type: "num"; value: number; text: string }
  | { type: "binary"; op: "+" | "-" | "*" | "/" | ":" | "%in%" | "^"; left: FormulaNode; right: FormulaNode }
  | { type: "unary"; op: "+" | "-"; arg: FormulaNode }
  | { type: "paren"; arg: FormulaNode }
  | { type: "Error"; arg: FormulaNode }
  /** A random-effects term `lhs | group` (`double`: `lhs || group`) */
  | { type: "bar"; double: boolean; lhs: FormulaNode; group: FormulaNode };

/** A parsed formula before expansion. */
export interface ParsedFormula {
  /** The response's name (undefined for `~ rhs`); for `cbind(a, b) ~ rhs`, the first column `a`. */
  response: string | undefined;
  /** The two columns of a response `cbind(a, b)` (only with `allowCbind`). */
  responseColumns?: [string, string];
  /** The right-hand side. */
  rhs: FormulaNode;
  /** A response that is a call or arithmetic (`log(y)`, `y / 10`, `Surv(time, status)`); `response` is its label. */
  responseExpr?: Expr;
}

type Token =
  | { kind: "name"; text: string }
  | { kind: "call"; text: string; expr: Expr }
  | { kind: "num"; text: string }
  | { kind: "op"; text: string }
  | { kind: "end" };

const invalid = (why: string): Error => new SyntaxError(`invalid formula: ${why}`);

/**
 * A syntactic name (#461): it starts with a letter, a letter number, `.` or a digit that is not ASCII (an ASCII digit,
 * or `.` and an ASCII digit, starts a number; `_` cannot start a name), and goes on with letters, numbers that are not
 * symbols, combining marks, `.` and `_`. The classes are Unicode properties: R on Windows takes the same letters and
 * digits, but no combining marks and nothing outside the BMP (R on Linux takes both, from glibc's tables).
 */
const NAME = EXPR_NAME;

/** The end (exclusive) of the parenthesised text starting at s[open] === "(", skipping strings */
function matchParen(s: string, open: number): number {
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    const c = s[i]!;
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < s.length && s[j] !== c) j += s[j] === "\\" ? 2 : 1;
      i = j;
      continue;
    }
    if (c === "(") depth++;
    else if (c === ")" && --depth === 0) return i + 1;
  }
  throw invalid("missing ')'");
}

/** The index of the top-level `~` of a formula (outside parentheses and strings), or -1 */
export function tildeIndex(s: string): number {
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < s.length && s[j] !== c) j += s[j] === "\\" ? 2 : 1;
      i = j;
      continue;
    }
    if (c === "(") depth++;
    else if (c === ")") depth--;
    else if (c === "~" && depth === 0) return i;
  }
  return -1;
}

function tokenize(s: string, allowBars: boolean, allowComma = false, allowError = false): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i]!;
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(s[i + 1] ?? ""))) {
      const m = /^(?:[0-9]+\.?[0-9]*|\.[0-9]+)(?:[eE][+-]?[0-9]+)?/.exec(s.slice(i))!;
      out.push({ kind: "num", text: m[0] });
      i += m[0].length;
      continue;
    }
    const name = NAME.exec(s.slice(i));
    if (name !== null) {
      const after = /^\s*/.exec(s.slice(i + name[0].length))![0].length + i + name[0].length;
      // a call (log(x), I(x^2), poly(x, 2), ...), except Error() of aov, read whole as an expression
      if (s[after] === "(" && !(allowError && name[0] === "Error")) {
        if (name[0] === "Error") throw invalid("Error() terms are only allowed in aov");
        const end = matchParen(s, after);
        const text = s.slice(i, end);
        const expr = parseExpr(text);
        checkFunctions(expr);
        out.push({ kind: "call", text, expr });
        i = end;
        continue;
      }
      out.push({ kind: "name", text: name[0] });
      i += name[0].length;
      continue;
    }
    if (s.startsWith("%in%", i)) {
      out.push({ kind: "op", text: "%in%" });
      i += 4;
      continue;
    }
    if (allowBars && c === "|") {
      const text = s[i + 1] === "|" ? "||" : "|";
      out.push({ kind: "op", text });
      i += text.length;
      continue;
    }
    if ("~+-*/:^()".includes(c) || (allowComma && c === ",")) {
      out.push({ kind: "op", text: c });
      i++;
      continue;
    }
    throw invalid(`unexpected '${c}'`);
  }
  out.push({ kind: "end" });
  return out;
}

/** Operators in a row, other than the + of a sum, in a formula */
const FORMULA_DEPTH = 2000;
/** The terms from which on a sum is read as a balanced tree */
const LONG_SUM = 200;

/**
 * The sum of the nodes in their order: ((a + b) + c) + d as R reads it, but a long one as a balanced tree of the same terms,
 * which gives the same model and the same text, so that a formula of thousands of variables does not overflow the call stack
 */
function sumOf(nodes: readonly FormulaNode[]): FormulaNode {
  const add = (left: FormulaNode, right: FormulaNode): FormulaNode => ({ type: "binary", op: "+", left, right });
  if (nodes.length <= LONG_SUM) return nodes.reduce(add);
  const half = (from: number, to: number): FormulaNode => (to - from === 1 ? nodes[from]! : add(half(from, (from + to) >> 1), half((from + to) >> 1, to)));
  return half(0, nodes.length);
}

/** Binding powers of the binary operators (higher binds tighter); ^ is right associative; | and || bind loosest */
const BINARY: Record<string, number> = { "|": 0.5, "||": 0.5, "+": 1, "-": 1, "*": 2, "/": 2, "%in%": 3, ":": 4, "^": 6 };
const UNARY = 5;

/**
 * Parses a formula string. Throws a SyntaxError whose message starts with "invalid formula" if it cannot be parsed
 * or uses something that is not supported (function calls other than Error(), backquoted names, ...).
 *
 * @param allowError Accept `Error(...)` terms (aov only).
 * @param allowBars Accept the random-effects terms `(lhs | group)` and `(lhs || group)` (mixed models only).
 * @param allowCbind Accept the response `cbind(a, b)` with two column names (generalised linear mixed models only).
 */
export function parseFormula(formula: string, allowError = false, allowBars = false, allowCbind = false): ParsedFormula {
  if (typeof formula !== "string") throw new TypeError("the formula must be a string");
  const tilde = tildeIndex(formula);
  if (tilde < 0) throw invalid("the response must be a variable name followed by '~'");
  const lhsText = formula.slice(0, tilde).trim();
  const toks = tokenize(formula.slice(tilde), allowBars, false, allowError);
  let pos = 0;
  const peek = (): Token => toks[pos]!;
  const next = (): Token => toks[pos++]!;
  const isOp = (t: Token, text: string): boolean => t.kind === "op" && t.text === text;

  const depth = new TreeDepth(FORMULA_DEPTH, invalid);
  function primary(): FormulaNode {
    const t = next();
    depth.leaf();
    if (t.kind === "call") {
      const e = t.expr as Extract<Expr, { t: "call" }>;
      if (e.fn === "Surv") throw invalid("Surv() belongs on the left-hand side");
      const special = e.fn === "offset" || e.fn === "strata" || e.fn === "cluster" ? e.fn : e.fn === "frailty" || e.fn === "frailty.gamma" || e.fn === "frailty.gaussian" ? "frailty" : undefined;
      return special === undefined ? { type: "var", name: deparseExpr(e), expr: e } : { type: "var", name: deparseExpr(e), expr: e, special };
    }
    if (t.kind === "name") {
      if (isOp(peek(), "(")) {
        if (t.text !== "Error" || !allowError) throw invalid(`function calls are not supported (${t.text})`);
        next();
        const arg = expr(0);
        if (!isOp(next(), ")")) throw invalid("missing ')'");
        depth.over(depth.height);
        return { type: "Error", arg };
      }
      if (t.text === ".") return { type: "dot" };
      if (/^\.[0-9]/.test(t.text)) throw invalid(`unexpected '${t.text}'`);
      return { type: "var", name: t.text };
    }
    if (t.kind === "num") return { type: "num", value: Number(t.text), text: t.text };
    if (t.kind === "op" && t.text === "(") {
      const arg = expr(0);
      if (!isOp(next(), ")")) throw invalid("missing ')'");
      depth.over(depth.height);
      return { type: "paren", arg };
    }
    if (t.kind === "op" && (t.text === "-" || t.text === "+")) {
      const arg = expr(UNARY);
      depth.over(depth.height);
      return { type: "unary", op: t.text, arg };
    }
    throw invalid(t.kind === "end" ? "unexpected end of input" : `unexpected '${t.kind === "op" ? t.text : ""}'`);
  }

  function expr(minBp: number): FormulaNode {
    depth.enter();
    let left = primary(), height = depth.height;
    // the terms added one after another so far: a long sum is no deep tree (sumOf)
    let added: FormulaNode[] = [], highest = 0;
    const settle = (): void => {
      if (added.length === 0) return;
      left = sumOf([left, ...added]);
      depth.height = highest;
      for (let k = added.length <= LONG_SUM ? added.length : Math.ceil(Math.log2(added.length + 1)); k > 0; k--) { height = depth.link(height); depth.height = 0; }
      added = [];
      highest = 0;
    };
    for (;;) {
      const t = peek();
      if (t.kind !== "op") break;
      const bp = BINARY[t.text];
      if (bp === undefined || bp <= minBp) break;
      next();
      // ^ is right associative: its right operand may contain another ^
      const right = expr(t.text === "^" ? bp - 1 : bp);
      if (t.text === "+") {
        added.push(right);
        highest = Math.max(highest, depth.height);
        continue;
      }
      const own = depth.height;
      settle();
      depth.height = own;
      height = depth.link(height);
      left = t.text === "|" || t.text === "||" ? { type: "bar", double: t.text === "||", lhs: left, group: right } : { type: "binary", op: t.text as "-", left, right };
    }
    settle();
    depth.leave();
    depth.height = height;
    return left;
  }

  let response: string | undefined;
  let responseColumns: [string, string] | undefined;
  let responseExpr: Expr | undefined;
  const cb = /^cbind\s*\(\s*([^,()\s]+)\s*,\s*([^,()\s]+)\s*\)$/.exec(lhsText);
  const isName = (t: string): boolean => NAME.exec(t)?.[0] === t && t !== "." && !/^\.[0-9]/.test(t);
  if (allowCbind && /^cbind\s*\(/.test(lhsText)) {
    // cbind(a, b) ~: two column names
    if (cb === null || !isName(cb[1]!) || !isName(cb[2]!)) throw invalid("the response cbind() must have two column names: cbind(successes, failures)");
    responseColumns = [cb[1]!, cb[2]!];
    response = responseColumns[0];
  } else if (lhsText !== "") {
    if (isName(lhsText)) response = lhsText;
    else {
      const e = parseExpr(lhsText);
      checkFunctions(e);
      if (e.t === "name") response = e.v;
      else if (e.t === "num" || e.t === "str" || e.t === "bool") throw invalid("the response must be a variable name followed by '~'");
      else {
        responseExpr = e;
        response = deparseExpr(e);
      }
    }
  }
  next(); // ~
  const rhs = expr(0);
  if (peek().kind !== "end") throw invalid("unexpected input after the formula");
  const out: ParsedFormula = responseColumns === undefined ? { response, rhs } : { response, responseColumns, rhs };
  if (responseExpr !== undefined) out.responseExpr = responseExpr;
  return out;
}

/** The `Error()` terms of a right-hand side (summands, possibly in parentheses) and the right-hand side without them. */
export function splitErrorTerms(rhs: FormulaNode): { treatment: FormulaNode | undefined; errors: FormulaNode[] } {
  const errors: FormulaNode[] = [];
  const strip = (n: FormulaNode): FormulaNode | undefined => {
    if (n.type === "Error") {
      errors.push(n.arg);
      return undefined;
    }
    if (n.type === "paren") {
      // y ~ x + (Error(id)) and y ~ (x + Error(id)): parentheses do not hide the term, as R's terms()
      const a = strip(n.arg);
      return a === undefined ? undefined : { ...n, arg: a };
    }
    if (n.type === "binary" && n.op === "+") {
      const l = strip(n.left);
      const r = strip(n.right);
      if (l === undefined) return r;
      if (r === undefined) return l;
      return { ...n, left: l, right: r };
    }
    if (n.type === "binary" && n.op === "-") {
      // y ~ W + Error(id) - 1: the Error() term is a summand of the left operand
      const l = strip(n.left);
      if (l === undefined) return { type: "unary", op: "-", arg: n.right };
      return { ...n, left: l };
    }
    return n;
  };
  const treatment = strip(rhs);
  const check = (n: FormulaNode): void => {
    if (n.type === "Error") throw invalid("Error() must be a term of the right-hand side");
    if (n.type === "binary") {
      check(n.left);
      check(n.right);
    } else if (n.type === "unary" || n.type === "paren") check(n.arg);
  };
  if (treatment !== undefined) check(treatment);
  errors.forEach(check);
  return { treatment, errors };
}

/** The random-effects terms of a right-hand side (summands, possibly in parentheses) and the right-hand side without them. */
export function splitBarTerms(rhs: FormulaNode): { fixed: FormulaNode | undefined; bars: Extract<FormulaNode, { type: "bar" }>[] } {
  const bars: Extract<FormulaNode, { type: "bar" }>[] = [];
  const strip = (n: FormulaNode): FormulaNode | undefined => {
    switch (n.type) {
      case "bar":
        bars.push(n);
        return undefined;
      case "paren": {
        const a = strip(n.arg);
        return a === undefined ? undefined : { ...n, arg: a };
      }
      case "binary":
        if (n.op === "+") {
          const l = strip(n.left);
          const r = strip(n.right);
          if (l === undefined) return r;
          if (r === undefined) return l;
          return { ...n, left: l, right: r };
        }
        if (n.op === "-") {
          // y ~ x + (1 | g) - 1: the random-effects term is a summand of the left operand
          const l = strip(n.left);
          if (l === undefined) return { type: "unary", op: "-", arg: n.right };
          return { ...n, left: l };
        }
        return n;
      default:
        return n;
    }
  };
  const fixed = strip(rhs);
  const check = (n: FormulaNode): void => {
    if (n.type === "bar") throw invalid("a random-effects term (lhs | group) must be a term of the right-hand side");
    if (n.type === "binary") {
      check(n.left);
      check(n.right);
    } else if (n.type === "unary" || n.type === "paren" || n.type === "Error") check(n.arg);
  };
  if (fixed !== undefined) check(fixed);
  for (const b of bars) {
    check(b.lhs);
    check(b.group);
  }
  return { fixed, bars };
}

/** Binary operators that R deparses with a space on each side */
const SPACED = new Set(["+", "-", "*", "%in%"]);

/**
 * A formula node as R deparses it: `+`, `-`, `*` and `%in%` with a space on each side, `:`, `/` and `^` without,
 * unary minus and plus without a space, parentheses as written.
 */
export function deparseFormula(n: FormulaNode): string {
  switch (n.type) {
    case "var":
      return n.name;
    case "dot":
      return ".";
    case "num":
      return formatR(n.value);
    case "binary": {
      const l = deparseFormula(n.left);
      const r = deparseFormula(n.right);
      return SPACED.has(n.op) ? `${l} ${n.op} ${r}` : `${l}${n.op}${r}`;
    }
    case "unary":
      return `${n.op}${deparseFormula(n.arg)}`;
    case "paren":
      return `(${deparseFormula(n.arg)})`;
    case "Error":
      return `Error(${deparseFormula(n.arg)})`;
    case "bar":
      return `${deparseFormula(n.lhs)} ${n.double ? "||" : "|"} ${deparseFormula(n.group)}`;
  }
}

/** Terms of a model: the variables of each term as indices into `variables`, in increasing order. */
export interface Terms {
  /** The variable names: the response first (if any), then in order of first appearance in the formula. */
  variables: string[];
  /** Index of the response in `variables` (0), or -1 without response. */
  response: number;
  /** The terms, sorted by degree (stably); each lists its variables' indices in increasing order. */
  terms: number[][];
  /** Labels of the terms (variable names joined by ':'). */
  termLabels: string[];
  /** Degree of each term. */
  order: number[];
  /** Whether the model has an intercept. */
  intercept: boolean;
  /** R's "factors" attribute: for each variable, one code per term (0 not in the term, 1 contrasts, 2 indicators). */
  factors: number[][];
  /** Index of the term that consists of the response alone (it gets no columns), or -1. */
  responseTerm: number;
  /** Warnings of the expansion. */
  warnings: string[];
  /** The variables that are offsets (`offset(...)`), as indices into `variables` (R's offset attribute). */
  offsets: number[];
}

/** The variable names of a node, in order of first appearance (`.` expands to `dot`) */
function collectVariables(n: FormulaNode | undefined, dot: readonly string[], out: string[]): void {
  if (n === undefined) return;
  switch (n.type) {
    case "var":
      if (!out.includes(n.name)) out.push(n.name);
      return;
    case "dot":
      for (const v of dot) if (!out.includes(v)) out.push(v);
      return;
    case "num":
      return;
    case "binary":
      collectVariables(n.left, dot, out);
      // the exponent of ^ is a number, not a variable
      if (n.op !== "^") collectVariables(n.right, dot, out);
      return;
    case "unary":
    case "paren":
    case "Error":
      collectVariables(n.arg, dot, out);
      return;
    case "bar":
      collectVariables(n.lhs, dot, out);
      collectVariables(n.group, dot, out);
  }
}

/**
 * The variable names of a right-hand side, in order of first appearance (`.` stands for `dot`), whatever its
 * operators: R's variables of the model frame (aggregate's grouping variables).
 */
export function formulaVariables(rhs: FormulaNode, dot: readonly string[]): string[] {
  const out: string[] = [];
  collectVariables(rhs, dot, out);
  return out;
}

const keyOf = (t: readonly number[]): string => t.join(",");

function dedupe(terms: number[][]): number[][] {
  const seen = new Set<string>();
  return terms.filter((t) => {
    const k = keyOf(t);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

const union = (a: readonly number[], b: readonly number[]): number[] => [...new Set([...a, ...b])].sort((x, y) => x - y);

/**
 * Expands a right-hand side into terms (variable indices, increasing) and the intercept flag.
 *
 * @param index Variable index of a name.
 * @param dot The variables `.` stands for.
 */
export function expandRhs(
  rhs: FormulaNode | undefined,
  index: (name: string) => number,
  dot: readonly string[],
): { terms: number[][]; intercept: boolean } {
  let intercept = true;
  const L = (n: FormulaNode, negated: boolean): number[][] => {
    switch (n.type) {
      case "var":
        // offset() is a variable of the model frame, not a term
        return n.special === "offset" ? [] : [[index(n.name)]];
      case "dot":
        return dot.map((v) => [index(v)]);
      case "num":
        if (n.value === 1) intercept = !negated;
        else if (n.value === 0) intercept = negated;
        else throw invalid(`a number (${n.text}) is not a term`);
        return [];
      case "paren":
        return L(n.arg, negated);
      case "Error":
        throw invalid("Error() must be a term of the right-hand side");
      case "bar":
        throw invalid("a random-effects term (lhs | group) must be a term of the right-hand side");
      case "unary":
        if (n.op === "+") return L(n.arg, negated);
        L(n.arg, !negated);
        return [];
      case "binary": {
        if (n.op === "^") {
          const a = L(n.left, negated);
          let e = n.right;
          while (e.type === "paren") e = e.arg;
          // n is truncated towards zero (R's asInteger: ^2.5 is ^2; beyond the int range, as 1e999, NA and an error)
          const p = e.type === "num" ? Math.trunc(e.value) : NaN;
          if (!(p >= 2 && p <= 2147483647)) throw new Error("invalid power in formula");
          let cur = a;
          for (let k = 1; k < p; k++) {
            const nxt: number[][] = [];
            for (const s of a) for (const t of cur) nxt.push(union(s, t));
            const next = dedupe(nxt);
            // a fixed point (the same terms in the same order) stays one: the remaining steps change nothing, so a
            // large power ends after at most as many steps as there are variables (#294)
            const same = next.length === cur.length && next.every((t, i) => keyOf(t) === keyOf(cur[i]!));
            cur = next;
            if (same) break;
          }
          return cur;
        }
        if (n.op === "-") {
          const a = L(n.left, negated);
          const drop = new Set(L(n.right, !negated).map(keyOf));
          return a.filter((t) => !drop.has(keyOf(t)));
        }
        const a = L(n.left, negated);
        const b = L(n.right, negated);
        // R builds *, / and %in% by appending to the left operand's list: an empty left operand gives no terms (the
        // right operand has still been expanded, for its effect on the intercept)
        if (a.length === 0 && n.op !== "+") return [];
        const cross = (): number[][] => {
          const out: number[][] = [];
          for (const s of a) for (const t of b) out.push(union(s, t));
          return out;
        };
        const allOf = (ts: number[][]): number[] => ts.reduce<number[]>((acc, t) => union(acc, t), []);
        switch (n.op) {
          case "+":
            return dedupe([...a, ...b]);
          case ":":
            return dedupe(cross());
          case "*":
            return dedupe([...a, ...b, ...cross()]);
          case "/": {
            const va = allOf(a);
            return dedupe([...a, ...b.map((t) => union(t, va))]);
          }
          case "%in%": {
            const vb = allOf(b);
            return dedupe(a.map((t) => union(t, vb)));
          }
        }
      }
    }
    throw invalid("unsupported expression");
  };
  const terms = rhs === undefined ? [] : L(rhs, false);
  return { terms, intercept };
}

/**
 * The columns `.` stands for: those of the data that are not variables of the response (both of cbind(a, b); all
 * those of a response that is a call or arithmetic: log(y) ~ . leaves y out). Variables used elsewhere on the
 * right-hand side stay (R: y ~ . + log(x) keeps x, and a variable only in offset() is in the dot).
 */
export function dotColumns(parsed: ParsedFormula, columns: readonly string[]): string[] {
  const { response, responseColumns } = parsed;
  const lhsVars = parsed.responseExpr === undefined ? [] : exprVariables(parsed.responseExpr);
  return columns.filter((c) => c !== response && !(responseColumns?.includes(c) ?? false) && !lhsVars.includes(c));
}

/** The right-hand side with `.` replaced by the sum of the columns it stands for (what a fit keeps for predictions) */
export function expandDot(n: FormulaNode, dot: readonly string[]): FormulaNode {
  switch (n.type) {
    case "dot": {
      const vars = dot.map((name): FormulaNode => ({ type: "var", name }));
      if (vars.length === 0) return { type: "num", value: 0, text: "0" };
      return { type: "paren", arg: sumOf(vars) };
    }
    case "binary":
      return { ...n, left: expandDot(n.left, dot), right: expandDot(n.right, dot) };
    case "unary":
    case "paren":
    case "Error":
      return { ...n, arg: expandDot(n.arg, dot) };
    case "bar":
      return { ...n, lhs: expandDot(n.lhs, dot), group: expandDot(n.group, dot) };
    default:
      return n;
  }
}

/**
 * The terms of a formula: expansion, sorting by degree, labels, and R's factor codes.
 *
 * @param columns The columns of the data (for `.`).
 * @param rhs The right-hand side to expand (default: the parsed formula's).
 */
export function termsOf(parsed: ParsedFormula, columns: readonly string[], rhs: FormulaNode | undefined = parsed.rhs): Terms {
  const { response, responseColumns } = parsed;
  // (`.` stands for the columns that are not in the response, both of cbind(a, b))
  const dot = dotColumns(parsed, columns);
  // the response first; the second column of cbind(a, b) next, so that the model frame drops its missing rows too
  const variables: string[] = response === undefined ? [] : [response];
  if (responseColumns !== undefined && responseColumns[1] !== response) variables.push(responseColumns[1]);
  collectVariables(parsed.rhs, dot, variables);
  const index = (name: string): number => variables.indexOf(name);
  const expanded = expandRhs(rhs, index, dot);
  // stable sort by degree
  const terms = expanded.terms.map((t, i) => [t, i] as const).sort((a, b) => a[0].length - b[0].length || a[1] - b[1]).map(([t]) => t);
  const warnings: string[] = [];
  const responseTerm = response === undefined ? -1 : terms.findIndex((t) => t.length === 1 && t[0] === 0);
  if (responseTerm >= 0) {
    warnings.push("the response appeared on the right-hand side and was dropped");
    warnings.push(`problem with term ${responseTerm + 1} in model.matrix: no columns are assigned`);
  }
  const factors = variables.map(() => terms.map(() => 0));
  terms.forEach((t, j) => {
    for (const v of t) {
      const rest = t.filter((u) => u !== v);
      const byContrasts = rest.length === 0 || terms.slice(0, j).some((s) => rest.every((u) => s.includes(u)));
      factors[v]![j] = byContrasts ? 1 : 2;
    }
  });
  return {
    variables,
    response: response === undefined ? -1 : 0,
    terms,
    termLabels: terms.map((t) => t.map((v) => variables[v]!).join(":")),
    order: terms.map((t) => t.length),
    intercept: expanded.intercept,
    factors,
    responseTerm,
    warnings,
    offsets: offsetVariables(parsed.rhs).map(index).filter((i) => i >= 0),
  };
}

/** The labels of the `offset()` variables of a right-hand side, in order */
export function offsetVariables(rhs: FormulaNode | undefined): string[] {
  const out: string[] = [];
  const walk = (n: FormulaNode | undefined): void => {
    if (n === undefined) return;
    switch (n.type) {
      case "var":
        if (n.special === "offset" && !out.includes(n.name)) out.push(n.name);
        return;
      case "binary":
        walk(n.left);
        walk(n.right);
        return;
      case "unary":
      case "paren":
      case "Error":
        walk(n.arg);
        return;
      case "bar":
        walk(n.lhs);
        walk(n.group);
        return;
      default:
    }
  };
  walk(rhs);
  return out;
}

/** The calls of a formula (the response's and those of the right-hand sides given), by label */
export function formulaCalls(parsed: ParsedFormula, ...rhss: (FormulaNode | undefined)[]): Map<string, Expr> {
  const out = new Map<string, Expr>();
  if (parsed.responseExpr !== undefined && parsed.response !== undefined) out.set(parsed.response, parsed.responseExpr);
  const walk = (n: FormulaNode | undefined): void => {
    if (n === undefined) return;
    switch (n.type) {
      case "var":
        if (n.expr !== undefined && !out.has(n.name)) out.set(n.name, n.expr);
        return;
      case "binary":
        walk(n.left);
        walk(n.right);
        return;
      case "unary":
      case "paren":
      case "Error":
        walk(n.arg);
        return;
      case "bar":
        walk(n.lhs);
        walk(n.group);
        return;
      default:
    }
  };
  walk(parsed.rhs);
  for (const r of rhss) walk(r);
  return out;
}
