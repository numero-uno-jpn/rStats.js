// Item 1: baujat of a metagen fit with a missing study (fuzz1351-tests-Cmeta case 32)
import * as R from "../../../src/api-reference.js";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
const te = [NaN, 0.733, 0.416, -0.393, 0.393, 127.38781999999999], se = [0.223, 0.446, 0.216, 0.401, 0.354, 0.22];
console.log(JSON.stringify(A.baujat(A.metagen(te, se, { methodTau: "REML" }))));
console.log(JSON.stringify(A.baujat(A.metagen(te.slice(1), se.slice(1), { methodTau: "REML" }))));
