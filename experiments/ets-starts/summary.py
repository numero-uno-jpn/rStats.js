import json
O=[o for i in range(6) for o in json.load(open(f"o{i}.json"))]
sets=["now","b1","b2","g1","g2","dense"]
print("cells: series short of the best -2logLik by >0.02 / by >2; worst; ms per fit")
for sn in ["AAN","AAdN","MAN","MMN","ANA","AAA","AAdA","MAM"]:
    for ks in (["cyc"],["walk"],["level","trend"],["seas"]):
        L=[o for o in O if o["sn"]==sn and o["k"] in ks]
        if not L: continue
        r=[]
        for s in sets:
            d=[o[s][0]-min(o[q][0] for q in sets) for o in L]
            r.append(f"{sum(x>.02 for x in d)}/{sum(x>2 for x in d)} {min(max(d),999):.1f} {sum(o[s][1] for o in L)/len(L):.0f}ms")
        print(sn.ljust(5),"+".join(ks).ljust(12),len(L)," | ".join(f"{s}: {v}" for s,v in zip(sets,r)))
