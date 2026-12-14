import { describe, expect, it } from "vitest";
import { mean } from "../src/descriptive/basic.js";
import { tTest } from "../src/htest/tTest.js";
import {
  buildFunctionArguments,
  evaluateUiCondition,
  getVisibleUiControls,
  invokeUiFunction,
  isUiControlEnabled,
  listUiFunctions,
  resolveUiDefinition,
} from "../src/ui/index.js";
import type { UiMetadataManifest, UiTypeShape } from "../src/ui/index.js";

const numberShape: UiTypeShape = { kind: "number", text: "number" };
const booleanShape: UiTypeShape = { kind: "boolean", text: "boolean" };
const sampleShape: UiTypeShape = {
  kind: "array",
  text: "readonly number[]",
  element: numberShape,
};
const alternativeShape: UiTypeShape = {
  kind: "union",
  text: '"two.sided" | "less" | "greater"',
  acceptedValues: ["two.sided", "less", "greater"],
  variants: [
    { kind: "string", text: '"two.sided"' },
    { kind: "string", text: '"less"' },
    { kind: "string", text: '"greater"' },
  ],
};
const meanOptionsShape: UiTypeShape = {
  kind: "object",
  text: "MeanOptions",
  properties: [
    { name: "trim", optional: true, type: numberShape },
    { name: "naRm", optional: true, type: booleanShape },
  ],
};
const tTestOptionsShape: UiTypeShape = {
  kind: "object",
  text: "TTestOptions",
  allowsUndefined: true,
  properties: [
    { name: "alternative", optional: true, type: alternativeShape },
    { name: "paired", optional: true, type: booleanShape },
  ],
};

const manifest: UiMetadataManifest = {
  functions: [
    {
      id: "rstats.descriptive.mean",
      name: "mean",
      description: "Arithmetic mean.",
      areas: ["descriptive"],
      overloads: [
        {
          id: "vector",
          signature: "mean(x, options?)",
          returnType: "number",
          parameters: [
            { name: "x", position: 1, required: true, rest: false, typeText: "Sample", shape: sampleShape },
            { name: "options", position: 2, required: false, rest: false, typeText: "MeanOptions", shape: meanOptionsShape },
          ],
          controls: [
            { path: "x", widget: "numeric-vector-input", source: "preset", label: "Observations", help: "", required: true, order: 1 },
            { path: "options", widget: "group", source: "typescript", label: "Options", help: "", required: false, order: 2 },
            { path: "options.trim", widget: "number-input", source: "contract", label: "Trim", help: "", required: false, defaultValue: 0, order: 3 },
            { path: "options.naRm", widget: "checkbox", source: "contract", label: "Remove missing", help: "", required: false, defaultValue: false, order: 4 },
          ],
        },
      ],
    },
    {
      id: "rstats.hypothesis.t-test",
      name: "tTest",
      description: "Student t test.",
      areas: ["tests"],
      overloads: [
        {
          id: "samples",
          signature: "tTest(x, y, options?)",
          returnType: "TTestResult",
          parameters: [
            { name: "x", position: 1, required: true, rest: false, typeText: "Sample", shape: sampleShape },
            {
              name: "y", position: 2, required: true, rest: false, typeText: "Sample | TTestOptions | undefined",
              shape: { kind: "union", text: "Sample | TTestOptions | undefined", allowsUndefined: true, variants: [sampleShape, tTestOptionsShape] },
            },
            { name: "options", position: 3, required: true, rest: false, typeText: "TTestOptions | undefined", shape: tTestOptionsShape },
          ],
          controls: [
            { path: "x", widget: "numeric-vector-input", source: "preset", label: "First sample", help: "", required: true, order: 1 },
            { path: "y", widget: "union-input", source: "typescript", label: "Second sample or options", help: "", required: false, order: 2 },
            { path: "options", widget: "group", source: "typescript", label: "Options", help: "", required: false, order: 3 },
            { path: "options.alternative", widget: "select", source: "contract", label: "Alternative", help: "", required: false, acceptedValues: ["two.sided", "less", "greater"], defaultValue: "two.sided", visibleWhen: "options.paired == false", order: 4 },
            { path: "options.paired", widget: "checkbox", source: "contract", label: "Paired", help: "", required: false, defaultValue: false, enabledWhen: "options.paired == true", order: 5 },
          ],
        },
      ],
    },
  ],
};

