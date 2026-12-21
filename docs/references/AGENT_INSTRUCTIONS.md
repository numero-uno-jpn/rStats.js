# Agent Instructions: Bibliographic Audit and Multilingual Reference Annotations

## 1. Objective

Work in `numero-uno-jpn/rStats.js`, branch `docs/statistical-references`.

The goal is to:

1. Screen the bibliographic accuracy of every existing reference.
2. Review the factual accuracy of its explanatory annotation.
3. Establish a separate annotation dataset for eight languages: Japanese, English, German, Spanish, French, Korean, Portuguese, and Chinese.
4. Track verification and translation progress at the individual-reference level.
5. Preserve the existing bibliography and avoid duplicate reference records.

This is a documentation/data-quality task. Do not change statistical implementation code.

## 2. Read the existing documentation first

Before making changes, read:

- `docs/references/README.md`
- `docs/references/coverage-and-maintenance.md`
- `docs/references/references.yaml`
- `docs/references/references-index.json`
- `docs/references/references-index.schema.json`
- `docs/references/api-reference-map.json`
- `docs/references/api-reference-map.schema.json`

Inspect the current branch and its recent history. Do not assume this instruction file describes every existing convention; reconcile it with the repository's actual data and schemas.

The current complete ID recount finds 667 records in the protected YAML source and 667 in the normalized index, with identical ID sets. The `magis2010_difR` record is present in both datasets. Keep all three protected source datasets unchanged; do not carry forward the obsolete discrepancy recorded in earlier audit notes.

## 3. Non-negotiable preservation rules

Treat these existing files as read-only during this project:

- `docs/references/references.yaml`
- `docs/references/references-index.json`
- `docs/references/api-reference-map.json`

Do not edit, regenerate, reformat, or normalize them. Do not change their schemas as part of this task.

Use each existing reference ID as the canonical key. Never create a second record for a publication already represented in the bibliography. If two different existing IDs appear to represent the same publication, record the suspected duplicate for review; do not merge or delete either record.

Do not modify runtime/statistical source code, package behavior, or unrelated documentation.

## 4. New data files

Create these files under `docs/references/`:

### 4.1 `references-locales.json`

This file stores explanatory annotations only. Bibliographic metadata remains in the existing bibliography and must not be copied into this file.

Use this general structure:

```json
{
  "version": 1,
  "locales": ["ja", "en", "de", "es", "fr", "ko", "pt", "zh"],
  "references": {
    "existing-reference-id": {
      "note": {
        "ja": "日本語の解説",
        "en": "English description"
      }
    }
  }
}
```

Requirements:

- Keys under `references` must be existing canonical reference IDs.
- Supported locale codes are exactly `ja`, `en`, `de`, `es`, `fr`, `ko`, `pt`, and `zh`.
- During the migration, a language not yet reviewed may be omitted. Do not insert empty strings, machine-translation placeholders, or text such as “TODO”.
- The Japanese source annotation is the existing `noteJa` value, but it must be fact-checked before being accepted as final.
- Do not duplicate titles, authors, journal/book details, dates, identifiers, API links, or source-file lists.
- Preserve the factual scope and qualifications of the source. Do not add unsupported claims.
- Keep annotations concise and suitable for technical documentation.

### 4.2 `references-review.json`

This file is the audit/progress ledger. It must contain an entry for every existing reference ID, even when no review has started.

Use a structure along these lines:

```json
{
  "version": 1,
  "references": {
    "existing-reference-id": {
      "bibliography": {
        "status": "pending",
        "checkedFields": [],
        "issues": [],
        "evidence": []
      },
      "annotation": {
        "status": "pending",
        "issues": []
      },
      "apiReference": {
        "status": "pending",
        "issues": []
      },
      "translations": {
        "ja": "pending",
        "en": "pending",
        "de": "pending",
        "es": "pending",
        "fr": "pending",
        "ko": "pending",
        "pt": "pending",
        "zh": "pending"
      }
    }
  }
}
```

Allowed bibliography and annotation statuses:

- `pending`
- `in_progress`
- `verified`
- `verified_with_issues`
- `unverifiable`

Allowed translation statuses:

- `pending`
- `in_progress`
- `completed`
- `needs_review`

The optional `apiReference` object is a separate assessment of whether the existing API crosswalk cites the right source for the exact implementation or option. It uses the same review statuses and issue format as bibliography/annotation review. Add it when an API relationship is assessed; do not treat an API-scope issue as an annotation-text error. Omit it when no API relationship is present or assessed.

Each evidence item should identify the source and what it establishes. Include, where available:

- source name and exact URL;
- bibliographic fields supported by the source;
- date checked;
- concise notes about the match or discrepancy.

For issues, record the field, existing value, proposed value (if any), explanation, and supporting evidence. Do not silently overwrite or “fix” source metadata in the new locale file.

If a more suitable schema is identified after inspecting the repository, document the reason and keep the same semantic separation. Do not add redundant copies of bibliographic metadata.

## 5. Bibliographic screening

Screen every record in the existing bibliography. Check applicable fields:

1. Title
2. Author list and author order
3. Publication year (distinguish online-first and issue publication dates)
4. Journal, book, conference, publisher, or other venue
5. Volume and issue
6. Page range or article number
7. DOI
8. PMID
9. ISBN
10. Publication type and edition, where applicable

Prioritize primary and authoritative sources:

