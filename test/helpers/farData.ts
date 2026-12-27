// Data far from 0 against their spread (1.50.0, claude-code-work #32): the same data less one of their values, exactly.
// What does not depend on the origin is the same for both, and R's own values are right for the latter only: R rounds the
// means to doubles before it subtracts them.

/** The first value, when every value lies within 1/1024 of it (then the differences to it are exact) and they vary */
export function farValue(groups: readonly (readonly number[])[]): number | undefined {
  const o = groups.flat()[0];
  if (o === undefined || !Number.isFinite(o)) return undefined;
  const all = groups.flat();
  return all.every((v) => Math.abs(v - o) <= Math.abs(o) / 1024) && all.some((v) => v !== o) ? o : undefined;
}

/**
 * Whether a two-sample call gives the same for x and y less one of their values (exact) as for x and y themselves, to
 * `tol`: then the values far from 0 are right, the shifted data being ordinary data (compared with R elsewhere)
 */
export function sameShifted(x: readonly number[], y: readonly number[], call: (x: number[], y: number[]) => Record<string, unknown>, fields: readonly string[], tol = 1e-9): boolean {
  const o = farValue([x, y].map((g) => g.filter((v) => !Number.isNaN(v))));
  if (o === undefined) return false;
  const a = call([...x], [...y]), b = call(x.map((v) => v - o), y.map((v) => v - o));
  return fields.every((f) => {
    const u = [a[f]].flat(2) as number[], w = [b[f]].flat(2) as number[];
    return u.length === w.length && u.every((v, i) => near(v, w[i]!, tol));
  });
}

/** `a` and `b` agree to `tol`, relative above 1 and absolute below, elementwise */
export const near = (a: number, b: number, tol = 1e-12): boolean => a === b || (Number.isNaN(a) && Number.isNaN(b)) || Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
