import { lmer, lmerSummary } from "@numero-uno-jpn/rstats/mixed";
let s = 7; const u = () => ((s = (s * 16807) % 2147483647) / 2147483647); const d = { y: [], days: [], id: [] };
for (let g = 0; g < 18; g++) { const a = 250 + 60 * (u() - .5), b = 10 + 8 * (u() - .5); for (let k = 0; k < 10; k++) { d.id.push("s" + g); d.days.push(k); d.y.push(Math.round((a + b * k + 40 * (u() - .5)) * 10) / 10); } }
export const data = d; export const run = () => lmerSummary(lmer("y ~ days + (days | id)", d)).estimate ?? lmerSummary(lmer("y ~ days + (days | id)", d));
