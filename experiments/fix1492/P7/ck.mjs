// C5, C9: the k chosen with weights of 0 against that without those values
const { ckmeans } = await import(process.env.NEW);
let seed = 11; const u = () => (seed = (seed * 48271) % 2147483647) / 2147483647, int = k => Math.floor(k * u());
for (const estimateK of ["BIC", "BIC 3.4.12"]) { let bad = 0, n = 0; for (let t = 0; t < 1500; t++) {
  const v = Array.from({ length: 10 + int(20) }, () => int(10)), w = v.map(() => (u() < .5 ? 0 : t % 3 === 0 ? 2 : 1 + int(3))), keep = v.map((_, i) => i).filter(i => w[i] > 0);
  if (!keep.length) continue; n++;
  const [a, b] = [ckmeans(v, [1, 9], { y: w, estimateK }), ckmeans(keep.map(i => v[i]), [1, 9], { y: keep.map(i => w[i]), estimateK })];
  if (a.centers.length !== b.centers.length && bad++ < 3) console.log(estimateK, JSON.stringify([keep.map(i => v[i]), keep.map(i => w[i])]), a.bic.map(q => q.bic), b.bic.map(q => q.bic), a.centers, b.centers);
} console.log(estimateK, bad, "of", n); }
