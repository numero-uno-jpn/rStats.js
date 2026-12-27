import json,glob,collections
for mode in('outlier','plain'):
  R=[r for f in sorted(glob.glob(f'c-{mode}?.json')) for r in json.load(open(f))]
  print('==',mode,len(R),'same',sum(r['same'] for r in R),'failed before/after',sum(r['a'] is None for r in R),sum(r['b'] is None for r in R))
  Q=[r for r in R if r['a'] is not None and r['b'] is not None]
  print('higher >.001',sum(r['b']>r['a']+1e-3 for r in Q),'lower >1e-6',[(r['model'],r['b']-r['a']) for r in Q if r['b']<r['a']-1e-6][:10],'ms before/after',round(sum(r['ta'] for r in R)/len(R)),round(sum(r['tb'] for r in R)/len(R)))
  if mode=='outlier':
    M=[r for r in Q if r['model'][0]=='M']; best=lambda r:max(x for x in(r['a'],r['b'],r['d']) if x is not None)
    print('M fits',len(M),'>=.25 below best before/after',sum(best(r)-r['a']>.25 for r in M),sum(best(r)-r['b']>.25 for r in M),'>=1',sum(best(r)-r['a']>1 for r in M),sum(best(r)-r['b']>1 for r in M),'new above dense',sum(r['d'] is not None and r['b']>r['d']+.25 for r in M),'ms',round(sum(r['ta'] for r in M)/len(M)),round(sum(r['tb'] for r in M)/len(M)))
    for m in sorted({r['model'] for r in M}):
      K=[r for r in M if r['model']==m];print(' ',m,len(K),sum(best(r)-r['a']>.25 for r in K),sum(best(r)-r['b']>.25 for r in K))
    A=[r for r in R if r['model'][0]=='A'];print('A fits',len(A),'same',sum(r['same'] for r in A))