describe("framework-neutral UI metadata", () => {
  it("lists functions by API area", () => {
    expect(listUiFunctions(manifest, "tests").map((item) => item.name)).toEqual(["tTest"]);
  });

  it("resolves defaults into nested initial form values", () => {
    const definition = resolveUiDefinition(manifest, "rstats.descriptive.mean");
    expect(definition.initialValues).toEqual({ options: { trim: 0, naRm: false } });
  });

  it("builds positional arguments and nested options from flat UI values", () => {
    const definition = resolveUiDefinition(manifest, "mean", "vector");
    const x = [1, 2, 3];
    const result = buildFunctionArguments(definition, {
      x,
      "options.trim": 0.1,
      "options.naRm": true,
    });
    expect(result).toEqual({ ok: true, args: [x, { trim: 0.1, naRm: true }] });
  });

  it("preserves an omitted middle argument when a later options object is supplied", () => {
    const definition = resolveUiDefinition(manifest, "tTest", "samples");
    const x = [1, 2, 3];
    const result = buildFunctionArguments(definition, { x, "options.paired": true });
    expect(result).toEqual({ ok: true, args: [x, undefined, { paired: true }] });
  });


  it("invokes existing rStats.js functions after validation", () => {
    const meanDefinition = resolveUiDefinition(manifest, "mean", "vector");
    const meanResult = invokeUiFunction(mean, meanDefinition, {
      x: [1, 2, 3],
      "options.trim": 0.1,
    });
    expect(meanResult.ok).toBe(true);
    if (meanResult.ok) expect(meanResult.value).toBe(2);

    const tTestDefinition = resolveUiDefinition(manifest, "tTest", "samples");
    const x = [1, 2, 3];
    const y = [4, 5, 6];
    const tTestResult = invokeUiFunction(tTest, tTestDefinition, {
      x,
      y,
      "options.paired": false,
    });
    expect(tTestResult.ok).toBe(true);
    if (tTestResult.ok) expect(tTestResult.value).toEqual(tTest(x, y, { paired: false }));
  });


  it("omits hidden controls even when stale values remain in form state", () => {
    const definition = resolveUiDefinition(manifest, "tTest", "samples");
    const x = [1, 2, 3];
    const y = [4, 5, 6];
    const result = buildFunctionArguments(definition, {
      x,
      y,
      "options.alternative": "not-a-choice",
      "options.paired": true,
    });
    expect(result).toEqual({ ok: true, args: [x, y, { paired: true }] });
  });

  it("checks required inputs and accepted choices", () => {
    const definition = resolveUiDefinition(manifest, "tTest", "samples");
    const missing = buildFunctionArguments(definition, { "options.paired": true });
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.errors.some((error) => error.path === "x" && error.code === "required")).toBe(true);

    const invalidChoice = buildFunctionArguments(definition, {
      x: [1, 2],
      "options.alternative": "lesser",
    });
    expect(invalidChoice.ok).toBe(false);
    if (!invalidChoice.ok) {
      expect(invalidChoice.errors.some((error) => error.path === "options.alternative" && error.code === "choice")).toBe(true);
    }
  });


  it("evaluates declarative UI conditions without executing JavaScript", () => {
    expect(evaluateUiCondition("overload == formula", {
      overload: "formula",
      literals: ["formula", "matrix"],
    })).toBe(true);
    expect(evaluateUiCondition("not (options.paired == false or overload == matrix)", {
      overload: "formula",
      values: { options: { paired: true } },
      literals: ["matrix"],
    })).toBe(true);
    expect(evaluateUiCondition("options.paired == true and overload != matrix", {
      overload: "formula",
      values: { options: { paired: true } },
      literals: ["matrix"],
    })).toBe(true);
    expect(() => evaluateUiCondition("window.alert(1)", { overload: "formula" })).toThrow();
  });


  it("resolves conditional control visibility and enabled state", () => {
    const definition = resolveUiDefinition(manifest, "tTest", "samples");
    const values = { options: { paired: false } };
    expect(getVisibleUiControls(definition, values).some((control) => control.path === "options.alternative")).toBe(true);
    const paired = definition.controls.find((control) => control.path === "options.paired")!;
    expect(isUiControlEnabled(definition, paired, { options: { paired: true } })).toBe(true);
    expect(isUiControlEnabled(definition, paired, { options: { paired: false } })).toBe(false);
  });

  it("requires an overload selection when a function has multiple overloads", () => {
    const multi = {
      ...manifest,
      functions: [{
        ...manifest.functions[0]!,
        overloads: [...manifest.functions[0]!.overloads, { ...manifest.functions[0]!.overloads[0]!, id: "other" }],
      }],
    };
    expect(() => resolveUiDefinition(multi, "mean")).toThrow(/multiple overloads/);
  });
});
