// W3 batch 2, metamv-8's cases with the clusters only (as the experiment's R call): rStats.js's V and warnings
import { vcalc } from "../../../src/entries/tests.js";
const v = 1.8099999999999999e-301;
console.log(JSON.stringify(vcalc([1, 1, 1, 1, 1, 1], { cluster: [1, 1, 2, 2, 3, 3], rvars: [[v, 0, v, 0, v, 0], [0, v, 0, v, 0, v]] } as never)));
const h = [5.24e298, 4.91e298, 1.286e299, 8.84e298, 6.05e298, 6.03e298];
console.log(JSON.stringify(vcalc([1, 1, 1, 1, 1, 1], { cluster: [1, 1, 2, 2, 3, 3], rvars: [[h[0], Infinity, h[2], Infinity, h[4], Infinity], [Infinity, h[1], Infinity, h[3], Infinity, h[5]]], checkpd: true } as never)));
