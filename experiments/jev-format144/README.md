# Jev's check of /format (trial, 2026-12-12, session 76)

TYPESAFE AI's Jev (`jev-latest`, a judgement-only model: probabilities, no text, no reasons) judged pairs of /format
outputs, English and one of the 7 other locales, as in the Etymo repository's `docs/jev_audit/` (numero-uno-jpn/ETYMO).
The API key is read at run time from `~/.config/typesafe/key` (mode 600); it is never written here.

- `corpus.jsonl`: every non-array object among the values of the doc examples (test/helpers/exampleValues.ts: 417 values
  of 273 functions) formatted in English and in ja, zh, ko, es, de, fr, pt (the 1.44.1 work tree).
- `make_trial.py` → `trial.jsonl`: 60 values (one per function, seed 1) × 7 locales, clean and with one injected error
  each: a changed number, a line put back in English, two numbers swapped (754 items).
- `run.py` sends them (three `noul` questions: same content as the English, nothing left untranslated, natural);
  `trial-answers.jsonl`; `evaluate.py` gives the AUC per kind of error.

Result (754 items, no error, 19 s, 764k input tokens): a changed number and a swap are found perfectly by
`same_content` (AUC 1.00); a line left in English is not (AUC 0.47 to 0.55): find those with a script instead. The
clean items with the lowest probabilities held real faults: coeftest's "rank" as 順位 in Japanese (a matrix's rank is
階数), balTab's "treated" untranslated next to a translated "control" (de, zh) and its "Contin.", "All (ESS)",
silhouette's "neighbor" and "sil width" (de), ph2single's "type IIError" (ja), and roc's and auc's "cases" as "cas" (fr,
to check). The order is what to read first, not a verdict: each one is checked by reading.
