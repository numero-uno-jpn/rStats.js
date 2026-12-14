import { describe, expect, it } from "vitest";
import {
  createModelResultRegistry,
  EMMEANS_MODEL_RESULT_KINDS,
} from "../examples/ui-generated-app/model-registry.js";
import {
  createRecordInputAdapters,
  namesTransformAdapter,
  timeOperationRegistryAdapter,
} from "../examples/ui-generated-app/record-adapters.js";
import {
  createAnalysisMatrixAdapters,
  matrixInputAdapter,
} from "../examples/ui-generated-app/matrix-adapters.js";



describe("sample UI matrix adapter factory", () => {
  it("requires exactly the registered function paths and valid defaults", () => {
    expect(() => createAnalysisMatrixAdapters("princomp", {})).toThrow(/default matrix is required/);
    expect(() => createAnalysisMatrixAdapters("princomp", { x: [[1]], extra: [[2]] })).toThrow(/No matrix adapter path/);
    expect(() => createAnalysisMatrixAdapters("princomp", { x: [[1], [2, 3]] })).toThrow(/同じ列数/);
    expect(() => createAnalysisMatrixAdapters("princomp", { x: [[1, Number.POSITIVE_INFINITY]] })).toThrow(/有限な数値/);
    expect(() => createAnalysisMatrixAdapters("unknown" as never, { x: [[1]] })).toThrow(/Unknown analysis matrix function/);
    expect(() => matrixInputAdapter([[Number.NaN]])).toThrow(/有限な数値/);
    expect(() => createAnalysisMatrixAdapters("mvrnorm", { Sigma: [[1]] })).not.toThrow();
  });

  it("provides a factory path for every analysis-role matrix function", () => {
    const cases = [
      ["cov2cor", "V"],
      ["covWt", "x"],
      ["glm", "x"],
      ["mahalanobis", "cov"],
      ["mauchlyTest", "y"],
      ["mvrnorm", "Sigma"],
      ["promax", "x"],
      ["rWishart", "sigma"],
      ["princomp", "x"],
      ["varimax", "x"],
    ] as const;
    for (const [functionName, path] of cases) {
      expect(createAnalysisMatrixAdapters(functionName, { [path]: [[1]] })).toHaveProperty("matrix-picker");
    }
  });
});
describe("sample UI record registry adapters", () => {
  it("rejects ambiguous callback identities and invalid callback entries", () => {
    const callback = (value: string) => value;
    expect(() => namesTransformAdapter({ first: callback, second: callback })).toThrow(/exactly one registry ID/);
    expect(() => namesTransformAdapter({ invalid: 1 as never })).toThrow(/must be functions/);
    expect(() => namesTransformAdapter({ " ": callback })).toThrow(/must not be empty/);
  });

  it("rejects ambiguous operation identities and empty IDs", () => {
    const operation = {};
    expect(() => timeOperationRegistryAdapter({ first: operation, second: operation })).toThrow(/exactly one registry ID/);
    expect(() => timeOperationRegistryAdapter({ " ": {} })).toThrow(/must not be empty/);
  });

  it("registers all eight function-scoped record-input adapters", () => {
    const functions = ["aggregate", "distSummary", "btm", "mediate", "nls", "rmaMv"] as const;
    for (const functionName of functions) {
      expect(createRecordInputAdapters(functionName)).toHaveProperty("record-input");
    }
    const callback = (part: string) => part;
    const operation = {};
    expect(() => createRecordInputAdapters("pivotLonger")).toThrow(/callback registry/);
    expect(() => createRecordInputAdapters("tmerge")).toThrow(/time-operation registry/);
    expect(createRecordInputAdapters("pivotLonger", {
      namesTransformCallbacks: { identity: callback },
    })).toHaveProperty("record-input");
    expect(createRecordInputAdapters("tmerge", {
      timeOperations: { operation },
    })).toHaveProperty("record-input");
  });
});

describe("sample UI model-result registry", () => {
  it("retains the exact fit object while protecting registry descriptors", () => {
    const registry = createModelResultRegistry();
    const fit = { coefficients: [1, 2] };
    const descriptor = {
      id: "fit-1",
      label: "Linear model",
      kind: "lm" as const,
      value: fit,
    };

    registry.register(descriptor);
    descriptor.label = "Changed outside the registry";

    const [stored] = registry.list();
    expect(stored?.label).toBe("Linear model");
    expect(stored?.value).toBe(fit);
    expect(Object.isFrozen(stored)).toBe(true);
  });

  it("filters candidates by consumer-allowed model kinds", () => {
    const registry = createModelResultRegistry();
    const linear = { coefficients: [1] };
    const mixed = { coefficients: [2] };
    registry.register({ id: "lm-1", label: "Linear", kind: "lm", value: linear });
    registry.register({ id: "lmer-1", label: "Mixed", kind: "lmer", value: mixed });

    expect(registry.list(["lmer"]).map((entry) => entry.value)).toEqual([mixed]);
    expect(registry.list(["lm"]).map((entry) => entry.value)).toEqual([linear]);
  });

  it("rejects invalid descriptors and duplicate IDs", () => {
    const registry = createModelResultRegistry();
    expect(() => registry.register(null as never)).toThrow(/registration must be an object/);
    expect(() => registry.register({
      id: " ",
      label: "Model",
      kind: "lm",
      value: {},
    })).toThrow(/id must not be empty/);
    expect(() => registry.register({
      id: "bad-kind",
      label: "Model",
      kind: "unknown" as never,
      value: {},
    })).toThrow(/Unsupported model result kind/);
    expect(() => registry.register({
      id: "primitive",
      label: "Model",
      kind: "lm",
      value: 1 as never,
    })).toThrow(/original object reference/);

    const valid = { id: "same", label: "Model", kind: "lm" as const, value: {} };
    registry.register(valid);
    expect(() => registry.register(valid)).toThrow(/Duplicate model result id/);
  });

  it("accepts every declared emmeans fit and result kind", () => {
    const registry = createModelResultRegistry();
    for (const [index, kind] of EMMEANS_MODEL_RESULT_KINDS.entries()) {
      registry.register({
        id: "kind-" + index,
        label: kind,
        kind,
        value: { kind },
      });
    }
    expect(registry.list().map((entry) => entry.kind)).toEqual([...EMMEANS_MODEL_RESULT_KINDS]);
  });
});
