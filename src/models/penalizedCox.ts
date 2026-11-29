// The penalized Cox partial likelihood of 1.26.0 (coxme and coxph's frailty terms): the log partial likelihood of
// Efron's or Breslow's handling of ties, with strata, case weights and counting-process (start, stop] data, its
// gradient and its information (minus the Hessian) in the coefficients (b, β) of a linear predictor
// η = offset + Z b + X β with a sparse Z; Newton-Raphson on the penalized likelihood PL − ½ b' P b (a block
// penalty) or on a penalty given as a function; the factorisation of the information with the sparse approximation
// of coxme (off-diagonal elements between two "sparse" coefficients taken as 0), its log determinant and inverse.
//
// Written for rStats.js (no ported code) from oracle/survival126-behaviour.md and the published methods: Cox (1972);
// Efron (1977); Therneau and Grambsch (2000), "Modeling Survival Data: Extending the Cox Model", chapters 3 and 9;
// Ripatti and Palmgren (2000), "Estimation of multivariate frailty models using penalized partial likelihood",
// Biometrics 56, 1016-1022; Therneau, Grambsch and Pankratz (2003), "Penalized survival models and frailty", JCGS 12,
// 156-175. The information is assembled as Σ_i w_i r_i A_i c_i c_i' − Σ_t Σ_s (d w_t / M) m_s m_s', A_i the sum of
// the hazard increments over the event times at which row i is at risk (with Efron's correction for its own death),
// so that the cost is O(n nnz² + events m²) and, with the sparse approximation, O(n nnz² + events (q + m_d) m_d).

/** A sparse row of Z: the columns (0-based, among the q random coefficients) and their values */
export interface SparseRow {
  cols: number[];
  vals: number[];
}

/** The data of a penalized Cox fit, sorted by stratum, then time (stop time) */
export interface PenalizedCoxData {
  /** Stop (or event) times, merged within tolerance, sorted within each stratum */
  time: number[];
  /** Start times of counting-process data */
  start?: number[];
  event: boolean[];
  weight: number[];
  /** Whether the row is the last of its stratum */
  stratumEnd: boolean[];
  /** Fixed-effects covariates (rows of length p) */
  x: number[][];
  /** Random-effects design rows */
  z: SparseRow[];
  /** Offsets of the linear predictor (0 if absent) */
  offset: number[];
  /** Number of random coefficients */
  q: number;
  /** Number of fixed coefficients */
  p: number;
  efron: boolean;
}

/**
 * A symmetric matrix of the m = q + p coefficients (b first) in which the elements between two coefficients marked
 * sparse (both b's, j ≠ k) are zero: the diagonal of the sparse ones, the block of the sparse rows against the dense
 * columns, and the dense block
 */
export interface StructuredMatrix {
  m: number;
  /** Indices (into 0..m−1) of the sparse coefficients, increasing */
  sparse: number[];
  /** Indices of the dense coefficients, increasing */
  dense: number[];
  /** Diagonal of the sparse coefficients */
  diag: Float64Array;
  /** |sparse| × |dense| block, row-major */
  sd: Float64Array;
  /** |dense| × |dense| block, row-major (symmetric, full) */
  dd: Float64Array;
}

export function structuredZeros(m: number, sparseFlags: readonly boolean[]): StructuredMatrix {
  const sparse: number[] = [];
  const dense: number[] = [];
  for (let j = 0; j < m; j++) (sparseFlags[j] ? sparse : dense).push(j);
  return {
    m,
    sparse,
    dense,
    diag: new Float64Array(sparse.length),
    sd: new Float64Array(sparse.length * dense.length),
    dd: new Float64Array(dense.length * dense.length),
  };
}

/** The position of each coefficient in its part: [isSparse, index] */
function positions(s: StructuredMatrix): { isSparse: Uint8Array; pos: Int32Array } {
  const isSparse = new Uint8Array(s.m);
  const pos = new Int32Array(s.m);
  s.sparse.forEach((j, k) => {
    isSparse[j] = 1;
    pos[j] = k;
  });
  s.dense.forEach((j, k) => {
    pos[j] = k;
  });
  return { isSparse, pos };
}

