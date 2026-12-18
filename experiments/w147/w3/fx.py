# The cases of a fuzz1351 experiment as test/helpers/fuzz.ts reads them (<area>.json with the largeN cases of
# <area>-large.json.gz put back at their positions): import fx; fx.cases("fuzz1351-numerics-interp")[143]
import json, gzip, os
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..")
FIX = os.path.join(ROOT, "test", "fixtures", "fuzz1351")
_areas = {}
def _read(path):
    return json.load(gzip.open(path) if path.endswith(".gz") else open(path))
def area(a):
    if a in _areas: return _areas[a]
    base = os.path.join(FIX, a + ".json")
    ex = _read(base if os.path.exists(base) else base + ".gz")["experiments"]
    lf = os.path.join(FIX, a + "-large.json.gz")
    if os.path.exists(lf):
        for name, part in _read(lf)["experiments"].items():
            e = ex[name]; allc = [None] * (len(e["cases"]) + len(part["cases"]))
            for p, c in zip(part["at"], part["cases"]): allc[p] = c
            it = iter(e["cases"])
            allc = [c if c is not None else next(it) for c in allc]
            ex[name] = dict(e, cases=allc)
    _areas[a] = ex
    return ex
def cases(experiment):
    a = experiment[len("fuzz1351-"):].split("-")[0]
    return area(a)[experiment]["cases"]
def rnum(v):
    """R's literal of a recorded number or vector"""
    if isinstance(v, list): return "c(" + ", ".join(rnum(x) for x in v) + ")"
    if v is None: return "NA"
    if isinstance(v, bool): return "TRUE" if v else "FALSE"
    return str(v)
