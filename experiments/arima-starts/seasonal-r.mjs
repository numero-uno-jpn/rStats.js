// node seasonal-r.mjs <dir> <files of seasonal-again.ts...>: the series and estimates for seasonal-r.R
import { readFileSync, writeFileSync } from "node:fs";
const [dir, ...files] = process.argv.slice(2), rows = files.flatMap((f) => JSON.parse(readFileSync(f, "utf8"))).filter((e) => e.coef && e.old !== null);
writeFileSync(`${dir}/data.csv`, "id,period,p,d,q,P,D,Q,old,now,y\n" + rows.flatMap((e, i) => e.y.map((v) => [i, e.m, ...e.order, ...e.seasonal, e.old, e.now, v].join())).join("\n") + "\n");
writeFileSync(`${dir}/coef.csv`, "id,value\n" + rows.flatMap((e, i) => e.coef.map((v) => `${i},${v}`)).join("\n") + "\n");
console.log(rows.length, "series");
