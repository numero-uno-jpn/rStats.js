/**
 * Starting values of the self-starting models of `nls` by variable projection (Golub and Pereyra 1973): given the one or
 * two parameters of the shape of the curve, its asymptotes and amplitudes are a linear regression, so that the sum of
 * squares on a grid of the shapes alone shows where its minima are.
 *
 * Written for rStats.js (no ported code) from the formulas of the models in R's help pages.
 */

interface Separable {
  /** The shapes looked at, each as the grid of one parameter; `x0` the smallest x, `range` the largest less the smallest */
  grids: (x0: number, range: number, top: number) => readonly (readonly number[])[];
  /** The columns of the regression at x for these shapes */
  columns: (x: number, shape: readonly number[]) => number[];
  /** The parameters by name, or undefined where these have none */
  parameters: (linear: readonly number[], shape: readonly number[]) => Record<string, number> | undefined;
}

const RATES = [0.1, 0.3, 1, 3, 10, 30];
const both = (v: readonly number[]): number[] => [...v.map((a) => -a).reverse(), ...v];
/** Places within the range of x and somewhat beyond */
const places = (x0: number, range: number): number[] => [-0.3, 0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95, 1.3].map((v) => x0 + v * range);
const WIDTHS = [0.015, 0.04, 0.1, 0.2, 0.4, 0.8];
const logistic = (t: number): number => 1 / (1 + Math.exp(t));
const rate = (_: number, range: number): number[][] => [RATES.map((k) => k / range)];
const decay = (x: number, k: number): number => Math.exp(-k * x);

const MODELS: Record<string, Separable> = {
  SSlogis: {
    grids: (x0, range) => [places(x0, range), both(WIDTHS).map((w) => w * range)], columns: (x, [m, s]) => [logistic((m! - x) / s!)],
    parameters: ([Asym], [xmid, scal]) => ({ Asym: Asym!, xmid: xmid!, scal: scal! }),
  },
  SSfpl: {
    grids: (x0, range) => [places(x0, range), WIDTHS.map((w) => w * range)], columns: (x, [m, s]) => { const v = logistic((m! - x) / s!); return [1 - v, v]; },
    parameters: ([A, B], [xmid, scal]) => ({ A: A!, B: B!, xmid: xmid!, scal: scal! }),
  },
  SSmicmen: { grids: (_, __, top) => [[0.01, 0.03, 0.1, 0.3, 1, 3, 10].map((k) => k * top)], columns: (x, [K]) => [x / (K! + x)], parameters: ([Vm], [K]) => ({ Vm: Vm!, K: K! }) },
  SSasymp: { grids: rate, columns: (x, [k]) => { const e = decay(x, k!); return [1 - e, e]; }, parameters: ([Asym, R0], [k]) => ({ Asym: Asym!, R0: R0!, lrc: Math.log(k!) }) },
  SSasympOrig: { grids: rate, columns: (x, [k]) => [1 - decay(x, k!)], parameters: ([Asym], [k]) => ({ Asym: Asym!, lrc: Math.log(k!) }) },
  SSasympOff: {
    grids: rate, columns: (x, [k]) => [1, decay(x, k!)],
    parameters: ([Asym, b], [k]) => (-b! / Asym! > 0 ? { Asym: Asym!, lrc: Math.log(k!), c0: Math.log(-b! / Asym!) / k! } : undefined),
  },
  SSbiexp: {
    grids: (_, range) => { const k = [...RATES, 100].map((v) => v / range); return [k, k]; }, columns: (x, [k1, k2]) => (k1! > k2! ? [decay(x, k1!), decay(x, k2!)] : [NaN]),
    parameters: ([A1, A2], [k1, k2]) => ({ A1: A1!, lrc1: Math.log(k1!), A2: A2!, lrc2: Math.log(k2!) }),
  },
  // (the shapes: the place of the inflection and the rate, b2 b3^x = exp(-rate (x - place)))
  SSgompertz: {
    grids: (x0, range) => [places(x0, range), both(RATES).map((k) => k / range)], columns: (x, [m, k]) => [Math.exp(-Math.exp(-k! * (x - m!)))],
    parameters: ([Asym], [m, k]) => ({ Asym: Asym!, b2: Math.exp(k! * m!), b3: Math.exp(-k!) }),
  },
  // (the shapes: the x where exp(lrc) x^pwr is 1, and pwr)
  SSweibull: {
    grids: (_, __, top) => [[0.05, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1.2].map((v) => v * top), both([0.4, 0.8, 1.3, 2, 3, 5, 9])], columns: (x, [c, p]) => [1, -Math.exp(-((x / c!) ** p!))],
    parameters: ([Asym, Drop], [c, p]) => ({ Asym: Asym!, Drop: Drop!, lrc: -p! * Math.log(c!), pwr: p! }),
  },
};

