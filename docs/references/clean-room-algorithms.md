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
| Accurate binomial probability mass (saddle-point expansion) | Loader (2000), `loader2000` | [src/special/loader.ts](../../src/special/loader.ts), [src/distributions/binomial.ts](../../src/distributions/binomial.ts) |
| Holm step-down FWER adjustment | Holm (1979), `holm1979` | [src/htest/pAdjust.ts](../../src/htest/pAdjust.ts) |
| Hochberg step-up FWER adjustment | Hochberg (1988), `hochberg1988` | [src/htest/pAdjust.ts](../../src/htest/pAdjust.ts) |
| Hommel stagewise FWER adjustment | Hommel (1988), `hommel1988` | [src/htest/pAdjust.ts](../../src/htest/pAdjust.ts) |
| Benjamini–Hochberg FDR adjustment | Benjamini & Hochberg (1995), `benjamini_hochberg1995` | [src/htest/pAdjust.ts](../../src/htest/pAdjust.ts) |
| Benjamini–Yekutieli FDR adjustment under dependency | Benjamini & Yekutieli (2001), `benjamini_yekutieli2001` | [src/htest/pAdjust.ts](../../src/htest/pAdjust.ts) |
| Adjusted p-value interpretation | Wright (1992), `wright1992` | [src/htest/pAdjust.ts](../../src/htest/pAdjust.ts) |

## Additional algorithm citations already visible in source comments

These source-comment citations now have records in `references.yaml`. Hommel (1988) was also added because the public `pAdjust` API exposes the `hommel` method even though the brief source comment does not list it by name.

## Scope note

This is a curated extraction of explicit citations found in the inspected source files, not a complete survey of all numerical algorithms in the package. Other methods rely on textbook results, R documentation, standard statistical theory, or dedicated oracle behavior specifications. Those need a systematic inventory before claiming complete per-method coverage.
