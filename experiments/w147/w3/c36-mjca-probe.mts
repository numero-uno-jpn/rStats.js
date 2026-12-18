// W3 batch 3: rStats.js on the data of 30-mjca-supcol.R (A..G)
import { mjca } from "../../../src/entries/multivariate.js";
const fit = (cols: Record<string, string[]>, o: any) => {
  const names = Object.keys(cols); const n = cols[names[0]!]!.length;
  return mjca({ rows: null, cols: names, values: Array.from({ length: n }, (_, i) => names.map((c) => cols[c]![i]!)) } as any, o) as any;
};
const show = (label: string, f: any) => {
  console.log(label, "sv", f.sv.map((v: number) => v.toFixed(8)).join(" "));
  console.log(" colcoord", f.colcoord.values.map((r: number[]) => r.map((v) => v.toFixed(7)).join(" ")).join(" | "));
  console.log(" colcor", f.colcor.values.map((r: number[]) => r.map((v) => v.toFixed(8)).join(" ")).join(" | "));
};
const d = { v1: ["a2","a2","a1","a1","a1","a1","a2","a3"], v2: ["b2","b3","b1","b1","b2","b3","b1","b2"], v3: ["c2","c2","c1","c2","c3","c3","c1","c1"] };
show("A", fit(d, { lambda: "adjusted", supcol: 2 }));
show("B", fit({ v1: d.v1, v3: d.v3, v2: d.v2 }, { lambda: "adjusted", supcol: 3 }));
const e = { v1: ["a3","a2","a2","a1","a3"], v2: ["b2","b1","b2","b1","b2"], v3: ["c1","c1","c1","c2","c1"], v4: ["d1","d2","d2","d1","d2"] };
show("E", fit(e, { lambda: "Burt", supcol: [1, 3] }));
show("F", fit({ v2: e.v2, v4: e.v4, v1: e.v1, v3: e.v3 }, { lambda: "Burt", supcol: [3, 4] }));
const g = { p: ["x","x","y","y","z","z","x","y","z","x"], q: ["u","v","u","v","u","v","v","u","u","u"], r: ["m","m","n","n","m","n","o","o","m","n"], s: ["h","k","h","k","k","h","h","k","h","k"] };
show("G", fit(g, { lambda: "adjusted" }));
