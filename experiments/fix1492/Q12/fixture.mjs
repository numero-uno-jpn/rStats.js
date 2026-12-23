// LIB=<bundle.sh's file> node fixture.mjs > test/fixtures/fix1492-q12-loess.json: for each kind of the test helper the seeds 1 to 4 and up to
// 4 more (of 5 to 250) where 1.49.1 or the build before this block is off; with the numbers of the values (data, then between)
// where 1.49.1 is off by more than 1 % of the range of y from the exact local fit, and its first fitted values where it is right at all of the data
const R = "/private/tmp/claude-501/s/026722924481/scratchpad/r14/lib/";
const N = await import(process.env.LIB), O = await import(R + "old.mjs"), P = await import(R + "new.mjs");
for (const m of [N, O, P]) m.setWarningHandler?.(() => {});
const out = {};
for (const [kind, make] of Object.entries(N.kinds)) {
  const list = (out[kind] = []);
  let bad = 0;
  for (let seed = 1; seed <= 250 && (seed < 5 || bad < 4); seed++) {
    const c = N.randomCase(make, seed);
    if (c === undefined) continue;
    const range = Math.max(...c.y) - Math.min(...c.y), all = [...c.x, ...c.at];
    const [o, p] = [O, P].map((m) => { const f = m.loess(c.x, c.y, { ...c.options, statistics: "none" }); return [...f.fitted, ...m.predictLoess(f, c.at).fit]; });
    const wrong = (u, lim) => all.flatMap((x0, i) => { const e = N.exactLocal(c, x0); return e.growth <= 100 && !(Math.abs(u[i] - e.value) <= lim * range) ? [i] : []; });
    const off = wrong(o, 0.01), odd = wrong(o, 0.3).length > 0 || wrong(p, 0.01).some((i) => !off.includes(i));
    if (seed > 4 && !odd) continue;
    if (seed > 4) bad++;
    list.push({ seed, off, ...(off.length === 0 ? { first: o.slice(0, 3).map((v) => +v.toPrecision(14)) } : {}) });
  }
}
console.log(JSON.stringify(out).replaceAll('"],', '"],\n').replaceAll("]}],", "]}],\n"));
