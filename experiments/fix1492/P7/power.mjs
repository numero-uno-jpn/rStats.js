// A1, A5: every quantity of every power function solved for and put back, 300 random designs each, over units
// (1e-6 to 1e6) for those with a unit and over 6 orders of size of the effect for the others.
// NEW=<bundle> [OLD=<bundle of 1.49.2 before the block>] node power.mjs
const N = await import(process.env.NEW), O = process.env.OLD && await import(process.env.OLD);
let s = 1; const U = () => (s = (s * 48271) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(U() * a.length)], lg = (a, b) => 10 ** (a + (b - a) * U());
const alt3 = () => pick(["two.sided", "greater"]), level = () => pick([.05, .01, .1, 1e-3, 1e-6]);
const F = {
  powerTTest: [["n", "delta", "sd", "sigLevel"], () => { const u = lg(-6, 6); return { n: Math.round(lg(.7, 5)), delta: u * lg(-2, .5), sd: u, sigLevel: level(), type: pick(["two.sample", "paired"]), alternative: pick(["two.sided", "one.sided"]) }; }],
  powerPropTest: [["n", "p1", "p2", "sigLevel"], () => { const p2 = lg(-5, -.05); return { n: lg(1, 7), p1: p2 * U(), p2, sigLevel: level(), alternative: pick(["two.sided", "one.sided"]) }; }],
  powerAnovaTest: [["groups", "n", "betweenVar", "withinVar", "sigLevel"], () => { const u = lg(-6, 6) ** 2; return { groups: 2 + Math.floor(U() * 6), n: Math.round(lg(.5, 4)), betweenVar: u * lg(-3, .3), withinVar: u, sigLevel: level() }; }],
  pwrTTest: [["n", "d", "sigLevel"], () => ({ n: Math.round(lg(.7, 6)), d: lg(-3, .3), sigLevel: level(), alternative: alt3() })],
  pwrT2nTest: [["n1", "n2", "d", "sigLevel"], () => ({ n1: Math.round(lg(.7, 6)), n2: Math.round(lg(.7, 6)), d: lg(-3, .3), sigLevel: level(), alternative: alt3() })],
  pwr2pTest: [["n", "h", "sigLevel"], () => ({ n: Math.round(lg(.7, 6)), h: lg(-3, .3), sigLevel: level(), alternative: alt3() })],
  pwrPTest: [["n", "h", "sigLevel"], () => ({ n: Math.round(lg(.7, 6)), h: lg(-3, .3), sigLevel: level(), alternative: alt3() })],
  pwrNormTest: [["n", "d", "sigLevel"], () => ({ n: Math.round(lg(.7, 6)), d: lg(-3, .3), sigLevel: level(), alternative: alt3() })],
  pwr2p2nTest: [["n1", "n2", "h", "sigLevel"], () => ({ n1: Math.round(lg(.7, 6)), n2: Math.round(lg(.7, 6)), h: lg(-3, .3), sigLevel: level(), alternative: alt3() })],
  pwrRTest: [["n", "r", "sigLevel"], () => ({ n: Math.round(lg(.8, 6)), r: lg(-3, -.02), sigLevel: level(), alternative: alt3() })],
  pwrChisqTest: [["N", "w", "sigLevel"], () => ({ N: Math.round(lg(1, 7)), w: lg(-3, 0), df: 1 + Math.floor(U() * 8), sigLevel: level() })],
  pwrAnovaTest: [["k", "n", "f", "sigLevel"], () => ({ k: 2 + Math.floor(U() * 6), n: Math.round(lg(.5, 6)), f: lg(-3, .3), sigLevel: level() })],
  pwrF2Test: [["u", "v", "f2", "sigLevel"], () => ({ u: 1 + Math.floor(U() * 6), v: Math.round(lg(1, 7)), f2: lg(-6, 0), sigLevel: level() })],
  wpCorrelation: [["n", "r", "alpha"], () => ({ n: Math.round(lg(1.2, 6)), r: lg(-3, -.05), alpha: level(), alternative: alt3() })],
  wpRmanova: [["n", "f", "alpha"], () => ({ n: Math.round(lg(1.3, 6)), f: lg(-3, 0), ng: 3, nm: 4, nscor: .8, type: pick([0, 1, 2]), alpha: level() })],
};
for (const [name, [unknowns, make]] of Object.entries(F)) for (const q of unknowns) {
  let done = 0, err = {}, worst = 0, at, oldWorst = 0, oldBad = 0, same = 0, tried = 0;
  while (done < 300 && tried++ < 20000) {
    const o = make();
    let p; try { p = N[name](o).power; } catch (e) { continue; }
    if (!(p > .1 && p < .995)) continue;      // (a power that a design is made for)
    done++;
    const run = L => { const v = L[name]({ ...o, [q]: null, power: p })[q]; const b = N[name]({ ...o, [q]: v }).power; return [v, Math.abs(b - p) / Math.min(p, 1 - p)]; };
    let v, d; try { [v, d] = run(N); } catch (e) { err[e.message.slice(0, 60)] = (err[e.message.slice(0, 60)] ?? 0) + 1; continue; }
    if (!(d <= worst)) { worst = d; at = { ...o, power: p, got: v }; }
    if (O) { const [w, e] = run(O); if (!(e <= oldWorst)) oldWorst = e; if (!(e <= .005)) oldBad++; if (w === v) same++; }
  }
  console.log(name, q, done, "worst", worst.toExponential(1), O ? `| before: worst ${oldWorst.toExponential(1)}, off by more than 0.5 % ${oldBad}, same bits ${same}` : "", JSON.stringify(err), worst > .0051 ? JSON.stringify(at) : "");
}
