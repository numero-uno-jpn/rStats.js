import { evaluateUiCondition } from "./conditions.js";
import { localizeUiControl } from "./i18n.js";
import type { UiTranslator } from "./i18n.js";
import type {
  ResolvedUiDefinition,
  UiControlMetadata,
  UiFunctionMetadata,
  UiMetadataManifest,
} from "./types.js";

function setPath(target: Record<string, unknown>, path: string, value: unknown): void {
  const parts = path.split(".");
  let current = target;
  for (const part of parts.slice(0, -1)) {
    const existing = current[part];
    if (existing === null || typeof existing !== "object" || Array.isArray(existing)) {
      current[part] = {};
    }
    current = current[part] as Record<string, unknown>;
  }
  current[parts.at(-1)!] = value;
}

function compareControls(a: UiControlMetadata, b: UiControlMetadata): number {
  return a.order - b.order || a.path.localeCompare(b.path);
}

export function listUiFunctions(
  manifest: UiMetadataManifest,
  area?: string,
  role?: UiFunctionMetadata["uiRole"],
): readonly UiFunctionMetadata[] {
  const functions = manifest.functions.filter((item) =>
    (!area || item.areas.includes(area)) && (!role || item.uiRole === role));
  return [...functions].sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}

export function resolveUiDefinition(
  manifest: UiMetadataManifest,
  functionIdOrName: string,
  overloadId?: string,
  translator?: UiTranslator,
): ResolvedUiDefinition {
  const exact = manifest.functions.filter((item) => item.id === functionIdOrName);
  const matches = exact.length > 0
    ? exact
    : manifest.functions.filter((item) => item.name === functionIdOrName);
  if (matches.length === 0) throw new RangeError("Unknown rStats.js function: " + functionIdOrName);
  if (matches.length > 1) {
    throw new RangeError(
      "Ambiguous function name " + functionIdOrName + "; use one of: " + matches.map((item) => item.id).join(", "),
    );
  }
  const fn = matches[0]!;
  const overloads = overloadId
    ? fn.overloads.filter((item) => item.id === overloadId)
    : fn.overloads;
  if (overloads.length === 0) {
    throw new RangeError("Unknown overload " + overloadId + " for " + fn.name);
  }
  if (overloads.length > 1) {
    throw new RangeError("Function " + fn.name + " has multiple overloads; select an overload ID.");
  }
  const overload = overloads[0]!;
  const rawControls = [...overload.controls].sort(compareControls);
  const controls = translator
    ? rawControls.map((control) => localizeUiControl(control, translator))
    : rawControls;
  const initialValues: Record<string, unknown> = {};
  for (const control of controls) {
    if (control.widget === "group" || control.widget === "non-input") continue;
    if (Object.hasOwn(control, "defaultValue")) {
      setPath(initialValues, control.path, control.defaultValue);
    }
  }
  return {
    functionId: fn.id,
    name: fn.name,
    description: fn.description,
    areas: fn.areas,
    uiRole: fn.uiRole,
    overloadId: overload.id,
    overloadIds: fn.overloads.map((item) => item.id),
    signature: overload.signature,
    returnType: overload.returnType,
    parameters: overload.parameters,
    controls,
    initialValues,
    ...(translator ? { locale: translator.locale } : {}),
  };
}

export function getVisibleUiControls(
  definition: ResolvedUiDefinition,
  values: Readonly<Record<string, unknown>> = {},
): readonly UiControlMetadata[] {
  return definition.controls.filter((control) =>
    !control.visibleWhen || evaluateUiCondition(control.visibleWhen, {
      overload: definition.overloadId,
      values,
      literals: definition.overloadIds,
      identifiers: definition.controls.map((item) => item.path),
    }));
}

export function isUiControlEnabled(
  definition: ResolvedUiDefinition,
  control: UiControlMetadata,
  values: Readonly<Record<string, unknown>> = {},
): boolean {
  return !control.enabledWhen || evaluateUiCondition(control.enabledWhen, {
    overload: definition.overloadId,
    values,
    literals: definition.overloadIds,
    identifiers: definition.controls.map((item) => item.path),
  });
}
