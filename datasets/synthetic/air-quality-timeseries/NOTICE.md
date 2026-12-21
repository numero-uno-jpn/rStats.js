# Synthetic Air Quality hourly time series — synthetic data notice

- Origin: generated specifically for the rStats.js dataset collection
- Generator: scripts/generate-synthetic-datasets.py
- Random seed: 20261213
- Rows × columns: 9358 × 15
- CSV SHA-256: e6e88ee368782bc2e6d7a66fceef3846b6181a34a799d081605112711356d4b2

## License

This synthetic dataset was created for this repository and is dedicated to the public domain under **CC0 1.0**. This data-specific dedication is separate from the repository's MIT software license.

License: https://creativecommons.org/publicdomain/zero/1.0/

## Generation parameters

{
  "n_hours": 9358,
  "start": "2004-03-10 00:00:00",
  "frequency": "hourly",
  "known_ols_model": "CO(GT) = 2.0 + 0.035*T + 0.012*RH + error",
  "true_coefficients": {
    "intercept": 2.0,
    "T": 0.035,
    "RH": 0.012
  },
  "error": "deterministic, unit-standard-deviation residual orthogonal to intercept, T, and RH",
  "residual_sd": 0.25,
  "seasonality": "deterministic annual, monthly, and daily sinusoidal components",
  "schema_note": "15 columns modeled on the general shape of the formerly considered Air Quality teaching dataset; all observations and values are newly generated"
}

## Intended use

- hourly time-series exploration
- daily and annual seasonality
- correlation analysis
- multiple linear regression
- sensor-variable relationships
- trend visualization

## Limitations

- This is wholly synthetic and is not sourced from, derived from, or a substitute measurement for the excluded UCI Air Quality dataset.
- The deliberately orthogonal residual makes the stated finite-sample OLS coefficients exactly recoverable, apart from decimal serialization.
- The simplified sensor relationships are pedagogical and should not be interpreted as atmospheric chemistry or real sensor calibration.

All records are artificial. They do not represent real people, patients, studies, institutions, or measurements.
