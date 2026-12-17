import { pwilcox, dwilcox } from "../../../src/distributions/wilcox.ts";
for (const [q, m] of [[170000, 600], [179999, 600], [130000, 510], [125000, 500], [120000, 500], [127000, 510], [180000, 600]]) {
  const t0 = performance.now();
  try { console.log(q, m, pwilcox(q, m, m), dwilcox(q, m, m), (performance.now() - t0).toFixed(0) + "ms"); }
  catch (e) { console.log(q, m, "ERR", (e as Error).message, (performance.now() - t0).toFixed(0) + "ms"); }
}
