import re, sys, pathlib
root = pathlib.Path(sys.argv[1]); tmp = pathlib.Path(sys.argv[2])
def items(p):
    t = (root / p).read_text()
    t = re.sub(r'^#.*\n+', '', t)          # drop a heading line
    out, cur = [], None
    for line in t.splitlines():
        if line.startswith('- '):
            cur = [line]; out.append(cur)
        elif cur is not None and line.strip():
            cur.append(line)
    return ['\n'.join(c) for c in out]
w1 = items('experiments/w147/w1num/changelog-lines.md')
w1b = items('experiments/w147/w1num2/changelog-lines.md')
w3 = items('experiments/w147/w3/changelog-lines.md')
w4 = items('experiments/w147/w4/changelog-lines.md')
w5 = items('experiments/w147/w5/changelog-lines.md')
take = lambda L, pre: [x for x in L if x.startswith(pre)]
meta = take(w1b, '- `metagen`'); lm = take(w1, '- `lm` and')
nls = take(w1, '- `nls`') + take(w1, '- `geeglm` gives') + take(w1b, '- `geeglm`')
gaps = take(w4, '- Comparisons with R'); diffs4 = take(w4, '- Differences from R')
used = set(meta + lm + nls + gaps + diffs4)
rest = [x for x in w1 + w1b + w3 + w4 if x not in used]
h = (tmp / 'head.md').read_text()
h = h.replace('@@W1NUM2_META@@', '\n'.join(meta)).replace('@@NLS_GEE@@', '\n'.join(nls))
h = h.replace('@@LM_SPEED@@', '\n'.join(lm)).replace('@@REST@@', '\n'.join(rest))
h = h.replace('@@DIFFS@@', '\n'.join(gaps + diffs4)).replace('@@REPO@@', '\n'.join(w5))
cl = (root / 'CHANGELOG.md').read_text()
a = cl.index('## 1.47.0 - '); b = cl.index('## 1.46.0 - 2026-12-17')
(root / 'CHANGELOG.md').write_text(cl[:a] + h.rstrip('\n') + '\n\n' + cl[b:])
print(len(meta), len(lm), len(nls), len(gaps), len(diffs4), len(rest), len(w5))
