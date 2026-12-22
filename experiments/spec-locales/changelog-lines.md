## rStats.js

- rStats-CS: the texts of the forms (labels, help, choice help) are in `spec/rstats-cs/locales/`, English and seven translations (ja, zh-Hans, ko, es, de, fr, pt-BR) in the same place, form and rules; `scripts/rstats-cs/locales.mjs` checks, exports and imports them.
- rStats-CS: `localized` is removed from the function contracts, their schema and the UI manifest, which are now English only; join a translation by message ID.
- Fixed translations: statistical power was rendered as an exponent in zh-Hans, ko and de; a few other words in the wrong sense; one Japanese wording per English label.
- The help taken from `@param x - text` no longer starts with "- ".

## rstats-ui

- The locale files are generated from rStats.js's `spec/rstats-cs/locales` only; `translations/` and `scripts/translate-locales.mjs` are removed. Format, message IDs and API are unchanged.
- Corrected texts (statistical power in zh-Hans, ko, de, and others); English and translated help no longer starts with "- ".
- `locales/index.json`: every translated message, Japanese included, is counted as machine-translated (no entry-by-entry review is recorded).
