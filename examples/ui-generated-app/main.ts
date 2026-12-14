import { mean } from "@numero-uno-jpn/rstats/descriptive";
import { tTest } from "@numero-uno-jpn/rstats/tests";
import type { UiMetadataManifest } from "@numero-uno-jpn/rstats/ui";
import type { UiWidgetAdapter } from "@numero-uno-jpn/rstats/ui";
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

async function main(): Promise<void> {
  const response = await fetch("../../spec/rstats-cs/generated/ui-api-metadata.json");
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

  const adapters: Record<string, UiWidgetAdapter> = {
    "data-frame-picker": ({ document: ownerDocument, value, disabled, onChange }) => {
      const select = ownerDocument.createElement("select");
      select.disabled = disabled;
      const placeholder = ownerDocument.createElement("option");
      placeholder.value = "";
      placeholder.textContent = "データセットを選択";
      select.append(placeholder);
      for (const dataset of datasets) {
        const option = ownerDocument.createElement("option");
        option.value = dataset.id;
        option.textContent = dataset.label;
        option.selected = value === dataset.data;
        select.append(option);
      }
      select.addEventListener("change", () => {
        const selected = datasets.find((dataset) => dataset.id === select.value);
        onChange(selected?.data);
      });
      return select;
    },
  };

  function renderTTest(): void {
    const form = renderUiForm(tTestDefinition, {
      values: tTestValues,
      adapters,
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
}

void main().catch((error: unknown) => {
  resultOutput.textContent = error instanceof Error ? error.message : String(error);
});
