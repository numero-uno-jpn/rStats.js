// R's warnings: the collection of a call's warnings (each once, in order) and the handler that receives them when a
// public function returns (setWarningHandler).
//
// Every function that returns warnings in its result passes them to the handler at its end: `return reported("glm",
// result)` (or `reportWarnings("pivotLonger", warnings)` where the result has no `warnings`). A public function that
// calls another one that reports (pairwiseWilcoxTest calling wilcoxTest, aovEz calling lm) makes that call through
// `unreported`, so that only the outer call passes its warnings, which include the inner ones it keeps. A function
// that takes a fit or a table (anova, glmSummary, etaSquared) keeps the given object's warnings in its result but
// passes only those it adds: `reported("anova", table, fit)`; the fit's were passed when it was fitted. Nothing runs
// at the top level (package.json has sideEffects: false).
//
// Provenance (audit of 2026-12-08, briefs/precleanroom-audit.ja.md): written for rStats.js, no ported code. Its
// lines from 2026-10-24 to 11-09 are fixes from the external reviews and issues (docs/review-logs) and API
// documentation, made from R's output and the reports, not from R's source.

import { inheritUsage, noteUsage, withUsage } from "./dataUsage.js";

/**
 * A function that receives R's warnings: the warning's text and the name of the function that gave it, once per
 * distinct warning of a call, after the call has computed its result.
 *
 * @category Hypothesis tests
 */
export type WarningHandler = (message: string, source: string) => void;

/** The key of the handler on globalThis, shared by every copy of the library on a page */
const HANDLER_KEY = "@numero-uno-jpn/rstats.warningHandler";

type HandlerHolder = { [key: symbol]: WarningHandler | null | undefined };

type WarningAuditCollector = (message: string, source: string) => void;
const AUDIT_KEY = "@numero-uno-jpn/rstats.warningAuditCollector";
type AuditHolder = { [key: symbol]: WarningAuditCollector | null | undefined };
function currentAuditCollector(): WarningAuditCollector | null {
  return (globalThis as unknown as AuditHolder)[Symbol.for(AUDIT_KEY)] ?? null;
}

/** Internal test hook: records emitted warnings independently of the user-facing handler. */
export function setWarningAuditCollector(collector: WarningAuditCollector | null): WarningAuditCollector | null {
  if (collector !== null && typeof collector !== "function") throw new TypeError("warning audit collector must be a function or null");
  const previous = currentAuditCollector();
  (globalThis as unknown as AuditHolder)[Symbol.for(AUDIT_KEY)] = collector;
  return previous;
}

/** The handler set by setWarningHandler (null when none) */
function currentHandler(): WarningHandler | null {
  return (globalThis as unknown as HandlerHolder)[Symbol.for(HANDLER_KEY)] ?? null;
}

/**
 * Sets the function that receives R's warnings, and returns the one it replaces (`null` when there was none). Not an
 * R function. It plays the part of R's printing of warnings (and, by throwing, of `options(warn = 2)`).
 *
 * Every test, model and fit returns R's warnings in its result's `warnings` whatever the handler. With a handler
 * set, each call of such a function (and `pivotLonger` without `onWarning`) also passes its warnings to the handler
 * once it has computed its result: each distinct warning once, in order, with the name of the function called (a
 * function that calls another, such as `pairwiseWilcoxTest`, passes the warnings once, under its own name). A fit's
 * warnings are passed once, when it is fitted (`lm`, `glm`, `aov`, `lmer`, ...): a function given a fit or a table
 * (`anova`, `aovSummary`, `Anova`, `glmSummary`, `etaSquared`, `lmerSummary`, ...) keeps them in its result's
 * `warnings` but passes only the warnings it adds. An error thrown by the handler propagates to the caller. By default
 * there is no handler and nothing is printed.
 *
 * To print the warnings as R does, set `(message, source) => console.warn(source + ": " + message)`. A handler that
 * throws (`(message) => { throw new Error(message); }`) turns each warning into an error, as R's `options(warn = 2)`.
 *
 * The handler is kept on `globalThis`, so it is one setting for every copy of the library loaded on a page.
 *
 * @param handler The function that receives the warnings, or `null` to stop passing them.
 * @returns The handler set before, or `null`.
 * @throws TypeError if `handler` is neither a function nor `null`.
 *
 * @example
 * ```ts
 * const seen: string[] = [];
 * const previous = setWarningHandler((message, source) => { seen.push(`${source}: ${message}`); });
 * optim([1, 1], (p) => (p[0] - 2) ** 2 + (p[1] - 3) ** 2, { lower: [0, 0] }).warnings;
 * // ["bounds can only be used with method L-BFGS-B (or Brent)"]
 * setWarningHandler(previous);
 * seen; // ["optim: bounds can only be used with method L-BFGS-B (or Brent)"]
 * ```
 *
 * @category Hypothesis tests
 */
