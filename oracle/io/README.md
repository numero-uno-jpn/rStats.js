# Readers of data files: what came from rDataIO.js

The readers in `src/io/` and their tests in `test/io/` were written in rDataIO.js, the author's private working
repository (MIT), and brought into rStats.js without its history on 2026-12-07 (1.36.0, Issue #586). The snapshot is
the head of its branch `work/post-merge-por-dta-audit` (4692fe6): the source and tests of its `main` (fe9c72f) and the
provenance records of the audit after it.

- `specs/`: the format specifications the readers were written from (rDataIO.js's `specs/`).
- `records/`: the clean-room and provenance records (`CLEAN_ROOM.md`, `CLEAN_ROOM_EVIDENCE.md`, `SOURCE_REGISTER.md`,
  `FIXTURE_PROVENANCE.md`, `PROVENANCE_AUDIT.md`, `WORKLOG.md`, `DEVELOPMENT_HANDOFF.md`, `THIRD_PARTY_NOTICES.md`,
  `DEPENDENCY_LICENSES.md`, its README, ROADMAP and LICENSE), unchanged. Their paths are rDataIO.js's: `src/x.ts` there
  is `src/io/x.ts` here, `test/x.test.ts` is `test/io/x.test.ts`.
- `experiments/`: its R scripts and outputs (haven, readxl and base R as black boxes) and the scripts that compared
  them.

Not brought in, as the provenance audit (`records/PROVENANCE_AUDIT.md`) requires: the quarantined text readers
(`quarantine/legacy-text-input/`) and the manual text fixtures (`test/fixtures/manual/`). The CSV and TSV readers of
a later version are written anew. Nor its GitHub workflows, package files and TypeScript configuration.

The ported code: five files adapt ReadStat (MIT); see the ReadStat section of the repository's
`THIRD_PARTY_NOTICES.md`.
