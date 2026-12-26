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
import { ddAdd, SPLITTER, type DD } from "../special/dd.js";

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
open(sys.argv[1] if len(sys.argv) > 1 else "src/internal/lanes.ts", "w").write(out)
