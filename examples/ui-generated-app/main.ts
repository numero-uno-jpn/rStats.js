import { mean } from "@numero-uno-jpn/rstats/descriptive";
import { tTest } from "@numero-uno-jpn/rstats/tests";
import { princomp, princompPredict, varimax, type PrincompResult } from "@numero-uno-jpn/rstats/multivariate";
import { lmer } from "@numero-uno-jpn/rstats/mixed";
import { createModelResultRegistry, EMMEANS_MODEL_RESULT_KINDS } from "./model-registry.js";
import { emmeans, emmSummary } from "@numero-uno-jpn/rstats/emmeans";
import type { UiMetadataManifest, UiWidgetAdapter } from "@numero-uno-jpn/rstats/ui";
import {
  invokeUiFunction,
  renderUiForm,
  resolveUiDefinition,
} from "@numero-uno-jpn/rstats/ui";

const settings = document.querySelector<HTMLDivElement>("#settings")!;
const runButton = document.querySelector<HTMLButtonElement>("#run")!;
const resultOutput = document.querySelector<HTMLOutputElement>("#result")!;
const tTestSettings = document.querySelector<HTMLDivElement>("#ttest-settings")!;
const runTTestButton = document.querySelector<HTMLButtonElement>("#run-ttest")!;
const tTestResultOutput = document.querySelector<HTMLOutputElement>("#ttest-result")!;
const pcaSettings = document.querySelector<HTMLDivElement>("#pca-settings")!;
const runPcaButton = document.querySelector<HTMLButtonElement>("#run-pca")!;
const pcaResultOutput = document.querySelector<HTMLOutputElement>("#pca-result")!;
const predictSettings = document.querySelector<HTMLDivElement>("#predict-settings")!;
const runPredictButton = document.querySelector<HTMLButtonElement>("#run-predict")!;
const predictResultOutput = document.querySelector<HTMLOutputElement>("#predict-result")!;
const mixedSettings = document.querySelector<HTMLDivElement>("#mixed-settings")!;
const runMixedButton = document.querySelector<HTMLButtonElement>("#run-mixed")!;
const mixedResultOutput = document.querySelector<HTMLOutputElement>("#mixed-result")!;
const emmeansSettings = document.querySelector<HTMLDivElement>("#emmeans-settings")!;
const runEmmeansButton = document.querySelector<HTMLButtonElement>("#run-emmeans")!;
const emmeansResultOutput = document.querySelector<HTMLOutputElement>("#emmeans-result")!;
const rotationSettings = document.querySelector<HTMLDivElement>("#rotation-settings")!;
const runRotationButton = document.querySelector<HTMLButtonElement>("#run-rotation")!;
const rotationResultOutput = document.querySelector<HTMLOutputElement>("#rotation-result")!;

const pcaMatrix = [
  [2.5, 2.4, 1.2],
  [0.5, 0.7, 0.3],
  [2.2, 2.9, 1.5],
  [1.9, 2.2, 0.9],
  [3.1, 3.0, 1.7],
  [2.3, 2.7, 1.1],
];
const predictionMatrix = [[2.0, 2.5, 1.0]];
const loadingMatrix = [
  [0.8, 0.2],
  [0.7, 0.3],
  [0.6, 0.1],
  [0.2, 0.7],
  [0.1, 0.8],
  [0.3, 0.6],
];
const mixedData = {
  response: [5.1, 5.6, 5.4, 6.1, 5.9, 6.5, 7.0, 7.5, 7.3, 8.0, 7.8, 8.4],
  treatment: ["control", "treated", "control", "treated", "control", "treated",
    "control", "treated", "control", "treated", "control", "treated"],
  subject: ["S1", "S1", "S2", "S2", "S3", "S3", "S4", "S4", "S5", "S5", "S6", "S6"],
};

