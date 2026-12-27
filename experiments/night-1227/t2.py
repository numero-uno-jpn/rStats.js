exec(open("t.py").read().split("x1=D([35.9")[0])
# sr2 from rStats.js's estimates
x1=D([2011,2008,2013,2003,2011,2005,2016,2001,2013,2013,2000,2010,2009,2013,2011]);G="no unknown no no no no no unknown unknown yes yes unknown yes yes unknown".split()
t=D([5.82,2.72,1.35,2.74,1.11,3.96,.827,3.26,2.44,4.68,14.8,1.32,1.27,3.74,1.37]);s=[1,0,1,0,1,0,1,0,0,1,0,1,1,1,1];w=D([1.08,2.71,.26,.729,.198,1.88,.702,.0348,.00906,3,.0231,1.68,.588,1.62,70.2])
b0=mpf("540.9443609646414")-2010*mpf("0.2683636634649248")
r=newton([[mpf(1),x-2010]+[mpf(int(k==j)) for j in ("unknown","yes")] for x,k in zip(x1,G)],[log(v) for v in t],s,w,"l",[b0,mpf("-0.2683636634649248"),mpf("-.9519806"),mpf(".7431384"),mpf("-3.21081")]); show("sr2",r)
print("ll in time units",nstr(r[2]-sum(a*log(v) for a,v,e in zip(w,t,s) if e),14))
# cox2 breslow
x2=D([28.6,27.7,25.4,25.8,24.5,32.7,29.6,17.7,22.8,27.1,27.1]);x3=D([22.6,21.7,20.4,21.8,20.5,25.7,24.6,16.7,19.8,-977,23.1]);st=[1,0,1,1,0,1,1,1,1,0,1];tm=D([11,61,210,98,5.9,82,85,75,74,560,87])
def cox(b):
    l=mpf(0);g=matrix(2,1);I=matrix(2,2)
    for i in range(11):
        if not st[i]: continue
        R=[j for j in range(11) if tm[j]>=tm[i]];e=[exp(b[0]*(x2[j]-27)+b[1]*(x3[j]-21)) for j in R];S=sum(e)
        m=[sum(a*(x2 if k==0 else x3)[j] for a,j in zip(e,R))/S for k in (0,1)]
        X=(x2,x3); l+=b[0]*(x2[i]-27)+b[1]*(x3[i]-21)-log(S)
        for a in (0,1):
            g[a]+=X[a][i]-m[a]
            for c in (0,1): I[a,c]+=sum(q*(X[a][j]-m[a])*(X[c][j]-m[c]) for q,j in zip(e,R))/S
    return l,g,I
b=matrix(["-0.28","0.41"])
for k in range(60):
    l,g,I=cox(b);b=b+lu_solve(I,g)
l,g,I=cox(b);V=inverse(I);print("cox2",[nstr(v,14) for v in b],[nstr(sqrt(V[i,i]),12) for i in (0,1)],nstr(l,14),nstr(max(abs(v) for v in g),2))
H=mpf(0);v1=mpf(0);d=[mpf(0),mpf(0)];x0=(mpf("27.5"),mpf("21.4"))
for i in sorted(range(11),key=lambda i:tm[i]):
    R=[j for j in range(11) if tm[j]>=tm[i]]
    if st[i]:
        e=[exp(b[0]*(x2[j]-x0[0])+b[1]*(x3[j]-x0[1])) for j in R];S=sum(e);H+=1/S;v1+=1/S**2
        for k,X in enumerate((x2,x3)): d[k]+=(sum(a*(X[j]-x0[k]) for a,j in zip(e,R))/S)/S
    q=sum(d[a]*d[c]*V[a,c] for a in (0,1) for c in (0,1));print(nstr(tm[i],5),"surv",nstr(exp(-H),12),"se(H)",nstr(sqrt(v1+q),12))
