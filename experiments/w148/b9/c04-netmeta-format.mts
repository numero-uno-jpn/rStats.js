// b9 item 3: format() of netmeta, netsplit and netleague before the change (Studio's example)
import { format } from "../../../src/format/index.js";
import { netmeta, netsplit, netleague } from "../../../src/meta/netmeta.js";
const fit = netmeta([0.2, 0.4, 0.1, 0.3], [0.1, 0.12, 0.15, 0.11], ["A", "A", "B", "A"], ["B", "C", "C", "C"], ["s1", "s2", "s3", "s4"], { referenceGroup: "A" });
console.log(format(fit, { exponentiate: "always" }));
console.log("=== never same?", format(fit, { exponentiate: "always" }) === format(fit, { exponentiate: "never" }));
console.log("=== netsplit");
console.log(format(netsplit(fit)));
console.log("=== netleague");
console.log(format(netleague(fit)));
