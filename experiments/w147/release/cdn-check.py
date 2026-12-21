import json, re, subprocess, sys, urllib.request
V = sys.argv[1]; base = f"https://cdn.jsdelivr.net/npm/@numero-uno-jpn/rstats@{V}/"
flat = json.load(urllib.request.urlopen(f"https://data.jsdelivr.com/v1/packages/npm/@numero-uno-jpn/rstats@{V}?structure=flat", timeout=30))
files = [f["name"].lstrip("/") for f in flat["files"]]
entries = [f for f in files if re.fullmatch(r"dist/[^/]+\.js", f)]
seen, todo, bad = set(), list(entries), []
while todo:
    f = todo.pop()
    if f in seen: continue
    seen.add(f)
    r = subprocess.run(["curl", "-s", "-m", "15", "-o", "-", "-w", "\n%{http_code}", base + f], capture_output=True, text=True)
    body, code = r.stdout.rsplit("\n", 1) if "\n" in r.stdout else ("", r.stdout)
    if code != "200": bad.append((f, code or f"curl exit {r.returncode}")); continue
    d = f.rsplit("/", 1)[0]
    for m in re.finditer(r'(?:from|import)\s*\(?\s*["\'](\.{1,2}/[^"\']+\.js)["\']', body):
        p = m.group(1); parts = d.split("/")
        for seg in p.split("/"):
            if seg == "..": parts.pop()
            elif seg != ".": parts.append(seg)
        todo.append("/".join(parts))
print(f"entries {len(entries)}, files fetched {len(seen)}, not 200: {len(bad)}")
for b in bad[:20]: print(" ", b)
