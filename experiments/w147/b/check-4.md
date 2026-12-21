# check-4 remediation (base f4b688c2f)

## Test failure
- Fixed `test/report-w147.test.ts > 1.47.0 APA report attaches only an explicitly supplied standardized effect size and italicizes APA symbols in Markdown`.
- The fixture supplied a numeric parameter (9) without naming it. Added `parameterName: "df"`, matching the shape used by the other t-test fixtures and the formatter's explicit df-identification rule. No production behavior was relaxed.

## Japanese API translations
- Completed all 24 untranslated entries reported by check-3.
- `docs/ja/api/output.json`: 14 entries.
- `docs/ja/api/generalized-linear-models.json`: 6 entries.
- `docs/ja/api/meta-analysis.json`: 1 entry.
- `docs/ja/api/survival-analysis.json`: 1 entry.
- `docs/ja/api/other.json`: 2 entries.
- Only `ja` values were changed in the five API JSON files.

## Self-review
- Re-read all 24 translated entries against their English source.
- Verified 24/24 non-empty translations, zero untranslated entries and zero stale entries in all five touched API files.
- Verified the exact multiset of code placeholders, `{@link ...}` tags and inline-code spans for each of the 24 changed entries.
- Confirmed the paired t-test fixture now identifies its parameter as df.
- TypeScript typecheck and Vitest were not run in this connector session; external verification remains necessary.
