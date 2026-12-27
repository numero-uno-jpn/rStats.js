// The double-double loops of summary.ts on four partial sums at once: every step of one sum waits for the step before
// it, the steps of four sums do not, so that long vectors take less than half the time (claude-code-work #33; measured
// in experiments/lanes). Written by scripts/gen-lanes.py. A function returns undefined where a step is not finite:
// summary.ts then takes its own loop, which scales or reports.
import { ddAdd, ddDivNum, ddMul, SPLITTER } from "../special/dd.js";
const LANES = 4;
/** Shorter vectors take the loops of summary.ts */
export const LANES_MIN = 64;
/** The sum hi + lo of the values, and a bound on what its steps rounded away (boundedSum) */
export function laneSum(x) {
    let hi0 = 0;
    let hi1 = 0;
    let hi2 = 0;
    let hi3 = 0;
    let lo0 = 0;
    let lo1 = 0;
    let lo2 = 0;
    let lo3 = 0;
    let lost0 = 0;
    let lost1 = 0;
    let lost2 = 0;
    let lost3 = 0;
    const end = x.length - (x.length % LANES);
    for (let i = 0; i < end; i += LANES) {
        const v0 = x[i + 0];
        const v1 = x[i + 1];
        const v2 = x[i + 2];
        const v3 = x[i + 3];
        const s0 = hi0 + v0;
        const b0 = s0 - hi0;
        const e0 = hi0 - (s0 - b0) + (v0 - b0);
        const u0 = e0 + lo0;
        const t0 = s0 + u0;
        const f0 = u0 - (t0 - s0);
        const c0 = u0 - e0;
        lost0 += Math.abs(e0 - (u0 - c0) + (lo0 - c0));
        if (Math.abs(u0) > Math.abs(s0) && s0 !== 0)
            lost0 += (Math.abs(u0) + Math.abs(s0)) * 2 ** -51;
        hi0 = t0 + f0;
        lo0 = f0 - (hi0 - t0);
        const s1 = hi1 + v1;
        const b1 = s1 - hi1;
        const e1 = hi1 - (s1 - b1) + (v1 - b1);
        const u1 = e1 + lo1;
        const t1 = s1 + u1;
        const f1 = u1 - (t1 - s1);
        const c1 = u1 - e1;
        lost1 += Math.abs(e1 - (u1 - c1) + (lo1 - c1));
        if (Math.abs(u1) > Math.abs(s1) && s1 !== 0)
            lost1 += (Math.abs(u1) + Math.abs(s1)) * 2 ** -51;
        hi1 = t1 + f1;
        lo1 = f1 - (hi1 - t1);
        const s2 = hi2 + v2;
        const b2 = s2 - hi2;
        const e2 = hi2 - (s2 - b2) + (v2 - b2);
        const u2 = e2 + lo2;
        const t2 = s2 + u2;
        const f2 = u2 - (t2 - s2);
        const c2 = u2 - e2;
        lost2 += Math.abs(e2 - (u2 - c2) + (lo2 - c2));
        if (Math.abs(u2) > Math.abs(s2) && s2 !== 0)
            lost2 += (Math.abs(u2) + Math.abs(s2)) * 2 ** -51;
        hi2 = t2 + f2;
        lo2 = f2 - (hi2 - t2);
        const s3 = hi3 + v3;
        const b3 = s3 - hi3;
        const e3 = hi3 - (s3 - b3) + (v3 - b3);
        const u3 = e3 + lo3;
        const t3 = s3 + u3;
        const f3 = u3 - (t3 - s3);
        const c3 = u3 - e3;
        lost3 += Math.abs(e3 - (u3 - c3) + (lo3 - c3));
        if (Math.abs(u3) > Math.abs(s3) && s3 !== 0)
            lost3 += (Math.abs(u3) + Math.abs(s3)) * 2 ** -51;
        hi3 = t3 + f3;
        lo3 = f3 - (hi3 - t3);
    }
    if (!Number.isFinite(hi0 + hi1 + hi2 + hi3 + lo0 + lo1 + lo2 + lo3))
        return undefined;
    // the other partial sums and the last values are added to the first
    const more = [hi1, lo1, hi2, lo2, hi3, lo3];
    for (let i = end; i < x.length; i++)
        more.push(x[i]);
    let lost = lost0 + lost1 + lost2 + lost3;
    for (const v0 of more) {
        const s0 = hi0 + v0;
        const b0 = s0 - hi0;
        const e0 = hi0 - (s0 - b0) + (v0 - b0);
        const u0 = e0 + lo0;
        const t0 = s0 + u0;
        const f0 = u0 - (t0 - s0);
        const c0 = u0 - e0;
        lost += Math.abs(e0 - (u0 - c0) + (lo0 - c0));
        if (Math.abs(u0) > Math.abs(s0) && s0 !== 0)
            lost += (Math.abs(u0) + Math.abs(s0)) * 2 ** -51;
        hi0 = t0 + f0;
        lo0 = f0 - (hi0 - t0);
    }
    if (!Number.isFinite(hi0 + lo0))
        return undefined;
    // (the additions of the bounds round too)
    return { hi: hi0, lo: lo0, shift: 0, lost: lost * (1 + 2 ** -40) };
}
/** The sum of the deviations of x from a mean (meanFromSum) */
export function laneDeviations(x, n1, s6, e8) {
    let hi0 = 0;
    let hi1 = 0;
    let hi2 = 0;
    let hi3 = 0;
    let lo0 = 0;
    let lo1 = 0;
    let lo2 = 0;
    let lo3 = 0;
    const end = x.length - (x.length % LANES);
    for (let i = 0; i < end; i += LANES) {
        const x0 = x[i + 0];
        const x1 = x[i + 1];
        const x2 = x[i + 2];
        const x3 = x[i + 3];
        const xs0 = x0 + n1;
        const xb0 = xs0 - x0;
        const xu0 = x0 - (xs0 - xb0) + (n1 - xb0) + s6;
        const xt0 = xs0 + xu0;
        const xw0 = xu0 - (xt0 - xs0) + e8;
        const dx0 = xt0 + xw0;
        const fx0 = xw0 - (dx0 - xt0);
        const xs1 = x1 + n1;
        const xb1 = xs1 - x1;
        const xu1 = x1 - (xs1 - xb1) + (n1 - xb1) + s6;
        const xt1 = xs1 + xu1;
        const xw1 = xu1 - (xt1 - xs1) + e8;
        const dx1 = xt1 + xw1;
        const fx1 = xw1 - (dx1 - xt1);
        const xs2 = x2 + n1;
        const xb2 = xs2 - x2;
        const xu2 = x2 - (xs2 - xb2) + (n1 - xb2) + s6;
        const xt2 = xs2 + xu2;
        const xw2 = xu2 - (xt2 - xs2) + e8;
        const dx2 = xt2 + xw2;
        const fx2 = xw2 - (dx2 - xt2);
        const xs3 = x3 + n1;
        const xb3 = xs3 - x3;
        const xu3 = x3 - (xs3 - xb3) + (n1 - xb3) + s6;
        const xt3 = xs3 + xu3;
        const xw3 = xu3 - (xt3 - xs3) + e8;
        const dx3 = xt3 + xw3;
        const fx3 = xw3 - (dx3 - xt3);
        const as0 = hi0 + dx0;
        const ab0 = as0 - hi0;
        const ae0 = hi0 - (as0 - ab0) + (dx0 - ab0);
        const ls0 = lo0 + fx0;
        const lb0 = ls0 - lo0;
        const le0 = lo0 - (ls0 - lb0) + (fx0 - lb0);
        const au0 = ae0 + ls0;
        const at0 = as0 + au0;
        const aw0 = au0 - (at0 - as0) + le0;
        hi0 = at0 + aw0;
        lo0 = aw0 - (hi0 - at0);
        const as1 = hi1 + dx1;
        const ab1 = as1 - hi1;
        const ae1 = hi1 - (as1 - ab1) + (dx1 - ab1);
        const ls1 = lo1 + fx1;
        const lb1 = ls1 - lo1;
        const le1 = lo1 - (ls1 - lb1) + (fx1 - lb1);
        const au1 = ae1 + ls1;
        const at1 = as1 + au1;
        const aw1 = au1 - (at1 - as1) + le1;
        hi1 = at1 + aw1;
        lo1 = aw1 - (hi1 - at1);
        const as2 = hi2 + dx2;
        const ab2 = as2 - hi2;
        const ae2 = hi2 - (as2 - ab2) + (dx2 - ab2);
        const ls2 = lo2 + fx2;
        const lb2 = ls2 - lo2;
        const le2 = lo2 - (ls2 - lb2) + (fx2 - lb2);
        const au2 = ae2 + ls2;
        const at2 = as2 + au2;
        const aw2 = au2 - (at2 - as2) + le2;
        hi2 = at2 + aw2;
        lo2 = aw2 - (hi2 - at2);
        const as3 = hi3 + dx3;
        const ab3 = as3 - hi3;
        const ae3 = hi3 - (as3 - ab3) + (dx3 - ab3);
        const ls3 = lo3 + fx3;
        const lb3 = ls3 - lo3;
        const le3 = lo3 - (ls3 - lb3) + (fx3 - lb3);
        const au3 = ae3 + ls3;
        const at3 = as3 + au3;
        const aw3 = au3 - (at3 - as3) + le3;
        hi3 = at3 + aw3;
        lo3 = aw3 - (hi3 - at3);
    }
    for (let i = end; i < x.length; i++) {
        const x0 = x[i];
        const xs0 = x0 + n1;
        const xb0 = xs0 - x0;
        const xu0 = x0 - (xs0 - xb0) + (n1 - xb0) + s6;
        const xt0 = xs0 + xu0;
        const xw0 = xu0 - (xt0 - xs0) + e8;
        const dx0 = xt0 + xw0;
        const fx0 = xw0 - (dx0 - xt0);
        const as0 = hi0 + dx0;
        const ab0 = as0 - hi0;
        const ae0 = hi0 - (as0 - ab0) + (dx0 - ab0);
        const ls0 = lo0 + fx0;
        const lb0 = ls0 - lo0;
        const le0 = lo0 - (ls0 - lb0) + (fx0 - lb0);
        const au0 = ae0 + ls0;
        const at0 = as0 + au0;
        const aw0 = au0 - (at0 - as0) + le0;
        hi0 = at0 + aw0;
        lo0 = aw0 - (hi0 - at0);
    }
    let s = [hi0, lo0];
    s = ddAdd(s, [hi1, lo1]);
    s = ddAdd(s, [hi2, lo2]);
    s = ddAdd(s, [hi3, lo3]);
    return Number.isFinite(s[0] + s[1]) ? s : undefined;
}
/** The sum of the squared deviations (sumProducts of one variable) */
export function laneSquares(cx) {
    const { xs, n1, s6, e8 } = cx;
    let hi0 = 0;
    let hi1 = 0;
    let hi2 = 0;
    let hi3 = 0;
    let lo0 = 0;
    let lo1 = 0;
    let lo2 = 0;
    let lo3 = 0;
    const end = xs.length - (xs.length % LANES);
    for (let i = 0; i < end; i += LANES) {
        const x0 = xs[i + 0];
        const x1 = xs[i + 1];
        const x2 = xs[i + 2];
        const x3 = xs[i + 3];
        const xs0 = x0 + n1;
        const xb0 = xs0 - x0;
        const xu0 = x0 - (xs0 - xb0) + (n1 - xb0) + s6;
        const xt0 = xs0 + xu0;
        const xw0 = xu0 - (xt0 - xs0) + e8;
        const dx0 = xt0 + xw0;
        const fx0 = xw0 - (dx0 - xt0);
        const xs1 = x1 + n1;
        const xb1 = xs1 - x1;
        const xu1 = x1 - (xs1 - xb1) + (n1 - xb1) + s6;
        const xt1 = xs1 + xu1;
        const xw1 = xu1 - (xt1 - xs1) + e8;
        const dx1 = xt1 + xw1;
        const fx1 = xw1 - (dx1 - xt1);
        const xs2 = x2 + n1;
        const xb2 = xs2 - x2;
        const xu2 = x2 - (xs2 - xb2) + (n1 - xb2) + s6;
        const xt2 = xs2 + xu2;
        const xw2 = xu2 - (xt2 - xs2) + e8;
        const dx2 = xt2 + xw2;
        const fx2 = xw2 - (dx2 - xt2);
        const xs3 = x3 + n1;
        const xb3 = xs3 - x3;
        const xu3 = x3 - (xs3 - xb3) + (n1 - xb3) + s6;
        const xt3 = xs3 + xu3;
        const xw3 = xu3 - (xt3 - xs3) + e8;
        const dx3 = xt3 + xw3;
        const fx3 = xw3 - (dx3 - xt3);
        const pp0 = dx0 * dx0;
        const pc0 = SPLITTER * dx0;
        const ph0 = pc0 - (pc0 - dx0);
        const pl0 = dx0 - ph0;
        const pe0 = ph0 * ph0 - pp0 + ph0 * pl0 + pl0 * ph0 + pl0 * pl0 + (dx0 * fx0 + fx0 * dx0);
        const qh0 = pp0 + pe0;
        const ql0 = pe0 - (qh0 - pp0);
        const pp1 = dx1 * dx1;
        const pc1 = SPLITTER * dx1;
        const ph1 = pc1 - (pc1 - dx1);
        const pl1 = dx1 - ph1;
        const pe1 = ph1 * ph1 - pp1 + ph1 * pl1 + pl1 * ph1 + pl1 * pl1 + (dx1 * fx1 + fx1 * dx1);
        const qh1 = pp1 + pe1;
        const ql1 = pe1 - (qh1 - pp1);
        const pp2 = dx2 * dx2;
        const pc2 = SPLITTER * dx2;
        const ph2 = pc2 - (pc2 - dx2);
        const pl2 = dx2 - ph2;
        const pe2 = ph2 * ph2 - pp2 + ph2 * pl2 + pl2 * ph2 + pl2 * pl2 + (dx2 * fx2 + fx2 * dx2);
        const qh2 = pp2 + pe2;
        const ql2 = pe2 - (qh2 - pp2);
        const pp3 = dx3 * dx3;
        const pc3 = SPLITTER * dx3;
        const ph3 = pc3 - (pc3 - dx3);
        const pl3 = dx3 - ph3;
        const pe3 = ph3 * ph3 - pp3 + ph3 * pl3 + pl3 * ph3 + pl3 * pl3 + (dx3 * fx3 + fx3 * dx3);
        const qh3 = pp3 + pe3;
        const ql3 = pe3 - (qh3 - pp3);
        const as0 = hi0 + qh0;
        const ab0 = as0 - hi0;
        const ae0 = hi0 - (as0 - ab0) + (qh0 - ab0);
        const ls0 = lo0 + ql0;
        const lb0 = ls0 - lo0;
        const le0 = lo0 - (ls0 - lb0) + (ql0 - lb0);
        const au0 = ae0 + ls0;
        const at0 = as0 + au0;
        const aw0 = au0 - (at0 - as0) + le0;
        hi0 = at0 + aw0;
        lo0 = aw0 - (hi0 - at0);
        const as1 = hi1 + qh1;
        const ab1 = as1 - hi1;
        const ae1 = hi1 - (as1 - ab1) + (qh1 - ab1);
        const ls1 = lo1 + ql1;
        const lb1 = ls1 - lo1;
        const le1 = lo1 - (ls1 - lb1) + (ql1 - lb1);
        const au1 = ae1 + ls1;
        const at1 = as1 + au1;
        const aw1 = au1 - (at1 - as1) + le1;
        hi1 = at1 + aw1;
        lo1 = aw1 - (hi1 - at1);
        const as2 = hi2 + qh2;
        const ab2 = as2 - hi2;
        const ae2 = hi2 - (as2 - ab2) + (qh2 - ab2);
        const ls2 = lo2 + ql2;
        const lb2 = ls2 - lo2;
        const le2 = lo2 - (ls2 - lb2) + (ql2 - lb2);
        const au2 = ae2 + ls2;
        const at2 = as2 + au2;
        const aw2 = au2 - (at2 - as2) + le2;
        hi2 = at2 + aw2;
        lo2 = aw2 - (hi2 - at2);
        const as3 = hi3 + qh3;
        const ab3 = as3 - hi3;
        const ae3 = hi3 - (as3 - ab3) + (qh3 - ab3);
        const ls3 = lo3 + ql3;
        const lb3 = ls3 - lo3;
        const le3 = lo3 - (ls3 - lb3) + (ql3 - lb3);
        const au3 = ae3 + ls3;
        const at3 = as3 + au3;
        const aw3 = au3 - (at3 - as3) + le3;
        hi3 = at3 + aw3;
        lo3 = aw3 - (hi3 - at3);
    }
    for (let i = end; i < xs.length; i++) {
        const x0 = xs[i];
        const xs0 = x0 + n1;
        const xb0 = xs0 - x0;
        const xu0 = x0 - (xs0 - xb0) + (n1 - xb0) + s6;
        const xt0 = xs0 + xu0;
        const xw0 = xu0 - (xt0 - xs0) + e8;
        const dx0 = xt0 + xw0;
        const fx0 = xw0 - (dx0 - xt0);
        const pp0 = dx0 * dx0;
        const pc0 = SPLITTER * dx0;
        const ph0 = pc0 - (pc0 - dx0);
        const pl0 = dx0 - ph0;
        const pe0 = ph0 * ph0 - pp0 + ph0 * pl0 + pl0 * ph0 + pl0 * pl0 + (dx0 * fx0 + fx0 * dx0);
        const qh0 = pp0 + pe0;
        const ql0 = pe0 - (qh0 - pp0);
        const as0 = hi0 + qh0;
        const ab0 = as0 - hi0;
        const ae0 = hi0 - (as0 - ab0) + (qh0 - ab0);
        const ls0 = lo0 + ql0;
        const lb0 = ls0 - lo0;
        const le0 = lo0 - (ls0 - lb0) + (ql0 - lb0);
        const au0 = ae0 + ls0;
        const at0 = as0 + au0;
        const aw0 = au0 - (at0 - as0) + le0;
        hi0 = at0 + aw0;
        lo0 = aw0 - (hi0 - at0);
    }
    let s = [hi0, lo0];
    s = ddAdd(s, [hi1, lo1]);
    s = ddAdd(s, [hi2, lo2]);
    s = ddAdd(s, [hi3, lo3]);
    return Number.isFinite(s[0] + s[1]) ? s : undefined;
}
/** The sum of the products of the deviations (sumProducts of two variables) */
export function laneProducts(cx, cy) {
    const { xs, n1: xn1, s6: xs6, e8: xe8 } = cx;
    const { xs: ys, n1: yn1, s6: ys6, e8: ye8 } = cy;
    let hi0 = 0;
    let hi1 = 0;
    let hi2 = 0;
    let hi3 = 0;
    let lo0 = 0;
    let lo1 = 0;
    let lo2 = 0;
    let lo3 = 0;
    const end = xs.length - (xs.length % LANES);
    for (let i = 0; i < end; i += LANES) {
        const x0 = xs[i + 0];
        const x1 = xs[i + 1];
        const x2 = xs[i + 2];
        const x3 = xs[i + 3];
        const y0 = ys[i + 0];
        const y1 = ys[i + 1];
        const y2 = ys[i + 2];
        const y3 = ys[i + 3];
        const xs0 = x0 + xn1;
        const xb0 = xs0 - x0;
        const xu0 = x0 - (xs0 - xb0) + (xn1 - xb0) + xs6;
        const xt0 = xs0 + xu0;
        const xw0 = xu0 - (xt0 - xs0) + xe8;
        const dx0 = xt0 + xw0;
        const fx0 = xw0 - (dx0 - xt0);
        const xs1 = x1 + xn1;
        const xb1 = xs1 - x1;
        const xu1 = x1 - (xs1 - xb1) + (xn1 - xb1) + xs6;
        const xt1 = xs1 + xu1;
        const xw1 = xu1 - (xt1 - xs1) + xe8;
        const dx1 = xt1 + xw1;
        const fx1 = xw1 - (dx1 - xt1);
        const xs2 = x2 + xn1;
        const xb2 = xs2 - x2;
        const xu2 = x2 - (xs2 - xb2) + (xn1 - xb2) + xs6;
        const xt2 = xs2 + xu2;
        const xw2 = xu2 - (xt2 - xs2) + xe8;
        const dx2 = xt2 + xw2;
        const fx2 = xw2 - (dx2 - xt2);
        const xs3 = x3 + xn1;
        const xb3 = xs3 - x3;
        const xu3 = x3 - (xs3 - xb3) + (xn1 - xb3) + xs6;
        const xt3 = xs3 + xu3;
        const xw3 = xu3 - (xt3 - xs3) + xe8;
        const dx3 = xt3 + xw3;
        const fx3 = xw3 - (dx3 - xt3);
        const ys0 = y0 + yn1;
        const yb0 = ys0 - y0;
        const yu0 = y0 - (ys0 - yb0) + (yn1 - yb0) + ys6;
        const yt0 = ys0 + yu0;
        const yw0 = yu0 - (yt0 - ys0) + ye8;
        const dy0 = yt0 + yw0;
        const fy0 = yw0 - (dy0 - yt0);
        const ys1 = y1 + yn1;
        const yb1 = ys1 - y1;
        const yu1 = y1 - (ys1 - yb1) + (yn1 - yb1) + ys6;
        const yt1 = ys1 + yu1;
        const yw1 = yu1 - (yt1 - ys1) + ye8;
        const dy1 = yt1 + yw1;
        const fy1 = yw1 - (dy1 - yt1);
        const ys2 = y2 + yn1;
        const yb2 = ys2 - y2;
        const yu2 = y2 - (ys2 - yb2) + (yn1 - yb2) + ys6;
        const yt2 = ys2 + yu2;
        const yw2 = yu2 - (yt2 - ys2) + ye8;
        const dy2 = yt2 + yw2;
        const fy2 = yw2 - (dy2 - yt2);
        const ys3 = y3 + yn1;
        const yb3 = ys3 - y3;
        const yu3 = y3 - (ys3 - yb3) + (yn1 - yb3) + ys6;
        const yt3 = ys3 + yu3;
        const yw3 = yu3 - (yt3 - ys3) + ye8;
        const dy3 = yt3 + yw3;
        const fy3 = yw3 - (dy3 - yt3);
        const pp0 = dx0 * dy0;
        const pc0 = SPLITTER * dx0;
        const ph0 = pc0 - (pc0 - dx0);
        const pl0 = dx0 - ph0;
        const rc0 = SPLITTER * dy0;
        const rh0 = rc0 - (rc0 - dy0);
        const rl0 = dy0 - rh0;
        const pe0 = ph0 * rh0 - pp0 + ph0 * rl0 + pl0 * rh0 + pl0 * rl0 + (dx0 * fy0 + fx0 * dy0);
        const qh0 = pp0 + pe0;
        const ql0 = pe0 - (qh0 - pp0);
        const pp1 = dx1 * dy1;
        const pc1 = SPLITTER * dx1;
        const ph1 = pc1 - (pc1 - dx1);
        const pl1 = dx1 - ph1;
        const rc1 = SPLITTER * dy1;
        const rh1 = rc1 - (rc1 - dy1);
        const rl1 = dy1 - rh1;
        const pe1 = ph1 * rh1 - pp1 + ph1 * rl1 + pl1 * rh1 + pl1 * rl1 + (dx1 * fy1 + fx1 * dy1);
        const qh1 = pp1 + pe1;
        const ql1 = pe1 - (qh1 - pp1);
        const pp2 = dx2 * dy2;
        const pc2 = SPLITTER * dx2;
        const ph2 = pc2 - (pc2 - dx2);
        const pl2 = dx2 - ph2;
        const rc2 = SPLITTER * dy2;
        const rh2 = rc2 - (rc2 - dy2);
        const rl2 = dy2 - rh2;
        const pe2 = ph2 * rh2 - pp2 + ph2 * rl2 + pl2 * rh2 + pl2 * rl2 + (dx2 * fy2 + fx2 * dy2);
        const qh2 = pp2 + pe2;
        const ql2 = pe2 - (qh2 - pp2);
        const pp3 = dx3 * dy3;
        const pc3 = SPLITTER * dx3;
        const ph3 = pc3 - (pc3 - dx3);
        const pl3 = dx3 - ph3;
        const rc3 = SPLITTER * dy3;
        const rh3 = rc3 - (rc3 - dy3);
        const rl3 = dy3 - rh3;
        const pe3 = ph3 * rh3 - pp3 + ph3 * rl3 + pl3 * rh3 + pl3 * rl3 + (dx3 * fy3 + fx3 * dy3);
        const qh3 = pp3 + pe3;
        const ql3 = pe3 - (qh3 - pp3);
        const as0 = hi0 + qh0;
        const ab0 = as0 - hi0;
        const ae0 = hi0 - (as0 - ab0) + (qh0 - ab0);
        const ls0 = lo0 + ql0;
        const lb0 = ls0 - lo0;
        const le0 = lo0 - (ls0 - lb0) + (ql0 - lb0);
        const au0 = ae0 + ls0;
        const at0 = as0 + au0;
        const aw0 = au0 - (at0 - as0) + le0;
        hi0 = at0 + aw0;
        lo0 = aw0 - (hi0 - at0);
        const as1 = hi1 + qh1;
        const ab1 = as1 - hi1;
        const ae1 = hi1 - (as1 - ab1) + (qh1 - ab1);
        const ls1 = lo1 + ql1;
        const lb1 = ls1 - lo1;
        const le1 = lo1 - (ls1 - lb1) + (ql1 - lb1);
        const au1 = ae1 + ls1;
        const at1 = as1 + au1;
        const aw1 = au1 - (at1 - as1) + le1;
        hi1 = at1 + aw1;
        lo1 = aw1 - (hi1 - at1);
        const as2 = hi2 + qh2;
        const ab2 = as2 - hi2;
        const ae2 = hi2 - (as2 - ab2) + (qh2 - ab2);
        const ls2 = lo2 + ql2;
        const lb2 = ls2 - lo2;
        const le2 = lo2 - (ls2 - lb2) + (ql2 - lb2);
        const au2 = ae2 + ls2;
        const at2 = as2 + au2;
        const aw2 = au2 - (at2 - as2) + le2;
        hi2 = at2 + aw2;
        lo2 = aw2 - (hi2 - at2);
        const as3 = hi3 + qh3;
        const ab3 = as3 - hi3;
        const ae3 = hi3 - (as3 - ab3) + (qh3 - ab3);
        const ls3 = lo3 + ql3;
        const lb3 = ls3 - lo3;
        const le3 = lo3 - (ls3 - lb3) + (ql3 - lb3);
        const au3 = ae3 + ls3;
        const at3 = as3 + au3;
        const aw3 = au3 - (at3 - as3) + le3;
        hi3 = at3 + aw3;
        lo3 = aw3 - (hi3 - at3);
    }
    for (let i = end; i < xs.length; i++) {
        const x0 = xs[i];
        const y0 = ys[i];
        const xs0 = x0 + xn1;
        const xb0 = xs0 - x0;
        const xu0 = x0 - (xs0 - xb0) + (xn1 - xb0) + xs6;
        const xt0 = xs0 + xu0;
        const xw0 = xu0 - (xt0 - xs0) + xe8;
        const dx0 = xt0 + xw0;
        const fx0 = xw0 - (dx0 - xt0);
        const ys0 = y0 + yn1;
        const yb0 = ys0 - y0;
        const yu0 = y0 - (ys0 - yb0) + (yn1 - yb0) + ys6;
        const yt0 = ys0 + yu0;
        const yw0 = yu0 - (yt0 - ys0) + ye8;
        const dy0 = yt0 + yw0;
        const fy0 = yw0 - (dy0 - yt0);
        const pp0 = dx0 * dy0;
        const pc0 = SPLITTER * dx0;
        const ph0 = pc0 - (pc0 - dx0);
        const pl0 = dx0 - ph0;
        const rc0 = SPLITTER * dy0;
        const rh0 = rc0 - (rc0 - dy0);
        const rl0 = dy0 - rh0;
        const pe0 = ph0 * rh0 - pp0 + ph0 * rl0 + pl0 * rh0 + pl0 * rl0 + (dx0 * fy0 + fx0 * dy0);
        const qh0 = pp0 + pe0;
        const ql0 = pe0 - (qh0 - pp0);
        const as0 = hi0 + qh0;
        const ab0 = as0 - hi0;
        const ae0 = hi0 - (as0 - ab0) + (qh0 - ab0);
        const ls0 = lo0 + ql0;
        const lb0 = ls0 - lo0;
        const le0 = lo0 - (ls0 - lb0) + (ql0 - lb0);
        const au0 = ae0 + ls0;
        const at0 = as0 + au0;
        const aw0 = au0 - (at0 - as0) + le0;
        hi0 = at0 + aw0;
        lo0 = aw0 - (hi0 - at0);
    }
    let s = [hi0, lo0];
    s = ddAdd(s, [hi1, lo1]);
    s = ddAdd(s, [hi2, lo2]);
    s = ddAdd(s, [hi3, lo3]);
    return Number.isFinite(s[0] + s[1]) ? s : undefined;
}
/**
 * The sum hi + lo of the values in plain additions, and a bound on its error. Every value is cut in two without error,
 * by adding and subtracting a power of 2 (sigma) of at least 2 n max |x|: the high parts are multiples of 2^-53 sigma
 * whose sums stay below sigma, so that they are added exactly; the low parts are at most 2^-53 sigma, and so is the
 * rounding of their sum about n^2 / 4 times 2^-106 sigma (the extraction of Rump, Ogita and Oishi, 2008). undefined
 * where a value is not a finite number, and out of the range in which this holds.
 */
