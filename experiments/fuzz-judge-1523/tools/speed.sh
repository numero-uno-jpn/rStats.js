export PATH=$HOME/.local/share/fnm/node-versions/v24.24.0/installation/bin:$PATH
S='const s=JSON.parse(require("fs").readFileSync(process.env.HOME+"/fuzz/watch1523d/state.json"));const o={};for(const k in s.functions){const f=s.functions[k];o[k]=[f.asked??0,f.notComparable??0]}process.stdout.write(JSON.stringify({o,t:require("fs").statSync(process.env.HOME+"/fuzz/watch1523d/state.json").mtimeMs}))'
A=$(node -e "$S"); sleep 75; B=$(node -e "$S")
A="$A" B="$B" node -e 'const a=JSON.parse(process.env.A),b=JSON.parse(process.env.B),m=(b.t-a.t)/6e4;let n=0,nc=0;const r=[];for(const k in b.o){const d=b.o[k][0]-(a.o[k]?.[0]??0);n+=d;nc+=b.o[k][1]-(a.o[k]?.[1]??0);r.push([k,d])}console.log("minutes",m.toFixed(2),"asked/min",Math.round(n/m),"not comparable/min",Math.round(nc/m));console.log(r.sort((x,y)=>y[1]-x[1]).slice(0,8).map(x=>x.join(" ")).join(", "))'
docker stats --no-stream --format '{{.CPUPerc}} {{.MemUsage}}' fuzz-watch
grep -E '件を試し|から.*UTC|止めた' ~/fuzz/watch1523d/report.md; grep -E '件を試し|から.*UTC' ~/fuzz/watch1523b/report.md