/**
 * Adds v to the element (j, k) (the dense block's lower triangle only: symmetrised by {@link symmetrise}); an element
 * between two sparse coefficients j ≠ k is dropped
 */
function adder(s: StructuredMatrix): (j: number, k: number, v: number) => void {
  const { isSparse, pos } = positions(s);
  const nd = s.dense.length;
  return (j, k, v) => {
    const sj = isSparse[j]!;
    const sk = isSparse[k]!;
    if (sj && sk) {
      if (j === k) s.diag[pos[j]!]! += v;
    } else if (sj) s.sd[pos[j]! * nd + pos[k]!]! += v;
    else if (sk) s.sd[pos[k]! * nd + pos[j]!]! += v;
    else {
      const a = pos[j]!;
      const b = pos[k]!;
      if (a >= b) s.dd[a * nd + b]! += v;
      else s.dd[b * nd + a]! += v;
    }
  };
}

/** Copies the dense block's lower triangle to its upper one */
function symmetrise(s: StructuredMatrix): void {
  const nd = s.dense.length;
  for (let a = 0; a < nd; a++) for (let b = 0; b < a; b++) s.dd[b * nd + a] = s.dd[a * nd + b]!;
}

/** The structured matrix of `flags` (the elements between two flagged coefficients j ≠ k dropped) from a full one */
export function dropSparse(full: StructuredMatrix, flags: readonly boolean[]): StructuredMatrix {
  if (full.sparse.length > 0) throw new Error("dropSparse needs a matrix without sparse coefficients");
  const out = structuredZeros(full.m, flags);
  const nf = full.m;
  const { pos } = positions(out);
  const nd = out.dense.length;
  out.sparse.forEach((j, k) => {
    out.diag[k] = full.dd[j * nf + j]!;
    out.dense.forEach((jd, a) => (out.sd[k * nd + a] = full.dd[j * nf + jd]!));
  });
  out.dense.forEach((ja, a) => out.dense.forEach((jb, b) => (out.dd[a * nd + b] = full.dd[ja * nf + jb]!)));
  void pos;
  return out;
}

/** The element (j, k) */
export function structuredGet(s: StructuredMatrix, j: number, k: number): number {
  const { isSparse, pos } = positions(s);
  const nd = s.dense.length;
  if (isSparse[j] && isSparse[k]) return j === k ? s.diag[pos[j]!]! : 0;
  if (isSparse[j]) return s.sd[pos[j]! * nd + pos[k]!]!;
  if (isSparse[k]) return s.sd[pos[k]! * nd + pos[j]!]!;
  return s.dd[pos[j]! * nd + pos[k]!]!;
}

/** Log partial likelihood, gradient and information at the coefficients (b, β) */
export interface PenalizedCoxEvaluation {
  loglik: number;
  /** ∂ log PL / ∂(b, β) */
  grad: Float64Array;
  /** −∂² log PL / ∂(b, β)² (with the sparse approximation), when asked for */
  info?: StructuredMatrix;
  /** The linear predictors of the sorted rows */
  eta: Float64Array;
}

/** The linear predictors of the sorted rows at (b, β) */
export function linearPredictors(data: PenalizedCoxData, coef: ArrayLike<number>): Float64Array {
  const { x, z, offset, q, p } = data;
  const n = x.length;
  const eta = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let e = offset[i]!;
    const zi = z[i]!;
    for (let k = 0; k < zi.cols.length; k++) e += zi.vals[k]! * coef[zi.cols[k]!]!;
    const xi = x[i]!;
    for (let j = 0; j < p; j++) e += xi[j]! * coef[q + j]!;
    eta[i] = e;
  }
  return eta;
}

