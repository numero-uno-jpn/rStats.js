#!/usr/bin/env python3
"""Writes src/internal/lanes.ts: the double-double loops of summary.ts on four partial sums (claude-code-work #33).
The steps of the four sums are written out one after another, since JavaScript has no way to repeat them at no cost."""
import re, sys
N = 4
def lanes(t): return "".join(re.sub(r"@", str(i), t) for i in range(N))
def one(t): return t.replace("@", "0")
def ind(t, n): return "".join((" " * n + l if l.strip() else l) for l in t.splitlines(True))

# v@ - mean as d@ + f@ (subFromS); p is a prefix for a second variable
def dev(v, d, f, p, c):
    return f"""const {p}s@ = {v}@ + {c}n1;
const {p}b@ = {p}s@ - {v}@;
const {p}u@ = {v}@ - ({p}s@ - {p}b@) + ({c}n1 - {p}b@) + {c}s6;
const {p}t@ = {p}s@ + {p}u@;
const {p}w@ = {p}u@ - ({p}t@ - {p}s@) + {c}e8;
const {d}@ = {p}t@ + {p}w@;
const {f}@ = {p}w@ - ({d}@ - {p}t@);
"""
# (h, l) += (a, b) (addS)
ADD = """const as@ = hi@ + {a}@;
const ab@ = as@ - hi@;
const ae@ = hi@ - (as@ - ab@) + ({a}@ - ab@);
const ls@ = lo@ + {b}@;
const lb@ = ls@ - lo@;
const le@ = lo@ - (ls@ - lb@) + ({b}@ - lb@);
const au@ = ae@ + ls@;
const at@ = as@ + au@;
const aw@ = au@ - (at@ - as@) + le@;
hi@ = at@ + aw@;
lo@ = aw@ - (hi@ - at@);
"""
def add(a, b): return ADD.replace("{a}", a).replace("{b}", b)
SQUARE = """const pp@ = dx@ * dx@;
const pc@ = SPLITTER * dx@;
const ph@ = pc@ - (pc@ - dx@);
const pl@ = dx@ - ph@;
const pe@ = ph@ * ph@ - pp@ + ph@ * pl@ + pl@ * ph@ + pl@ * pl@ + (dx@ * fx@ + fx@ * dx@);
const qh@ = pp@ + pe@;
const ql@ = pe@ - (qh@ - pp@);
"""
PRODUCT = """const pp@ = dx@ * dy@;
const pc@ = SPLITTER * dx@;
const ph@ = pc@ - (pc@ - dx@);
const pl@ = dx@ - ph@;
const rc@ = SPLITTER * dy@;
const rh@ = rc@ - (rc@ - dy@);
const rl@ = dy@ - rh@;
const pe@ = ph@ * rh@ - pp@ + ph@ * rl@ + pl@ * rh@ + pl@ * rl@ + (dx@ * fy@ + fx@ * dy@);
const qh@ = pp@ + pe@;
const ql@ = pe@ - (qh@ - pp@);
"""
SUM = """const s@ = hi@ + v@;
const b@ = s@ - hi@;
const e@ = hi@ - (s@ - b@) + (v@ - b@);
const u@ = e@ + lo@;
const t@ = s@ + u@;
const f@ = u@ - (t@ - s@);
const c@ = u@ - e@;
{lost} += Math.abs(e@ - (u@ - c@) + (lo@ - c@));
if (Math.abs(u@) > Math.abs(s@) && s@ !== 0) {lost} += (Math.abs(u@) + Math.abs(s@)) * 2 ** -51;
hi@ = t@ + f@;
lo@ = f@ - (hi@ - t@);
"""
START = lanes("let hi@ = 0;\n") + lanes("let lo@ = 0;\n")
def read(names): return "".join(lanes(f"const {v}@ = {a}[i + @]!;\n") for v, a in names)
def rest(names): return "".join(f"const {v}0 = {a}[i]!;\n" for v, a in names)
TOTAL = """let s: DD = [hi0, lo0];
s = ddAdd(s, [hi1, lo1]);
s = ddAdd(s, [hi2, lo2]);
s = ddAdd(s, [hi3, lo3]);
return Number.isFinite(s[0] + s[1]) ? s : undefined;
"""
def loop(arr, names, body):
    return (f"const end = {arr}.length - ({arr}.length % LANES);\nfor (let i = 0; i < end; i += LANES) {{\n" + ind(read(names) + "".join(lanes(b) for b in body), 2)
        + f"}}\nfor (let i = end; i < {arr}.length; i++) {{\n" + ind(rest(names) + "".join(one(b) for b in body), 2) + "}\n")
def fn(doc, head, body): return f"\n/** {doc} */\nexport function {head} {{\n" + ind(body, 2) + "}\n"

