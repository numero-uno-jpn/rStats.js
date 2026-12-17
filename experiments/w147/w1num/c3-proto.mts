import { aovEz } from "../../../src/models/aovEz.ts";
const id: string[] = [], g: string[] = [], t: string[] = [], y: number[] = [];
const ys = [5.1, 6.2, 4.8, 7.0, 6.1, 7.4, 5.5, 6.0, 6.9, 7.7, 8.1, 9.0, 4.2, 5.0, 5.9, 6.6, 7.1, 8.3, 5.8, 6.4, 7.2, 6.3, 7.9, 8.8];
let k = 0;
for (let s = 0; s < 8; s++) for (const tt of ["t1", "t2", "t3"]) { id.push("s" + s); g.push(s < 4 ? "a" : "b"); t.push(tt); y.push(ys[k++]!); }
for (const nm of ["g", "__proto__", "my grp", "_g", "1g", "g-h", "a`b"]) {
  const d = Object.fromEntries([["id", id], [nm, g], ["t", t], ["y", y]]);
  try {
    const a = aovEz(d, { id: "id", dv: "y", between: nm, within: "t", observed: nm });
    const b = aovEz(d, { id: "id", dv: "y", between: nm });
    console.log(JSON.stringify(nm), a.anova.rowNames, a.anova.table.map((r) => [r[3], r[5]]), b.anova.rowNames, b.anova.table.map((r) => r[3]));
  } catch (e) { console.log(nm, "ERR", (e as Error).message); }
}
// a within factor with a non-syntactic name
const d = Object.fromEntries([["id", id], ["grp", g], ["time point", t], ["y", y]]);
const a = aovEz(d, { id: "id", dv: "y", between: "grp", within: "time point" });
console.log(a.anova.rowNames, a.univariate.rowNames, a.corrections?.rowNames, a.within);