/**
 * The log partial likelihood, its gradient and (with `withInfo`) its information at coef = (b, β). Each stratum's
 * risk sums are taken in units of e^M, M the largest linear predictor of the stratum. `sparseFlags` marks the
 * coefficients whose mutual off-diagonal elements of the information are dropped (coxme's sparse approximation).
 */
export function evaluatePenalizedCox(
  data: PenalizedCoxData,
  coef: ArrayLike<number>,
  withInfo: boolean,
  sparseFlags: readonly boolean[] = [],
): PenalizedCoxEvaluation {
  const { time, start, event, weight, stratumEnd, x, z, q, p, efron } = data;
  const n = time.length;
  const m = q + p;
  const eta = linearPredictors(data, coef);
  const grad = new Float64Array(m);
  const info = withInfo ? structuredZeros(m, sparseFlags) : undefined;
  const add = info === undefined ? undefined : adder(info);
  const { isSparse } = info === undefined ? { isSparse: undefined } : positions(info);
  const denseIdx = info?.dense ?? [];
  const sparseIdx = info?.sparse ?? [];
  let loglik = 0;
  // the weights in units of a power of 2 near the largest (the risk sums of weights 1e300 overflowed): the log of the
  // unit is added back to the log likelihood; the gradient and the information are ratios and do not depend on it
  let wMax = 0;
  for (const v of weight) if (v > wMax) wMax = v;
  const wExp = wMax > 0 && Number.isFinite(wMax) ? Math.floor(Math.log2(wMax)) : 0;
  const wUnit = 2 ** wExp;
  const logUnit = wExp * Math.LN2;
  // the per-row weight of the first part of the information, A_i (in units of e^M)
  const aRow = new Float64Array(n);
  const s1 = new Float64Array(m);
  const e1 = new Float64Array(m);
  const mean = new Float64Array(m);
  const md = new Float64Array(info?.dense.length ?? 0);
  const addRow = (target: Float64Array, i: number, r: number): void => {
    const zi = z[i]!;
    for (let k = 0; k < zi.cols.length; k++) target[zi.cols[k]!]! += r * zi.vals[k]!;
    const xi = x[i]!;
    for (let j = 0; j < p; j++) target[q + j]! += r * xi[j]!;
  };
  // The sparse coefficients' parts of the gradient and of the information's second sum are lazy: a sparse
  // coefficient's S1_j is constant between the entries (and exits) of its rows, so Σ_t Σ_s stepW S1_j / S0 is S1_j
  // times a running sum PA of stepW / S0 over the event times of the constant stretch (S1_j² PB for the diagonal,
  // S1_j PC_k for the elements against the dense coefficients, PC_k the running sum of stepW m_k / S0), flushed when
  // S1_j changes; Efron's correction for the coefficients of the rows dying at a time is added at that time. The cost
  // is O(n nnz + events (m_d + p)²) instead of O(events q m_d)
  const lazy = info !== undefined && sparseIdx.length > 0;
  const nd0 = denseIdx.length;
  const lazyPos = new Int32Array(m).fill(-1);
  if (lazy) sparseIdx.forEach((j, k) => (lazyPos[j] = k));
  const snapA = new Float64Array(lazy ? sparseIdx.length : 0);
  const snapB = new Float64Array(lazy ? sparseIdx.length : 0);
  const snapC = new Float64Array(lazy ? sparseIdx.length * nd0 : 0);
  const PC = new Float64Array(nd0);
  let PA = 0;
  let PB = 0;
  const flush = (k: number): void => {
    const j = sparseIdx[k]!;
    const v = s1[j]!;
    if (v !== 0) {
      grad[j]! -= v * (PA - snapA[k]!);
      info!.diag[k]! -= v * v * (PB - snapB[k]!);
      const row = k * nd0;
      for (let a = 0; a < nd0; a++) info!.sd[row + a]! -= v * (PC[a]! - snapC[row + a]!);
    }
    snapA[k] = PA;
    snapB[k] = PB;
    snapC.set(PC, k * nd0);
  };
  /** addRow to s1, flushing the lazy coefficients the row changes */
  const addRisk = (i: number, r: number): void => {
    if (lazy) {
      const zi = z[i]!;
      for (let k = 0; k < zi.cols.length; k++) {
        const lk = lazyPos[zi.cols[k]!]!;
        if (lk >= 0) flush(lk);
      }
    }
    addRow(s1, i, r);
  };
  for (let lo = 0; lo < n; ) {
    let hi = lo;
    while (!stratumEnd[hi]) hi++;
    let top = -Infinity;
    for (let i = lo; i <= hi; i++) if (eta[i]! > top) top = eta[i]!;
    const M = Number.isFinite(top) ? top : 0;
    const r = new Float64Array(hi - lo + 1);
    for (let i = lo; i <= hi; i++) r[i - lo] = (weight[i]! / wUnit) * Math.exp(eta[i]! - M);
    // the event-time groups of the stratum: [first, last] rows with the same stop time
    const groups: { first: number; last: number; aRisk: number; aDeath: number; hasDeath: boolean }[] = [];
    for (let i = lo; i <= hi; ) {
      let j = i;
      while (j < hi && time[j + 1] === time[i]) j++;
      let hasDeath = false;
      for (let k = i; k <= j; k++) if (event[k]) hasDeath = true;
      groups.push({ first: i, last: j, aRisk: 0, aDeath: 0, hasDeath });
      i = j + 1;
    }
    let s0 = 0;
    s1.fill(0);
    if (lazy) {
      PA = 0;
      PB = 0;
      PC.fill(0);
      snapA.fill(0);
      snapB.fill(0);
      snapC.fill(0);
    }
    // counting process: rows enter (by stop time, backwards) and leave when the time reaches their start
    const byStart =
      start === undefined
        ? undefined
        : Array.from({ length: hi - lo + 1 }, (_, k) => lo + k).sort((a, b) => start[b]! - start[a]!);
    let leave = 0;
    for (let g = groups.length - 1; g >= 0; g--) {
      const grp = groups[g]!;
      const t = time[grp.first]!;
      for (let i = grp.first; i <= grp.last; i++) {
        s0 += r[i - lo]!;
        addRisk(i, r[i - lo]!);
      }
      if (byStart !== undefined) {
        // remove the rows with start >= t (not at risk at t)
        while (leave < byStart.length && start![byStart[leave]!]! >= t) {
          const i = byStart[leave]!;
          s0 -= r[i - lo]!;
          addRisk(i, -r[i - lo]!);
          leave++;
        }
      }
      if (!grp.hasDeath) continue;
      let d = 0;
      let dw = 0;
      let e0 = 0;
      e1.fill(0);
      for (let i = grp.first; i <= grp.last; i++) {
        if (!event[i]) continue;
        d++;
        dw += weight[i]!;
        e0 += r[i - lo]!;
        addRow(e1, i, r[i - lo]!);
        loglik += weight[i]! * eta[i]!;
        addRow(grad, i, weight[i]!);
      }
      const steps = efron ? d : 1;
      const stepW = dw / steps;
      let aRisk = 0;
      let aDeath = 0;
      // (lazy: Efron's sums of the dying rows' coefficients, Σ stepW f / S0², Σ stepW f² / S0², Σ stepW f m_k / S0)
      let bf = 0;
      let bff = 0;
      const cf = lazy ? new Float64Array(nd0) : md;
      for (let s = 0; s < steps; s++) {
        const f = efron ? s / steps : 0;
        const s0s = s0 - f * e0;
        loglik -= stepW * (Math.log(s0s) + M + logUnit);
        if (lazy) {
          for (let a = 0; a < nd0; a++) {
            const j = denseIdx[a]!;
            mean[j] = (s1[j]! - f * e1[j]!) / s0s;
            grad[j]! -= stepW * mean[j]!;
          }
          PA += stepW / s0s;
          PB += stepW / (s0s * s0s);
          bf += (stepW * f) / (s0s * s0s);
          bff += (stepW * f * f) / (s0s * s0s);
          for (let a = 0; a < nd0; a++) {
            const mk = mean[denseIdx[a]!]!;
            PC[a]! += (stepW * mk) / s0s;
            cf[a]! += (stepW * f * mk) / s0s;
          }
        } else {
          for (let j = 0; j < m; j++) {
            mean[j] = (s1[j]! - f * e1[j]!) / s0s;
            grad[j]! -= stepW * mean[j]!;
          }
        }
        aRisk += stepW / s0s;
        aDeath += (stepW * f) / s0s;
        if (info !== undefined) {
          // − stepW m m' (pairs of sparse coefficients: the diagonal only), lower triangle of the dense block
          const nd = denseIdx.length;
          const dd = info.dd;
          for (let a = 0; a < nd; a++) md[a] = mean[denseIdx[a]!]!;
          for (let a = 0; a < nd; a++) {
            const va = stepW * md[a]!;
            if (va === 0) continue;
            const row = a * nd;
            for (let b = 0; b <= a; b++) dd[row + b]! -= va * md[b]!;
          }
        }
      }
      if (lazy) {
        // Efron's correction of the sparse coefficients of the rows dying at t (their S1_j − f E1_j)
        for (let i = grp.first; i <= grp.last; i++) {
          if (!event[i]) continue;
          const zi = z[i]!;
          for (let c = 0; c < zi.cols.length; c++) {
            const j = zi.cols[c]!;
            const k = lazyPos[j]!;
            if (k < 0 || e1[j] === 0) continue;
            const ej = e1[j]!;
            grad[j]! += ej * aDeath;
            info!.diag[k]! -= -2 * s1[j]! * ej * bf + ej * ej * bff;
            const row = k * nd0;
            for (let a = 0; a < nd0; a++) info!.sd[row + a]! += ej * cf[a]!;
            // (once per coefficient and time)
            e1[j] = 0;
          }
        }
      }
      grp.aRisk = aRisk;
      grp.aDeath = aDeath;
    }
    // (the lazy coefficients' last stretches)
    if (lazy) for (let k = 0; k < sparseIdx.length; k++) flush(k);
    if (info !== undefined) {
      // A_i: the hazard sums over the event times at which row i is at risk
      const cum: number[] = [];
      let c = 0;
      for (const grp of groups) {
        c += grp.aRisk;
        cum.push(c);
      }
      const groupOf = new Int32Array(hi - lo + 1);
      groups.forEach((grp, g) => {
        for (let i = grp.first; i <= grp.last; i++) groupOf[i - lo] = g;
      });
      // the last group with time <= s (−1 if none), for the start times
      const upTo = (s: number): number => {
        let a = 0;
        let b = groups.length - 1;
        let ans = -1;
        while (a <= b) {
          const mid = (a + b) >> 1;
          if (time[groups[mid]!.first]! <= s) {
            ans = mid;
            a = mid + 1;
          } else b = mid - 1;
        }
        return ans;
      };
      for (let i = lo; i <= hi; i++) {
        const g = groupOf[i - lo]!;
        let a = cum[g]!;
        if (start !== undefined) {
          const k = upTo(start[i]!);
          if (k >= 0) a -= cum[k]!;
        }
        if (event[i]) a -= groups[g]!.aDeath;
        aRow[i] = a * r[i - lo]!;
      }
    }
    lo = hi + 1;
  }
  if (info !== undefined) {
    // + Σ_i w_i r_i A_i c_i c_i'
    for (let i = 0; i < n; i++) {
      const a = aRow[i]!;
      if (a === 0) continue;
      const zi = z[i]!;
      const xi = x[i]!;
      const nz = zi.cols.length;
      for (let k = 0; k < nz; k++) {
        const jk = zi.cols[k]!;
        const vk = a * zi.vals[k]!;
        for (let l = 0; l <= k; l++) {
          const jl = zi.cols[l]!;
          if (jl === jk && l !== k) continue;
          add!(jk, jl, vk * zi.vals[l]!);
        }
        for (let j = 0; j < p; j++) add!(jk, q + j, vk * xi[j]!);
      }
      for (let j = 0; j < p; j++) {
        const vj = a * xi[j]!;
        for (let l = 0; l <= j; l++) add!(q + j, q + l, vj * xi[l]!);
      }
    }
  }
  void isSparse;
  if (info !== undefined) symmetrise(info);
  return { loglik, grad, ...(info === undefined ? {} : { info }), eta };
}