out = '''// The double-double loops of summary.ts on four partial sums at once: every step of one sum waits for the step before
// it, the steps of four sums do not, so that long vectors take less than half the time (claude-code-work #33; measured
// in experiments/lanes). Written by scripts/gen-lanes.py. A function returns undefined where a step is not finite:
// summary.ts then takes its own loop, which scales or reports.
import { ddAdd, ddDivNum, ddMul, SPLITTER, type DD } from "../special/dd.js";

type Values = ArrayLike<number>;

const LANES = 4;
/** Shorter vectors take the loops of summary.ts */
export const LANES_MIN = 64;

/** The terms of a deviation from the mean that do not depend on the value (Center of summary.ts) */
interface Terms {
  xs: Values;
  n1: number;
  s6: number;
  e8: number;
}
'''
out += fn("The sum hi + lo of the values, and a bound on what its steps rounded away (boundedSum)",
 "laneSum(x: Values): { hi: number; lo: number; shift: number; lost: number } | undefined",
 START + lanes("let lost@ = 0;\n") + "const end = x.length - (x.length % LANES);\nfor (let i = 0; i < end; i += LANES) {\n"
 + ind(read([("v", "x")]) + lanes(SUM.replace("{lost}", "lost@")), 2) + "}\n"
 + "if (!Number.isFinite(hi0 + hi1 + hi2 + hi3 + lo0 + lo1 + lo2 + lo3)) return undefined;\n"
 + "// the other partial sums and the last values are added to the first\nconst more = [hi1, lo1, hi2, lo2, hi3, lo3];\nfor (let i = end; i < x.length; i++) more.push(x[i]!);\n"
 + "let lost = lost0 + lost1 + lost2 + lost3;\nfor (const v0 of more) {\n" + ind(one(SUM.replace("{lost}", "lost")), 2) + "}\n"
 + "if (!Number.isFinite(hi0 + lo0)) return undefined;\n// (the additions of the bounds round too)\nreturn { hi: hi0, lo: lo0, shift: 0, lost: lost * (1 + 2 ** -40) };\n")
out += fn("The sum of the deviations of x from a mean (meanFromSum)", "laneDeviations(x: Values, n1: number, s6: number, e8: number): DD | undefined",
 START + loop("x", [("x", "x")], [dev("x", "dx", "fx", "x", ""), add("dx", "fx")]) + TOTAL)
out += fn("The sum of the squared deviations (sumProducts of one variable)", "laneSquares(cx: Terms): DD | undefined",
 "const { xs, n1, s6, e8 } = cx;\n" + START + loop("xs", [("x", "xs")], [dev("x", "dx", "fx", "x", ""), SQUARE, add("qh", "ql")]) + TOTAL)
out += fn("The sum of the products of the deviations (sumProducts of two variables)", "laneProducts(cx: Terms, cy: Terms): DD | undefined",
 "const { xs, n1: xn1, s6: xs6, e8: xe8 } = cx;\nconst { xs: ys, n1: yn1, s6: ys6, e8: ye8 } = cy;\n" + START
 + loop("xs", [("x", "xs"), ("y", "ys")], [dev("x", "dx", "fx", "x", "x"), dev("y", "dy", "fy", "y", "y"), PRODUCT, add("qh", "ql")]) + TOTAL)
out += """
/**
 * The sum hi + lo of the values in plain additions, and a bound on its error. Every value is cut in two without error,
 * by adding and subtracting a power of 2 (sigma) of at least 2 n max |x|: the high parts are multiples of 2^-53 sigma
 * whose sums stay below sigma, so that they are added exactly; the low parts are at most 2^-53 sigma, and so is the
 * rounding of their sum about n^2 / 4 times 2^-106 sigma (the extraction of Rump, Ogita and Oishi, 2008). undefined
 * where a value is not a finite number, and out of the range in which this holds.
 */
export function splitSum(x: Values): { hi: number; lo: number; lost: number } | undefined {
  const n = x.length;
  const end = n - (n % LANES);
"""
out += ind(lanes("let m@ = 0;\n") + "for (let i = 0; i < end; i += LANES) {\n" + ind(read([("v", "x")])
 + "if (!(" + " && ".join(f"Number.isFinite(v{i})" for i in range(N)) + ")) return undefined;\n"
 + lanes("const a@ = Math.abs(v@);\nif (a@ > m@) m@ = a@;\n"), 2) + "}\n"
 + "for (let i = end; i < n; i++) {\n  if (!Number.isFinite(x[i])) return undefined;\n  m0 = Math.max(m0, Math.abs(x[i]!));\n}\n"
 + "const max = Math.max(" + ", ".join(f"m{i}" for i in range(N)) + ");\n"
 + "if (!(max > 2 ** -800 && max < 2 ** 900) || n > 2 ** 24) return undefined;\n"
 + "const least = 2 * n * max;\nlet sigma = 2 ** Math.ceil(Math.log2(least));\nif (sigma < least) sigma *= 2;\n"
 + lanes("let h@ = 0;\n") + lanes("let l@ = 0;\n")
 + "for (let i = 0; i < end; i += LANES) {\n" + ind(read([("v", "x")]) + lanes("const p@ = sigma + v@ - sigma;\nh@ += p@;\nl@ += v@ - p@;\n"), 2) + "}\n"
 + "for (let i = end; i < n; i++) {\n  const p = sigma + x[i]! - sigma;\n  h0 += p;\n  l0 += x[i]! - p;\n}\n"
 + "const h = " + " + ".join(f"h{i}" for i in range(N)) + ";\nconst l = " + " + ".join(f"l{i}" for i in range(N)) + ";\n"
 + "const hi = h + l;\nconst b = hi - h;\n"
 + "return { hi, lo: h - (hi - b) + (l - b), lost: (n / LANES + 8) * 2 ** -53 * (n * 2 ** -53 * sigma) * (1 + 2 ** -20) };\n", 2) + "}\n"
