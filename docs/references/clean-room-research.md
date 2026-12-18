# Existing clean-room research and source trails

This page indexes research material already present in rStats.js. For implementation-cited numerical algorithms (random variate generation, MT19937, and SVD), see [clean-room-algorithms.md](./clean-room-algorithms.md), which maps the exact source files to their cited papers. It is intentionally separate from the imported bibliography: the latter provides reusable bibliographic records, while these files preserve the development-time provenance and mathematical findings.

## Paper-based derivations recorded in the repository

### Passing–Bablok and Theil–Sen analytical confidence intervals

- **Dufey, F. (2020).** “Derivation of Passing-Bablok regression from Kendall's tau.” *International Journal of Biostatistics*, 16(2), 20190157. DOI: [10.1515/ijb-2019-0157](https://doi.org/10.1515/ijb-2019-0157).
- Existing research record: [experiments/papers135-chatgpt-answer.md](../../experiments/papers135-chatgpt-answer.md).
- The record summarizes the Kendall's tau variance, inverse construction of slope intervals, and intercept uncertainty/covariance. It also records details that were checked against the R reference output and flags unresolved tie-handling details.
- Related imported record: `passing1983` in [references.yaml](./references.yaml) is the original Passing–Bablok paper; This paper is now recorded as `dufey2020` in the bibliography.

### Bland–Altman limits of agreement with repeated measurements

- **Zou, G. Y. (2013).** “Confidence interval estimation for the Bland–Altman limits of agreement with multiple observations per individual.” *Statistical Methods in Medical Research*, 22(6), 630–642. DOI: [10.1177/0962280211402548](https://doi.org/10.1177/0962280211402548).
- Existing research record: [experiments/papers135-chatgpt-answer.md](../../experiments/papers135-chatgpt-answer.md).
- The record covers the varying-true-value and fixed-true-value cases, variance components, MOVER construction, degrees of freedom, and numerical examples. It records an independent numerical check against the paper's tabulated values.
- This paper is now recorded as `zou2013` in the bibliography.

### ROC variance (Obuchowski)

- **Obuchowski, N. A. & McClish, D. K. (1997).** “Sample size determination for diagnostic accuracy studies involving binormal ROC curve indices.” *Statistics in Medicine*, 16(13), 1529–1542. DOI: [10.1002/(SICI)1097-0258(19970715)16:13<1529::AID-SIM565>3.0.CO;2-H](https://doi.org/10.1002/(SICI)1097-0258(19970715)16:13<1529::AID-SIM565>3.0.CO;2-H); PMID: 9249923.
- Existing research record: [experiments/r005-obuchowski-paper.md](../../experiments/r005-obuchowski-paper.md).
- The note records the distinction between the single-curve variance used for sample-size planning and the covariance terms used for comparing two curves, and documents the decision to follow the paper's equation 4 for the single-curve variance. The paper is now recorded as `obuchowski1997` in the bibliography.

## Repository-level clean-room audit

- [briefs/precleanroom-audit.ja.md](../../briefs/precleanroom-audit.ja.md) is the audit ledger for the pre-clean-room implementation history. It classifies source files by provenance and records the paper/definition-based group separately from behavior specifications.
- [oracle/](../../oracle/) contains behavior specifications and reference-output records used during independent validation. These are useful evidence of what was checked, but are not themselves bibliographic citations.
- [src/api-reference.ts](../../src/api-reference.ts) identifies the public API entry points and areas outside the main index. It is an API inventory aid, not a citation source.
- [oracle/io/records/SOURCE_REGISTER.md](../../oracle/io/records/SOURCE_REGISTER.md) is a restrictive source/license register for file-format and I/O work. It is not the bibliography for statistical algorithms; its admission rules should nevertheless be respected when consulting implementation sources.

## Clean-room citation policy

- Cite mathematical papers, textbooks, standards, and official documentation directly.
- Do not treat an implementation's source code, an LLM-generated summary, or a behavior-matching test as the primary methodological source.
- Where an external package's behavior was used only as a black-box oracle, distinguish that behavioral comparison from the paper that justifies the mathematics.
- Record the exact edition/version and DOI or stable URL whenever available.
- Mark uncertain or inferred bibliographic details rather than silently filling them in.
