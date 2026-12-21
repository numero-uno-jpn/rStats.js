# The trial set for the Jev check of /format: clean pairs (English, locale) and pairs with one injected error, labelled.
import json, random, re, sys
rows = [json.loads(l) for l in open("corpus.jsonl")]
LOCS = ["ja", "zh", "ko", "es", "de", "fr", "pt"]
rng = random.Random(1)
byfn = {}
for r in rows: byfn.setdefault(r["fn"], []).append(r)
fns = sorted(byfn); rng.shuffle(fns)
picked = [rng.choice(byfn[f]) for f in fns[:60]]
NUM = re.compile(r"(?<![\w.])-?\d+\.\d+(?:e[-+]?\d+)?")

def change_number(t):
    ms = [m for m in NUM.finditer(t)]
    if not ms: return None
    m = rng.choice(ms); s = m.group(0)
    d = [i for i, c in enumerate(s) if c.isdigit()]
    i = d[min(len(d) - 1, rng.randrange(len(d)))] if d else None
    # a different digit at a significant place: the first digit after the point
    j = s.index(".") + 1 if "." in s and s.index(".") + 1 < len(s) else i
    new = s[:j] + str((int(s[j]) + rng.randint(2, 7)) % 10) + s[j + 1:]
    return t[:m.start()] + new + t[m.end():]

def swap_numbers(t):
    ms = [m for m in NUM.finditer(t)]
    ms = [m for k, m in enumerate(ms) if m.group(0) not in [x.group(0) for x in ms[:k]]]
    if len(ms) < 2: return None
    a, b = sorted(rng.sample(ms, 2), key=lambda m: m.start())
    return t[:a.start()] + b.group(0) + t[a.end():b.start()] + a.group(0) + t[b.end():]

def english_line(t, en):
    tl, el = t.split("\n"), en.split("\n")
    if len(tl) != len(el): return None
    ws = lambda x: re.sub(r"\s+", " ", x).strip()
    cand = [k for k in range(len(tl)) if ws(tl[k]) != ws(el[k]) and re.search(r"[A-Za-z]{4,}", el[k])]
    if not cand: return None
    k = rng.choice(cand); tl[k] = el[k]
    return "\n".join(tl)

MUT = [("number", change_number), ("english", None), ("swap", swap_numbers)]
items = []
n = 0
for r in picked:
    for loc in LOCS:
        t = r[loc]
        items.append({"id": f"{r['id']}|{loc}|clean", "fn": r["fn"], "loc": loc, "kind": "clean", "en": r["en"], "text": t})
        kind, f = MUT[n % 3]; n += 1
        bad = english_line(t, r["en"]) if kind == "english" else f(t)
        if bad is None:
            for k2, f2 in MUT:
                bad = english_line(t, r["en"]) if k2 == "english" else f2(t)
                if bad is not None and bad != t: kind = k2; break
        if bad is not None and bad != t:
            items.append({"id": f"{r['id']}|{loc}|{kind}", "fn": r["fn"], "loc": loc, "kind": kind, "en": r["en"], "text": bad})
with open("trial.jsonl", "w") as o:
    for it in items: o.write(json.dumps(it, ensure_ascii=False) + "\n")
from collections import Counter
print(len(items), Counter(i["kind"] for i in items))
