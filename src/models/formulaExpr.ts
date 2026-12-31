// The calls inside model formulas: `log(x + 1)`, `I(x^2)`, `poly(x, 2)`, `scale(x)`, `ns(x, df = 3)`, `bs(x)`,
// `factor(g)`, `offset(log(t))` and the arithmetic, comparisons and logical operators inside them, as R evaluates
// them in model.frame (1.22.0).
//
// Written for rStats.js (no ported code) from oracle/formula-behaviour.md (the help pages of formula, poly, scale,
// ns, bs and offset; de Boor's A Practical Guide to Splines; Kennedy and Gentle's Statistical Computing; the R
// experiments in experiments/formula122-*). A call is parsed into a small expression tree, labelled as R deparses it
// (the label is the variable's name in the model frame and the start of its coefficients' names), and evaluated on
// the columns of a data frame. The functions that learn from the data (poly's alpha and norm2, scale's centre and
// scale, the knots of ns and bs, factor's levels) record what they learned in a state keyed by the call's label, and
// a later evaluation with that state (predictions on new data) reuses it: R's safe prediction. Unlike R, the state is
// used wherever the call appears, also nested inside another call (`I(scale(x)^2)`: R recomputes the inner scale()
// from the new data; the user's choice 2, a documented departure from R).

import { naLabels } from "../internal/missing.js";
import { formatR } from "../htest/core/simulate.js";
import { emptyIsMissingIn, levelKey, numberLevels, type LevelValue } from "../internal/levels.js";
import { compareCodePoints } from "./modelFrame.js";
import { maxOf, minOf } from "../internal/extremes.js";

/** A syntactic name (as src/models/formula.ts) */
// (the source of a name, for the other patterns of the library that hold one: nameSource; with the flag "u")
export const nameSource = String.raw`(?:[\p{L}\p{Nl}.]|(?![0-9])\p{Nd})[\p{L}\p{Nl}\p{Nd}\p{M}._]*`;
export const NAME = new RegExp(`^${nameSource}`, "u");
const WHOLE_NAME = new RegExp(`^${nameSource}$`, "u");
/** Whether a text is a variable name as the formulas read one (as lm: letters of any script) */
export const isName = (s: string): boolean => WHOLE_NAME.test(s);

/** An expression inside a formula call. */
export type Expr =
  | { t: "num"; v: number }
  | { t: "str"; v: string }
  | { t: "bool"; v: boolean }
  | { t: "name"; v: string }
  | { t: "call"; fn: string; args: { name?: string; value: Expr }[] }
  | { t: "un"; op: "-" | "+" | "!"; arg: Expr }
  | { t: "bin"; op: string; l: Expr; r: Expr }
  | { t: "paren"; arg: Expr };

const invalid = (why: string): Error => new SyntaxError(`invalid formula: ${why}`);

type Tok = { k: "num" | "str" | "name" | "op"; s: string; v?: number } | { k: "end"; s: "" };

const OPS = ["%/%", "%%", "%in%", "==", "!=", "<=", ">=", "&&", "||", "<", ">", "&", "|", "!", "+", "-", "*", "/", "^", "(", ")", ",", "="];

function lex(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i]!;
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(src[i + 1] ?? ""))) {
      const m = /^(?:0[xX][0-9a-fA-F]+|(?:[0-9]+\.?[0-9]*|\.[0-9]+)(?:[eE][+-]?[0-9]+)?)L?/.exec(src.slice(i))!;
      const text = m[0].replace(/L$/, "");
      out.push({ k: "num", s: m[0], v: Number(text) });
      i += m[0].length;
      continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      let s = "";
      while (j < src.length && src[j] !== c) {
        if (src[j] === "\\") {
          const e = src[j + 1] ?? "";
          s += e === "n" ? "\n" : e === "t" ? "\t" : e;
          j += 2;
        } else s += src[j++];
      }
      if (j >= src.length) throw invalid("unterminated string");
      out.push({ k: "str", s });
      i = j + 1;
      continue;
    }
    const name = NAME.exec(src.slice(i));
    if (name !== null) {
      out.push({ k: "name", s: name[0] });
      i += name[0].length;
      continue;
    }
    const op = OPS.find((o) => src.startsWith(o, i));
    if (op === undefined) throw invalid(`unexpected '${c}'`);
    if (op === "%in%") throw invalid("%in% is not supported inside a call");
    out.push({ k: "op", s: op });
    i += op.length;
  }
  out.push({ k: "end", s: "" });
  return out;
}

/** R's precedences (higher binds tighter): ^ 14 (right), unary - + 13, %% %/% 11, * / 10, + - 9, comparisons 8, ! 7, & 6, | 5 */
const BIN: Record<string, number> = {
  "^": 14, "%%": 11, "%/%": 11, "*": 10, "/": 10, "+": 9, "-": 9,
  "==": 8, "!=": 8, "<": 8, ">": 8, "<=": 8, ">=": 8, "&": 6, "&&": 6, "|": 5, "||": 5,
};

/**
 * The depth of the tree of a formula or an expression, bounded: the functions that read the tree call themselves for its
 * parts, and a tree too deep ended in the engine's "Maximum call stack size exceeded". Each parser counts the parentheses,
 * calls and signs within one another (`enter` and `leave`), and the operators of one chain (a - b - c is (a - b) - c)
 */
export class TreeDepth {
  private level = 0;
  /** The height of the tree read last */
  height = 0;
  constructor(private readonly most: number, private readonly fail: (text: string) => Error) {}
  private check(height: number): void {
    if (height > this.most) throw this.fail(`too many operations or parentheses within one another (at most ${NESTED} parentheses or calls, or ${this.most} operators in a row)`);
  }
  enter(): void { this.check((++this.level / NESTED) * this.most); }
  leave(): void { this.level--; }
  /** A leaf, or a node over the tree of `height` (parentheses, a call, a sign) */
  leaf(): void { this.height = 0; }
  over(height: number): void { this.check((this.height = height + this.most / NESTED)); }
  /** An operator over the trees of the heights `left` and of the one read last */
  link(left: number): number { const h = Math.max(left, this.height) + 1; this.check(h); return h; }
}
/** Parentheses, calls and signs within one another */
const NESTED = 1000;
/** Operators of one chain in an expression */
export const EXPR_DEPTH = 4000;

