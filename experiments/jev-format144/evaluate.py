import json, sys
items = {json.loads(l)["id"]: json.loads(l) for l in open(sys.argv[1])}
ans = {}
for l in open(sys.argv[2]):
    j = json.loads(l)
    if "answers" in j: ans[j["id"]] = j
print("answered", len(ans), "of", len(items), "errors", sum(1 for l in open(sys.argv[2]) if '"error"' in l))
tok = sum(a["usage"]["input_tokens"] for a in ans.values()); out = sum(a["usage"]["output_tokens"] for a in ans.values())
print("tokens in", tok, "out", out)
def auc(pos, neg):
    # probability that an erroneous item gets a lower probability than a clean one (ties half)
    s = 0
    for p in pos:
        for n in neg: s += 1 if p < n else 0.5 if p == n else 0
    return s / (len(pos) * len(neg)) if pos and neg else float("nan")
Q = ["same_content", "translated", "natural"]
clean = [i for i in ans if items[i]["kind"] == "clean"]
print("kind      n   " + "  ".join(f"{q:>13}" for q in Q) + "        min")
for kind in ["number", "english", "swap"]:
    bad = [i for i in ans if items[i]["kind"] == kind]
    row = [auc([ans[i]["answers"][q] for i in bad], [ans[i]["answers"][q] for i in clean]) for q in Q]
    mn = auc([min(ans[i]["answers"].values()) for i in bad], [min(ans[i]["answers"].values()) for i in clean])
    print(f"{kind:8} {len(bad):4}   " + "  ".join(f"{v:13.2f}" for v in row) + f"  {mn:9.2f}")
# per locale, all kinds, the min of the questions
print("per locale (min of the questions):", {loc: round(auc([min(ans[i]["answers"].values()) for i in ans if items[i]["kind"] != "clean" and items[i]["loc"] == loc], [min(ans[i]["answers"].values()) for i in clean if items[i]["loc"] == loc]), 2) for loc in ["ja","zh","ko","es","de","fr","pt"]})
