import itertools, math
rows = [("a3","b2","c1","d1"),("a2","b1","c1","d2"),("a2","b2","c1","d2"),("a1","b1","c2","d1"),("a3","b2","c1","d2")]
cats = ["a1","a2","a3","b1","b2","c1","c2","d1","d2"]
burt = {x:{y:sum(1 for r in rows if x in r and y in r) for y in cats} for x in cats}
std = {"b1":(1.2247448713915885,1.2247448713915903),"b2":(-0.8164965809277259,-0.8164965809277271),"d1":(1.2247448713915905,-1.2247448713915887),"d2":(-0.8164965809277271,0.8164965809277257)}
act = ["b1","b2","d1","d2"]
Rp = {"a1":(0.20412414523193162,1.0206207261596574),"a2":(-0.8164965809277257,-0.27216552697590907),"a3":(1.2247448713915892,-1.2247448713915885),"c1":(2.7755575615628914e-16,-0.65319726474218087),"c2":(0.20412414523193162,1.0206207261596574)}
for s in ["a1","a2","a3","c1","c2"]:
    full=[burt[s][c] for c in cats]; nj=burt[s][s]
    hits=[]
    for pos in itertools.permutations(range(9),4):
        prof=[full[p] for p in pos]
        for div in (nj, 2*nj, sum(prof) or 1, 4*nj):
            v=[sum(prof[k]*std[act[k]][d] for k in range(4))/div for d in range(2)]
            if all(abs(v[d]-Rp[s][d])<1e-9 for d in range(2)): hits.append(([cats[p] for p in pos],div))
    print(s, full, nj, hits[:6])