FINITE = "if (!(" + " && ".join(f"Number.isFinite(v{i})" for i in range(N)) + ")) return undefined;\n"
def total(v): return " + ".join(f"{v}{i}" for i in range(N))
def zero(*names): return "".join(lanes(f"let {v}@ = 0;\n") for v in names)
# d - c cut at G: d = a + b; p is a prefix for the second variable
def cutd(v, p, c): return f"const {p}d@ = {v}@ - {c}.c;\nconst {p}a@ = {c}.cut + {p}d@ - {c}.cut;\nconst {p}b@ = {p}d@ - {p}a@;\n"
def sums(p): return f"{p}m@ += {p}a@;\n{p}r@ += {p}b@;\n"
LOW = "const {t}p@ = {cut} + {t}@ - {cut};\n{t}h@ += {t}p@;\n{t}l@ += {t}@ - {t}p@;\n"
def low(t, cut): return LOW.replace("{t}", t).replace("{cut}", cut)
out += """
/** Where the values of a variable are cut (cutOf): x = c + a + b, a a multiple of grid, |b| at most grid / 2 */
export interface Cut {
  x: Values;
  /** A value near the mean that is taken off every value without rounding, or 0 */
  c: number;
  /** The largest |x - c| */
  size: number;
  grid: number;
  /** x - c + cut - cut rounds to the grid */
  cut: number;
}

/** A double-double sum and a bound on its error */
export interface Bounded {
  s: DD;
  lost: number;
}

/**
 * Where to cut the values of x so that the sums of a and of a^2 (and of a a' with another variable) are exact: a is a
 * multiple of grid, and n size^2 at most 2^53 grid^2. c is taken off where that is exact (every value within a factor
 * of 2 of it, Sterbenz). undefined for a value that is not a finite number, constant data and extreme magnitudes
 */
export function cutOf(x: Values): Cut | undefined {
  const n = x.length;
  if (n > 2 ** 22) return undefined;
  const end = n - (n % LANES);
"""
out += ind(lanes("let lo@ = Infinity;\n") + lanes("let hi@ = -Infinity;\n") + zero("s") + "for (let i = 0; i < end; i += LANES) {\n"
 + ind(read([("v", "x")]) + FINITE + lanes("if (v@ < lo@) lo@ = v@;\nif (v@ > hi@) hi@ = v@;\ns@ += v@;\n"), 2) + "}\n"
 + "for (let i = end; i < n; i++) {\n  const v = x[i]!;\n  if (!Number.isFinite(v)) return undefined;\n  lo0 = Math.min(lo0, v);\n  hi0 = Math.max(hi0, v);\n  s0 += v;\n}\n"
 + f"const min = Math.min({', '.join(f'lo{i}' for i in range(N))});\nconst max = Math.max({', '.join(f'hi{i}' for i in range(N))});\n"
 + f"if (min === max) return undefined;\nlet c = ({total('s')}) / n;\nif (!(c > 0 ? 2 * min >= c && max <= 2 * c : 2 * max <= c && min >= 2 * c)) c = 0;\n"
 + "const size = Math.max(max - c, c - min);\nif (!(size > 2 ** -300 && size < 2 ** 300)) return undefined;\n"
 + "const grid = 2 ** Math.ceil(Math.log2(size * Math.sqrt(n)) - 26.49);\nreturn { x, c, size, grid, cut: 1.5 * 2 ** 52 * grid };\n", 2) + "}\n"
