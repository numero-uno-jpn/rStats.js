// The data a `subset` was taken from. R's model frame evaluates the calls of a formula on all the rows and takes the
// subset afterwards, so that poly(), ns(), bs() and scale() have the basis of all the rows (1.51.0; experiments/subset-basis).
//
// Written for rStats.js (no ported code).

import type { DataFrame } from "./modelFrame.js";

const WHOLE = /* @__PURE__ */ new WeakMap<object, DataFrame>();

/** The data that `data` is a subset of; undefined when it is none */
export const wholeData = (data: DataFrame): DataFrame | undefined => WHOLE.get(data);

/** `data`, made from the rows of `from`: a subset of the same data, or of `from` when that is none */
export function subsetOf(data: DataFrame, from: DataFrame): DataFrame {
  WHOLE.set(data, WHOLE.get(from) ?? from);
  return data;
}

/** A copy of the columns of the data of a fit, for its predictions and refits; a subset stays one of the same data */
export function snapshotOf(data: DataFrame): DataFrame {
  const copy = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.slice()])) as DataFrame;
  return WHOLE.has(data) ? subsetOf(copy, data) : copy;
}
