// b9 item 2: how format() shows a NamedMatrix ({ rowNames, colNames, values }) and cor of a matrix, before the change
import { format } from "../../../src/format/index.js";
import { cor, cov } from "../../../src/descriptive/cov.js";
const nm = { rowNames: ["a", "b", "c"], colNames: ["a", "b", "c"], values: [[1, 0.822, 0.8387], [0.822, 1, 0.4137], [0.8387, 0.4137, 1]] };
console.log(format(nm));
console.log("---");
console.log(format(cor([[1, 2, 3], [2, 1, 5], [3, 4, 4], [4, 3, 8], [5, 6, 7]])));
console.log("---");
console.log(format({ cov: nm }));
