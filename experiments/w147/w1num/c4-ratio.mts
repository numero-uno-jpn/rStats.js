import { mcreg } from "../../../src/htest/mcreg.ts";
const x = [1.1, 2.3, 2.9, 4.2, 5.1, 5.8, 7.2, 8.1, 8.8, 10.2], y = [1.3, 2.1, 3.2, 4.0, 5.4, 6.1, 6.9, 8.4, 9.1, 9.9];
for (const methodReg of [undefined, "Deming", "WDeming", "PaBa", "LinReg"] as const) {
  for (const errorRatio of [-1, 0, 1]) {
    try { const r = mcreg(x, y, { methodReg, errorRatio, methodCi: "jackknife" } as any); console.log(methodReg, errorRatio, r.slope.estimate); }
    catch (e) { console.log(methodReg, errorRatio, "ERR", (e as Error).message); }
  }
}
