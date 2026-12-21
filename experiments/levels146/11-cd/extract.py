# Extract, per area, (1) the inputs of every overload (arguments and options) and (2) the error conditions, as compact
# JSON for ChatGPT to read. Usage: python3 extract.py <spec/rstats-cs> <outdir>
import json, glob, os, sys
spec, out = sys.argv[1], sys.argv[2]
os.makedirs(f"{out}/inputs", exist_ok=True); os.makedirs(f"{out}/conditions", exist_ok=True)
def trunc(s, n=400):
    s = json.dumps(s, ensure_ascii=False, separators=(",", ":")) if not isinstance(s, str) else s
    return s if len(s) <= n else s[:n] + "…"
by_area_in, by_area_c = {}, {}
tot_in = tot_c = 0
for f in sorted(glob.glob(f"{spec}/functions/*/*.json")):
    d = json.load(open(f)); fn = d["function"]["name"]; area = os.path.basename(os.path.dirname(f))
    rel = os.path.relpath(f, spec)
    ovs = []
    for ov in d["contract"]["overloads"]:
        args = []
        for a in ov.get("arguments", []):
            e = {k: a[k] for k in ("id", "type", "tsType", "required") if k in a}
            e["description"] = trunc(a.get("description", ""), 300)
            if a.get("options"):
                e["options"] = [{**{k: o[k] for k in ("id", "type", "tsType") if k in o},
                                 "description": trunc(o.get("description", ""), 200),
                                 **({"keys": o["keys"]} if "keys" in o else {}),
                                 **({"typeParameters": o["typeParameters"]} if "typeParameters" in o else {})}
                                for o in a["options"]]
            for k in ("keys", "typeParameters"):
                if k in a: e[k] = a[k]
            args.append(e); tot_in += 1 + len(e.get("options", []))
        ovs.append({"overload": ov.get("id"), "tsSignature": trunc(ov.get("tsSignature", ""), 300), "arguments": args})
    by_area_in.setdefault(area, []).append({"function": fn, "file": rel, "overloads": ovs})
    conds = []
    for i, c in enumerate(d.get("errors", {}).get("conditions", [])):
        e = {"index": i, "when": c.get("when"), "message": c.get("message"), "kind": c.get("kind")}
        if "trigger" in c: e["trigger"] = trunc(c["trigger"], 600)
        if "observedMessage" in c: e["observedMessage"] = trunc(c["observedMessage"], 200)
        p = c.get("provenance", {})
        e["triggerStatus"] = p.get("trigger") if isinstance(p, dict) else None
        conds.append(e); tot_c += 1
    if conds:
        by_area_c.setdefault(area, []).append({"function": fn, "file": rel, "overloads": [o["overload"] for o in ovs], "conditions": conds})
def write_chunks(kind, groups, limit=100_000):
    files = 0
    for area, v in groups.items():
        chunk, size, n = [], 0, 1
        def flush():
            nonlocal chunk, size, n, files
            if chunk:
                json.dump(chunk, open(f"{out}/{kind}/{area}-{n}.json", "w"), ensure_ascii=False, indent=0)
                files += 1; n += 1; chunk, size = [], 0
        for item in v:
            l = len(json.dumps(item, ensure_ascii=False))
            if size + l > limit: flush()
            chunk.append(item); size += l
        flush()
    return files
print("files", write_chunks("inputs", by_area_in), write_chunks("conditions", by_area_c))
print("inputs", tot_in, "conditions", tot_c)
