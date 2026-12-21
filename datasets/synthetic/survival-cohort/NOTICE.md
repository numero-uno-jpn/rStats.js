# Synthetic survival cohort — synthetic data notice

- Origin: generated specifically for the rStats.js dataset collection
- Generator: scripts/generate-synthetic-datasets.py
- Random seed: 20261213
- Rows × columns: 800 × 6
- CSV SHA-256: c9195849d568977253c18f778cb666bb68878fa3b2a3b7b4dbd98f14e196e59a

## License

This synthetic dataset was created for this repository and is dedicated to the public domain under **CC0 1.0**. This data-specific dedication is separate from the repository's MIT software license.

License: https://creativecommons.org/publicdomain/zero/1.0/

## Generation parameters

{
  "n": 800,
  "seed": 20261213,
  "baseline_exponential_hazard": 0.075,
  "true_log_hazard_ratio_treatment": -0.35,
  "true_log_hazard_ratio_age_per_year": 0.025,
  "true_log_hazard_ratio_biomarker_sd": 0.3,
  "independent_exponential_censoring_rate": 0.025
}

## Intended use

- Kaplan-Meier estimation
- log-rank test
- Cox proportional-hazards model
- hazard ratios and confidence intervals
- right-censoring diagnostics

## Limitations

- Event and censoring times are conditionally independent given covariates.
- The exponential baseline hazard is deliberately simple; this is a method-validation fixture, not a clinical prognosis model.
- All records are artificial and must not be used for patient care.

All records are artificial. They do not represent real people, patients, studies, institutions, or measurements.
