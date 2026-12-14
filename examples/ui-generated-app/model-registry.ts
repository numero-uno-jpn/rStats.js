/**
 * Application-owned registry for live fitted objects that can feed emmeans.
 *
 * Values are deliberately kept as object references: fitted models may contain
 * non-serializable state and must not be cloned or JSON-encoded.
 */
export const EMMEANS_FIT_KINDS = [
  "lm", "aov", "glm", "manova", "lmer", "glmer", "clm", "clmm", "polr", "coxph", "coxme",
] as const;

export const EMMEANS_MODEL_RESULT_KINDS = [
  ...EMMEANS_FIT_KINDS,
  "emmprep",
  "emmGrid",
] as const;

export type EmmeansFitKind = (typeof EMMEANS_FIT_KINDS)[number];
export type EmmeansModelResultKind = (typeof EMMEANS_MODEL_RESULT_KINDS)[number];

export interface AppModelResult {
  readonly id: string;
  readonly label: string;
  readonly kind: EmmeansModelResultKind;
  readonly value: object;
}

export interface ModelResultRegistry {
  register(result: AppModelResult): void;
  list(allowedKinds?: readonly EmmeansModelResultKind[]): readonly AppModelResult[];
}

export function createModelResultRegistry(): ModelResultRegistry {
  const entries: AppModelResult[] = [];
  const ids = new Set<string>();

  return {
    register(result) {
      if (ids.has(result.id)) throw new Error("Duplicate model result id: " + result.id);
      ids.add(result.id);
      entries.push(result);
    },
    list(allowedKinds) {
      return allowedKinds
        ? entries.filter((entry) => allowedKinds.includes(entry.kind))
        : entries.slice();
    },
  };
}

/** Consumers that accept a fitted model can share this explicit, app-side allowlist. */
export const EMMEANS_FIT_CONSUMER_KINDS: readonly EmmeansModelResultKind[] = EMMEANS_FIT_KINDS;
