"""Exact and high-precision references for the descriptive statistics (G3 of the clean-room rewrite of 2026-12,
experiments/precleanroom-log.md), from the exact doubles of the inputs, for deciding the differences between the old
and new code. Reads the differences JSON of scripts/precleanroom-diff.ts and the vectors of
test/helpers/precleanroomCases.ts (VECS, as bits), and prints per difference the reference and the errors of old and new
in units of the reference's ulp.

    npx tsx -e 'import {VECS} from "./test/helpers/precleanroomCases.ts"; import {writeFileSync} from "node:fs";
      writeFileSync(process.argv[1], JSON.stringify(VECS.map(v => v.map(x => Buffer.from(new Float64Array([x]).buffer).reverse().toString("hex")))))' vecs.json
    uv run --with mpmath python scripts/mpmath/precleanroom_g3.py <differences.json> <vecs.json> [name filter]
"""
import json, math, struct, sys
from fractions import Fraction as F
import mpmath as mp

mp.mp.dps = 120


def h(s):
    if s == "NaN":
        return math.nan
    return struct.unpack(">d", bytes.fromhex(s))[0]


def num(s):
    """a number of the differences JSON (String of a double), or the JSON text of a non-number"""
    try:
        return float(s)
    except ValueError:
        return s


def ulps(v, ref):
    """|v - ref| in units of the ulp of ref (rounded to double)"""
    if isinstance(v, str) or not math.isfinite(v) or ref is None:
        return None
    r = float(ref)
    if r == 0:
        return 0 if v == 0 else math.inf
    u = math.ulp(r)
    return float(abs(mp.mpf(v) - mp.mpf(ref)) / u) if not isinstance(ref, F) else float(abs(F(v) - ref) / F(u))


def weights(v, wi):
    n = len(v)
    fam = [
        [1.0] * n,
        [float(j) for j in range(n)],
        [0.0 if j % 2 == 0 else 2.5 for j in range(n)],
        [math.nan if j == 0 else 1.0 for j in range(n)],
        [-1.0 if j == 0 else 1e300 for j in range(n)],
        [1e-320] * n,
        [1.0],
    ]
    return fam[wi]


def weighted_mean(v, w, narm):
    num, den = F(0), F(0)
    for x, t in zip(v, w):
        if narm and math.isnan(x):
            continue
        if not math.isfinite(t) or (t != 0 and not math.isfinite(x)):
            return None
        den += F(t)
        if t != 0:
            num += F(x) * F(t)
    return None if den == 0 else num / den


def finite(v):
    return [x for x in v if not math.isnan(x)]


def moments(v):
    n = len(v)
    m = sum(F(x) for x in v) / n
    return n, [sum((F(x) - m) ** k for x in v) / n for k in (2, 3, 4)]


def skewness(v, typ):
    n, (m2, m3, _) = moments(v)
    g1 = mp.mpf(m3.numerator) / m3.denominator / (mp.mpf(m2.numerator) / m2.denominator) ** mp.mpf(1.5)
    if typ == 1:
        return g1
    if typ == 2:
        return g1 * mp.sqrt(n * (n - 1)) / (n - 2)
    return g1 * (mp.mpf(n - 1) / n) ** mp.mpf(1.5)


def kurtosis(v, typ):
    n, (m2, _, m4) = moments(v)
    g2 = m4 / m2**2 - 3
    if typ == 1:
        return g2
    if typ == 2:
        return ((n + 1) * g2 + 6) * (n - 1) / ((n - 2) * (n - 3))
    return (g2 + 3) * F(n - 1, n) ** 2 - 3


def mpf(q):
    return mp.mpf(q.numerator) / q.denominator if isinstance(q, F) else q


def reference(name, vecs):
    parts = name.split(" ")
    if parts[0] in ("skewness", "kurtosis", "geometricMean", "cv", "meanAD"):
        v = vecs[int(parts[1][1:])]
        if any(math.isinf(x) for x in v) or ("NaN" not in parts[2] and parts[0] in ("geometricMean", "cv") and "true" not in parts[2] and any(math.isnan(x) for x in v)):
            return None
        v = finite(v)
        if parts[0] == "skewness":
            return skewness(v, 3 if parts[2] == "undefined" else int(parts[2]))
        if parts[0] == "kurtosis":
            return kurtosis(v, 3 if parts[2] == "undefined" else int(parts[2]))
        if parts[0] == "geometricMean":
            if any(x <= 0 for x in v):
                return None
            return mp.exp(mp.fsum(mp.log(mp.mpf(x)) for x in v) / len(v))
        if parts[0] == "cv":
            n = len(v)
            m = sum(F(x) for x in v) / n
            r = mp.sqrt(mpf(sum((F(x) - m) ** 2 for x in v) / (n - 1))) / mpf(m)
            if parts[-1] == "true":
                r = r * (1 - mp.mpf(1) / (4 * (n - 1)) + r * r / n + mp.mpf(1) / (2 * (n - 1) ** 2))
            return r
        if parts[0] == "meanAD":
            n = len(v)
            c = parts[2]
            if c in ("undefined", "mean"):
                cc = sum(F(x) for x in v) / n
            elif c == "median":
                s = sorted(v)
                cc = F(s[n // 2]) if n % 2 else (F(s[n // 2 - 1]) + F(s[n // 2])) / 2
            else:
                cc = F(float(c))
            return sum(abs(F(x) - cc) for x in v) / n
    if parts[0] == "weightedMean":
        v = vecs[int(parts[1][1:])]
        w = weights(v, int(parts[2][1:]))
        if len(w) != len(v):
            return None
        return weighted_mean(v, w, "true" in parts[3])
    return None


def main():
    diffs = json.load(open(sys.argv[1]))
    vecs = [[h(s) for s in v] for v in json.load(open(sys.argv[2]))]
    filt = sys.argv[3] if len(sys.argv) > 3 else ""
    counts = {}
    for d in diffs:
        if filt not in d["name"]:
            continue
        ref = reference(d["name"], vecs) if d["field"] == "" else None
        if ref is not None and not isinstance(ref, F):
            ref = F(mp.nstr(ref, 60)) if mp.isfinite(ref) else None
        old, new = num(d["old"]), num(d["new"])
        eo, en = ulps(old, ref), ulps(new, ref)
        verdict = "no reference" if ref is None else ("correctly rounded" if en is not None and en <= 0.5 else ("not worse" if en is not None and eo is not None and en <= eo else "check"))
        counts[verdict] = counts.get(verdict, 0) + 1
        if verdict == "check":
            print(d["name"], d["field"], old, new, float(ref) if ref is not None else None, eo, en)
    print(counts)


main()
