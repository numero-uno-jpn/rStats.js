// W3 batch 3: models-1 (confint.glm, R's NA limits): the cases
import { fuzzCases } from "../../../test/helpers/fuzz.js";
const want = (process.argv[2] ?? "1868,1875,1893").split(",").map(Number);
const list = fuzzCases("fuzz135-models");
for (const i of want) console.log(i, JSON.stringify(list[i]).slice(0, 3000));
