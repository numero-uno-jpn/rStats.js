/**
 * Application-owned registry for live fitted objects that can feed emmeans.
 *
 * Values are deliberately kept as object references: fitted models may contain
 * non-serializable state and must not be cloned or JSON-encoded.
 */
export const EMMEANS_FIT_KINDS = [
  "lm", "aov", "glm", "manova", "lmer", "glmer", "clm", "clmm", "polr", "coxph", "coxme",
] as const;

/** emmeans accepts a fitted model, an emmprep result, or an existing EmmGrid. */
export const EMMEANS_OBJECT_KINDS = [
  ...EMMEANS_FIT_KINDS,
  "emmprep",
  "emmGrid",
] as const;

/** Backward-compatible name used by the existing sample. */
export const EMMEANS_MODEL_RESULT_KINDS = EMMEANS_OBJECT_KINDS;

/** emtrends / refGrid accept fitted models and emmprep results, but not an existing EmmGrid. */
export const EMTRENDS_FIT_KINDS = [...EMMEANS_FIT_KINDS, "emmprep"] as const;
export const REF_GRID_FIT_KINDS = EMTRENDS_FIT_KINDS;

/** jointTests accepts either a fitted model, emmprep result, or an existing EmmGrid. */
export const JOINT_TESTS_OBJECT_KINDS = EMMEANS_OBJECT_KINDS;

/** One authoritative allowlist per public emmeans-family consumer. */
export const EMMEANS_CONSUMER_MODEL_KINDS = {
  emmeans: EMMEANS_OBJECT_KINDS,
  emtrends: EMTRENDS_FIT_KINDS,
  refGrid: REF_GRID_FIT_KINDS,
  jointTests: JOINT_TESTS_OBJECT_KINDS,
} as const;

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
      if (result === null || typeof result !== "object") {
        throw new TypeError("Model result registration must be an object.");
      }
      if (typeof result.id !== "string" || !result.id.trim()) {
        throw new Error("Model result id must not be empty.");
      }
      if (typeof result.label !== "string" || !result.label.trim()) {
        throw new Error("Model result label must not be empty.");
      }
      if (!(EMMEANS_MODEL_RESULT_KINDS as readonly string[]).includes(result.kind)) {
        throw new Error("Unsupported model result kind: " + String(result.kind));
      }
      if (result.value === null || typeof result.value !== "object") {
        throw new TypeError("Model result value must be the original object reference.");
      }
      if (ids.has(result.id)) throw new Error("Duplicate model result id: " + result.id);
      ids.add(result.id);
      // Freeze only the registry descriptor; preserve the exact fitted-object reference.
      entries.push(Object.freeze({ ...result }));
    },
    list(allowedKinds) {
      return allowedKinds
        ? entries.filter((entry) => allowedKinds.includes(entry.kind))
        : entries.slice();
    },
  };
}



/** The public lm-family consumers below accept an LmResult object. */
export const LM_CONSUMER_MODEL_KINDS = {
  confint: ["lm"],
  predict: ["lm"],
  lmCooksDistance: ["lm"],
  lmCovratio: ["lm"],
  lmDfbeta: ["lm"],
  lmDfbetas: ["lm"],
  lmDffits: ["lm"],
  lmDiagnosticsData: ["lm"],
  lmHatvalues: ["lm"],
  lmInfluence: ["lm"],
  lmInfluenceMeasures: ["lm"],
  lmRstandard: ["lm"],
  lmRstudent: ["lm"],
  predictionBandData: ["lm"],
} as const;


/** The documented GLM result consumers accept the original GlmResult object. */
export const GLM_CONSUMER_MODEL_KINDS = {
  glmSummary: ["glm"],
  glmResiduals: ["glm"],
  glmHatvalues: ["glm"],
  glmRstandard: ["glm"],
  glmCooksDistance: ["glm"],
  glmPredict: ["glm"],
  glmCovratio: ["glm"],
  glmDfbeta: ["glm"],
  glmDfbetas: ["glm"],
  glmDffits: ["glm"],
  glmInfluence: ["glm"],
  glmInfluenceMeasures: ["glm"],
  glmRstudent: ["glm"],
  thetaMd: ["glm"],
  thetaMl: ["glm"],
  thetaMm: ["glm"],
} as const;


/** Single-result LmerResult consumers. The lmerAnova comparison overload is listed separately. */
export const LMER_CONSUMER_MODEL_KINDS = {
  bootMerLmer: ["lmer"],
  confintLmer: ["lmer"],
  kenwardRoger: ["lmer"],
  lmerPredict: ["lmer"],
  lmerAnovaSingle: ["lmer"],
  lmerSummary: ["lmer"],
  lmerContest: ["lmer"],
  simulateLmer: ["lmer"],
} as const;

/** Single-result GlmerResult consumers. The comparison overload is a separate multi-fit contract. */
export const GLMER_CONSUMER_MODEL_KINDS = {
  bootMerGlmer: ["glmer"],
  confintGlmer: ["glmer"],
  glmerPredict: ["glmer"],
  glmerAnovaSingle: ["glmer"],
  glmerSummary: ["glmer"],
  simulateGlmer: ["glmer"],
} as const;

/** glmerAnova's array overload accepts a mix of GlmerResult, LmerResult, and GlmResult. */
export const GLMER_COMPARISON_MODEL_KINDS = ["glmer", "lmer", "glm"] as const;

/** lmerAnova's array overload accepts at least two LmerResult objects. */
export const LMER_COMPARISON_MODEL_KINDS = ["lmer"] as const;


/** Ordinal-model consumers are filtered by the exact fit class accepted by each public function. */
export const CLM_CONSUMER_MODEL_KINDS = {
  clmAnova: ["clm"],
  clmConfint: ["clm"],
  clmNominalTest: ["clm"],
  clmPredict: ["clm"],
  clmScaleTest: ["clm"],
  clmSummary: ["clm"],
  clmVcov: ["clm"],
} as const;

export const CLMM_CONSUMER_MODEL_KINDS = {
  clmmPredict: ["clmm"],
  clmmSummary: ["clmm"],
  clmmVcov: ["clmm"],
} as const;

export const POLR_CONSUMER_MODEL_KINDS = {
  polrConfint: ["polr"],
  polrPredict: ["polr"],
  polrSummary: ["polr"],
  polrVcov: ["polr"],
} as const;

/** Survival-model result consumers keep coxph and coxme fits distinct. */
export const COXPH_CONSUMER_MODEL_KINDS = {
  coxphForestData: ["coxph"],
  coxphResiduals: ["coxph"],
  coxZph: ["coxph"],
  survfit: ["coxph"],
  survfitCoxph: ["coxph"],
} as const;

export const COXME_CONSUMER_MODEL_KINDS = {
  coxmePredict: ["coxme"],
} as const;


/** Linear-model and ANOVA consumers, including overloads that accept both fit classes. */
export const ANOVA_CONSUMER_MODEL_KINDS = {
  alias: ["lm"],
  anova: ["lm"],
  Anova: ["lm"],
  aovSummary: ["aov", "lm"],
  dummyCoef: ["lm"],
  proj: ["lm", "aov"],
} as const;

export const MANOVA_CONSUMER_MODEL_KINDS = {
  manovaSummary: ["manova"],
} as const;
