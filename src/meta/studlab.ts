/** Attach validated study labels to a meta-analysis result. Duplicate labels are intentionally permitted. */
export function attachStudyLabels<T extends { TE: number[] }>(
  result: T,
  labels: readonly string[] | undefined,
  n: number,
  fn: string,
): T {
  if (labels === undefined) return result;
  if (!Array.isArray(labels) || labels.length !== n) {
    throw new RangeError(`${fn}: studlab must have the same length as the study inputs`);
  }
  if (labels.some((s) => typeof s !== "string" || s.trim() === "")) {
    throw new TypeError(`${fn}: studlab must contain non-empty strings`);
  }
  return { ...result, studlab: [...labels] };
}
