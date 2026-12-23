// node power-roots.mjs <bundle>: solve each quantity of the power functions on random inputs, put it back and find the
// root by bisection; the largest relative error of the solved value per function and quantity
const R = await import(process.argv[2]);
let s = 17; const u = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s + 0.5) / 2 ** 32; };
const lu = (a, b) => Math.exp(Math.log(a) + u() * Math.log(b / a)), un = (a, b) => a + u() * (b - a), int = (a, b) => Math.floor(un(a, b + 1));
const cases = {
  powerTTest: () => ({ n: int(3, 300), delta: lu(0.01, 3), sd: lu(0.1, 10), sigLevel: lu(1e-6, 0.2) }),
  powerPropTest: () => { const p1 = un(0.01, 0.8); return { n: int(5, 2000), p1, p2: p1 + un(0.01, 0.99 - p1), sigLevel: lu(1e-6, 0.2) }; },
  powerAnovaTest: () => ({ groups: int(2, 8), n: int(3, 200), betweenVar: lu(0.01, 2), withinVar: lu(0.5, 5), sigLevel: lu(1e-6, 0.2) }),
  pwrTTest: () => ({ n: int(3, 300), d: lu(0.02, 2), sigLevel: lu(1e-6, 0.2) }),
  pwrT2nTest: () => ({ n1: int(3, 300), n2: int(3, 300), d: lu(0.02, 2), sigLevel: lu(1e-6, 0.2) }),
  pwr2pTest: () => ({ h: lu(0.02, 1.5), n: int(3, 500), sigLevel: lu(1e-6, 0.2) }),
  pwr2p2nTest: () => ({ h: lu(0.02, 1.5), n1: int(3, 500), n2: int(3, 500), sigLevel: lu(1e-6, 0.2) }),
  pwrPTest: () => ({ h: lu(0.02, 1.5), n: int(3, 500), sigLevel: lu(1e-6, 0.2) }),
  pwrNormTest: () => ({ d: lu(0.02, 1.5), n: int(3, 500), sigLevel: lu(1e-6, 0.2) }),
  pwrRTest: () => ({ n: int(5, 300), r: un(0.02, 0.8), sigLevel: lu(1e-6, 0.2) }),
  pwrChisqTest: () => ({ w: lu(0.02, 1), N: int(5, 1000), df: int(1, 8), sigLevel: lu(1e-6, 0.2) }),
  pwrAnovaTest: () => ({ k: int(2, 8), n: int(3, 200), f: lu(0.02, 1), sigLevel: lu(1e-6, 0.2) }),
  pwrF2Test: () => ({ u: int(1, 8), v: int(5, 300), f2: lu(0.01, 1), sigLevel: lu(1e-6, 0.2) }),
};
const fixed = new Set(["groups", "df", "k", "u", "withinVar", "p1"]);
const worst = {};
for (const [fn, make] of Object.entries(cases)) for (let i = 0; i < 150; i++) {
  const inputs = make(); let power; try { power = R[fn]({ ...inputs, power: null }).power; } catch { continue; }
  if (!(power > inputs.sigLevel * 1.5 && power > 0.02 && power < 0.995)) continue;
  for (const q of Object.keys(inputs)) {
    if (fixed.has(q) && q !== "withinVar") continue;
    let x; try { x = R[fn]({ ...inputs, [q]: null, power })[q]; } catch (e) { continue; }
    const f = (v) => { try { return R[fn]({ ...inputs, [q]: v, power: null }).power - power; } catch { return NaN; } };
    // the true root is the value the power was computed from, unless the power has another root there
    const truth = inputs[q];
    const err = Math.abs(x - truth) / Math.abs(truth);
    const key = `${fn} ${q}`, w = (worst[key] ??= { err: 0, n: 0 }); w.n++;
    if (!(err <= w.err)) Object.assign(w, { err, x, truth, back: f(x) + power, power });
  }
}
for (const [k, w] of Object.entries(worst)) console.log(k.padEnd(28), "n", w.n, "max rel err", w.err.toExponential(2), "solved", w.x, "true", w.truth);