export function setWarningHandler(handler: WarningHandler | null): WarningHandler | null {
  if (handler !== null && typeof handler !== "function") throw new TypeError("handler must be a function or null");
  const previous = currentHandler();
  (globalThis as unknown as HandlerHolder)[Symbol.for(HANDLER_KEY)] = handler;
  return previous;
}

/** How many calls of public functions through `unreported` are running: their warnings go to the outer call only */
let depth = 0;

/**
 * Passes a call's warnings to the handler (each distinct one once, in order), unless the call is inside another
 * public function (`unreported`) or no handler is set. An error of the handler propagates.
 */
export function reportWarnings(source: string, warnings: readonly string[]): void {
  if (depth > 0 || warnings.length === 0) return;
  const messages = [...new Set(warnings)];
  const audit = currentAuditCollector();
  if (audit !== null) for (const message of messages) audit(message, source);
  const handler = currentHandler();
  if (handler === null) return;
  for (const message of messages) handler(message, source);
}

/**
 * Passes the warnings of a result to the handler (reportWarnings) and returns the result. The warnings of `given` (the
 * fits or tables the function was given, whose warnings the result keeps) are left out: they were passed by the call
 * that made them. A result without counts of its own gets those of `given` (its `dataUsage`, 1.46.0: inheritUsage).
 */
export function reported<T extends { readonly warnings?: readonly string[] }>(source: string, result: T, ...given: readonly unknown[]): T {
  const old = new Set(given.flatMap((g) => warningsOf(g)));
  reportWarnings(source, (result.warnings ?? []).filter((w) => !old.has(w)));
  const out = given.length === 0 ? result : inheritUsage(result, given);
  if (depth === 0) noteUsage(out, source);
  return out;
}

/** The `warnings` of an object given to a function (a fit or a table), or none */
function warningsOf(g: unknown): readonly string[] {
  const w = typeof g === "object" && g !== null ? (g as { warnings?: unknown }).warnings : undefined;
  return Array.isArray(w) ? w.filter((m): m is string => typeof m === "string") : [];
}

/**
 * Runs a call of a public function inside another one: its warnings are not passed to the handler, and the rows it
 * leaves out are not recorded in the outer function's sink of dataUsage (they are rows of the inner call's input)
 */
export function unreported<T>(f: () => T): T {
  depth++;
  try {
    return withUsage(undefined, f);
  } finally {
    depth--;
  }
}

/** Collects warnings in order of first appearance, each once (as the fixtures list R's warnings) */
export class Warnings {
  readonly list: string[] = [];
  add(message: string): void {
    if (!this.list.includes(message)) this.list.push(message);
  }
}

/** The warnings sink of the link functions that warn ("NaNs produced"); set while a fit runs */
let currentWarnings: Warnings | undefined;

/** Runs f with `sink` as the sink of `warn` */
export function withWarnings<T>(sink: Warnings, f: () => T): T {
  const saved = currentWarnings;
  currentWarnings = sink;
  try {
    return f();
  } finally {
    currentWarnings = saved;
  }
}

/** Adds a warning to the sink set by withWarnings (none outside it) */
export function warn(message: string): void {
  currentWarnings?.add(message);
}
