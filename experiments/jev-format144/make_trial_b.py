# The trial of question (b) (1.44.2): the English output against a JSON summary of the value. 60 values (one per
# function, seed 2), each clean, with one changed number and with two numbers swapped in the output (180 items).
import json, random, re
rows = [json.loads(l) for l in open("values.jsonl")]
rng = random.Random(2)
byfn = {}
for r in rows: byfn.setdefault(r["id"].split("#")[0], []).append(r)
fns = sorted(byfn); rng.shuffle(fns)
NUM = re.compile(r"(?<![\w.])-?\d+\.\d+(?:e[-+]?\d+)?")
def change_number(t):
    ms = list(NUM.finditer(t))
    if not ms: return None
    m = rng.choice(ms); s = m.group(0); j = s.index(".") + 1
    if j >= len(s) or not s[j].isdigit(): return None
    return t[:m.start()] + s[:j] + str((int(s[j]) + rng.randint(2, 7)) % 10) + s[j + 1:] + t[m.end():]
def swap_numbers(t):
    ms = list(NUM.finditer(t)); ms = [m for k, m in enumerate(ms) if m.group(0) not in [x.group(0) for x in ms[:k]]]
    if len(ms) < 2: return None
    a, b = sorted(rng.sample(ms, 2), key=lambda m: m.start())
    return t[:a.start()] + b.group(0) + t[a.end():b.start()] + a.group(0) + t[b.end():]
items = []
for f in fns:
    r = rng.choice(byfn[f])
    if len(r["value"]) > 3000: continue
    c, s = change_number(r["en"]), swap_numbers(r["en"])
    if c is None or s is None: continue
    for kind, text in [("clean", r["en"]), ("number", c), ("swap", s)]:
        items.append({"id": f'{r["id"]}|{kind}', "kind": kind, "value": r["value"], "text": text})
    if len(items) >= 180: break
open("trial-b.jsonl", "w").write("".join(json.dumps(i, ensure_ascii=False) + "\n" for i in items))
print(len(items))
