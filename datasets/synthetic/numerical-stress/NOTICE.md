# Synthetic numerical stress-test data — synthetic data notice

- Origin: generated specifically for the rStats.js dataset collection
- Generator: scripts/generate-synthetic-datasets.py
- Random seed: 20261213
- Rows × columns: 256 × 8
- CSV SHA-256: 541043077660138b1afa68dfdd70b0b9dc6237694d796c0010d5d9841bd377a3

## License

This synthetic dataset was created for this repository and is dedicated to the public domain under **CC0 1.0**. This data-specific dedication is separate from the repository's MIT software license.

License: https://creativecommons.org/publicdomain/zero/1.0/

## Generation parameters

{
  "n": 256,
  "seed": 20261213,
  "near_constant_base": 1000000000000.0,
  "near_duplicate_perturbation": "deterministic +/- 2e-10",
  "tiny_scale": "3.125e-152 to 8e-150",
  "huge_scale": "3.125e147 to 8e149",
  "response_outlier_rows_1_based": [
    18,
    204
  ],
  "response_missing_rows_1_based": [
    10,
    45,
    112,
    191
  ]
}

## Intended use

- numerical stability checks
- missing-data handling
- outlier diagnostics
- collinearity and rank detection
- scale sensitivity
- group summaries

## Limitations

- Extreme-scale columns are separate stress-test variables and should not be blindly combined in one model.
- Near-duplicate columns are intentionally ill-conditioned; rank and tolerance policies affect results.
- The response column contains four literal NA tokens.
- This is a numerical test fixture, not a population sample.

All records are artificial. They do not represent real people, patients, studies, institutions, or measurements.
