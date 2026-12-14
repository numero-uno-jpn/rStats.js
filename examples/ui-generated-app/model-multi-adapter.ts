import type { UiWidgetAdapter } from "../../src/ui/domRenderer.js";

export interface ModelResultChoice<T> {
  readonly id: string;
  readonly label: string;
  readonly kind: string;
  readonly value: T;
}

/**
 * Multi-select adapter for API overloads that take an array of fitted objects.
 * It filters by the overload's allowlist and returns the original result
 * references in registry order.
 */
export function createModelResultMultiPickerAdapter<T>(
  models: readonly ModelResultChoice<T>[] | (() => readonly ModelResultChoice<T>[]),
  allowedKinds: readonly string[],
  minimumSelection = 2,
): UiWidgetAdapter {
  if (!Number.isInteger(minimumSelection) || minimumSelection < 1) {
    throw new RangeError("minimumSelection must be a positive integer.");
  }

  return ({ document, control, value, disabled, onChange }) => {
    const available = (typeof models === "function" ? models() : models)
      .filter((model) => allowedKinds.includes(model.kind));
    const selectedValues = Array.isArray(value) ? value : [];
    const select = document.createElement("select");
    select.multiple = true;
    select.size = Math.min(Math.max(available.length, 2), 8);
    select.disabled = disabled;
    select.required = control.required;
    select.setAttribute("aria-label", control.label);
    select.title = "Select at least " + minimumSelection + " fitted results.";

    for (const model of available) {
      const option = document.createElement("option");
      option.value = model.id;
      option.textContent = model.label;
      option.selected = selectedValues.includes(model.value);
      select.append(option);
    }

    const updateSelectionValidity = (emitChange: boolean): void => {
      const selectedIds = new Set(
        Array.from(select.selectedOptions, (option) => option.value),
      );
      const selected = available
        .filter((model) => selectedIds.has(model.id))
        .map((model) => model.value);
      select.setCustomValidity(
        selected.length < minimumSelection
          ? "At least " + minimumSelection + " fitted results must be selected."
          : "",
      );
      if (emitChange) onChange(selected);
    };

    select.addEventListener("change", () => updateSelectionValidity(true));
    updateSelectionValidity(false);
    return select;
  };
}
