// Item 7: glmConfint's limits after the root check, on the dumped cases (zcases.json)
import { readFileSync } from "node:fs";
import * as R from "../../../src/api-reference.js";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
const cases = JSON.parse(readFileSync(`${process.env.CLAUDE_JOB_DIR}/tmp/w1num2/zcases.json`, "utf8"));
cases.forEach((d: any, i: number) => {
  const intercept = d.x.every((r: number[]) => r[0] === 1);
  const xs = d.x.map((r: number[]) => (intercept ? r.slice(1) : r));
  try {
    const f = A.glm(xs, d.y, { family: d.family, weights: d.w, offset: d.off, intercept });
    const ci = A.glmConfint(f, { level: d.level, test: d.test });
    console.log(`#${i} ${JSON.stringify(d.family)} ${d.test} j${d.j} side${d.side}: old root ${d.root.toPrecision(6)} (z ${d.zr.toPrecision(3)}) -> ${(d.side === 0 ? ci.lower : ci.upper)[d.j]} ; B ${f.coefficients[d.j].toPrecision(5)}`);
  } catch (e) { console.log(`#${i} ERR ${(e as Error).message}`); }
});
