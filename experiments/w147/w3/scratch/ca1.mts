import { cases } from "../fx.mts";
const c = cases("fuzz1351-multivariate-ca")[1]!;
console.log(JSON.stringify(c.input)); console.log(JSON.stringify(c.opts)); console.log(JSON.stringify(c.r).slice(0, 1500));