/** The most starts given */
const MOST = 3;

/**
 * The parameters of `model` at the low points of the grid, the lowest first (at most three); empty for a model without a
 * linear part here and for an x it does not take
 */
export function separableStarts(model: string, x: readonly number[], y: readonly number[], weights: readonly number[]): Record<string, number>[] {
  const m = Object.hasOwn(MODELS, model) ? MODELS[model]! : undefined;
  if (!m || x.length === 0) return [];
  const x0 = x.reduce((a, v) => Math.min(a, v)), top = x.reduce((a, v) => Math.max(a, v)), range = top - x0;
  if (!(range > 0) || !(top > 0) || ((model === "SSweibull" || model === "SSmicmen") && x0 < 0)) return [];
  const grids = m.grids(x0, range, top), steps = grids.map((_, k) => grids.slice(0, k).reduce((a, g) => a * g.length, 1)), size = grids.reduce((a, g) => a * g.length, 1);
  const digits = (i: number): number[] => grids.map((g, k) => Math.floor(i / steps[k]!) % g.length);
  interface Point { shape: number[]; linear: number[]; rss: number }
  const at = (shape: number[]): Point => {
    // the regression on one or two columns, from its normal equations
    let aa = 0, ab = 0, bb = 0, ay = 0, by = 0, yy = 0, two = false;
    x.forEach((v, r) => {
      const [a, b] = m.columns(v, shape) as [number, number?], w = weights[r]!, t = y[r]!;
      aa += w * a * a; ay += w * a * t; yy += w * t * t;
      if (b !== undefined) { two = true; ab += w * a * b; bb += w * b * b; by += w * b * t; }
    });
    const det = aa * bb - ab * ab;
    const linear = !two ? [ay / aa] : det > 1e-12 * aa * bb ? [(ay * bb - by * ab) / det, (by * aa - ay * ab) / det] : [];
    const rss = linear.length === 0 ? Infinity : yy - linear[0]! * ay - (linear[1] ?? 0) * by;
    return { shape, linear, rss: Number.isFinite(rss) ? rss : Infinity };
  };
  const points = Array.from({ length: size }, (_, i) => at(digits(i).map((d, k) => grids[k]![d]!)));
  const isLow = (i: number): boolean => points[i]!.rss < Infinity && digits(i).every((d, k) => (d === 0 || points[i]!.rss <= points[i - steps[k]!]!.rss) && (d === grids[k]!.length - 1 || points[i]!.rss <= points[i + steps[k]!]!.rss));
  // down from a low point along the shapes: a step that helps is doubled, one that does not halved and turned round
  const lowered = (p: Point): Point => {
    const step = p.shape.map((v, k) => 0.3 * (grids[k]!.reduce((a, g) => (g !== v ? Math.min(a, Math.abs(g - v)) : a), Infinity)));
    if (!step.every(Number.isFinite)) return p;
    for (let round = 0; round < 60; round++) {
      const before = p;
      for (let k = 0; k < step.length; k++) {
        const next = at(p.shape.map((v, j) => (j === k ? v + step[k]! : v)));
        if (next.rss < p.rss) { p = next; step[k]! *= 2; } else step[k]! *= -0.5;
      }
      // (along the valley of the round)
      if (p !== before && step.length > 1) { const next = at(p.shape.map((v, j) => 2 * v - before.shape[j]!)); if (next.rss < p.rss) p = next; }
    }
    return p;
  };
  return points.filter((_, i) => isLow(i)).sort((a, b) => a.rss - b.rss).slice(0, MOST).map(lowered)
    .flatMap(({ linear, shape }) => { const p = m.parameters(linear, shape); return p && Object.values(p).every(Number.isFinite) ? [p] : []; });
}
