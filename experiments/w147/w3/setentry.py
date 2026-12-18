# Sets fields of a differences entry from a JSON file of the changes (the second batch's rewrites):
#   python3 setentry.py D1425 changes.json
# changes.json: {"text": {"en": ..., "ja": ...}, "classification": ..., "evidence+": [...], "review": {...}, ...}
# A key ending in "+" appends to a list (without duplicates). The entries' files keep their formatting (2-space JSON).
import json, sys, glob
eid, path = sys.argv[1], sys.argv[2]
changes = json.load(open(path))
for f in sorted(glob.glob("differences/entries/*.json")):
    d = json.load(open(f))
    for e in d["entries"]:
        if e["id"] != eid:
            continue
        for k, v in changes.items():
            if k.endswith("+"):
                lst = e.setdefault(k[:-1], [])
                for x in v:
                    if x not in lst:
                        lst.append(x)
            elif isinstance(v, dict) and isinstance(e.get(k), dict) and k != "review":
                e[k].update(v)
            else:
                e[k] = v
        open(f, "w").write(json.dumps(d, indent=2, ensure_ascii=False) + "\n")
        print("set", eid, "in", f)
        sys.exit(0)
sys.exit(f"{eid} not found")
