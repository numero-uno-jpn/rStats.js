// b9 item 3: how far rStats.js's netsplit estimates are from netmeta's (log scale, from test/fixtures/netmetaBacktransf.json's exp)
import { readFileSync } from "node:fs";
import { netmeta, netsplit } from "../../../src/meta/netmeta.js";
const fx = JSON.parse(readFileSync("test/fixtures/netmetaBacktransf.json", "utf8"));
const fit = netmeta([0.2, 0.4, 0.1, 0.3], [0.1, 0.12, 0.15, 0.11], ["A", "A", "B", "A"], ["B", "C", "C", "C"], ["s1", "s2", "s3", "s4"], { referenceGroup: "A", sm: "OR" });
const sp = netsplit(fit) as never as Record<string, { TE: number[]; lower: number[]; upper: number[] }>;
for (const k of Object.keys(fx.netsplit)) for (const f of ["TE", "lower", "upper"]) {
  const r = (fx.netsplit[k][f] as string[]).map((v) => Math.log(Number(v)));
  console.log(k, f, sp[k]![f as "TE"].map((v, i) => (v - r[i]!).toExponential(2)).join(" "), "| exp rel", sp[k]![f as "TE"].map((v, i) => (Math.exp(v) / Number(fx.netsplit[k][f][i]) - 1).toExponential(2)).join(" "));
}
