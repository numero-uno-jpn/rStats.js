def step(k,v,ind="    "):
    return "\n".join(ind+l for l in f"""{{ const v = {v}, s = hi{k} + v, b = s - hi{k}, e = hi{k} - (s - b) + (v - b), u = e + lo{k}, t = s + u, f = u - (t - s), c = u - e;
lost{k} += Math.abs(e - (u - c) + (lo{k} - c));
if (Math.abs(u) > Math.abs(s) && s !== 0) lost{k} += (Math.abs(u) + Math.abs(s)) * 2 ** -51;
hi{k} = t + f; lo{k} = f - (hi{k} - t); }}""".split("\n"))
decl="  let "+", ".join(f"hi{k} = 0, lo{k} = 0, lost{k} = 0" for k in range(4))+";\n"
tail="""  if (!Number.isFinite(hi0 + hi1 + hi2 + hi3 + lo0 + lo1 + lo2 + lo3)) return undefined;
  for (const w of [hi1, lo1, hi2, lo2, hi3, lo3, ...REST]) {
"""+step(0,"w")+"""
  }
  return { hi: hi0, lo: lo0, lost: lost0 + lost1 + lost2 + lost3 };
}
"""
o="// written by gen.py\n"
# now: four double-double lanes
o+="export function now(x) {\n"+decl+"  const n = x.length, end = n - (n % 4), rest = [];\n  for (let i = 0; i < end; i += 4) {\n"+"\n".join(step(k,f"x[i + {k}]") for k in range(4))+"\n  }\n  for (let i = end; i < n; i++) rest.push(x[i]);\n"+tail.replace("REST","rest")
# the user's: each value to the integer sum or the double-double sum
o+="export function each(x) {\n"+decl+"  const n = x.length; let int = 0;\n  if (n > 2 ** 22) return undefined;\n  for (let i = 0; i < n; i++) {\n    const w = x[i];\n    if ((w | 0) === w) int += w;\n    else\n"+step(0,"w")+"\n  }\n"+tail.replace("...REST","int")
# the same with the double-double values dealt to four lanes in turn, four values judged together
o+="export function four(x) {\n"+decl+"  const n = x.length, end = n - (n % 4), rest = []; let i0 = 0, i1 = 0, i2 = 0, i3 = 0;\n  if (n > 2 ** 22) return undefined;\n  for (let i = 0; i < end; i += 4) {\n    const a = x[i], b = x[i + 1], c = x[i + 2], d = x[i + 3];\n    if ((a | 0) === a && (b | 0) === b && (c | 0) === c && (d | 0) === d) { i0 += a; i1 += b; i2 += c; i3 += d; continue; }\n"+"\n".join(step(k,"abcd"[k]).replace("const v = "+"abcd"[k]+", s","const v = "+"abcd"[k]+"_, s").replace("abcd"[k]+"_",f"x[i + {k}]") for k in range(4))+"\n  }\n  for (let i = end; i < n; i++) rest.push(x[i]);\n  rest.push(i0 + i1 + i2 + i3);\n"+tail.replace("REST","rest")
# digits: high part exact in double, low part small
o+="""export function digits(x) {
  const n = x.length, end = n - (n % 4);
  let m0 = 0, m1 = 0, m2 = 0, m3 = 0;
  for (let i = 0; i < end; i += 4) {
    const a = Math.abs(x[i]), b = Math.abs(x[i + 1]), c = Math.abs(x[i + 2]), d = Math.abs(x[i + 3]);
    if (a > m0) m0 = a; if (b > m1) m1 = b; if (c > m2) m2 = c; if (d > m3) m3 = d;
  }
  for (let i = end; i < n; i++) { const a = Math.abs(x[i]); if (a > m0) m0 = a; }
  const max = Math.max(m0, m1, m2, m3);
  if (!(max > 1e-250 && max < 1e290) || n > 2 ** 24) return undefined;
  let sigma = 1; { const want = 2 * n * max; sigma = 2 ** Math.ceil(Math.log2(want)); if (sigma < want) sigma *= 2; }
  let h0 = 0, h1 = 0, h2 = 0, h3 = 0, l0 = 0, l1 = 0, l2 = 0, l3 = 0;
  for (let i = 0; i < end; i += 4) {
    const a = x[i], b = x[i + 1], c = x[i + 2], d = x[i + 3];
    const p = sigma + a - sigma, q = sigma + b - sigma, r = sigma + c - sigma, s = sigma + d - sigma;
    h0 += p; h1 += q; h2 += r; h3 += s;
    l0 += a - p; l1 += b - q; l2 += c - r; l3 += d - s;
  }
  for (let i = end; i < n; i++) { const a = x[i], p = sigma + a - sigma; h0 += p; l0 += a - p; }
  const h = h0 + h1 + h2 + h3, l = l0 + l1 + l2 + l3; // h exact: every part a multiple of 2^-53 sigma below sigma
  if (!Number.isFinite(h + l)) return undefined;
  const hi = h + l, b = hi - h, lo = h - (hi - b) + (l - b);
  // |low part| <= 2^-53 sigma each, at most n/4 + 6 additions behind one another
  return { hi, lo, lost: (n / 4 + 6) * 2 ** -53 * (n * 2 ** -53 * sigma) * 1.01 };
}
export function plain(x) { let s = 0; for (let i = 0; i < x.length; i++) s += x[i]; return { hi: s, lo: 0, lost: 0 }; }
"""
open("sums.mjs","w").write(o)
