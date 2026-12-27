// The areas of the cases of rCode (area.ts).
//
// Written for rStats.js.

import type { Area } from "./area.js";
import { descriptiveCases } from "./descriptive.js";
import { linearCases } from "./linear.js";
import { meansCases } from "./means.js";
import { proportionsCases } from "./proportions.js";
import { survivalCases } from "./survival.js";
import { distributionsCases, specialCases } from "./distributions.js";
import { ranksCases } from "./ranks.js";

export { areaFile, flat, resolved, type Area, type AreaCase } from "./area.js";

export const AREAS: Area[] = [
  { name: "means", cases: meansCases },
  { name: "ranks", cases: ranksCases },
  { name: "proportions", cases: proportionsCases },
  { name: "linear", cases: linearCases },
  { name: "survival", cases: survivalCases },
  { name: "distributions", cases: distributionsCases },
  { name: "special", cases: specialCases },
  { name: "descriptive", cases: descriptiveCases },
];