/** Parses an R expression (a call's text, or a left-hand side). */
export function parseExpr(src: string): Expr {
  const depth = new TreeDepth(EXPR_DEPTH, invalid);
  const toks = lex(src);
  let p = 0;
  const peek = (): Tok => toks[p]!;
  const next = (): Tok => toks[p++]!;
  const isOp = (t: Tok, s: string): boolean => t.k === "op" && t.s === s;
  function primary(): Expr {
    const t = next();
    depth.leaf();
    if (t.k === "num") return { t: "num", v: t.v! };
    if (t.k === "str") return { t: "str", v: t.s };
    if (t.k === "name") {
      if (isOp(peek(), "(")) {
        next();
        const args: { name?: string; value: Expr }[] = [];
        let highest = 0;
        if (!isOp(peek(), ")")) {
          for (;;) {
            const a = peek();
            const b = toks[p + 1]!;
            if ((a.k === "name" || a.k === "str") && isOp(b, "=") && !isOp(toks[p + 2]!, "=")) {
              p += 2;
              args.push({ name: a.s, value: expr(0) });
            } else args.push({ value: expr(0) });
            highest = Math.max(highest, depth.height);
            if (isOp(peek(), ",")) {
              next();
              continue;
            }
            break;
          }
        }
        if (!isOp(next(), ")")) throw invalid(`missing ')' in the call ${t.s}()`);
        depth.over(highest);
        return { t: "call", fn: t.s, args };
      }
      if (t.s === "TRUE") return { t: "bool", v: true };
      if (t.s === "FALSE") return { t: "bool", v: false };
      // (T and F are names, as in R: a column of that name shadows the logical constant, columnValue)
      if (t.s === "pi") return { t: "name", v: "pi" };
      return { t: "name", v: t.s };
    }
    if (isOp(t, "(")) {
      const arg = expr(0);
      if (!isOp(next(), ")")) throw invalid("missing ')'");
      depth.over(depth.height);
      return { t: "paren", arg };
    }
    if (isOp(t, "-") || isOp(t, "+") || isOp(t, "!")) {
      const arg = expr(t.s === "!" ? 7 : 13);
      depth.over(depth.height);
      return { t: "un", op: t.s as "-", arg };
    }
    throw invalid(t.k === "end" ? "unexpected end of input" : `unexpected '${t.s}'`);
  }
  function expr(min: number): Expr {
    depth.enter();
    let l = primary(), height = depth.height;
    for (;;) {
      const t = peek();
      if (t.k !== "op") break;
      const bp = BIN[t.s];
      if (bp === undefined || bp <= min) break;
      next();
      const r = expr(t.s === "^" ? bp - 1 : bp);
      l = { t: "bin", op: t.s, l, r };
      height = depth.link(height);
    }
    depth.leave();
    depth.height = height;
    return l;
  }
  const e = expr(0);
  if (peek().k !== "end") throw invalid(`unexpected '${peek().s}'`);
  return e;
}

/** A string as R deparses it (double quotes, with \\ \" \n \t escaped) */
const deparseString = (s: string): string =>
  `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n").replace(/\t/g, "\\t")}"`;

/** Binary operators R deparses without spaces (log 2.1; the special operators %% and %/% too, oracle/formula122.R) */
const TIGHT = new Set(["/", "^", "%%", "%/%"]);

/** An expression as R deparses it (the label of a call in a formula). */
export function deparseExpr(e: Expr): string {
  switch (e.t) {
    case "num":
      return formatR(e.v);
    case "str":
      return deparseString(e.v);
    case "bool":
      return e.v ? "TRUE" : "FALSE";
    case "name":
      return e.v;
    case "paren":
      return `(${deparseExpr(e.arg)})`;
    case "un":
      return `${e.op}${deparseExpr(e.arg)}`;
    case "bin":
      return TIGHT.has(e.op) ? `${deparseExpr(e.l)}${e.op}${deparseExpr(e.r)}` : `${deparseExpr(e.l)} ${e.op} ${deparseExpr(e.r)}`;
    case "call":
      return `${e.fn}(${e.args.map((a) => (a.name === undefined ? deparseExpr(a.value) : `${a.name} = ${deparseExpr(a.value)}`)).join(", ")})`;
  }
}

