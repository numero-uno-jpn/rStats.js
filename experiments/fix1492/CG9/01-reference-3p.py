# The p values of Mauchly's test that R (4.6.2) gives with 3k in the third term of the expansion, made again with 3p.
# For each expected value the dimensions (p, n, k) are found by reproducing R's own number with 3k to 1e-11; the value
# with 3p is then computed at the reference W with 40 digits. Run: uv run --offline --with mpmath python <this file>
import json
from mpmath import mp, mpf, log, gammainc
mp.dps = 40
up = lambda q, f: gammainc(mpf(f)/2, mpf(q)/2, mp.inf, regularized=True)
def P(W, p, n, third):
    rho = 1 - mpf(2*p*p+p+2)/(6*p*n)
    w2 = mpf((p+2)*(p-1)*(p-2)*(2*p**3+6*p*p+3*third+2))/(288*(n*p*rho)**2)
    z = -n*rho*log(W); f = p*(p+1)//2-1
    return up(z, f) + w2*(up(z, f+4)-up(z, f))
def find(W, r):
    hits = [(p, n, k) for p in range(3, 13) for n in range(p, 60) if 6*p*n > 2*p*p+p+2 for k in range(p+1, 21) if abs(P(W, p, n, k)/r-1) < mpf(10)**-11]
    assert len(hits) == 1, hits
    return hits[0]
done = {}
def new(W, r):
    if (W, r) not in done:
        mp.dps = 18; h = find(mpf(W), mpf(r)); mp.dps = 40
        done[(W, r)] = (h, mp.nstr(P(mpf(W), h[0], h[1], h[0]), 18))
    return done[(W, r)]
c = json.load(open("test/fixtures/mauchlyTest.json"))["cases"]
for i in (1, 3, 4, 5, 6):
    r = c[i]["reference"]; print("mauchlyTest", i, *new(r["statistic"], r["pValue"]))
c = json.load(open("test/fixtures/aovEz.json"))["cases"]
rows = {10: ["W", "G:W"], 11: ["W", "G:W"], 12: ["W", "G:W"], 19: ["W"], 20: ["W"]}
hp = ["hour", "treatment:hour", "gender:hour", "treatment:gender:hour", "phase:hour", "treatment:phase:hour", "gender:phase:hour", "treatment:gender:phase:hour"]
for i in (10, 11, 12, 19, 20, 21, 22):
    t = c[i]["reference"]["sphericity"]
    for nm, (W, r) in zip(t["rowNames"], t["table"]):
        if nm in rows.get(i, hp): print("aovEz", i, nm, *new(W, r))
