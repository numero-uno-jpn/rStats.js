// The areas of the cases of rCode (area.ts).
//
// Written for rStats.js.

import type { Area } from "./area.js";
import { meansCases } from "./means.js";
import { proportionsCases } from "./proportions.js";
import { ranksCases } from "./ranks.js";

export { areaFile, flat, resolved, type Area, type AreaCase } from "./area.js";

export const AREAS: Area[] = [
  { name: "means", cases: meansCases },
  { name: "ranks", cases: ranksCases },
  { name: "proportions", cases: proportionsCases },
];