out += """
/** The sum of x - c from the exact sum m of the a and the plain sum r of the b (for c = 0 from splitSum, more exactly) */
function sumOfCut(k: Cut, m: number, r: number): Bounded | undefined {
  const n = k.x.length;
  if (k.c !== 0) {
    // every value and c, at least |c| / 2 in size, are multiples of the last place of c / 2, and so are the b: their sum
    // is exact where it stays below 2^53 of them (a further factor of 2 for the rounding of the logarithm)
    const place = 2 ** (Math.floor(Math.log2(Math.abs(k.c))) - 54);
    return { s: ddAdd([m, 0], [r, 0]), lost: n * k.grid <= 2 ** 53 * place ? 0 : (n / LANES + 8) * 2 ** -54 * n * k.grid };
  }
  const s = splitSum(k.x);
  return s && { s: [s.hi, s.lo], lost: s.lost };
}

/**
 * The sum of the products of the deviations from the means: exact (the sum of a a') + high + low (the rest of the
 * products, the sizes of whose terms add up to at most `sizes`, cut in two at cut2) - sx sy / n
 */
function aboutMeans(kx: Cut, ky: Cut, sx: Bounded, sy: Bounded, exact: number, high: number, low: number, sizes: number, cut2: number): Bounded {
  const n = kx.x.length;
  const q = ddDivNum(ddMul(sx.s, sy.s), n);
  const s = ddAdd(ddAdd(ddAdd([exact, 0], [high, 0]), [low, 0]), [-q[0], -q[1]]);
  // two roundings of every term, the plain sum of the low parts, the sums of x and y, and the double-double steps
  const lost = 2 ** -52 * sizes + (n / LANES + 8) * n * 2 ** -106 * cut2
    + (Math.abs(sx.s[0]) * sy.lost + Math.abs(sy.s[0]) * sx.lost + sx.lost * sy.lost) / n + n * kx.size * ky.size * 2 ** -98;
  return { s, lost: lost * (1 + 2 ** -20) };
}

/** A power of 2 of at least 4 n t, for the second cut */
const secondCut = (n: number, t: number): number => 2 ** (Math.ceil(Math.log2(2 * n * t)) + 1);

/**
 * The sum of x - c, that of the squared deviations from the mean, (a + b)^2 = a^2 + b (x - c + a), and the exact sum
 * `squares` of the a^2, which bounds that of the sizes: sum |a| <= sqrt(n sum a^2)
 */
export function splitSquares(k: Cut): { sum: Bounded; ss: Bounded; squares: number } | undefined {
  const { x } = k;
  const n = x.length;
  const t = 1.01 * k.grid * k.size;
  const cut2 = secondCut(n, t);
"""
SQ2 = cutd("v", "", "k") + "q@ += a@ * a@;\n" + sums("") + "const t@ = b@ * (d@ + a@);\n" + low("t", "cut2")
SQ2 = SQ2.replace("k.cut", "cut").replace("k.c;", "c;")
out += ind("const { c, cut } = k;\n" + zero("q", "m", "r", "th", "tl") + loop("x", [("v", "x")], [SQ2])
 + f"const sum = sumOfCut(k, {total('m')}, {total('r')});\nif (sum === undefined) return undefined;\n"
 + f"const squares = {total('q')};\nconst sizes = (k.grid / 2) * (2 * Math.sqrt(n * squares) + (n * k.grid) / 2);\nreturn {{ sum, ss: aboutMeans(k, k, sum, sum, squares, {total('th')}, {total('tl')}, sizes, cut2), squares }};\n", 2) + "}\n"
out += """
/** The sum of the products of the deviations of two variables, a a' + (b (y - c') + a b'), with their sums and sums of a^2 */
export function splitProducts(kx: Cut, ky: Cut, sx: Bounded, sy: Bounded, xx: number, yy: number): Bounded {
  const { x, c: xc, cut: xcut } = kx;
  const { x: y, c: yc, cut: ycut } = ky;
  const n = x.length;
  const t = 0.51 * (kx.grid * ky.size + ky.grid * kx.size);
  const cut2 = secondCut(n, t);
"""
PR2 = (cutd("v", "x", "X") + cutd("w", "y", "Y")).replace("X.cut", "xcut").replace("X.c;", "xc;").replace("Y.cut", "ycut").replace("Y.c;", "yc;")
PR2 += "q@ += xa@ * ya@;\nconst t@ = xb@ * yd@ + xa@ * yb@;\n" + low("t", "cut2")
out += ind(zero("q", "th", "tl") + loop("x", [("v", "x"), ("w", "y")], [PR2])
 + f"const sizes = (kx.grid / 2) * (Math.sqrt(n * yy) + (n * ky.grid) / 2) + (ky.grid / 2) * Math.sqrt(n * xx);\nreturn aboutMeans(kx, ky, sx, sy, {total('q')}, {total('th')}, {total('tl')}, sizes, cut2);\n", 2) + "}\n"
open(sys.argv[1] if len(sys.argv) > 1 else "src/internal/lanes.ts", "w").write(out)
