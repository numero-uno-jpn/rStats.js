# Synthetic binary-outcome meta-analysis — synthetic data notice

- Origin: generated specifically for the rStats.js dataset collection
- Generator: scripts/generate-synthetic-datasets.py
- Random seed: 20261213
- Rows × columns: 40 × 7
- CSV SHA-256: 20b5bef2ea46f66993a864c595efaf329a8a41128149172f999cbe92da82c1f9

## License

This synthetic dataset was created for this repository and is dedicated to the public domain under **CC0 1.0**. This data-specific dedication is separate from the repository's MIT software license.

License: https://creativecommons.org/publicdomain/zero/1.0/

## Generation parameters

{
  "n_studies": 40,
  "true_mean_log_odds_ratio": 0.2,
  "true_between_study_sd_tau": 0.18,
  "study_effect_distribution": "Normal(mean, tau^2)",
  "baseline_control_risk": "Uniform(0.08, 0.45)",
  "arm_sample_size": "Discrete uniform integer from 100 to 500",
  "effect_estimator": "Log odds ratio with 0.5 continuity correction in all four cells",
  "standard_error": "Wald standard error using the same 0.5 correction"
}

## Intended use

- fixed-effect meta-analysis
- random-effects meta-analysis
- between-study heterogeneity
- Cochran Q and I-squared
- prediction intervals
- forest plots

## Limitations

- Observed estimates include binomial sampling error as well as between-study heterogeneity.
- The true generating mean and tau are reference parameters, not targets a single finite-sample estimate must equal.
- Continuity-corrected estimates are supplied for convenience; recomputation from counts is encouraged.
- All studies and participants are artificial.

All records are artificial. They do not represent real people, patients, studies, institutions, or measurements.
