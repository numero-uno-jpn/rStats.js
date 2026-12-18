# Compares two probe outputs (R's .txt and rStats.js's) block by block: the numbers of the lines with the same key,
# relative tolerance 1e-6 (absolute below 1; 1e-4 for tau2's line). Usage: cmp.py r.txt ours.txt
import sys, re
def parse(path):
    blocks = {}; cur = None
    for line in open(path):
        line = line.rstrip("\n")
        if line.startswith("== "):
            cur = line[3:].strip(); blocks[cur] = {}; continue
        if cur is None: continue
        parts = line.split()
        if not parts: continue
        key = parts[0]
        if key in ("ERROR:", "WARNINGS:"):
            blocks[cur][key] = line; continue
        if key == "k":
            blocks[cur]["k"] = parts[1]; blocks[cur]["k.all"] = parts[3] if len(parts) > 3 else None; continue
        nums = []
        for p in parts[1:]:
            if p in ("Q", "I2"): nums.append(p); continue
            try: nums.append(float(p.replace("Inf", "inf")))
            except ValueError: nums.append(p)
        blocks[cur][key] = nums
    return blocks
r, o = parse(sys.argv[1]), parse(sys.argv[2])
for label, rb in r.items():
    ob = o.get(label)
    if ob is None: continue
    issues = []
    for key, rv in rb.items():
        ov = ob.get(key)
        if key in ("ERROR:", "WARNINGS:"):
            if ov != rv: issues.append(f"{key} R[{rv}] ours[{ov}]")
            continue
        if isinstance(rv, str) or rv is None:
            if rv != ov: issues.append(f"{key} R {rv} ours {ov}")
            continue
        if ov is None: issues.append(f"{key} missing in ours"); continue
        if len(rv) != len(ov): issues.append(f"{key} lengths {len(rv)} {len(ov)}"); continue
        tol = 1e-4 if key == "tau2" else 1e-6
        for a, b in zip(rv, ov):
            if isinstance(a, str) or isinstance(b, str):
                if str(a) != str(b) and not (str(a) in ("NA", "NaN") and str(b) in ("NA", "NaN")): issues.append(f"{key} {a} vs {b}")
                continue
            if a != a and b != b: continue
            if a == b: continue
            if abs(a - b) > tol * max(1, abs(a)): issues.append(f"{key} R {a} ours {b}")
    for key in ob:
        if key in ("ERROR:", "WARNINGS:") and key not in rb: issues.append(f"{key} ours only [{ob[key]}]")
    if issues: print("##", label); [print("  ", i) for i in issues]