/** The Cholesky factor of a structured matrix: the sparse diagonal's roots, the scaled block and the dense factor */
export interface StructuredFactor {
  s: StructuredMatrix;
  /** sqrt of the sparse diagonal */
  dsq: Float64Array;
  /** L_DS = S_DS / sqrt(d) (|sparse| × |dense|, row-major) */
  lsd: Float64Array;
  /** The lower Cholesky factor of the Schur complement (|dense| × |dense|, row-major) */
  ld: Float64Array;
  /** Whether a pivot was not positive */
  singular: boolean;
  /** log det of the whole matrix */
  logDet: number;
  /** log det of the leading block of the first `qLead` coefficients, if asked for */
  logDetLead?: number;
}

/**
 * Cholesky factorisation of a structured matrix (sparse coefficients first, their block diagonal). `leadCount` asks
 * for the log determinant of the block of the coefficients 0..leadCount−1 too (the b block, H_bb), which needs the
 * dense coefficients among them to come before the others in `s.dense` (they do: the indices are increasing).
 */
export function factorStructured(s: StructuredMatrix, leadCount?: number): StructuredFactor {
  const ns = s.sparse.length;
  const nd = s.dense.length;
  const dsq = new Float64Array(ns);
  const lsd = new Float64Array(ns * nd);
  let logDet = 0;
  let singular = false;
  let logLead = 0;
  for (let k = 0; k < ns; k++) {
    const v = s.diag[k]!;
    if (!(v > 0)) singular = true;
    dsq[k] = Math.sqrt(v);
    logDet += Math.log(v);
    if (leadCount !== undefined && s.sparse[k]! < leadCount) logLead += Math.log(v);
    for (let j = 0; j < nd; j++) lsd[k * nd + j] = s.sd[k * nd + j]! / dsq[k]!;
  }
  // Schur complement S_DD − L_DS' L_DS
  const ld = new Float64Array(nd * nd);
  for (let a = 0; a < nd; a++) {
    for (let b = 0; b <= a; b++) {
      let v = s.dd[a * nd + b]!;
      for (let k = 0; k < ns; k++) v -= lsd[k * nd + a]! * lsd[k * nd + b]!;
      ld[a * nd + b] = v;
    }
  }
  // in-place Cholesky of the lower triangle
  for (let j = 0; j < nd; j++) {
    let v = ld[j * nd + j]!;
    for (let k = 0; k < j; k++) v -= ld[j * nd + k]! * ld[j * nd + k]!;
    if (!(v > 0)) {
      singular = true;
      v = Number.MIN_VALUE;
    }
    const root = Math.sqrt(v);
    ld[j * nd + j] = root;
    logDet += Math.log(v);
    if (leadCount !== undefined && s.dense[j]! < leadCount) logLead += Math.log(v);
    for (let i = j + 1; i < nd; i++) {
      let w = ld[i * nd + j]!;
      for (let k = 0; k < j; k++) w -= ld[i * nd + k]! * ld[j * nd + k]!;
      ld[i * nd + j] = w / root;
    }
  }
  for (let a = 0; a < nd; a++) for (let b = a + 1; b < nd; b++) ld[a * nd + b] = 0;
  return { s, dsq, lsd, ld, singular, logDet, ...(leadCount === undefined ? {} : { logDetLead: logLead }) };
}

