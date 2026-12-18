import { cases } from "../fx.mts";
for (const i of [604, 519]) { const c = cases("fuzz1351-multivariate-ca")[i]!; console.log(i, JSON.stringify(c.input).slice(0, 1500)); console.log(JSON.stringify(c.opts), JSON.stringify(c.r).slice(0, 1200)); }
