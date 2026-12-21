// b9 item 2: format() of alias's result (its complete and partial are NamedMatrix), after the change of src/format/shape.ts
import { format } from "../../../src/format/index.js";
import { alias } from "../../../src/models/aovTables.js";
import { lm } from "../../../src/models/lm.js";
const data = { y: [1, 3, 2, 5, 4, 6], a: [1, 2, 3, 4, 5, 6], b: [2, 4, 6, 8, 10, 12], c: [1, 0, 1, 0, 1, 1] };
const fit = (lm as never as (f: string, d: object) => never)("y ~ a + b + c", data);
console.log(format(alias(fit, { partial: true })));