export function splitSum(x) {
    const n = x.length;
    const end = n - (n % LANES);
    let m0 = 0;
    let m1 = 0;
    let m2 = 0;
    let m3 = 0;
    for (let i = 0; i < end; i += LANES) {
        const v0 = x[i + 0];
        const v1 = x[i + 1];
        const v2 = x[i + 2];
        const v3 = x[i + 3];
        if (!(Number.isFinite(v0) && Number.isFinite(v1) && Number.isFinite(v2) && Number.isFinite(v3)))
            return undefined;
        const a0 = Math.abs(v0);
        if (a0 > m0)
            m0 = a0;
        const a1 = Math.abs(v1);
        if (a1 > m1)
            m1 = a1;
        const a2 = Math.abs(v2);
        if (a2 > m2)
            m2 = a2;
        const a3 = Math.abs(v3);
        if (a3 > m3)
            m3 = a3;
    }
    for (let i = end; i < n; i++) {
        if (!Number.isFinite(x[i]))
            return undefined;
        m0 = Math.max(m0, Math.abs(x[i]));
    }
    const max = Math.max(m0, m1, m2, m3);
    if (!(max > 2 ** -800 && max < 2 ** 900) || n > 2 ** 24)
        return undefined;
    const least = 2 * n * max;
    let sigma = 2 ** Math.ceil(Math.log2(least));
    if (sigma < least)
        sigma *= 2;
    let h0 = 0;
    let h1 = 0;
    let h2 = 0;
    let h3 = 0;
    let l0 = 0;
    let l1 = 0;
    let l2 = 0;
    let l3 = 0;
    for (let i = 0; i < end; i += LANES) {
        const v0 = x[i + 0];
        const v1 = x[i + 1];
        const v2 = x[i + 2];
        const v3 = x[i + 3];
        const p0 = sigma + v0 - sigma;
        h0 += p0;
        l0 += v0 - p0;
        const p1 = sigma + v1 - sigma;
        h1 += p1;
        l1 += v1 - p1;
        const p2 = sigma + v2 - sigma;
        h2 += p2;
        l2 += v2 - p2;
        const p3 = sigma + v3 - sigma;
        h3 += p3;
        l3 += v3 - p3;
    }
    for (let i = end; i < n; i++) {
        const p = sigma + x[i] - sigma;
        h0 += p;
        l0 += x[i] - p;
    }
    const h = h0 + h1 + h2 + h3;
    const l = l0 + l1 + l2 + l3;
    const hi = h + l;
    const b = hi - h;
    return { hi, lo: h - (hi - b) + (l - b), lost: (n / LANES + 8) * 2 ** -53 * (n * 2 ** -53 * sigma) * (1 + 2 ** -20) };
}
/**
 * Where to cut the values of x so that the sums of a and of a^2 (and of a a' with another variable) are exact: a is a
 * multiple of grid, and n size^2 at most 2^53 grid^2. c is taken off where that is exact (every value within a factor
 * of 2 of it, Sterbenz). undefined for a value that is not a finite number, constant data and extreme magnitudes
 */