1. Publisher's official publication page
2. Official journal, conference, or book-publisher record
3. Crossref
4. PubMed/MEDLINE
5. Other authoritative bibliographic databases

Search snippets or unsourced secondary pages alone are not sufficient to mark a record verified.

Specific rules:

- Confirm that an identifier resolves to the same work, not merely that it resolves.
- Compare title, authors, year, and publication venue against the authoritative record.
- Check edition and publication type for books and manuals.
- Record conflicting metadata and explain which source is preferred.
- Do not invent missing fields or infer a DOI from a title.
- If evidence is insufficient, leave the record unresolved and explain what could not be confirmed.
- Identify possible duplicate publications across IDs, but do not merge records without explicit authorization.

A record may be marked `verified` only when all applicable core bibliographic fields have been checked against adequate evidence. Use `verified_with_issues` when the record is substantially confirmed but has a documented unresolved or non-critical discrepancy. Use `unverifiable` when adequate evidence cannot be obtained.

## 6. Annotation accuracy and API relevance

Assess annotation accuracy separately from bibliographic accuracy.

Check whether the annotation:

- accurately describes the cited work;
- represents its conclusions and limitations without exaggeration;
- distinguishes a methodological source from theoretical background, software lineage, or a manual;
- uses statistical terminology correctly;
- avoids attributing claims to a publication that it does not support.

API-reference appropriateness is a separate assessment. A valid publication may still be an inappropriate citation for a particular API or option. Do not change `api-reference-map.json`; record suspected mismatches in the optional `apiReference.issues` array with evidence. Keep annotation-content issues in `annotation.issues`; do not conflate the two review dimensions.

The `status` field in `api-reference-map.json` (`draft` or `scaffold`) describes API-specification maturity, not whether runtime implementation code exists. Do not mark that status as stale solely because a source file is present or absent; assess the API specification and implementation evidence as separate questions.

Do not mark an annotation verified merely because its cited publication exists.

## 7. Eight-language annotation workflow

The target languages are:

| Code | Language |
| --- | --- |
| ja | Japanese |
| en | English |
| de | German |
| es | Spanish |
| fr | French |
| ko | Korean |
| pt | Portuguese |
| zh | Chinese |

Workflow:

1. Review and correct the Japanese annotation against the verified publication.
2. Treat the approved Japanese annotation as the semantic source for translation.
3. Translate into the other seven languages.
4. Review terminology, factual consistency, and naturalness in each language.
5. Update the locale data and the corresponding per-language status.

Do not translate an annotation whose factual content is still materially unresolved. If work must proceed provisionally, clearly keep its status at `needs_review` and do not represent it as approved.

Preserve statistical meaning, mathematical qualifications, and distinctions between methods, assumptions, findings, and background. Retain proper names and original publication titles where appropriate.

## 8. Initial setup and validation

Before substantive screening:

1. Count the records and IDs in the YAML and normalized index.
2. Confirm whether the two existing datasets contain the same set of IDs.
3. Initialize both new files with every existing reference ID exactly once.
4. Set all review and translation statuses to `pending`.
5. Confirm that existing files listed as read-only have not changed.

Add or update validation for the new files only, unless an existing validation convention requires a minimal documentation-only adjustment. At minimum validate:

- valid JSON;
- unique reference IDs;
- all locale/review IDs resolve to existing index IDs;
- every existing bibliography ID has exactly one review entry;
- locale codes and status values are from the allowed sets;
- completed translations have non-empty corresponding annotation text;
- locale data does not duplicate bibliographic metadata.

Incomplete translations are expected during the project and must not be confused with malformed data.

## 9. Execution discipline and reporting

Work autonomously in small, reviewable batches. Complete and validate each step before moving to the next. Do not stop after producing a plan if the next step can be performed safely.

At each completed step:

- give a concise one-line progress report;
- record counts and unresolved items;
- preserve evidence and decisions in the review ledger;
- run relevant validation.

Accuracy takes priority over speed and completion percentages. Never mark uncertain work as complete.

Save all completed work in the repository. Commit each completed, validated batch to the existing `docs/statistical-references` branch, including updates to this instruction file, the locale dataset, the review ledger, schemas, and related documentation. Do not leave completed research, corrections, translations, or progress only in chat or in an uncommitted workspace.

Do not create a pull request or change branch unless the user explicitly asks. Do not push to a different branch. Use clear, scoped commit messages. Before each commit, validate the affected files and confirm that the three protected source files listed in Section 3 remain unchanged. After each commit, verify the branch file contents and report the commit SHA, batch scope, validation result, and unresolved items.

If a tool or environment limitation prevents a commit, preserve the exact completed work in a durable repository-compatible artifact where possible, report the limitation precisely, and resume saving as soon as the limitation is resolved. Never report work as saved or committed unless the repository confirms it.

## 10. Completion criteria

Do not claim the project is complete until:

1. Every existing reference ID has a bibliographic screening result.
2. Bibliographic discrepancies and uncertainties are documented with evidence.
3. Japanese annotations have been reviewed for factual accuracy.
4. All eight language annotations meet the agreed completion and review criteria.
5. The two new files pass structural and cross-reference validation.
6. The existing bibliography, normalized index, and API crosswalk remain unchanged.
7. Documentation describes the new files and their relationship to the existing source of truth.

Core priority: **bibliographic reliability first, annotation accuracy second, multilingual coverage third.**
