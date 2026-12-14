import { mean } from "../../dist/entries/descriptive.js";
import type { UiMetadataManifest } from "../../src/ui/types.js";
import {
  invokeUiFunction,
  renderUiForm,
  resolveUiDefinition,
} from "../../dist/entries/ui.js";

const settings = document.querySelector<HTMLDivElement>("#settings");
const runButton = document.querySelector<HTMLButtonElement>("#run");
const resultOutput = document.querySelector<HTMLOutputElement>("#result");
if (!settings || !runButton || !resultOutput) {
  throw new Error("The sample page is missing a required element.");
}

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
}

void main().catch((error: unknown) => {
  resultOutput.textContent = error instanceof Error ? error.message : String(error);
});