function parseNumericMatrixInput(source: string, allowVector: boolean): number[][] | number[] {
  const value: unknown = JSON.parse(source);
  if (allowVector && Array.isArray(value) && value.length > 0 &&
      value.every((cell: unknown) => typeof cell === "number" && Number.isFinite(cell))) {
    return value as number[];
  }
  if (!Array.isArray(value) || value.length === 0 ||
      !value.every((row) => Array.isArray(row) && row.length > 0)) {
    throw new TypeError(allowVector
      ? "入力は有限な数値ベクトルまたは数値行列にしてください。"
      : "行列は空でない数値配列の配列にしてください。");
  }
  const width = value[0].length;
  if (!value.every((row) => row.length === width &&
      row.every((cell: unknown) => typeof cell === "number" && Number.isFinite(cell)))) {
    throw new TypeError("行列は同じ列数の有限な数値だけで構成してください。");
  }
  return value as number[][];
}

function createValuePickerAdapter<T>(
  choices: readonly { id: string; label: string; value: T }[] |
    (() => readonly { id: string; label: string; value: T }[]),
  placeholderText: string,
): UiWidgetAdapter {
  return ({ document: ownerDocument, value, disabled, onChange }) => {
    const available = typeof choices === "function" ? choices() : choices;
    const select = ownerDocument.createElement("select");
    select.disabled = disabled;
    const placeholder = ownerDocument.createElement("option");
    placeholder.value = "";
    placeholder.textContent = placeholderText;
    select.append(placeholder);
    for (const choice of available) {
      const option = ownerDocument.createElement("option");
      option.value = choice.id;
      option.textContent = choice.label;
      option.selected = value === choice.value;
      select.append(option);
    }
    select.addEventListener("change", () => {
      const selected = available.find((choice) => choice.id === select.value);
      onChange(selected?.value);
    });
    return select;
  };
}

function createModelResultPickerAdapter<T>(
  models: readonly { id: string; label: string; kind: string; value: T }[] |
    (() => readonly { id: string; label: string; kind: string; value: T }[]),
  allowedKinds: readonly string[],
  placeholderText: string,
): UiWidgetAdapter {
  return createValuePickerAdapter(
    () => {
      const available = typeof models === "function" ? models() : models;
      return available.filter((model) => allowedKinds.includes(model.kind)).map((model) => ({
        id: model.id,
        label: model.label,
        value: model.value,
      }));
    },
    placeholderText,
  );
}

function matrixAdapter(defaultMatrix: number[][], allowVector = false): UiWidgetAdapter {
  return ({ document: ownerDocument, control, value, disabled, onChange }) => {
    const textarea = ownerDocument.createElement("textarea");
    textarea.rows = 7;
    textarea.disabled = disabled;
    const matrix = Array.isArray(value) ? value : defaultMatrix;
    textarea.value = JSON.stringify(matrix, null, 2);
    textarea.setAttribute("aria-label", control.label + "（JSON 数値行列）");
    textarea.addEventListener("change", () => {
      try {
        const parsed = parseNumericMatrixInput(textarea.value, allowVector);
        textarea.setCustomValidity("");
        onChange(parsed);
      } catch (error) {
        textarea.setCustomValidity(error instanceof Error ? error.message : "行列の形式が不正です。");
        textarea.reportValidity();
      }
    });
    return textarea;
  };
}

const recordJsonAdapter: UiWidgetAdapter = ({
  document: ownerDocument, control, value, disabled, onChange,
}) => {
  const textarea = ownerDocument.createElement("textarea");
  textarea.rows = 6;
  textarea.disabled = disabled;
  textarea.value = JSON.stringify(value ?? {}, null, 2);
  textarea.setAttribute("aria-label", control.label + "（JSON object）");
  textarea.addEventListener("change", () => {
    try {
      const parsed: unknown = JSON.parse(textarea.value);
      if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new TypeError("record は JSON object として入力してください。");
      }
      textarea.setCustomValidity("");
      onChange(parsed);
    } catch (error) {
      textarea.setCustomValidity(error instanceof Error ? error.message : "JSON object の形式が不正です。");
      textarea.reportValidity();
    }
  });
  return textarea;
};

