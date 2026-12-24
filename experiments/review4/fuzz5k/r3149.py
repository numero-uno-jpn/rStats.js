import sys;sys.argv=['x','lo.json']
exec(open('lo.py').read().split("if __name__")[0])
import json
e=[e for e in json.load(open('lo.json')) if e['c']['id']=='loess#3149'][0];f=e['c']['frames']['d']
X=[F(v) for v in f['x']];Y=[F(v) for v in f['y']];n=8;q=6;rb=[1.0]*n
for it in range(4):
    r=[local(x,X,Y,[F(b) for b in rb],q,2) for x in X]
    print(it,'weights',[round(b,6) for b in rb],'fit',[round(v[0],4) for v in r])
    res=[abs(float(y)-v[0]) for y,v in zip(Y,r)];s=sorted(res);m=3*(s[4]+s[3])
    if it<3: rb=[(1-(u/m)**2)**2 if u<m else 0.0 for u in res]
json.dump(rb,open('rb.json','w'))