/** Solves A y = v with the factor (v indexed by coefficient) */
export function solveStructured(f: StructuredFactor, v: ArrayLike<number>): Float64Array {
  const { s, dsq, lsd, ld } = f;
  const ns = s.sparse.length;
  const nd = s.dense.length;
  // forward: L u = v with L = [[D^½, 0], [L_DS', L_D]]
  const us = new Float64Array(ns);
  for (let k = 0; k < ns; k++) us[k] = v[s.sparse[k]!]! / dsq[k]!;
  const ud = new Float64Array(nd);
  for (let a = 0; a < nd; a++) {
    let w = v[s.dense[a]!]!;
    for (let k = 0; k < ns; k++) w -= lsd[k * nd + a]! * us[k]!;
    for (let b = 0; b < a; b++) w -= ld[a * nd + b]! * ud[b]!;
    ud[a] = w / ld[a * nd + a]!;
  }
  // backward: L' y = u
  const yd = new Float64Array(nd);
  for (let a = nd - 1; a >= 0; a--) {
    let w = ud[a]!;
    for (let b = a + 1; b < nd; b++) w -= ld[b * nd + a]! * yd[b]!;
    yd[a] = w / ld[a * nd + a]!;
  }
  const out = new Float64Array(s.m);
  for (let k = 0; k < ns; k++) {
    let w = us[k]!;
    for (let a = 0; a < nd; a++) w -= lsd[k * nd + a]! * yd[a]!;
    out[s.sparse[k]!] = w / dsq[k]!;
  }
  for (let a = 0; a < nd; a++) out[s.dense[a]!] = yd[a]!;
  return out;
}

