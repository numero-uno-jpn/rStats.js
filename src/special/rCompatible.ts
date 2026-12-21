// Provenance (audit of 2026-12-08, briefs/precleanroom-audit.ja.md): written for rStats.js, no ported code. Its
// lines from 2026-10-24 to 11-09 are fixes from the external reviews and issues (docs/review-logs) and API
// documentation, made from R's output and the reports, not from R's source.
/**
 * Option shared by functions whose edge cases R defines differently from the mathematical function
 *
 * @category Special functions
 */
export interface RCompatibleOptions {
  /**
   * `true` (default) returns what R returns at the edge cases listed for each function; `false` returns the
   * mathematical value there instead (see docs/differences-from-r.md).
   */
  rCompatible?: boolean;
}
