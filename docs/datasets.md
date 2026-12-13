# Dataset catalog

> **Licensing notice:** The MIT license applies to the rStats.js software, not automatically to the datasets listed here. Each data file has its own license and provenance. Use, copy, and redistribute each dataset only under its own stated terms. See the [dataset collection policy](../datasets/README.md).

The [dataset collection](../datasets/README.md) provides real-world sample data for trying rStats.js. Dataset licensing is independent of the software license.

| Dataset | Size | License | Useful analyses |
|---|---:|---|---|
| [Palmer Penguins](../datasets/real/palmer-penguins/data.csv) | 344 × 8 | CC0 1.0 | Descriptives, missing data, correlations, group comparisons, ANOVA, regression, PCA, clustering |
| [Iris](../datasets/real/iris/data.csv) | 150 × 5 | CC BY 4.0 | Descriptives, correlations, ANOVA, MANOVA, PCA, discriminant analysis, clustering |
| [Wine Quality](../datasets/real/wine-quality/data.csv) | 6,497 × 13 | CC BY 4.0 | Regression, ordinal outcomes, group comparisons, outliers, model diagnostics |
| [Student Performance — Mathematics](../datasets/real/student-performance-math/data.csv) | 395 × 33 | CC BY 4.0 | Multiple regression, ANOVA, interactions, categorical analysis |
| [Student Performance — Portuguese](../datasets/real/student-performance-portuguese/data.csv) | 395 × 33 | CC BY 4.0 | Multiple regression, ANOVA, interactions, categorical analysis |
| [Bank Marketing](../datasets/real/bank-marketing/data.csv) | 45,211 × 17 | CC BY 4.0 | Frequency tables, chi-square tests, logistic regression, ROC/AUC, class imbalance |

## Dataset-specific provenance and limitations

- **Palmer Penguins:** observational ecological data on three penguin species. It is not a randomized experiment.
- **Iris:** the original UCI file has no header; descriptive column names were added without changing observations.
- **Wine Quality:** the red (1,599) and white (4,898) source tables are combined. A `wine_type` column identifies the source table. This is a derived convenience file.
- **Student Performance:** mathematics and Portuguese records are kept as two separate datasets. The same students may appear in both; do not treat the two files as independent cohorts without checking the study design.
- **Bank Marketing:** the full 45,211-row file is included, rather than the smaller sample. It contains observational campaign records; predictive associations should not be interpreted as causal effects.

Every dataset directory includes `metadata.json` and `NOTICE.md` with attribution, source DOI, license, transformations, and checksums. The UCI datasets are CC BY 4.0; the Palmer Penguins dataset is CC0 1.0. None is covered by the repository MIT license.

See the [Japanese catalog](ja/datasets.md) and [research and curation notes](ja/dataset-catalog-research.md).
