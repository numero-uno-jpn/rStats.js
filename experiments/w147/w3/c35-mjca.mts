// W3 batch 3: mv-3 (mjca's colcor under the adjusted lambda; supplementary categories): the cases, rStats.js beside R
import { cases, camelOptions } from "./fx.mts";
import { mjca } from "../../../src/entries/multivariate.js";
const cs = cases("fuzz1351-multivariate-ca");
const only = (process.argv[2] ?? "519,522,594,604").split(",").map(Number);
const flat = (x: any): any => (Array.isArray(x?.values) ? x.values.flat() : x);
for (const i of only) {
  const c = cs[i]!;
  console.log(i, JSON.stringify({ input: c.input, opts: c.opts, axes: c.axes }));
  const r = c.r.value as any;
  for (const k of ["sv", "inertia.t", "colmass", "coldist", "colinertia", "colcoord", "colpcoord", "colcor", "colsup"]) console.log("  R ", k, JSON.stringify(r?.[k]));
  const d = (c.input as any).data as Record<string, unknown>; const cols = Object.keys(d); const n = [d[cols[0]!]].flat().length;
  const values = Array.from({ length: n }, (_, rr) => cols.map((cc) => { const v = [d[cc]].flat()[rr]; return v === "NA" || v === null ? null : String(v); }));
  const o = camelOptions(c.opts) as any; const raw = c.opts as any; if (raw.lambda !== undefined) o.lambda = raw.lambda; if (raw.ps !== undefined) o.ps = raw.ps;
  try {
    const j = mjca({ rows: null, cols, values } as any, o) as any;
    for (const k of ["sv", "inertiaT", "colmass", "coldist", "colinertia", "colcoord", "colpcoord", "colcor", "colsup"]) console.log("  JS", k, JSON.stringify(flat(j[k])));
  } catch (e) { console.log("  JS ERR", (e as Error).message); }
}
