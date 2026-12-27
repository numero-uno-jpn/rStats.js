p='src/timeseries/ets.ts'; s=open(p).read()
a='  if (!best || !Number.isFinite(bestV)) return null;\n  const par = decode(best);'
assert s.count(a)==1
s=s.replace(a,'''  const V = (globalThis as any).ETSV ?? 0;
  if (V > 0 && best && nSmooth > 0 && nState > 1 && bounds === "usual") {
    for (let round = 0; round < 5; round++) {
      const b: number[] = best, before = bestV, sm = b.slice(0, nSmooth);
      const sub = (z: readonly number[]): number => objective([...sm, ...z]);
      const from: number[][] = V === 3 ? [] : V === 2 ? [b.slice(nSmooth), u0.slice(nSmooth)] : [b.slice(nSmooth)];
      let top: number[] = b, topV = bestV;
      if (V === 3) {
        const f = fitModel(y, spec, { ...fixed, ...Object.fromEntries(names.map((nm, i) => [nm, sm[i]!])) }, undefined, optCrit, bounds);
        if (f) { const q = f.par; const z = [q.l / scale]; if (trend !== "N") z.push(trend === "M" ? q.b! : q.b! / scale); if (season !== "N") for (let i = 0; i < m - 1; i++) z.push(season === "A" ? q.s![i]! / scale : q.s![i]!); const v = objective([...sm, ...z]); if (v < topV) { topV = v; top = [...sm, ...z]; } }
      }
      for (let z of from) {
        let v = sub(z); if (!Number.isFinite(v)) continue;
        for (let k = 0; k < 10; k++) {
          const w = v;
          try { const r = unreported(() => optim(z, (e: number[]) => { const g = sub(e); return Number.isFinite(g) ? g : 1e100; }, { method: "BFGS", control: { reltol: 1e-14, maxit: 200, ndeps: 1e-6 } })); if (r.value < v) { v = r.value; z = r.par; } } catch { /* dropped */ }
          const r2 = unreported(() => optim(z, sub, { method: "Nelder-Mead", control: { maxit: 4000, reltol: 1e-14 } })); if (r2.value < v) { v = r2.value; z = r2.par; }
          if (!(w - v > 1e-9)) break;
        }
        if (v < topV) { topV = v; top = [...sm, ...z]; }
      }
      if (!(before - topV > 1e-6)) break;
      const [u, v] = refine(top, topV); best = u; bestV = v;
      if (!(before - bestV > 1e-6)) break;
    }
  }
'''+a)
open(p,'w').write(s)
