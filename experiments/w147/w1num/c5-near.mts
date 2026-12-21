import { lmer } from "../../../src/models/lmer.ts";
import { profiledDeviance } from "../../../src/models/mixedDeviance.ts";
import { mixedModelStructure } from "../../../src/models/mixedStructure.ts";
const g = ["a", "a", "b", "b", "c", "c", "d", "d"];
const d = { y: [1, 1.001, 3, 3.001, 2, 2.002, 5, 5.001], g };
const f = lmer("y ~ 1 + (1 | g)", d);
console.log(f.theta, f.warnings);
const st = mixedModelStructure("y ~ 1 + (1 | g)", d as any);
for (const t of [f.theta[0]!, 1825.6678669399482, 1825.6634936182782, 1825.66, 1825.67]) console.log(t, profiledDeviance(st as any, [t], true).deviance);
