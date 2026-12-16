# 1.46.0 (b): adds `& DataUsageResult` to the return types written in place (object literals) of the functions that
# attach dataUsage at run time but did not declare it (the previous agent's note; the scaffold writes the contract
# field only when TypeScript declares it). Type only. Usage: python3 experiments/levels146/07-format/type-results.py
import re, sys
FUNCS = [("netmeasures", "src/meta/netmeta.ts"), ("netsplit", "src/meta/netmeta.ts"), ("predictRmaMv", "src/meta/rmaRobust.ts"),
         ("glmPredict", "src/models/glm.ts"), ("glmConfint", "src/models/glmConfint.ts"), ("confint", "src/models/lm.ts"),
         ("predict", "src/models/lm.ts"), ("confintRma", "src/models/metaAnalysis.ts"), ("predictRma", "src/models/metaAnalysis.ts"),
         ("regtest", "src/models/metaAnalysis.ts"), ("predictLoess", "src/smoothing/loess.ts"),
         ("checkresiduals", "src/timeseries/forecastUtils.ts"), ("dmTest", "src/timeseries/forecastUtils.ts"), ("boxTest", "src/timeseries/statsTs.ts")]
PAIRS = {"(": ")", "[": "]", "{": "}", "<": ">"}

def match(s, i):
    """index after the bracket group starting at s[i] (strings and comments skipped)"""
    stack = [PAIRS[s[i]]]
    i += 1
    while stack:
        c = s[i]
        if s.startswith("//", i): i = s.index("\n", i); continue
        if s.startswith("/*", i): i = s.index("*/", i) + 2; continue
        if c in "\"'`":
            j = i + 1
            while s[j] != c: j += 2 if s[j] == "\\" else 1
            i = j + 1; continue
        if c == "=" and s[i + 1] == ">": i += 2; continue
        if c in PAIRS: stack.append(PAIRS[c])
        elif c == stack[-1]: stack.pop()
        i += 1
    return i

def skip(s, i):
    while s[i] in " \n\t": i += 1
    return i

def type_end(s, i):
    """end of a type expression starting at s[i]"""
    while True:
        i = skip(s, i)
        if s[i] in "{([": i = match(s, i)
        else:
            m = re.compile(r'[A-Za-z_$][\w$.]*|"[^"]*"').match(s, i)
            i = m.end()
            if s[i] == "<": i = match(s, i)
        while s.startswith("[]", i): i += 2
        j = skip(s, i)
        if s[j] in "&|": i = j + 1; continue
        return i

for name, path in FUNCS:
    s = open(path).read()
    k = s.index(f"export function {name}(")
    p = match(s, s.index("(", k))
    assert s[p] == ":", name
    e = type_end(s, p + 1)
    assert s[skip(s, e)] == "{", (name, s[e:e + 40])
    if "DataUsageResult" in s[p:e]: print(f"{name}: has it"); continue
    s = s[:e] + " & DataUsageResult" + s[e:]
    if not re.search(r"import (type )?\{[^}]*\bDataUsageResult\b[^}]*\} from \"[./]*internal/dataUsage\.js\"", s):
        rel = "../internal/dataUsage.js"
        s = re.sub(r'(\nimport [^\n]*\n)', lambda m: m.group(1) + f'import type {{ DataUsageResult }} from "{rel}";\n', s, count=1)
    open(path, "w").write(s)
    print(f"{name}: {path}")
