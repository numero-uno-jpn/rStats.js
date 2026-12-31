import json,re,bisect
src=open("/private/tmp/claude-501/s/181374235427/scratchpad/stack/b1/fixed.mjs",encoding="utf8").read().encode("utf-16-le"); L=len(src)//2; text=src.decode("utf-16-le")
import array
cov=bytearray(L)  # 1 = run by some part
fn={}
for p in range(4):
    d=json.load(open(f"cov{p}.json")); c=bytearray(L)
    for f in d["f"]:
        for r in f["ranges"]:
            a,b=r["startOffset"],r["endOffset"]; c[a:b]=(b"\1" if r["count"] else b"\0")*(b-a)
        fr=f["ranges"][0]; k=(fr["startOffset"],fr["endOffset"]); fn[k]=(f["functionName"],fn.get(k,(0,0))[1]+fr["count"])
    cov=bytearray(x|y for x,y in zip(cov,c))
# (V8 counts UTF-16 units; the text is the same when there are no surrogate pairs)
marks=[(m.start(),m.group(1)) for m in re.finditer(r"^// (?:\S*/)?src/(\S+\.[jt]s)$",text,re.M)]; pos=[m[0] for m in marks]
per={}; gaps=[]
for (a,b),(name,cnt) in fn.items():
    if not cnt or not name: continue
    i=bisect.bisect(pos,a)-1
    f='-'; un=cov[a:b].count(0); per.setdefault(f,[0,0]); 
    gaps.append((un,b-a,f,name,a))
files={}
for i,(p0,f) in enumerate(marks):
    e=marks[i+1][0] if i+1<len(marks) else L; files[f]=files.get(f,0)+cov[p0:e].count(1); files[f+"|n"]=files.get(f+"|n",0)+e-p0
gaps.sort(reverse=True); json.dump(gaps[:400],open("gaps.json","w"))
print("functions run",sum(1 for v in fn.values() if v[1]),"of",len(fn))
seen=0
for un,n,f,name,a in gaps:
    if f.startswith(("format","rcode","locale")): continue
    print(f"{un:6d}/{n:6d} {f} {name}"); seen+=1
    if seen>110: break
