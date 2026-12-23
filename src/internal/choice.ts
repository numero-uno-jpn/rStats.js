/** A RangeError that lists the allowed values, for a string option given a value that is none of them */
export function checkChoice(fn: string, name: string, value: unknown, allowed: readonly string[]): void {
  if (value === undefined || value === null || allowed.includes(value as string)) return;
  throw new RangeError(`${fn}: '${name}' must be one of ${allowed.map((a) => `"${a}"`).join(", ")} (got ${JSON.stringify(value)})`);
}
