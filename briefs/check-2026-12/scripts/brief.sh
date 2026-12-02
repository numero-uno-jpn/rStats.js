#!/bin/sh
# exported TSDoc only, examples kept short
node /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/scripts/docs.mjs "$@" | awk '
/^[0-9]+> /{ if (keep) print; keep=0; buf=""; next }
/^=== /{print; next}
{ buf = buf "\n" $0; if ($0 ~ /\*\//) { } }
{ lines[++n]=$0 }
' >/dev/null
node -e '
const fs=require("fs");
for (const f of process.argv.slice(1)) {
  const L=fs.readFileSync(f,"utf8").split("\n"); console.log("=== "+f);
  for (let i=0;i<L.length;i++){ if(!/^\s*\/\*\*/.test(L[i])) continue; let j=i; while(j<L.length&&!L[j].includes("*/")) j++;
    const decl=(L[j+1]||"").trim(); const exported=/^export /.test(decl) || /^(readonly\s+)?["\w$]+\??:/.test(decl);
    if(exported && !/@internal/.test(L.slice(i,j+1).join(" "))){ let inEx=false;
      for(let k=i;k<=j;k++){ const s=L[k].trim(); if(/^\* ```/.test(s)){inEx=!inEx; continue;} if(/^\/\*\*$|^\*\/$|^\*$/.test(s)) continue; if(/@category|@example/.test(s)) continue; console.log((k+1)+": "+s.replace(/^\/?\*+\s?/,"").replace(/\*\/$/,"")); }
      console.log((j+2)+"> "+decl.slice(0,150)); }
    i=j; }
}' "$@"