async function main(): Promise<void> {
  const response = await fetch("../../dist/ui-api-metadata.json");
  if (!response.ok) throw new Error("Could not load the generated UI metadata.");
  const metadata = await response.json() as UiMetadataManifest;
  const meanMetadata = metadata.functions.find((item) => item.name === "mean");
  if (!meanMetadata) throw new Error("The generated UI manifest does not contain mean.");
  const firstOverload = meanMetadata.overloads[0];
  if (!firstOverload) throw new Error("The mean function has no generated overload.");

  const definition = resolveUiDefinition(metadata, meanMetadata.id, firstOverload.id);
  let values: Record<string, unknown> = { ...definition.initialValues };

  function render(): void {
    const form = renderUiForm(definition, {
      values,
      onChange: (path, value) => {
        values = { ...values, [path]: value };
        render();
      },
    });
    settings.replaceChildren(form);
  }

  runButton.addEventListener("click", () => {
    const result = invokeUiFunction(mean, definition, values);
    if (!result.ok) {
      resultOutput.textContent = result.errors
        .map((error) => error.path + ": " + error.message)
        .join("\n");
      return;
    }
    resultOutput.textContent = "平均値: " + String(result.value);
  });

  render();

  const tTestMetadata = metadata.functions.find((item) => item.name === "tTest");
  if (!tTestMetadata) throw new Error("The generated UI manifest does not contain tTest.");
  const formulaOverload = tTestMetadata.overloads.find((overload) =>
    overload.parameters[0]?.name === "formula");
  if (!formulaOverload) throw new Error("The tTest formula overload is missing.");

  const tTestDefinition = resolveUiDefinition(metadata, tTestMetadata.id, formulaOverload.id);
  let tTestValues: Record<string, unknown> = { ...tTestDefinition.initialValues };
  const datasets = [{
    id: "demo",
    label: "Example: control vs treatment",
    data: {
      outcome: [1.2, 1.4, 1.1, 1.5, 2.1, 2.4, 2.2, 2.5],
      group: ["control", "control", "control", "control", "treatment", "treatment", "treatment", "treatment"],
    },
  }];

  const dataFrameAdapters: Record<string, UiWidgetAdapter> = {
    // Reusable for JSON-compatible record controls in other generated forms.
    "record-input": recordJsonAdapter,
    // The picker returns the selected DataFrame object, never the UI-only dataset ID.
    "data-frame-picker": createValuePickerAdapter(
      datasets.map((dataset) => ({ id: dataset.id, label: dataset.label, value: dataset.data })),
      "データセットを選択",
    ),
  };

  function renderTTest(): void {
    const form = renderUiForm(tTestDefinition, {
      values: tTestValues,
      adapters: dataFrameAdapters,
      onChange: (path, value) => {
        tTestValues = { ...tTestValues, [path]: value };
        renderTTest();
      },
    });
    tTestSettings.replaceChildren(form);
  }

  runTTestButton.addEventListener("click", () => {
    const result = invokeUiFunction(tTest, tTestDefinition, tTestValues);
    if (!result.ok) {
      tTestResultOutput.textContent = result.errors
        .map((error) => error.path + ": " + error.message)
        .join("\n");
      return;
    }
    tTestResultOutput.textContent = JSON.stringify(result.value, null, 2);
  });

  renderTTest();

  // A mixed-model fit is retained as a live model result and selected by emmeans.
  const lmerMetadata = metadata.functions.find((item) => item.name === "lmer");
  const emmeansMetadata = metadata.functions.find((item) => item.name === "emmeans");
  if (!lmerMetadata || !emmeansMetadata) {
    throw new Error("The generated UI manifest does not contain lmer / emmeans.");
  }
  const lmerOverload = lmerMetadata.overloads.find((overload) =>
    overload.parameters[0]?.name === "formula" && overload.parameters[1]?.name === "data");
  const emmeansOverload = emmeansMetadata.overloads.find((overload) =>
    overload.parameters[0]?.name === "object" &&
    overload.parameters[1]?.typeText === "string | readonly string[]");
  if (!lmerOverload || !emmeansOverload) {
    throw new Error("The lmer / emmeans overload metadata is incomplete.");
  }
  const lmerDefinition = resolveUiDefinition(metadata, lmerMetadata.id, lmerOverload.id);
  const emmeansDefinition = resolveUiDefinition(metadata, emmeansMetadata.id, emmeansOverload.id);
  let lmerValues: Record<string, unknown> = {
    ...lmerDefinition.initialValues,
    formula: "response ~ treatment + (1 | subject)",
    data: mixedData,
  };
  let emmeansValues: Record<string, unknown> = {
    ...emmeansDefinition.initialValues,
    specs: "treatment",
  };
  const mixedModels = createModelResultRegistry();
  const lmerAdapters: Record<string, UiWidgetAdapter> = {
    "data-frame-picker": createValuePickerAdapter([{
      id: "mixed-demo",
      label: "Repeated treatment measurements",
      value: mixedData,
    }], "混合モデル用データを選択"),
    "record-input": recordJsonAdapter,
  };
  const emmeansAdapters: Record<string, UiWidgetAdapter> = {
    "model-result-picker": createModelResultPickerAdapter(
      () => mixedModels.list(EMMEANS_MODEL_RESULT_KINDS),
      EMMEANS_MODEL_RESULT_KINDS,
      "先に対応するモデルを推定してください",
    ),
    "record-input": recordJsonAdapter,
  };

  function renderLmer(): void {
    const form = renderUiForm(lmerDefinition, {
      values: lmerValues,
      adapters: lmerAdapters,
      onChange: (path, value) => {
        lmerValues = { ...lmerValues, [path]: value };
        renderLmer();
      },
    });
    mixedSettings.replaceChildren(form);
  }

  function renderEmmeans(): void {
    const form = renderUiForm(emmeansDefinition, {
      values: emmeansValues,
      adapters: emmeansAdapters,
      onChange: (path, value) => {
        emmeansValues = { ...emmeansValues, [path]: value };
        renderEmmeans();
      },
    });
    emmeansSettings.replaceChildren(form);
  }

  runMixedButton.addEventListener("click", () => {
    const result = invokeUiFunction(lmer, lmerDefinition, lmerValues);
    if (!result.ok) {
      mixedResultOutput.textContent = result.errors
        .map((error) => error.path + ": " + error.message)
        .join("\n");
      return;
    }
    const fit = result.value;
    const modelNumber = mixedModels.list().length + 1;
    mixedModels.register({
      id: "lmer-" + modelNumber,
      label: "Mixed model " + modelNumber,
      kind: "lmer",
      value: fit,
    });
    emmeansValues = { ...emmeansValues, object: fit };
    mixedResultOutput.textContent = JSON.stringify({
      fixedEffects: fit.fixef,
      residualScale: fit.sigma,
      warnings: fit.warnings,
    }, null, 2);
    renderEmmeans();
  });

  runEmmeansButton.addEventListener("click", () => {
    const result = invokeUiFunction(emmeans, emmeansDefinition, emmeansValues);
    if (!result.ok) {
      emmeansResultOutput.textContent = result.errors
        .map((error) => error.path + ": " + error.message)
        .join("\n");
      return;
    }
    emmeansResultOutput.textContent = JSON.stringify(emmSummary(result.value), null, 2);
  });

  renderLmer();
  renderEmmeans();

  // PCA demonstrates a matrix adapter; the predictor demonstrates a model-result adapter.
  const pcaMetadata = metadata.functions.find((item) => item.name === "princomp");
  const predictMetadata = metadata.functions.find((item) => item.name === "princompPredict");
  if (!pcaMetadata || !predictMetadata) {
    throw new Error("The generated UI manifest does not contain the principal-component functions.");
  }
  const pcaOverload = pcaMetadata.overloads.find((overload) =>
    overload.parameters[0]?.name === "x");
  const predictOverload = predictMetadata.overloads.find((overload) =>
    overload.parameters[0]?.name === "fit" && overload.parameters[1]?.name === "newdata");
  if (!pcaOverload || !predictOverload) {
    throw new Error("The principal-component overload metadata is incomplete.");
  }

  const pcaDefinition = resolveUiDefinition(metadata, pcaMetadata.id, pcaOverload.id);
  const predictDefinition = resolveUiDefinition(metadata, predictMetadata.id, predictOverload.id);
  let pcaValues: Record<string, unknown> = {
    ...pcaDefinition.initialValues,
    x: pcaMatrix,
  };
  let predictValues: Record<string, unknown> = {
    ...predictDefinition.initialValues,
    newdata: predictionMatrix,
  };
  const fittedModels: Array<{ id: string; label: string; kind: string; value: PrincompResult }> = [];

  const pcaAdapters: Record<string, UiWidgetAdapter> = {
    "matrix-picker": matrixAdapter(pcaMatrix),
  };
  const predictionAdapters: Record<string, UiWidgetAdapter> = {
    "matrix-picker": matrixAdapter(predictionMatrix),
    "vector-or-matrix-picker": matrixAdapter(predictionMatrix, true),
    "vector-or-matrix-input": matrixAdapter(predictionMatrix, true),
    "union-input": matrixAdapter(predictionMatrix, true),
    "numeric-vector-input": matrixAdapter(predictionMatrix, true),
    "model-result-picker": createModelResultPickerAdapter(
      fittedModels,
      ["princomp"],
      "先に主成分分析を実行してください",
    ),
  };

  function renderPca(): void {
    const form = renderUiForm(pcaDefinition, {
      values: pcaValues,
      adapters: pcaAdapters,
      onChange: (path, value) => {
        pcaValues = { ...pcaValues, [path]: value };
        renderPca();
      },
    });
    pcaSettings.replaceChildren(form);
  }

  function renderPredict(): void {
    const form = renderUiForm(predictDefinition, {
      values: predictValues,
      adapters: predictionAdapters,
      onChange: (path, value) => {
        predictValues = { ...predictValues, [path]: value };
        renderPredict();
      },
    });
    predictSettings.replaceChildren(form);
  }

  runPcaButton.addEventListener("click", () => {
    const result = invokeUiFunction(princomp, pcaDefinition, pcaValues);
    if (!result.ok) {
      pcaResultOutput.textContent = result.errors
        .map((error) => error.path + ": " + error.message)
        .join("\n");
      return;
    }
    const fit = result.value;
    const modelNumber = fittedModels.length + 1;
    fittedModels.push({
      id: "pca-" + modelNumber,
      label: "PCA model " + modelNumber,
      kind: "princomp",
      value: fit,
    });
    predictValues = { ...predictValues, fit };
    pcaResultOutput.textContent = JSON.stringify({
      standardDeviations: fit.sdev,
      loadings: fit.loadings,
      observations: fit.nObs,
    }, null, 2);
    renderPredict();
  });

  runPredictButton.addEventListener("click", () => {
    const result = invokeUiFunction(princompPredict, predictDefinition, predictValues);
    if (!result.ok) {
      predictResultOutput.textContent = result.errors
        .map((error) => error.path + ": " + error.message)
        .join("\n");
      return;
    }
    predictResultOutput.textContent = JSON.stringify(result.value, null, 2);
  });

  renderPca();
  renderPredict();

  // The same matrix adapter also serves a rectangular loadings matrix.
  const rotationMetadata = metadata.functions.find((item) => item.name === "varimax");
  const rotationOverload = rotationMetadata?.overloads.find((overload) =>
    overload.parameters[0]?.name === "x");
  if (!rotationMetadata || !rotationOverload) {
    throw new Error("The generated UI manifest does not contain varimax matrix input.");
  }
  const rotationDefinition = resolveUiDefinition(metadata, rotationMetadata.id, rotationOverload.id);
  let rotationValues: Record<string, unknown> = {
    ...rotationDefinition.initialValues,
    x: loadingMatrix,
  };

  function renderRotation(): void {
    const form = renderUiForm(rotationDefinition, {
      values: rotationValues,
      adapters: { "matrix-picker": matrixAdapter(loadingMatrix) },
      onChange: (path, value) => {
        rotationValues = { ...rotationValues, [path]: value };
        renderRotation();
      },
    });
    rotationSettings.replaceChildren(form);
  }

  runRotationButton.addEventListener("click", () => {
    const result = invokeUiFunction(varimax, rotationDefinition, rotationValues);
    if (!result.ok) {
      rotationResultOutput.textContent = result.errors
        .map((error) => error.path + ": " + error.message)
        .join("\n");
      return;
    }
    rotationResultOutput.textContent = JSON.stringify(result.value, null, 2);
  });

  renderRotation();
}

void main().catch((error: unknown) => {
  resultOutput.textContent = error instanceof Error ? error.message : String(error);
});
