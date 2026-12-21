import { powerRocTest } from "../../../../src/entries/tests.js";
const base = { A1: 1.5, B1: 0.5, A2: 0, B2: 0.5, rn: 0.3, ra: 0, delta: 1.5 };
for (const f of [{ FPR11: 1, FPR12: 0, FPR21: 0, FPR22: 0.2 }, { FPR11: 0, FPR12: 1, FPR21: 0, FPR22: 0.2 }, { FPR11: 0.2, FPR12: 0, FPR21: 0.2, FPR22: 0 }, { FPR11: 0, FPR12: 0.2, FPR21: 0, FPR22: 0.2 }, {}]) {
  try { console.log(JSON.stringify(f), powerRocTest({ ...base, ...f } as never, { ncases: 0.5 } as never).power); } catch (e) { console.log((e as Error).message); }
}
