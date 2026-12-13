# Synthetic longitudinal mixed-model data — synthetic data notice

- Origin: generated specifically for the rStats.js dataset collection
- Generator: scripts/generate-synthetic-datasets.py
- Random seed: 20261213
- Rows × columns: 539 × 7
- CSV SHA-256: fb7bceadf1cea82450522112f837cd356a399437ec0f490389e146a0c39b8267

## License

This synthetic dataset was created for this repository and is dedicated to the public domain under **CC0 1.0**. This data-specific dedication is separate from the repository's MIT software license.

License: https://creativecommons.org/publicdomain/zero/1.0/

## Generation parameters

{
  "n_subjects": 120,
  "scheduled_visits": [
    0,
    1,
    2,
    3,
    4
  ],
  "visit_missing_probability_after_baseline": 0.12,
  "fixed_effects": {
    "intercept": 10.0,
    "treatment": 1.2,
    "time": 0.8,
    "treatment_by_time": 0.45,
    "age_centered_at_50": 0.025,
    "baseline_z": 0.6
  },
  "random_intercept_sd": 1.8,
  "random_slope_sd": 0.28,
  "random_effect_correlation": 0.0,
  "residual_sd": 1.1
}

## Intended use

- longitudinal exploration
- repeated-measures analysis
- linear mixed-effects model
- random intercept and slope models
- treatment-by-time interaction
- unbalanced repeated-measures diagnostics

## Limitations

- Visits after baseline are independently omitted with probability 0.12 (an MCAR-like teaching scenario).
- Random intercepts and slopes are independent by construction.
- The data do not represent a clinical trial.

All records are artificial. They do not represent real people, patients, studies, institutions, or measurements.
