# The places in src that add a warning (Warnings.add / warnings.push / warn(...) / a warnings array literal), with the
# text or template, for the audit of 1.47.0 A (multilingual warnings). Usage: python3 warning-inventory.py src > out.json
import json, os, re, sys
root = sys.argv[1]
CALL = re.compile(r'(?:\b(?:warnings?|w|sink|warn(?:ings)?List)\.add|warnings\.push|\bwarn|\bpushWarning|\baddWarning)\(\s*(?P<arg>"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`|\'(?:[^\'\\]|\\.)*\'|[A-Za-z_$][\w$.]*)')
FUNC = re.compile(r'^export function ([A-Za-z_$][\w$]*)|^function ([A-Za-z_$][\w$]*)')
out = []
for dirpath, _, files in os.walk(root):
    for f in sorted(files):
        if not f.endswith(".ts"): continue
        path = os.path.join(dirpath, f)
        fn = None
        for i, line in enumerate(open(path, encoding="utf-8"), 1):
            m = FUNC.match(line)
            if m: fn = m.group(1) or m.group(2)
            for c in CALL.finditer(line):
                arg = c.group("arg")
                kind = "literal" if arg[0] in "\"'" else "template" if arg[0] == "`" else "variable"
                text = arg[1:-1] if kind != "variable" else arg
                out.append({"file": os.path.relpath(path, os.path.dirname(root)), "line": i, "function": fn, "kind": kind, "text": text})
json.dump(out, sys.stdout, ensure_ascii=False, indent=0)
sys.stderr.write(f"{len(out)} places: " + ", ".join(f"{k} {sum(1 for o in out if o['kind'] == k)}" for k in ("literal", "template", "variable")) + f"; distinct texts {len({o['text'] for o in out if o['kind'] != 'variable'})}\n")
