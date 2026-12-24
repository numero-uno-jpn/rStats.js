/** Shared effect-measure labels and transforms for format() and report(). */
export type ExponentiateMode = "auto" | "always" | "never";

/** Effect measures whose stored TE is on a logarithmic ratio scale. */
export const RATIO_MEASURES: ReadonlySet<string> = new Set(["OR", "RR", "HR", "IRR", "ROM"]);

/** Known non-ratio measures that may be explicitly exponentiated with mode "always". */
export const KNOWN_NON_RATIO_MEASURES: ReadonlySet<string> = new Set([
  "MD", "SMD", "RD", "AS", "PLOGIT", "PRAW", "PAS", "PFT",
  "IR", "IRLN", "IRD", "IRS", "IRFT", "PR", "PLN", "ZCOR", "COR", "MRAW", "MLN",
]);

/** Whether TE and its confidence limits should be exponentiated for this summary measure. */
export function shouldExponentiate(sm: string | undefined, mode: ExponentiateMode): boolean {
  if (mode === "never") return false;
  if (mode === "always") return true;
  return sm !== undefined && RATIO_MEASURES.has(sm);
}

/** Display label matching the selected transform, including the explicit unknown-measure fallback. */
export function exponentiatedMeasureLabel(sm: string | undefined, mode: ExponentiateMode): string {
  if (mode === "never") return sm !== undefined && RATIO_MEASURES.has(sm) ? "ln" + sm : sm ?? "TE";
  if (mode === "always" && (sm === undefined || !RATIO_MEASURES.has(sm))) {
    return sm !== undefined && KNOWN_NON_RATIO_MEASURES.has(sm) ? "exp(" + sm + ")" : "exp(TE)";
  }
  return sm ?? "TE";
}
