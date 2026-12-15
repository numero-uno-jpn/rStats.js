# rStats.js datasets

This directory contains **12 datasets** for the rStats.js showcase and statistical validation: 7 real-world datasets and 5 project-generated synthetic datasets.

## Software license and dataset licenses are independent

**The repository-root MIT license applies to the rStats.js software. It does not automatically apply to, relicense, or grant permission to redistribute any dataset in this directory.**

- Every dataset has its own license, source, attribution, and reuse conditions.
- The six UCI real-world datasets are distributed under the source dataset's CC BY 4.0 terms. Palmer Penguins is CC0 1.0.
- The five project-generated synthetic datasets are dedicated under CC0 1.0.
- Do not describe any dataset as MIT-licensed merely because it is stored in this repository.
- Keep each dataset's NOTICE and metadata alongside its data file.

## Collection overview

### Real-world datasets

| ID | Dataset | Rows | Columns | License | Main coverage |
|---|---|---:|---:|---|---|
| `palmer-penguins` | Palmer Archipelago penguins | 344 | 8 | CC0 1.0 | Descriptives, group comparisons, regression, PCA |
| `iris` | Iris | 150 | 5 | CC BY 4.0 | ANOVA, MANOVA, PCA, discriminant analysis |
| `wine-quality` | Wine Quality (red + white) | 6,497 | 13 | CC BY 4.0 | Regression, ordinal outcomes, diagnostics |
| `student-performance` | Student Performance (Portuguese course) | 649 | 33 | CC BY 4.0 | Regression, ANOVA, interactions |
| `bank-marketing` | Bank Marketing (full) | 45,211 | 17 | CC BY 4.0 | Contingency tables, logistic regression, ROC/AUC |
| `metro-interstate-traffic-volume` | Metro Interstate Traffic Volume | 48,204 | 9 | CC BY 4.0 | Time series, trend, autocorrelation, holiday and weather effects |
| `breast-cancer-wisconsin-diagnostic` | Breast Cancer Wisconsin (Diagnostic) | 569 | 32 | CC BY 4.0 | Classification, logistic regression, ROC/AUC |

### Synthetic validation datasets

| ID | Dataset | Rows | Columns | Main coverage |
|---|---|---:|---:|---|
| `survival-cohort` | Synthetic survival cohort | 800 | 6 | Kaplan–Meier, log-rank, Cox model, censoring |
| `longitudinal-mixed` | Synthetic longitudinal mixed-model data | 539 | 7 | Repeated measures, random intercept/slope, interaction |
| `meta-analysis` | Synthetic binary-outcome meta-analysis | 40 | 7 | Fixed/random effects, heterogeneity, forest plot |
| `numerical-stress` | Synthetic numerical stress-test data | 256 | 8 | Missingness, outliers, collinearity, extreme scales |
| `air-quality-timeseries` | Synthetic Air Quality hourly time series | 9,358 | 15 | Hourly seasonality, correlations, multiple regression |

The machine-readable [catalog](catalog.json) is authoritative for exact dimensions and file locations.

## Provenance, metadata, and reproducibility

Every dataset directory contains:
- `data.csv`: the distributed data.
- `metadata.json`: schema, dimensions, origin, license, suggested analyses, and provenance or generation parameters.
- `NOTICE.md`: attribution, license, transformations, and limitations.

For UCI datasets, the curation script records source and local SHA-256 digests and validates expected dimensions. For synthetic datasets, the generator uses a fixed seed and records the generating parameters and local digest. The synthetic generator is deterministic; running it again recreates the same CSV content.

## Rebuild the collection

From the repository root, with Python 3.12 or later and network access (run the UCI script first: it rewrites `catalog.json` with the real datasets, and the generator then appends the synthetic ones):

```sh
python scripts/curate-uci-datasets.py
python scripts/generate-synthetic-datasets.py
python scripts/verify-synthetic-datasets.py
```

The scripts are run by hand; no CI workflow runs them. A rerun of the UCI script changes `retrievedAt` in the metadata and NOTICE files even when the data are unchanged. These scripts do not add runtime dependencies or change the rStats.js API.

## Interpretation and safety

- Real-world datasets are observational or historical records; predictive associations are not automatically causal effects.
- Metro Interstate Traffic Volume has no missing-value codes, but it is not a regular hourly series: some hours have several rows (one per weather condition; 7,629 repeated timestamps) and some hours are absent. `temp` is in kelvin and is 0 in 10 rows, and `rain_1h` has one value of 9831.3; treat these as errors. `holiday` is the text `None` on ordinary days.
- Bank Marketing is the UCI file in which the original `unknown` category is written as the text `NaN` (in `job`, `education`, `contact` and `poutcome`); give it as a missing-value string when reading (for example `naStrings: ["NA", "NaN"]`). Its column `day_of_week` is the day of the month (1–31).
- Iris is UCI's copy, which differs from R's `datasets::iris` in rows 35 and 38 (three values; UCI documents the two rows). Results on it do not exactly match R examples that use `iris`.
- Breast Cancer Wisconsin (Diagnostic) is a historical educational classification dataset, not a clinical decision tool. It must not be used to diagnose or manage patients.
- Synthetic datasets are deliberately simplified method-validation fixtures. Their true parameters are useful for simulation checks but do not represent real populations or trials. The synthetic Air Quality series is a newly generated teaching fixture, not a reconstruction of the excluded UCI Air Quality data; its known OLS coefficients are checked by `scripts/verify-synthetic-datasets.py`.
- Numerical-stress columns are intentionally ill-conditioned or on extreme scales; do not blindly combine every column into a single model.

See the [English catalog](../docs/datasets.md), [Japanese catalog](../docs/ja/datasets.md), and [curation research notes](../docs/ja/dataset-catalog-research.md).
