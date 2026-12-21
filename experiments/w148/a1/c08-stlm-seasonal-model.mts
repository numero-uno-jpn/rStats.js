// A1 item 1: rStats.js's stlm with a seasonal etsModel (R warns "The ETS model must be non-seasonal, ..." and fits the non-seasonal model: 08)
import { stlm } from "../../../src/entries/timeseries.js";
const x = Array.from({ length: 48 }, (_, i) => 10 + Math.sin(i) + (i % 4));
for (const m of ["AAA", "ZZZ", "MAdN"]) { try { const s = stlm(x, { frequency: 4, etsModel: m }); console.log(m, (s.model as any).method, JSON.stringify(s.warnings ?? (s as any).model?.warnings)); } catch (e) { console.log(m, "ERROR", (e as Error).message); } }
