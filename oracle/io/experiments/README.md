# Experiment protocol

## Allowed operation

Run only the public API calls authored in the probe script. The script may call documented functions such as `utils::read.csv`, `utils::read.csv2`, and `utils::read.table` as black boxes. It may record returned values, warnings, errors, and runtime metadata.

## Forbidden operation

Do not inspect or retrieve function bodies, source files, source tarballs, namespace internals, S3 method bodies, bytecode, debugger output, stack traces that expose internals, or implementation mirrors. Do not call `body()`, `getAnywhere()`, `getS3method()`, `trace()`, or equivalent introspection. Do not install or inspect GPL package source to explain a result.

## Reproducible execution

The workflow `.github/workflows/r-compat.yml` installs the Ubuntu binary package `r-base-core`, executes `base-reader-compat.R`, records R version/platform/locale/timezone/session metadata, and uploads the complete stdout/stderr plus SHA-256 as a 90-day artifact. The output artifact must be copied into this directory (with its SHA-256 file) and committed after review. Record the workflow run ID and exact commit in `CLEAN_ROOM_EVIDENCE.md`.

The probe output is evidence of observed public behavior for the recorded R runtime only. It is not a source of implementation details and does not prove behavior for other R versions or locales.

## Archived first baseline result

- Runtime: R 4.3.3 (2024-02-29), Ubuntu 24.04.5 LTS, x86_64, C.UTF-8, Etc/UTC.
- Probe script commit: `25c732e103d2b746ae6f2f7415328792f4ed3ed1`.
- Workflow run: `47468506171`; artifact ID: `15909863694`.
- Raw output: [`results/R-4.3.3-ubuntu-24.04/base-reader-compat.txt`](results/R-4.3.3-ubuntu-24.04/base-reader-compat.txt).
- SHA-256 is recorded beside the raw output and verified by the Node CI workflow.

The second probe revision at commit `73e27e3d38eb4a2320765d893cc47ac0e1ac54a1` produced invalid observations because its newly added R string literals contained escaped backslash-n sequences rather than line breaks. Those observations are explicitly discarded; the probe was corrected in `043fdc9b63288cae2412e3f621448cb599711d09` and rerun. Do not use the invalid run `47468680215` as evidence.

## Adding a probe

Each probe must have a stable case name, exact literal input, exact public API call, and a reason for inclusion. Add no probe copied from a third-party test suite or an unapproved repository. Update the source register/evidence ledger if a new documented argument or standard is consulted.

## Vendor-generated binary fixtures

A format-oracle workflow may download only explicitly registered, immutable raw binary data files for black-box interoperability checks. The exact data paths, commit, file origin, and license/redistribution limitations must be recorded in SOURCE_REGISTER.md and FIXTURE_PROVENANCE.md before use. Do not download source archives or inspect parser implementation files from the fixture publisher's repository. Keep fixture bytes in the ephemeral runner; do not commit or upload them unless separate redistribution permission is established.