export function cutOf(x) {
    const n = x.length;
    if (n > 2 ** 22)
        return undefined;
    const end = n - (n % LANES);
    let lo0 = Infinity;
    let lo1 = Infinity;
    let lo2 = Infinity;
    let lo3 = Infinity;
    let hi0 = -Infinity;
    let hi1 = -Infinity;
    let hi2 = -Infinity;
    let hi3 = -Infinity;
    let s0 = 0;
    let s1 = 0;
    let s2 = 0;
    let s3 = 0;
    for (let i = 0; i < end; i += LANES) {
        const v0 = x[i + 0];
        const v1 = x[i + 1];
        const v2 = x[i + 2];
        const v3 = x[i + 3];
        if (!(Number.isFinite(v0) && Number.isFinite(v1) && Number.isFinite(v2) && Number.isFinite(v3)))
            return undefined;
        if (v0 < lo0)
            lo0 = v0;
        if (v0 > hi0)
            hi0 = v0;
        s0 += v0;
        if (v1 < lo1)
            lo1 = v1;
        if (v1 > hi1)
            hi1 = v1;
        s1 += v1;
        if (v2 < lo2)
            lo2 = v2;
        if (v2 > hi2)
            hi2 = v2;
        s2 += v2;
        if (v3 < lo3)
            lo3 = v3;
        if (v3 > hi3)
            hi3 = v3;
        s3 += v3;
    }
    for (let i = end; i < n; i++) {
        const v = x[i];
        if (!Number.isFinite(v))
            return undefined;
        lo0 = Math.min(lo0, v);
        hi0 = Math.max(hi0, v);
        s0 += v;
    }
    const min = Math.min(lo0, lo1, lo2, lo3);
    const max = Math.max(hi0, hi1, hi2, hi3);
    if (min === max)
        return undefined;
    let c = (s0 + s1 + s2 + s3) / n;
    if (!(c > 0 ? 2 * min >= c && max <= 2 * c : 2 * max <= c && min >= 2 * c))
        c = 0;
    const size = Math.max(max - c, c - min);
    if (!(size > 2 ** -300 && size < 2 ** 300))
        return undefined;
    const grid = 2 ** Math.ceil(Math.log2(size * Math.sqrt(n)) - 26.49);
    return { x, c, size, grid, cut: 1.5 * 2 ** 52 * grid };
}
/** The sum of x - c from the exact sum m of the a and the plain sum r of the b (for c = 0 from splitSum, more exactly) */
function sumOfCut(k, m, r) {
    const n = k.x.length;
    if (k.c !== 0) {
        // every value and c, at least |c| / 2 in size, are multiples of the last place of c / 2, and so are the b: their sum
        // is exact where it stays below 2^53 of them (a further factor of 2 for the rounding of the logarithm)
        const place = 2 ** (Math.floor(Math.log2(Math.abs(k.c))) - 54);
        return { s: ddAdd([m, 0], [r, 0]), lost: n * k.grid <= 2 ** 53 * place ? 0 : (n / LANES + 8) * 2 ** -54 * n * k.grid };
    }
    const s = splitSum(k.x);
    return s && { s: [s.hi, s.lo], lost: s.lost };
}
/**
 * The sum of the products of the deviations from the means: exact (the sum of a a') + high + low (the rest of the
 * products, the sizes of whose terms add up to at most `sizes`, cut in two at cut2) - sx sy / n
 */
