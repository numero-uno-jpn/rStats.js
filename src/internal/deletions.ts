// Sets of rows to leave out of a fit, for starts of a search whose objective has several minima.

import { symmetricEigen } from "../models/mixedMinimiser.js";

/**
 * A likelihood that bounds what a row can cost (the cauchit link's) has a maximum for each way of giving up the rows that
 * do not fit, and a far row draws a search to a maximum where the others are given up. In the way of Peña and Yohai (1999)
 * the starts are the fits without the half of the rows that is lowest, highest, or farthest from 0 in each principal
 * component of the columns: the rows that are kept, three sets for each component.
 */
export function rowsKept(x: readonly (readonly number[])[]): number[][] {
  const n = x.length, columns: number[][] = [];
  for (let j = 0; j < (x[0]?.length ?? 0); j++) {
    const size = x.reduce((m, r) => Math.max(m, Math.abs(r[j]!)), 0);
    if (!(size > 0 && Number.isFinite(size))) continue;
    const mean = x.reduce((s, r) => s + r[j]! / size / n, 0), c = x.map((r) => r[j]! / size - mean);
    const sd = Math.sqrt(c.reduce((s, v) => s + v * v, 0) / n);
    if (sd > 1e-12) columns.push(c.map((v) => v / sd));
  }
  if (columns.length === 0 || n < 4) return [];
  const { values, vectors } = symmetricEigen(columns.map((a) => columns.map((b) => a.reduce((s, v, i) => s + v * b[i]!, 0) / n)));
  const largest = Math.max(...values), all = x.map((_, i) => i), kept = n - Math.floor(n / 2);
  return vectors.filter((_, k) => values[k]! > 1e-10 * largest).flatMap((e) => {
    const z = all.map((i) => columns.reduce((s, c, j) => s + e[j]! * c[i]!, 0));
    return [(i: number) => -z[i]!, (i: number) => z[i]!, (i: number) => Math.abs(z[i]!)]
      .map((far) => all.slice().sort((a, b) => far(a) - far(b) || a - b).slice(0, kept).sort((a, b) => a - b));
  });
}
