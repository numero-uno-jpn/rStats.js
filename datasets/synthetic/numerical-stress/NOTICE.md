# Synthetic numerical stress-test data — synthetic data notice

- Origin: generated specifically for the rStats.js dataset collection
- Generator: scripts/generate-synthetic-datasets.py
- Random seed: 20261213
- Rows × columns: 256 × 8
- CSV SHA-256: aba4b65ab436ec2126094ab964eb2a45b0f478124e6174d56fdc1a95d8f66c27

## License

This synthetic dataset was created for this repository and is dedicated to the public domain under **CC0 1.0**. This data-specific dedication is separate from the repository's MIT software license.

License: https://creativecommons.org/publicdomain/zero/1.0/

## Generation parameters

{
  "n": 256,
  "seed": 20261213,
  "near_constant_base": 1000000000000.0,
  "near_constant_perturbation": "deterministic (row_id - 1) mod 7 times 0.5 (0 to 3), exact in binary64",
  "near_duplicate_perturbation": "deterministic +/- 2e-10",
  "tiny_scale": "row_id times 1e-150 (1e-150 to 2.56e-148)",
  "huge_scale": "row_id times 1e150 (1e150 to 2.56e152)",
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