/**
 * Selected elements of the inverse: the full columns of the given coefficients (each a solve), and the diagonal of
 * the inverse (each sparse coefficient's diagonal from the factor without a full solve: (A⁻¹)_jj = 1/d_j +
 * l_j' S⁻¹ l_j, l_j = S_jD / d_j; each dense one from the inverse of the Schur complement)
 */
export function inverseDiagonal(f: StructuredFactor): Float64Array {
  const { s, dsq, lsd, ld } = f;
  const ns = s.sparse.length;
  const nd = s.dense.length;
  // the inverse of the Schur complement: L_D^-T L_D^-1
  const linv = new Float64Array(nd * nd);
  for (let j = 0; j < nd; j++) {
    linv[j * nd + j] = 1 / ld[j * nd + j]!;
    for (let i = j + 1; i < nd; i++) {
      let w = 0;
      for (let k = j; k < i; k++) w -= ld[i * nd + k]! * linv[k * nd + j]!;
      linv[i * nd + j] = w / ld[i * nd + i]!;
    }
  }
  const sinv = new Float64Array(nd * nd);
  for (let a = 0; a < nd; a++) {
    for (let b = 0; b <= a; b++) {
      let w = 0;
      for (let k = a; k < nd; k++) w += linv[k * nd + a]! * linv[k * nd + b]!;
      sinv[a * nd + b] = w;
      sinv[b * nd + a] = w;
    }
  }
  const out = new Float64Array(s.m);
  for (let a = 0; a < nd; a++) out[s.dense[a]!] = sinv[a * nd + a]!;
  for (let k = 0; k < ns; k++) {
    // l_j = S_jD / d_j = lsd_k / dsq_k
    let w = 0;
    for (let a = 0; a < nd; a++) {
      const la = lsd[k * nd + a]! / dsq[k]!;
      if (la === 0) continue;
      let t = 0;
      for (let b = 0; b < nd; b++) t += sinv[a * nd + b]! * (lsd[k * nd + b]! / dsq[k]!);
      w += la * t;
    }
    out[s.sparse[k]!] = 1 / s.diag[k]! + w;
  }
  return out;
}

/** The inverse's block of the given coefficients (columns by solves) */
export function inverseBlock(f: StructuredFactor, idx: readonly number[]): number[][] {
  const cols = idx.map((j) => {
    const e = new Float64Array(f.s.m);
    e[j] = 1;
    return solveStructured(f, e);
  });
  return idx.map((_, a) => idx.map((j) => cols[a]![j]!));
}
