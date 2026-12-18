# FormatLocale.labels source inventory

- Source files: `src/format/locale.ts` (English) and the seven locale dictionaries `ja.ts`, `fr.ts`, `de.ts`, `es.ts`, `zh.ts`, `ko.ts`, and `pt.ts`.
- Key counts: en 698; ja 715; fr 715; de 715; es 715; zhHans 715; ko 715; ptBR 715.
- Union of keys: **724**.
- All seven non-English dictionaries have the same **715** keys.
- The English dictionary has 9 keys not present in the non-English dictionaries; the non-English dictionaries have 26 additional keys not present in the English dictionary.
- The 48 initial glossary entries are a selected concept subset, not a complete key inventory.

## English-only keys (present in `locale.ts`, absent from all seven translated maps)

- `aic` → `AIC`
- `AIC` → `AIC`
- `bic` → `BIC`
- `BIC` → `BIC`
- `alpha` → `alpha`
- `beta` → `beta`
- `auc` → `AUC`
- `lambda` → `lambda`
- `Q` → `Q`

These may be symbols/abbreviations intended to remain unchanged, but fallback behavior and displayed capitalization should be checked before treating omission as intentional.

## Translation-only keys (present in all seven non-English maps, absent from English `locale.ts`)

- `times` → source falls back to the property key itself in English
- `note` → source falls back to the property key itself in English
- `notes` → source falls back to the property key itself in English
- `strata` → source falls back to the property key itself in English
- `seasonal` → source falls back to the property key itself in English
- `points` → source falls back to the property key itself in English
- `trend` → source falls back to the property key itself in English
- `stress` → source falls back to the property key itself in English
- `band` → source falls back to the property key itself in English
- `term` → source falls back to the property key itself in English
- `start` → source falls back to the property key itself in English
- `adjusted` → source falls back to the property key itself in English
- `inference` → source falls back to the property key itself in English
- `lag` → source falls back to the property key itself in English
- `component` → source falls back to the property key itself in English
- `stratum` → source falls back to the property key itself in English
- `phase` → source falls back to the property key itself in English
- `proportion` → source falls back to the property key itself in English
- `length` → source falls back to the property key itself in English
- `series` → source falls back to the property key itself in English
- `period` → source falls back to the property key itself in English
- `error` → source falls back to the property key itself in English
- `iteration` → source falls back to the property key itself in English
- `exact` → source falls back to the property key itself in English
- `deviation` → source falls back to the property key itself in English
- `remainder` → source falls back to the property key itself in English

These keys have no explicit English display string in `locale.ts`. Before adding them to the glossary, inspect the corresponding result-property call sites to establish the exact English concept and context.

## Audit guidance

- Do not assume that key names are always equivalent to user-visible English labels.
- Do not infer the meaning of generic keys such as `term`, `series`, `component`, `phase`, or `error` without their result layout.
- Do not flag an untranslated abbreviation as an error merely because the locale map omits it; verify intended fallback and capitalization.
- For each selected entry, preserve exact source key, exact English display value (or explicit identity fallback), and exact locale values.
