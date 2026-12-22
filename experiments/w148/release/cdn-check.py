# After the npm approval only (a 404 fetched before it stays in jsDelivr's cache): python3 -I cdn-check.py X.Y.Z
# Every dist/*.js entry and every file they import, 8 at a time; exits 1 if one is not 200.
import json, re, subprocess, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
V = sys.argv[1]; base = f"https://cdn.jsdelivr.net/npm/@numero-uno-jpn/rstats@{V}/"
flat = json.load(urllib.request.urlopen(f"https://data.jsdelivr.com/v1/packages/npm/@numero-uno-jpn/rstats@{V}?structure=flat", timeout=30))
files = [f["name"].lstrip("/") for f in flat["files"]]
entries = [f for f in files if re.fullmatch(r"dist/[^/]+\.js", f)]

def fetch(f):
    r = subprocess.run(["curl", "-s", "-m", "15", "-o", "-", "-w", "\n%{http_code}", base + f], capture_output=True, text=True)
    body, code = r.stdout.rsplit("\n", 1) if "\n" in r.stdout else ("", r.stdout)
    if code != "200": return f, code or f"curl exit {r.returncode}", []
    d, deps = f.rsplit("/", 1)[0], []
    for m in re.finditer(r'(?:from|import)\s*\(?\s*["\'](\.{1,2}/[^"\']+\.js)["\']', body):
        parts = d.split("/")
        for seg in m.group(1).split("/"):
            if seg == "..": parts.pop()
            elif seg != ".": parts.append(seg)
        deps.append("/".join(parts))
    return f, code, deps

seen, wave, bad = set(entries), entries, []
with ThreadPoolExecutor(8) as pool:
    while wave:
        found = set()
        for f, code, deps in pool.map(fetch, wave):
            if code != "200": bad.append((f, code))
            found.update(deps)
        wave = sorted(found - seen); seen |= found
print(f"entries {len(entries)}, files fetched {len(seen)}, not 200: {len(bad)}")
for b in bad[:20]: print(" ", b)
sys.exit(bool(bad))
