# Numerical algorithms cited by the clean-room implementation

The following references were identified directly in rStats.js source comments and added to [references.yaml](./references.yaml). The links below connect each bibliographic source to the implementation area that names it. These are source-to-paper provenance links, not an assertion that the paper is the only evidence needed for every edge case.

| Method / algorithm | Primary source | rStats.js source |
|---|---|---|
| Gamma random variates, modified rejection GD (shape ≥ 1) | Ahrens & Dieter (1982), `ahrens_dieter1982_gamma` | [src/random/gamma.ts](../../src/random/gamma.ts) |
| Gamma random variates GS (shape < 1) | Dieter & Ahrens (1974), `dieter_ahrens1974` | [src/random/gamma.ts](../../src/random/gamma.ts) |
| Poisson random variates PD | Ahrens & Dieter (1982), `ahrens_dieter1982_poisson` | [src/random/poisson.ts](../../src/random/poisson.ts) |
| Binomial random variates BTPE / inversion | Kachitvichyanukul & Schmeiser (1988), `kachitvichyanukul_schmeiser1988` | [src/random/binomial.ts](../../src/random/binomial.ts) |
| Beta random variates BB / BC | Cheng (1978), `cheng1978` | [src/random/beta.ts](../../src/random/beta.ts) |
| Hypergeometric random variates HIN / H2PE | Kachitvichyanukul & Schmeiser (1985), `kachitvichyanukul_schmeiser1985` | [src/random/hyper.ts](../../src/random/hyper.ts) |
| MT19937 pseudorandom number generator | Matsumoto & Nishimura (1998), `matsumoto_nishimura1998` | [src/random/mt.ts](../../src/random/mt.ts) |
| Singular value decomposition (Golub–Reinsch) | Golub & Reinsch (1970), `golub_reinsch1970` | [src/linalg/svd.ts](../../src/linalg/svd.ts) |

## Additional algorithm citations already visible in source comments

The source also cites Loader (2000) for accurate binomial probability evaluation used by the distribution routines, and cites papers by Holm (1979), Hochberg (1988), Benjamini & Hochberg (1995), Benjamini & Yekutieli (2001), and Wright (1992) for adjusted p-values. These are identified in [src/distributions/gamma.ts](../../src/distributions/gamma.ts), [src/distributions/binomial.ts](../../src/distributions/binomial.ts), and [src/htest/pAdjust.ts](../../src/htest/pAdjust.ts). Their full bibliographic records should be verified and added in a follow-up before this list is treated as exhaustive.

## Scope note

This is a curated extraction of explicit citations in the inspected source files, not a complete survey of all numerical algorithms in the package. Other methods rely on textbook results, R documentation, standard statistical theory, or dedicated oracle behavior specifications. Those need a systematic inventory before claiming complete per-method coverage.
