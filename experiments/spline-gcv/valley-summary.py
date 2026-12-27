import json,sys,collections
C=collections.defaultdict(collections.Counter)
for d in json.load(open(sys.argv[1]+"/val/o.json")):
    j,g,r=d["js"],d["grid"],d["r"]; ok=lambda v:isinstance(v[1],(int,float)); bad=lambda v:ok(v) and v[1]>g[1]*1.002
    if d["id"][0]=="s": print(d["id"],"js",j,"R",r,"best",g); continue
    c=C[d["id"]]; c["n"]+=1; c["js not best"]+=bad(j); c["R not best"]+=bad(r); c["js=R"]+=ok(r) and abs(j[0]-r[0])<1e-2*r[0]; c["R far below grid"]+=ok(r) and r[1]<g[1]*.99; c["R error"]+=not ok(r)
    if bad(j): c["js worst +%"]=max(c["js worst +%"],round(100*(j[1]/g[1]-1)))
for k,v in C.items(): print(k,dict(v))