function aboutMeans(kx, ky, sx, sy, exact, high, low, sizes, cut2) {
    const n = kx.x.length;
    const q = ddDivNum(ddMul(sx.s, sy.s), n);
    const s = ddAdd(ddAdd(ddAdd([exact, 0], [high, 0]), [low, 0]), [-q[0], -q[1]]);
    // two roundings of every term, the plain sum of the low parts, the sums of x and y, and the double-double steps
    const lost = 2 ** -52 * sizes + (n / LANES + 8) * n * 2 ** -106 * cut2
        + (Math.abs(sx.s[0]) * sy.lost + Math.abs(sy.s[0]) * sx.lost + sx.lost * sy.lost) / n + n * kx.size * ky.size * 2 ** -98;
    return { s, lost: lost * (1 + 2 ** -20) };
}
/** A power of 2 of at least 4 n t, for the second cut */
const secondCut = (n, t) => 2 ** (Math.ceil(Math.log2(2 * n * t)) + 1);
/**
 * The sum of x - c, that of the squared deviations from the mean, (a + b)^2 = a^2 + b (x - c + a), and the exact sum
 * `squares` of the a^2, which bounds that of the sizes: sum |a| <= sqrt(n sum a^2)
 */
export function splitSquares(k) {
    const { x } = k;
    const n = x.length;
    const t = 1.01 * k.grid * k.size;
    const cut2 = secondCut(n, t);
    const { c, cut } = k;
    let q0 = 0;
    let q1 = 0;
    let q2 = 0;
    let q3 = 0;
    let m0 = 0;
    let m1 = 0;
    let m2 = 0;
    let m3 = 0;
    let r0 = 0;
    let r1 = 0;
    let r2 = 0;
    let r3 = 0;
    let th0 = 0;
    let th1 = 0;
    let th2 = 0;
    let th3 = 0;
    let tl0 = 0;
    let tl1 = 0;
    let tl2 = 0;
    let tl3 = 0;
    const end = x.length - (x.length % LANES);
    for (let i = 0; i < end; i += LANES) {
        const v0 = x[i + 0];
        const v1 = x[i + 1];
        const v2 = x[i + 2];
        const v3 = x[i + 3];
        const d0 = v0 - c;
        const a0 = cut + d0 - cut;
        const b0 = d0 - a0;
        q0 += a0 * a0;
        m0 += a0;
        r0 += b0;
        const t0 = b0 * (d0 + a0);
        const tp0 = cut2 + t0 - cut2;
        th0 += tp0;
        tl0 += t0 - tp0;
        const d1 = v1 - c;
        const a1 = cut + d1 - cut;
        const b1 = d1 - a1;
        q1 += a1 * a1;
        m1 += a1;
        r1 += b1;
        const t1 = b1 * (d1 + a1);
        const tp1 = cut2 + t1 - cut2;
        th1 += tp1;
        tl1 += t1 - tp1;
        const d2 = v2 - c;
        const a2 = cut + d2 - cut;
        const b2 = d2 - a2;
        q2 += a2 * a2;
        m2 += a2;
        r2 += b2;
        const t2 = b2 * (d2 + a2);
        const tp2 = cut2 + t2 - cut2;
        th2 += tp2;
        tl2 += t2 - tp2;
        const d3 = v3 - c;
        const a3 = cut + d3 - cut;
        const b3 = d3 - a3;
        q3 += a3 * a3;
        m3 += a3;
        r3 += b3;
        const t3 = b3 * (d3 + a3);
        const tp3 = cut2 + t3 - cut2;
        th3 += tp3;
        tl3 += t3 - tp3;
    }
    for (let i = end; i < x.length; i++) {
        const v0 = x[i];
        const d0 = v0 - c;
        const a0 = cut + d0 - cut;
        const b0 = d0 - a0;
        q0 += a0 * a0;
        m0 += a0;
        r0 += b0;
        const t0 = b0 * (d0 + a0);
        const tp0 = cut2 + t0 - cut2;
        th0 += tp0;
        tl0 += t0 - tp0;
    }
    const sum = sumOfCut(k, m0 + m1 + m2 + m3, r0 + r1 + r2 + r3);
    if (sum === undefined)
        return undefined;
    const squares = q0 + q1 + q2 + q3;
    const sizes = (k.grid / 2) * (2 * Math.sqrt(n * squares) + (n * k.grid) / 2);
    return { sum, ss: aboutMeans(k, k, sum, sum, squares, th0 + th1 + th2 + th3, tl0 + tl1 + tl2 + tl3, sizes, cut2), squares };
}
/** The sum of the products of the deviations of two variables, a a' + (b (y - c') + a b'), with their sums and sums of a^2 */
export function splitProducts(kx, ky, sx, sy, xx, yy) {
    const { x, c: xc, cut: xcut } = kx;
    const { x: y, c: yc, cut: ycut } = ky;
    const n = x.length;
    const t = 0.51 * (kx.grid * ky.size + ky.grid * kx.size);
    const cut2 = secondCut(n, t);
    let q0 = 0;
    let q1 = 0;
    let q2 = 0;
    let q3 = 0;
    let th0 = 0;
    let th1 = 0;
    let th2 = 0;
    let th3 = 0;
    let tl0 = 0;
    let tl1 = 0;
    let tl2 = 0;
    let tl3 = 0;
    const end = x.length - (x.length % LANES);
    for (let i = 0; i < end; i += LANES) {
        const v0 = x[i + 0];
        const v1 = x[i + 1];
        const v2 = x[i + 2];
        const v3 = x[i + 3];
        const w0 = y[i + 0];
        const w1 = y[i + 1];
        const w2 = y[i + 2];
        const w3 = y[i + 3];
        const xd0 = v0 - xc;
        const xa0 = xcut + xd0 - xcut;
        const xb0 = xd0 - xa0;
        const yd0 = w0 - yc;
        const ya0 = ycut + yd0 - ycut;
        const yb0 = yd0 - ya0;
        q0 += xa0 * ya0;
        const t0 = xb0 * yd0 + xa0 * yb0;
        const tp0 = cut2 + t0 - cut2;
        th0 += tp0;
        tl0 += t0 - tp0;
        const xd1 = v1 - xc;
        const xa1 = xcut + xd1 - xcut;
        const xb1 = xd1 - xa1;
        const yd1 = w1 - yc;
        const ya1 = ycut + yd1 - ycut;
        const yb1 = yd1 - ya1;
        q1 += xa1 * ya1;
        const t1 = xb1 * yd1 + xa1 * yb1;
        const tp1 = cut2 + t1 - cut2;
        th1 += tp1;
        tl1 += t1 - tp1;
        const xd2 = v2 - xc;
        const xa2 = xcut + xd2 - xcut;
        const xb2 = xd2 - xa2;
        const yd2 = w2 - yc;
        const ya2 = ycut + yd2 - ycut;
        const yb2 = yd2 - ya2;
        q2 += xa2 * ya2;
        const t2 = xb2 * yd2 + xa2 * yb2;
        const tp2 = cut2 + t2 - cut2;
        th2 += tp2;
        tl2 += t2 - tp2;
        const xd3 = v3 - xc;
        const xa3 = xcut + xd3 - xcut;
        const xb3 = xd3 - xa3;
        const yd3 = w3 - yc;
        const ya3 = ycut + yd3 - ycut;
        const yb3 = yd3 - ya3;
        q3 += xa3 * ya3;
        const t3 = xb3 * yd3 + xa3 * yb3;
        const tp3 = cut2 + t3 - cut2;
        th3 += tp3;
        tl3 += t3 - tp3;
    }
    for (let i = end; i < x.length; i++) {
        const v0 = x[i];
        const w0 = y[i];
        const xd0 = v0 - xc;
        const xa0 = xcut + xd0 - xcut;
        const xb0 = xd0 - xa0;
        const yd0 = w0 - yc;
        const ya0 = ycut + yd0 - ycut;
        const yb0 = yd0 - ya0;
        q0 += xa0 * ya0;
        const t0 = xb0 * yd0 + xa0 * yb0;
        const tp0 = cut2 + t0 - cut2;
        th0 += tp0;
        tl0 += t0 - tp0;
    }
    const sizes = (kx.grid / 2) * (Math.sqrt(n * yy) + (n * ky.grid) / 2) + (ky.grid / 2) * Math.sqrt(n * xx);
    return aboutMeans(kx, ky, sx, sy, q0 + q1 + q2 + q3, th0 + th1 + th2 + th3, tl0 + tl1 + tl2 + tl3, sizes, cut2);
}
