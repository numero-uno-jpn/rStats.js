// Item 6 (D0678, D1325): pageTest with missing values against 06-pagetest.txt (matrix, long and formula forms)
import * as R from "../../../src/api-reference.js";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
const NA = NaN;
const y = [[3.1, 4.2, 5.0, 6.3], [2.8, 4.9, 4.4, 6.0], [3.5, 3.9, 5.6, 5.8], [2.9, 4.1, 5.2, 6.6], [3.3, 4.6, 4.8, 5.9]];
const put = (cells: [number, number][]): number[][] => y.map((r, i) => r.map((v, j) => (cells.some(([a, b]) => a === i + 1 && b === j + 1) ? NA : v)));
const show = (label: string, t: any): void => console.log(label.padEnd(36), t.statistic, t.pValue, t.estimate);
show("complete", A.pageTest(y));
show("NA in block 2 col 1", A.pageTest(put([[2, 1]])));
show("NA in block 2 col 4", A.pageTest(put([[2, 4]])));
show("NA in block 2 col 2", A.pageTest(put([[2, 2]])));
show("two NA in block 3 (cols 1, 2)", A.pageTest(put([[3, 1], [3, 2]])));
show("two NA in block 3 (cols 4, 2)", A.pageTest(put([[3, 4], [3, 2]])));
show("NA in blocks 1 and 4", A.pageTest(put([[1, 3], [4, 1]])));
show("whole block NA", A.pageTest(put([[2, 1], [2, 2], [2, 3], [2, 4]])));
show("alternative less, NA", A.pageTest(put([[2, 1]]), { alternative: "less" }));
show("one block", A.pageTest([y[0]]));
const x = y.flat(), g = x.map((_, i) => (i % 4) + 1), b = x.map((_, i) => Math.floor(i / 4) + 1);
show("long NA x[5]", A.pageTest(x.map((v, i) => (i === 4 ? NA : v)), g, b));
show("long NA x[9], x[10]", A.pageTest(x.map((v, i) => (i === 8 || i === 9 ? NA : v)), g, b));
show("formula NA y[5]", A.pageTest("v ~ g | b", { v: x.map((v, i) => (i === 4 ? null : v)), g, b }));
const f = A.pageTest("v ~ g | b", { v: x.map((v, i) => (i === 8 || i === 9 ? null : v)), g, b }); show("formula NA y[9], y[10]", f); console.log(JSON.stringify(f.dataUsage));
try { A.pageTest("v ~ g | b", { v: x.map((v, i) => (i === 4 ? null : v)), g, b }, { naAction: "fail" }); } catch (e) { console.log("formula fail:", (e as Error).message); }
try { A.pageTest(x, g.map((v, i) => (i === 4 ? null : v)), b); } catch (e) { console.log("long NA group:", (e as Error).message); }
