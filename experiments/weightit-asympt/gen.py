# writes r1.R, r2.R and r3.R: the data of data.csv as R vectors, put into body1.R, body2.R and body3.R (a script for R may not read files: scripts/r-experiment-check.mjs)
import csv,sys,os
h=os.path.dirname(os.path.abspath(__file__))
rows=list(csv.DictReader(open(h+"/data.csv")))
num=lambda k: k not in("sex","diabetes")
out=["d <- data.frame("]
cols=list(rows[0])
out.append(",\n".join("  %s = c(%s)"%(k,", ".join(r[k] if num(k) else '"%s"'%r[k] for r in rows)) for k in cols)+")")
for b,o in(("body1.R","r1.R"),("body2.R","r2.R"),("body3.R","r3.R")):
    head,rest=open(h+"/"+b).read().split("## DATA\n")
    open(h+"/"+o,"w").write(head+"\n".join(out)+"\n"+rest)
