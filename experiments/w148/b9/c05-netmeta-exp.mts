// b9 item 3: rStats.js's netmeta with sm "OR": format() with exponentiate, netsplit, netleague (compare with
// experiments/w148/b9/03-netmeta-backtransf.txt and 03b)
import { format } from "../../../src/format/index.js";
import { netmeta, netsplit, netleague } from "../../../src/meta/netmeta.js";
const fit = netmeta([0.2, 0.4, 0.1, 0.3], [0.1, 0.12, 0.15, 0.11], ["A", "A", "B", "A"], ["B", "C", "C", "C"], ["s1", "s2", "s3", "s4"], { referenceGroup: "A", sm: "OR" });
console.log(format(fit).split("\n").filter((l, i) => i < 2 || /random|^[ABC] /.test(l)).join("\n"));
console.log("=== never"); console.log(format(fit, { exponentiate: "never" }).split("\n").slice(0, 2).join("\n"));
console.log("=== netsplit"); console.log(format(netsplit(fit)).split("\n").slice(0, 12).join("\n"));
for (const ex of ["auto", "never"] as const) {
  console.log("=== netleague", ex); console.log(JSON.stringify(netleague(fit, { exponentiate: ex })));
  console.log(JSON.stringify(netleague(fit, { exponentiate: ex, random: false, digits: 4, bracket: "[", separator: "; " })));
}
try { format(netleague(fit), { exponentiate: "always" }); } catch (e) { console.log("format(netleague):", (e as Error).message); }