/** The column names an expression uses, in order of first appearance */
export function exprVariables(e: Expr, out: string[] = []): string[] {
  switch (e.t) {
    case "name":
      if (e.v !== "pi" && !out.includes(e.v)) out.push(e.v);
      break;
    case "paren":
    case "un":
      exprVariables(e.arg, out);
      break;
    case "bin":
      exprVariables(e.l, out);
      exprVariables(e.r, out);
      break;
    case "call":
      // (a flag given by name, raw = T, is the constant TRUE or FALSE, not a column)
      for (const a of e.args) if (!(a.name !== undefined && a.value.t === "name" && (a.value.v === "T" || a.value.v === "F"))) exprVariables(a.value, out);
      break;
    default:
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Values and evaluation

/** A value of an expression: numbers (NaN missing), logicals or strings (null missing), a factor, or a matrix. */
export type Value =
  | { k: "num"; v: number[] }
  | { k: "lgl"; v: (boolean | null)[] }
  | { k: "str"; v: (string | null)[] }
  | { k: "fac"; levels: string[]; codes: number[]; /** rows missing because the value is not among the levels given (dataUsage "notInLevels") */ unlisted?: boolean[] }
  | { k: "mat"; cols: number[][]; names: string[] };

/**
 * poly()'s coefficients: R's alpha and norm2, here of the recurrence on (x − center) / scale (the orthonormal basis
 * does not change under that map; it keeps the recurrence in range for x of 1e±300 and accurate for x = 1e15 + small
 * differences, where R overflows or loses digits: oracle/formula-behaviour.md, log 5)
 */
export interface PolyCoefs {
  alpha: number[];
  norm2: number[];
  center: number;
  scale: number;
}

/** What a data-dependent call learned from the data it was fitted on (the state of safe prediction). */
export type CallState =
  | { kind: "poly"; raw: boolean; degree: number[]; coefs?: PolyCoefs[] }
  /** (`origin` + `offset` is the centre: the deviations from a value of the data, exact for 1e15 + x; log 6) */
  | { kind: "scale"; center: number | null; scale: number | null; origin?: number; offset?: number }
  /** (`origin`: the knots computed and kept as differences from the smallest x, `relKnots`, `relBoundary`; log 6) */
  | { kind: "ns" | "bs"; knots: number[]; boundary: [number, number]; degree: number; intercept: boolean; origin?: number; relKnots?: number[]; relBoundary?: [number, number] }
  | { kind: "factor"; levels: string[]; given: boolean };

/** The states of the calls of a formula, by the call's label. A plain object, kept in the fits. */
export type FormulaState = Record<string, CallState>;

/** The context of an evaluation */
export interface EvalContext {
  data: Readonly<Record<string, ArrayLike<unknown>>>;
  /** Rows (the length of the columns) */
  n: number;
  /** The states learned so far (fit) or given (prediction) */
  state: FormulaState;
  /** Whether `state` comes from a fit (prediction: reuse, and new factor levels are an error) */
  predicting: boolean;
  /** Whether `state` has what scale(), poly(), ns() and bs() learned from all the rows, for a subset of them */
  subset?: boolean;
  warnings: string[];
  /**
   * Levels given for columns (the `levels` option of the survival formulas, 1.46.0): such a column is a factor with
   * these levels (R's factor(x, levels = ...)); a value not among them, and an empty string, is missing
   */
  levels?: Readonly<Record<string, readonly LevelValue[]>>;
}

const warnOnce = (ctx: EvalContext, w: string): void => {
  if (!ctx.warnings.includes(w)) ctx.warnings.push(w);
};

function columnValue(name: string, ctx: EvalContext): Value {
  if (name === "pi" && !Object.hasOwn(ctx.data, "pi")) return { k: "num", v: [Math.PI] };
  if ((name === "T" || name === "F") && !Object.hasOwn(ctx.data, name)) return { k: "lgl", v: [name === "T"] };
  const col = Object.hasOwn(ctx.data, name) ? ctx.data[name] : undefined;
  if (col === undefined) throw new RangeError(`object '${name}' not found`);
  let vals = Array.from(col as ArrayLike<unknown>);
  // ("" among numbers is a missing value, 1.49.2; in a column of strings it stays a level: naLabels)
  if (vals.includes("")) vals = naLabels(vals);
  const given = ctx.levels !== undefined && Object.hasOwn(ctx.levels, name) ? ctx.levels[name] : undefined;
  if (given !== undefined) return givenFactor(name, vals, given);
  const kinds = new Set(vals.filter((x) => x !== null && x !== undefined && !(typeof x === "number" && Number.isNaN(x))).map((x) => typeof x));
  if (kinds.size > 1) throw new TypeError(`column '${name}' mixes ${[...kinds].join(" and ")} values`);
  const kind = [...kinds][0] ?? "number";
  if (kind === "number") return { k: "num", v: vals.map((x) => (x === null || x === undefined ? NaN : (x as number))) };
  if (kind === "boolean") return { k: "lgl", v: vals.map((x) => (typeof x === "boolean" ? x : null)) };
  if (kind === "string") return { k: "str", v: vals.map((x) => (typeof x === "string" ? x : null)) };
  throw new TypeError(`column '${name}' has values of an unsupported type`);
}

/** A column with levels given (the model frames' rule, src/models/modelFrame.ts): R's factor(x, levels = ...) */
function givenFactor(name: string, vals: readonly unknown[], given: readonly LevelValue[]): Value {
  if (!Array.isArray(given)) throw new TypeError(`levels of '${name}' must be an array`);
  const emptyIsMissing = emptyIsMissingIn(given);
  const levels = given.map((l) => {
    const t = levelKey(l, emptyIsMissing);
    if (t === undefined) throw new TypeError(`levels of '${name}' must be numbers, strings or booleans`);
    if (t === null) throw new RangeError(`levels of '${name}' cannot contain a missing value (null, NaN or the empty string "")`);
    return t;
  });
  const seen = new Set<string>();
  const dup = levels.findIndex((l) => seen.size === seen.add(l).size);
  if (dup >= 0) throw new RangeError(`factor level [${dup + 1}] is duplicated`);
  const kinds = new Set(vals.filter((x) => levelKey(x, emptyIsMissing) !== null).map((x) => typeof x));
  if (kinds.size > 1) throw new TypeError(`column '${name}' mixes ${[...kinds].join(" and ")} values`);
  const pos = new Map(levels.map((l, i) => [l, i]));
  // a value not among the levels is missing, as in R (its row is dropped); `unlisted` keeps which rows, for the reason
  // "notInLevels" of dataUsage (the survival formulas pass it to the model frame)
  const unlisted = new Array<boolean>(vals.length).fill(false);
  const codes = vals.map((x, i) => {
    const t = levelKey(x, emptyIsMissing);
    if (t === undefined) throw new TypeError(`column '${name}' has values of an unsupported type`);
    if (t === null) return -1;
    const c = pos.get(t);
    if (c === undefined) unlisted[i] = true;
    return c ?? -1;
  });
  return { k: "fac", levels, codes, unlisted };
}

const lengthOf = (v: Value): number => (v.k === "mat" ? (v.cols[0]?.length ?? 0) : v.k === "fac" ? v.codes.length : v.v.length);

function asNumbers(v: Value, what: string): number[] {
  switch (v.k) {
    case "num":
      return v.v;
    case "lgl":
      return v.v.map((b) => (b === null ? NaN : b ? 1 : 0));
    case "mat":
      if (v.cols.length === 1) return v.cols[0]!;
      throw new TypeError(`${what}: a matrix of ${v.cols.length} columns cannot be used here`);
    default:
      throw new TypeError(`non-numeric argument to ${what}`);
  }
}

/** Recycles to n (R's recycling of a length-1 operand; other lengths must match) */
function recycle<T>(a: T[], n: number, what: string): T[] {
  if (a.length === n) return a;
  if (a.length === 1) return new Array<T>(n).fill(a[0]!);
  if (a.length === 0) return [];
  throw new RangeError(`${what}: lengths ${a.length} and ${n} differ`);
}

function mathFn(name: string, f: (x: number) => number, arg: Value, ctx: EvalContext): Value {
  const x = asNumbers(arg, `${name}()`);
  const y = x.map(f);
  if (y.some((v, i) => Number.isNaN(v) && !Number.isNaN(x[i]!))) warnOnce(ctx, "NaNs produced");
  return { k: "num", v: y };
}

function arith(op: string, a: Value, b: Value, ctx: EvalContext): Value {
  if (["==", "!=", "<", ">", "<=", ">="].includes(op)) {
    // (the levels of a factor have no order; R gives NA with a warning, which would leave no rows)
    if (op !== "==" && op !== "!=" && (a.k === "fac" || b.k === "fac")) throw new RangeError(`'${op}' is not meaningful for factors`);
    const cmp = (x: number | string, y: number | string): boolean => {
      switch (op) {
        case "==": return x === y;
        case "!=": return x !== y;
        case "<": return x < y;
        case ">": return x > y;
        case "<=": return x <= y;
        default: return x >= y;
      }
    };
    const textual = (v: Value): boolean => v.k === "str" || v.k === "fac";
    const asCmp = (v: Value, other: Value): (number | string | null)[] => {
      // (a logical against text is "TRUE" or "FALSE", as R)
      if (v.k === "lgl" && textual(other)) return asNumbers(v, op).map((x) => (Number.isNaN(x) ? null : x !== 0 ? "TRUE" : "FALSE"));
      if (v.k === "str") return v.v;
      if (v.k === "fac") return v.codes.map((c) => (c < 0 ? null : v.levels[c]!));
      return asNumbers(v, op).map((x) => (Number.isNaN(x) ? null : x));
    };
    let xa = asCmp(a, b);
    let xb = asCmp(b, a);
    // a string against a number compares the number's text, as R
    if (xa.some((x) => typeof x === "string") !== xb.some((x) => typeof x === "string")) {
      const s = (x: number | string | null): string | null => (x === null ? null : typeof x === "number" ? formatR(x) : x);
      xa = xa.map(s);
      xb = xb.map(s);
    }
    const n = Math.max(xa.length, xb.length);
    const ra = recycle(xa, n, op);
    const rb = recycle(xb, n, op);
    return { k: "lgl", v: ra.map((x, i) => (x === null || rb[i] === null ? null : cmp(x, rb[i]!))) };
  }
  if (["&", "&&", "|", "||"].includes(op)) {
    const la = asNumbers(a, op).map((x) => (Number.isNaN(x) ? null : x !== 0));
    const lb = asNumbers(b, op).map((x) => (Number.isNaN(x) ? null : x !== 0));
    const n = Math.max(la.length, lb.length);
    const ra = recycle(la, n, op);
    const rb = recycle(lb, n, op);
    const and = op[0] === "&";
    return {
      k: "lgl",
      v: ra.map((x, i) => {
        const y = rb[i]!;
        if (and) return x === false || y === false ? false : x === null || y === null ? null : true;
        return x === true || y === true ? true : x === null || y === null ? null : false;
      }),
    };
  }
  const xa = asNumbers(a, op);
  const xb = asNumbers(b, op);
  const n = Math.max(xa.length, xb.length);
  const ra = recycle(xa, n, op);
  const rb = recycle(xb, n, op);
  const f: (x: number, y: number) => number =
    op === "+" ? (x, y) => x + y
    : op === "-" ? (x, y) => x - y
    : op === "*" ? (x, y) => x * y
    : op === "/" ? (x, y) => x / y
    : op === "^" ? (x, y) => (x === 1 || y === 0 ? 1 : x ** y)
    : op === "%%" ? (x, y) => (y === 0 ? NaN : x - Math.floor(x / y) * y)
    : op === "%/%" ? (x, y) => Math.floor(x / y)
    : () => {
        throw invalid(`unsupported operator ${op}`);
      };
  const out = ra.map((x, i) => f(x, rb[i]!));
  // (R's warning when x is so much larger than y that the remainder has no digits left: log 6)
  if (op === "%%" && ra.some((x, i) => Math.abs(x / rb[i]!) * Number.EPSILON > 1)) warnOnce(ctx, "probable complete loss of accuracy in modulus");
  if (op === "^" && out.some((v, i) => Number.isNaN(v) && !Number.isNaN(ra[i]!) && !Number.isNaN(rb[i]!))) warnOnce(ctx, "NaNs produced");
  return { k: "num", v: out };
}

/** The arguments of a call matched to the formal names (by name, then by position, then partial names as R) */
function matchArgs(e: Extract<Expr, { t: "call" }>, formals: readonly string[], dots = false): { named: Record<string, Expr>; rest: Expr[] } {
  const named: Record<string, Expr> = {};
  const positional: Expr[] = [];
  for (const a of e.args) {
    if (a.name === undefined) {
      positional.push(a.value);
      continue;
    }
    const exact = formals.find((f) => f === a.name);
    const partial = formals.filter((f) => f.startsWith(a.name!));
    const f = exact ?? (partial.length === 1 ? partial[0] : undefined);
    if (f === undefined) throw new RangeError(`unused argument (${a.name} = ${deparseExpr(a.value)}) in ${e.fn}()`);
    if (named[f] !== undefined) throw new RangeError(`formal argument "${f}" matched by multiple actual arguments in ${e.fn}()`);
    named[f] = a.value;
  }
  const rest: Expr[] = [];
  for (const v of positional) {
    const f = formals.find((g) => named[g] === undefined);
    if (f !== undefined && !(dots && f !== formals[0])) named[f] = v;
    else if (dots) rest.push(v);
    else throw new RangeError(`unused argument (${deparseExpr(v)}) in ${e.fn}()`);
  }
  return { named, rest };
}

/** A constant argument (a number, string, logical or c() of those), evaluated without data */
function constant(e: Expr | undefined, ctx: EvalContext): Value | undefined {
  if (e === undefined) return undefined;
  const v = evalExpr(e, { ...ctx, data: {}, n: 1 });
  return v;
}

const numberArg = (e: Expr | undefined, ctx: EvalContext, what: string): number[] | undefined => {
  const v = constant(e, ctx);
  return v === undefined ? undefined : asNumbers(v, what);
};

const boolArg = (e: Expr | undefined, ctx: EvalContext, def: boolean, what: string): boolean => {
  const v = constant(e, ctx);
  if (v === undefined) return def;
  const x = asNumbers(v, what);
  if (x.length !== 1 || Number.isNaN(x[0]!)) throw new TypeError(`${what} must be TRUE or FALSE`);
  return x[0] !== 0;
};

/** Evaluates an expression on the context's data. */
export function evalExpr(e: Expr, ctx: EvalContext): Value {
  switch (e.t) {
    case "num":
      return { k: "num", v: [e.v] };
    case "str":
      return { k: "str", v: [e.v] };
    case "bool":
      return { k: "lgl", v: [e.v] };
    case "name":
      return columnValue(e.v, ctx);
    case "paren":
      return evalExpr(e.arg, ctx);
    case "un": {
      const a = evalExpr(e.arg, ctx);
      if (e.op === "!") return { k: "lgl", v: asNumbers(a, "!").map((x) => (Number.isNaN(x) ? null : x === 0)) };
      const x = asNumbers(a, e.op);
      return { k: "num", v: e.op === "-" ? x.map((t) => -t) : x };
    }
    case "bin":
      return arith(e.op, evalExpr(e.l, ctx), evalExpr(e.r, ctx), ctx);
    case "call":
      return evalCall(e, ctx);
  }
}

const MATH: Record<string, (x: number) => number> = {
  log2: Math.log2, log10: Math.log10, log1p: Math.log1p, exp: Math.exp, sqrt: Math.sqrt, abs: Math.abs,
  expm1: Math.expm1,
};

/** The functions a formula may call */
export const KNOWN_FUNCTIONS = new Set([
  "log", "log2", "log10", "log1p", "exp", "expm1", "sqrt", "abs", "I", "c", "factor", "as.factor", "scale", "poly",
  "ns", "bs", "offset", "strata", "cluster", "Surv", "tt", "frailty", "frailty.gamma", "frailty.gaussian",
]);

/** Throws a SyntaxError ("invalid formula: ...") for a call of a function a formula may not use */
export function checkFunctions(e: Expr): void {
  switch (e.t) {
    case "call":
      if (!KNOWN_FUNCTIONS.has(e.fn)) throw invalid(`the function ${e.fn}() is not supported in a formula`);
      for (const a of e.args) checkFunctions(a.value);
      return;
    case "paren":
    case "un":
      checkFunctions(e.arg);
      return;
    case "bin":
      checkFunctions(e.l);
      checkFunctions(e.r);
      return;
    default:
  }
}

/** The calls that are only allowed as a whole term or response of some functions */
export const SPECIALS = new Set(["offset", "strata", "cluster", "Surv"]);

function evalCall(e: Extract<Expr, { t: "call" }>, ctx: EvalContext): Value {
  const label = deparseExpr(e);
  const one = (): Value => {
    if (e.args.length !== 1 || e.args[0]!.name !== undefined) throw new RangeError(`${e.fn}() takes one argument`);
    return evalExpr(e.args[0]!.value, ctx);
  };
  if (Object.hasOwn(MATH, e.fn)) return mathFn(e.fn, MATH[e.fn]!, one(), ctx);
  switch (e.fn) {
    case "log": {
      const { named } = matchArgs(e, ["x", "base"]);
      if (named.x === undefined) throw new RangeError("argument \"x\" is missing, with no default in log()");
      const base = numberArg(named.base, ctx, "log()'s base");
      if (base !== undefined && base.length !== 1) throw new RangeError("log()'s base must be one number");
      const lb = base === undefined ? 1 : Math.log(base[0]!);
      return mathFn("log", (x) => Math.log(x) / lb, evalExpr(named.x, ctx), ctx);
    }
    case "I":
    case "offset":
    // (coxph's tt(x): the covariate, transformed per event time by the fit)
    case "tt":
      return one();
    case "c": {
      const parts = e.args.map((a) => evalExpr(a.value, ctx));
      if (parts.some((p) => p.k === "str")) {
        return { k: "str", v: parts.flatMap((p) => (p.k === "str" ? p.v : p.k === "lgl" ? p.v.map((b) => (b === null ? null : b ? "TRUE" : "FALSE")) : asNumbers(p, "c()").map((x) => (Number.isNaN(x) ? null : formatR(x))))) };
      }
      if (parts.every((p) => p.k === "lgl")) return { k: "lgl", v: parts.flatMap((p) => (p as { v: (boolean | null)[] }).v) };
      return { k: "num", v: parts.flatMap((p) => asNumbers(p, "c()")) };
    }
    case "factor":
    case "as.factor":
      return evalFactor(e, label, ctx);
    case "scale":
      return evalScale(e, label, ctx);
    case "poly":
      return evalPoly(e, label, ctx);
    case "ns":
    case "bs":
      return evalSpline(e, label, ctx);
    case "cluster":
      throw new RangeError("cluster() is only allowed as a term of coxph and survreg");
    case "strata":
    case "Surv":
      throw new RangeError(`${e.fn}() is only allowed as a term of the survival functions (coxph, survfit, survreg)`);
    default:
      throw new RangeError(`the function ${e.fn}() is not supported in a formula`);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// factor()

function levelLabels(v: Value): { labels: (string | null)[]; sorted: string[] } {
  if (v.k === "fac") return { labels: v.codes.map((c) => (c < 0 ? null : v.levels[c]!)), sorted: v.levels.slice() };
  if (v.k === "str") {
    // by code point, as a plain string column (modelFrame.ts) and R in the C locale (experiments/debug144-log.md M6)
    const sorted = [...new Set(v.v.filter((s): s is string => s !== null))].sort(compareCodePoints);
    return { labels: v.v, sorted };
  }
  if (v.k === "lgl") {
    const labels: (string | null)[] = v.v.map((b) => (b === null ? null : b ? "TRUE" : "FALSE"));
    return { labels, sorted: ["FALSE", "TRUE"].filter((l) => labels.includes(l)) };
  }
  const x = numberLevels(asNumbers(v, "factor()"));
  const distinct = [...new Set(x.filter((t) => !Number.isNaN(t)))].sort((a, b) => a - b);
  return { labels: x.map((t) => (Number.isNaN(t) ? null : formatR(t))), sorted: distinct.map(formatR) };
}

function evalFactor(e: Extract<Expr, { t: "call" }>, label: string, ctx: EvalContext): Value {
  const { named } = matchArgs(e, ["x", "levels"]);
  if (named.x === undefined) throw new RangeError(`argument "x" is missing in ${e.fn}()`);
  const { labels, sorted } = levelLabels(evalExpr(named.x, ctx));
  const prior = ctx.state[label];
  let levels: string[];
  let given = false;
  if (prior?.kind === "factor" && ctx.predicting) {
    levels = prior.levels;
    given = prior.given;
  } else if (named.levels !== undefined) {
    const lv = constant(named.levels, ctx)!;
    levels = levelLabels(lv).labels.filter((s): s is string => s !== null);
    if (lv.k === "num") levels = asNumbers(lv, "levels").map(formatR);
    given = true;
  } else levels = sorted;
  const pos = new Map(levels.map((l, i) => [l, i]));
  const codes = labels.map((l) => {
    if (l === null) return -1;
    const c = pos.get(l);
    if (c === undefined && ctx.predicting && !given) throw new RangeError(`factor ${label} has new level ${l}`);
    return c ?? -1;
  });
  if (!ctx.predicting) ctx.state[label] = { kind: "factor", levels, given };
  return { k: "fac", levels, codes };
}

/** Whether an expression has a call whose values depend on all the rows: scale(), poly(), ns() or bs() */
export function hasBasis(e: Expr): boolean {
  if (e.t === "call") return ["scale", "poly", "ns", "bs"].includes(e.fn) || e.args.some((a) => hasBasis(a.value));
  return ("arg" in e && hasBasis(e.arg)) || ("l" in e && (hasBasis(e.l) || hasBasis(e.r)));
}

// ---------------------------------------------------------------------------------------------------------------
// scale()

function evalScale(e: Extract<Expr, { t: "call" }>, label: string, ctx: EvalContext): Value {
  const { named } = matchArgs(e, ["x", "center", "scale"]);
  if (named.x === undefined) throw new RangeError('argument "x" is missing in scale()');
  const v = evalExpr(named.x, ctx);
  if (v.k === "mat" && v.cols.length !== 1) throw new TypeError("scale() of a matrix of several columns is not supported in a formula");
  const x = asNumbers(v, "scale()");
  const prior = ctx.state[label];
  let center: number | null;
  let scale: number | null;
  let origin = 0;
  let offset = 0;
  if (prior?.kind === "scale" && (ctx.predicting || ctx.subset)) {
    ({ center, scale } = prior);
    origin = prior.origin ?? 0;
    offset = prior.offset ?? center ?? 0;
  } else {
    const ok = x.filter((t) => !Number.isNaN(t));
    const c = constant(named.center, ctx);
    const s = constant(named.scale, ctx);
    const opt = (w: Value | undefined): number | boolean => {
      if (w === undefined) return true;
      const t = asNumbers(w, "scale()");
      if (t.length !== 1) throw new RangeError("scale(): center and scale must be one value each for one column");
      return w.k === "lgl" ? t[0] !== 0 : t[0]!;
    };
    const co = opt(c);
    const so = opt(s);
    // (the mean and the root mean square computed without overflow or underflow: x of 1e±300, where R's scale()
    // gives Inf or 0; and accurately for x = 1e15 + small differences, where R's centre is off: log 5)
    // (the deviations from the smallest value: exact differences for 1e15 + x, so that the centre does not round to
    // the spacing of 1e15; log 6)
    if (co === true) {
      origin = ok.reduce((m, t) => Math.min(m, t), Infinity);
      offset = accurateMean(ok.map((t) => t - origin));
      center = origin + offset;
    } else {
      center = co === false ? null : co;
      offset = center ?? 0;
    }
    const centred = ok.map((t) => t - origin - offset);
    const top = centred.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    scale = so === true ? (top === 0 ? 0 : top * Math.sqrt(centred.reduce((a, b) => a + (b / top) ** 2, 0) / (ok.length - 1))) : so === false ? null : so;
    ctx.state[label] = { kind: "scale", center, scale, origin, offset };
  }
  return { k: "num", v: x.map((t) => (t - origin - offset) / (scale ?? 1)) };
}

// ---------------------------------------------------------------------------------------------------------------
// poly()

/** The mean of x, accurate (a second pass on the deviations) and without overflow (the terms divided by n first) */
function accurateMean(x: readonly number[]): number {
  const n = x.length;
  let m = 0;
  for (const v of x) m += v / n;
  let c = 0;
  for (const v of x) c += (v - m) / n;
  return m + c;
}

/**
 * The orthogonal polynomial basis of x (degree columns) by the three-term recurrence on u = (x − center) / scale,
 * with the coefficients (given: a prediction with the fit's)
 */
export function polyOrthogonal(x: readonly number[], degree: number, coefs?: PolyCoefs): { cols: number[][]; coefs: PolyCoefs } {
  let alpha: number[];
  let norm2: number[];
  let center: number;
  let scale: number;
  if (coefs === undefined) {
    center = accurateMean(x);
    scale = x.reduce((m, v) => Math.max(m, Math.abs(v - center)), 0) || 1;
    const u = x.map((v) => (v - center) / scale);
    alpha = [];
    norm2 = [1, u.length];
    let prev = u.map(() => 1);
    let cur: number[] | undefined;
    for (let d = 0; d < degree; d++) {
      const p = cur ?? prev;
      const s2 = p.reduce((a, v) => a + v * v, 0);
      alpha.push(u.reduce((a, v, i) => a + v * p[i]! * p[i]!, 0) / s2);
      const nxt = u.map((v, i) => (v - alpha[d]!) * p[i]! - (cur === undefined ? 0 : (norm2[d + 1]! / norm2[d]!) * prev[i]!));
      norm2.push(nxt.reduce((a, v) => a + v * v, 0));
      if (cur !== undefined) prev = cur;
      cur = nxt;
    }
  } else ({ alpha, norm2, center, scale } = coefs);
  const cols: number[][] = Array.from({ length: degree }, () => new Array<number>(x.length));
  x.forEach((xv, i) => {
    const u = (xv - center) / scale;
    let pm = 1;
    let p = u - alpha[0]!;
    cols[0]![i] = p / Math.sqrt(norm2[2]!);
    for (let d = 1; d < degree; d++) {
      const pn = (u - alpha[d]!) * p - (norm2[d + 1]! / norm2[d]!) * pm;
      pm = p;
      p = pn;
      cols[d]![i] = p / Math.sqrt(norm2[d + 2]!);
    }
  });
  return { cols, coefs: { alpha, norm2, center, scale } };
}

function evalPoly(e: Extract<Expr, { t: "call" }>, label: string, ctx: EvalContext): Value {
  const { named, rest } = matchArgs(e, ["x", "degree", "coefs", "raw"], true);
  if (named.coefs !== undefined) throw new RangeError("poly()'s coefs argument is not supported in a formula");
  if (named.x === undefined) throw new RangeError('argument "x" is missing in poly()');
  let degExpr = named.degree;
  let varExprs = [named.x, ...rest];
  // poly(x, 2): one more unnamed constant is the degree
  if (degExpr === undefined && rest.length === 1 && exprVariables(rest[0]!).length === 0) {
    degExpr = rest[0];
    varExprs = [named.x];
  }
  const degree = numberArg(degExpr, ctx, "poly()'s degree") ?? [1];
  const raw = boolArg(named.raw, ctx, false, "poly()'s raw");
  if (degree.length !== 1 || !(degree[0]! >= 1) || !Number.isInteger(degree[0]!)) throw new RangeError("'degree' must be at least 1");
  const D = degree[0]!;
  const xs = varExprs.map((v) => asNumbers(evalExpr(v, ctx), "poly()"));
  // (poly(x, z, 2): the unnamed 2 is no variable; it was taken as one of length 1, and the other rows dropped)
  if (xs.some((x) => x.length !== xs[0]!.length)) throw new RangeError("poly(): the variables' lengths differ (with several variables, give the degree by name: degree = 2)");
  const prior = ctx.state[label];
  const predicting = prior?.kind === "poly" && (ctx.predicting || ctx.subset === true);
  if (!predicting && xs.some((x) => x.some((t) => Number.isNaN(t)))) throw new RangeError("missing values are not allowed in 'poly'");
  const bases: number[][][] = [];
  const coefs: PolyCoefs[] = [];
  xs.forEach((x, k) => {
    if (raw) {
      bases.push(Array.from({ length: D }, (_, d) => x.map((t) => t ** (d + 1))));
      return;
    }
    if (!predicting && new Set(x).size <= D) throw new RangeError("'degree' must be less than number of unique points");
    const r = polyOrthogonal(x, D, predicting ? (prior as { coefs: PolyCoefs[] }).coefs![k] : undefined);
    bases.push(r.cols);
    coefs.push(r.coefs);
  });
  if (!predicting) ctx.state[label] = raw ? { kind: "poly", raw, degree: [D] } : { kind: "poly", raw, degree: [D], coefs };
  if (xs.length === 1) return { k: "mat", cols: bases[0]!, names: bases[0]!.map((_, d) => String(d + 1)) };
  // several variables: the products of the bases with total degree 1..D, the first variable's degree varying fastest
  const n = xs[0]!.length;
  // the last variable's degree varies slowest
  const order: number[][] = [];
  const rec = (k: number, acc: number[]): void => {
    if (k === xs.length) {
      const tot = acc.reduce((a, b) => a + b, 0);
      if (tot >= 1 && tot <= D) order.push(acc.slice());
      return;
    }
    for (let d = 0; d <= D; d++) rec(k + 1, [...acc, d]);
  };
  rec(0, []);
  // rec makes the first variable vary slowest: sort so that the first varies fastest
  order.sort((a, b) => {
    for (let k = a.length - 1; k >= 0; k--) if (a[k] !== b[k]) return a[k]! - b[k]!;
    return 0;
  });
  const cols = order.map((ds) => Array.from({ length: n }, (_, i) => ds.reduce((p, d, k) => (d === 0 ? p : p * bases[k]![d - 1]![i]!), 1)));
  return { k: "mat", cols, names: order.map((ds) => ds.join(".")) };
}

// ---------------------------------------------------------------------------------------------------------------
// ns() and bs()

/** Type-7 quantile of sorted values */
function quantile7(sorted: readonly number[], p: number): number {
  const h = (sorted.length - 1) * p;
  const lo = Math.floor(h);
  const a = sorted[lo]!;
  const b = sorted[Math.min(lo + 1, sorted.length - 1)]!;
  return h === lo ? a : a + (h - lo) * (b - a);
}

/**
 * The values (or the `deriv`-th derivatives) of all the B-splines of order `ord` on the knots `t` at u, for u in
 * [t[ord-1], t[ncol]] (the interval containing u, the last closed on the right): de Boor's recurrence.
 */
export function bsplineValues(t: readonly number[], ord: number, u: number, deriv = 0): number[] {
  const ncol = t.length - ord;
  let i = ord - 1;
  while (i < ncol - 1 && u >= t[i + 1]!) i++;
  const m = t.length - 1;
  let N = new Array<number>(m).fill(0);
  N[i] = 1;
  const low = ord - deriv;
  for (let k = 2; k <= low; k++) {
    const nx = new Array<number>(m - k + 1).fill(0);
    for (let j = 0; j < nx.length; j++) {
      const d1 = t[j + k - 1]! - t[j]!;
      const d2 = t[j + k]! - t[j + 1]!;
      nx[j] = (d1 > 0 ? ((u - t[j]!) / d1) * N[j]! : 0) + (d2 > 0 ? ((t[j + k]! - u) / d2) * N[j + 1]! : 0);
    }
    N = nx;
  }
  for (let k = Math.max(low + 1, 2); k <= ord; k++) {
    const nx = new Array<number>(m - k + 1).fill(0);
    for (let j = 0; j < nx.length; j++) {
      const d1 = t[j + k - 1]! - t[j]!;
      const d2 = t[j + k]! - t[j + 1]!;
      nx[j] = (k - 1) * ((d1 > 0 ? N[j]! / d1 : 0) - (d2 > 0 ? N[j + 1]! / d2 : 0));
    }
    N = nx;
  }
  if (deriv >= ord) return new Array<number>(ncol).fill(0);
  return N.slice(0, ncol);
}

/** The B-spline values at u, continued beyond the boundary knots by the Taylor expansion of order `order` */
function basisAt(t: readonly number[], ord: number, u: number, lo: number, hi: number, order: number): number[] {
  if (u >= lo && u <= hi) return bsplineValues(t, ord, u);
  const b = u < lo ? lo : hi;
  const h = u - b;
  const out = bsplineValues(t, ord, b);
  let f = 1;
  for (let d = 1; d <= order; d++) {
    f *= h / d;
    const dv = bsplineValues(t, ord, b, d);
    for (let c = 0; c < out.length; c++) out[c]! += f * dv[c]!;
  }
  return out;
}

/** Columns 3.. of Q of the Householder QR (LINPACK's signs) of the k × 2 matrix A (as two columns) */
function nullSpaceQ(c1: readonly number[], c2: readonly number[]): number[][] {
  const n = c1.length;
  const X = c1.map((v, i) => [v, c2[i]!]);
  const qraux: number[] = [];
  for (let l = 0; l < 2; l++) {
    let nrm = 0;
    for (let i = l; i < n; i++) nrm += X[i]![l]! ** 2;
    nrm = Math.sqrt(nrm);
    if (nrm === 0) {
      qraux[l] = 0;
      continue;
    }
    if (X[l]![l] !== 0) nrm = Math.sign(X[l]![l]!) * nrm;
    for (let i = l; i < n; i++) X[i]![l]! /= nrm;
    X[l]![l]! += 1;
    for (let j = l + 1; j < 2; j++) {
      let s = 0;
      for (let i = l; i < n; i++) s += X[i]![l]! * X[i]![j]!;
      const tt = -s / X[l]![l]!;
      for (let i = l; i < n; i++) X[i]![j]! += tt * X[i]![l]!;
    }
    qraux[l] = X[l]![l]!;
    X[l]![l] = -nrm;
  }
  const out: number[][] = [];
  for (let jc = 2; jc < n; jc++) {
    const v = new Array<number>(n).fill(0);
    v[jc] = 1;
    for (let l = 1; l >= 0; l--) {
      if (qraux[l] === 0) continue;
      const u = new Array<number>(n).fill(0);
      u[l] = qraux[l]!;
      for (let i = l + 1; i < n; i++) u[i] = X[i]![l]!;
      let s = 0;
      for (let i = l; i < n; i++) s += u[i]! * v[i]!;
      const tt = -s / u[l]!;
      for (let i = l; i < n; i++) v[i]! += tt * u[i]!;
    }
    out.push(v);
  }
  return out; // out[c][r]: column c of the null space, row r
}

/** The ns() or bs() basis of x with the given knots (NaN rows stay NaN) */
export function splineBasis(kind: "ns" | "bs", xGiven: readonly number[], s: { knots: number[]; boundary: [number, number]; degree: number; intercept: boolean; origin?: number; relKnots?: number[]; relBoundary?: [number, number] }): { cols: number[][]; outside: boolean } {
  const ord = kind === "ns" ? 4 : s.degree + 1;
  // the bases on u = (x − lo) / (hi − lo), the boundary knots at 0 and 1: B-splines do not change under that map, and
  // the extrapolation beyond the boundary stays in range for x of 1e±300 (log 5)
  // (a knot given beyond a boundary knot: the same fitted values as R, other coefficients; log 5)
  // (with an origin, the knots are differences from it: x − origin is exact for 1e15 + x; log 6)
  const origin = s.origin ?? 0;
  const [lo0, hi0] = s.relBoundary ?? s.boundary;
  const knots0 = s.relKnots ?? s.knots;
  const width = hi0 - lo0 || 1;
  const map = (v: number): number => (v - origin - lo0) / width;
  const lo = 0;
  const hi = (hi0 - lo0) / width;
  const t = [...new Array<number>(ord).fill(lo), ...knots0.map((k) => (k - lo0) / width), ...new Array<number>(ord).fill(hi)];
  const x = xGiven.map(map);
  const drop = (r: number[]): number[] => (s.intercept ? r : r.slice(1));
  let outside = false;
  let rows: number[][];
  if (kind === "bs") {
    rows = x.map((u) => {
      if (Number.isNaN(u)) return [];
      if (u < lo || u > hi) outside = true;
      return drop(basisAt(t, ord, u, lo, hi, ord - 1));
    });
  } else {
    const q = nullSpaceQ(drop(bsplineValues(t, ord, lo, 2)), drop(bsplineValues(t, ord, hi, 2)));
    rows = x.map((u) => {
      if (Number.isNaN(u)) return [];
      const b = drop(basisAt(t, ord, u, lo, hi, 1));
      return q.map((qc) => b.reduce((a, v, r) => a + v * qc[r]!, 0));
    });
  }
  const ncol = rows.find((r) => r.length > 0)?.length ?? (kind === "ns" ? s.knots.length + (s.intercept ? 2 : 1) : s.knots.length + s.degree + (s.intercept ? 1 : 0));
  const cols = Array.from({ length: ncol }, (_, c) => rows.map((r) => (r.length === 0 ? NaN : r[c]!)));
  return { cols, outside };
}

function evalSpline(e: Extract<Expr, { t: "call" }>, label: string, ctx: EvalContext): Value {
  const kind = e.fn as "ns" | "bs";
  const formals = kind === "ns" ? ["x", "df", "knots", "intercept", "Boundary.knots"] : ["x", "df", "knots", "degree", "intercept", "Boundary.knots"];
  const { named } = matchArgs(e, formals);
  if (named.x === undefined) throw new RangeError(`argument "x" is missing in ${kind}()`);
  const x = asNumbers(evalExpr(named.x, ctx), `${kind}()`);
  const prior = ctx.state[label];
  let s: { knots: number[]; boundary: [number, number]; degree: number; intercept: boolean; origin?: number; relKnots?: number[]; relBoundary?: [number, number] };
  if ((prior?.kind === "ns" || prior?.kind === "bs") && (ctx.predicting || ctx.subset)) s = prior;
  else {
    const degree = kind === "ns" ? 3 : (numberArg(named.degree, ctx, "bs()'s degree")?.[0] ?? 3);
    if (!(degree >= 1) || !Number.isInteger(degree)) throw new RangeError("'degree' must be integer >= 1");
    const intercept = boolArg(named.intercept, ctx, false, `${kind}()'s intercept`);
    const ok = x.filter((t) => !Number.isNaN(t)).sort((a, b) => a - b);
    if (ok.length === 0) throw new RangeError(`${kind}(): no non-missing values of x`);
    const bk = numberArg(named["Boundary.knots"], ctx, "Boundary.knots");
    const boundary: [number, number] = bk === undefined ? [ok[0]!, ok[ok.length - 1]!] : [minOf(bk), maxOf(bk)];
    // the knots as differences from the smallest x (exact for 1e15 + x: the quantiles are not rounded to the spacing
    // of 1e15; log 6)
    const origin = ok[0]!;
    const relBoundary: [number, number] = [boundary[0] - origin, boundary[1] - origin];
    let knots = numberArg(named.knots, ctx, "knots");
    let relKnots: number[];
    const df = numberArg(named.df, ctx, "df")?.[0];
    if (knots === undefined) {
      let nk = 0;
      if (df !== undefined) {
        nk = kind === "ns" ? df - 1 - (intercept ? 1 : 0) : df - degree - (intercept ? 1 : 0);
        if (nk < 0) {
          const used = kind === "ns" ? 1 + (intercept ? 1 : 0) : degree + (intercept ? 1 : 0);
          ctx.warnings.push(`'df' was too small; have used ${used}`);
          nk = 0;
        }
        nk = Math.trunc(nk);
      }
      // the quantiles of the values inside the boundary knots
      const inside = ok.filter((t) => t >= boundary[0] && t <= boundary[1]).map((t) => t - origin);
      relKnots = Array.from({ length: nk }, (_, i) => quantile7(inside, (i + 1) / (nk + 1)));
      knots = relKnots.map((k) => origin + k);
    } else {
      knots = knots.slice().sort((a, b) => a - b);
      relKnots = knots.map((k) => k - origin);
    }
    s = { knots, boundary, degree, intercept, origin, relKnots, relBoundary };
    ctx.state[label] = { kind, ...s };
  }
  const { cols, outside } = splineBasis(kind, x, s);
  if (kind === "bs" && outside) warnOnce(ctx, "some 'x' values beyond boundary knots may cause ill-conditioned bases");
  return { k: "mat", cols, names: cols.map((_, c) => String(c + 1)) };
}

/** The number of rows of a value (for recycling a constant to the data) */
export function valueLength(v: Value): number {
  return lengthOf(v);
}
