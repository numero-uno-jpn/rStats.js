import type {
  BuildArgumentsResult,
  ResolvedUiDefinition,
  UiInputError,
  UiParameterMetadata,
  UiTypeShape,
} from "./types.js";

function hasPath(values: Readonly<Record<string, unknown>>, path: string): boolean {
  if (Object.hasOwn(values, path)) return true;
  let current: unknown = values;
  for (const part of path.split(".")) {
    if (current === null || typeof current !== "object" || !Object.hasOwn(current, part)) return false;
    current = (current as Record<string, unknown>)[part];
  }
  return true;
}

function getPath(values: Readonly<Record<string, unknown>>, path: string): unknown {
  if (Object.hasOwn(values, path)) return values[path];
  let current: unknown = values;
  for (const part of path.split(".")) {
    if (current === null || typeof current !== "object" || !Object.hasOwn(current, part)) return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

function setPath(target: Record<string, unknown>, path: string, value: unknown): void {
  const parts = path.split(".");
  let current = target;
  for (const part of parts.slice(0, -1)) {
    const existing = current[part];
    if (existing === null || typeof existing !== "object" || Array.isArray(existing)) current[part] = {};
    current = current[part] as Record<string, unknown>;
  }
  current[parts.at(-1)!] = value;
}

function mergeNestedValues(
  values: Readonly<Record<string, unknown>>,
  parameterName: string,
  directValue: unknown,
): unknown {
  const prefix = parameterName + ".";
  const nestedEntries = Object.entries(values).filter(([key]) => key.startsWith(prefix));
  if (nestedEntries.length === 0) return directValue;
  const result: Record<string, unknown> =
    directValue !== null && typeof directValue === "object" && !Array.isArray(directValue)
      ? { ...(directValue as Record<string, unknown>) }
      : {};
  for (const [key, value] of nestedEntries) {
    setPath(result, key.slice(prefix.length), value);
  }
  return result;
}

function isTypedArray(value: unknown): value is ArrayBufferView {
  return ArrayBuffer.isView(value) && !(value instanceof DataView);
}

function matchesShape(shape: UiTypeShape, value: unknown): boolean {
  if (value === undefined) return shape.allowsUndefined === true || shape.kind === "undefined";
  if (shape.acceptedValues && !shape.acceptedValues.some((item) => Object.is(item, value))) return false;
  switch (shape.kind) {
    case "number": return typeof value === "number";
    case "string": return typeof value === "string";
    case "boolean": return typeof value === "boolean";
    case "null": return value === null;
    case "undefined":
    case "void": return value === undefined;
    case "array": {
      if (!Array.isArray(value) && !(shape.typedArray && isTypedArray(value))) return false;
      if (!shape.element) return true;
      return Array.from(value as ArrayLike<unknown>).every((item) => matchesShape(shape.element!, item));
    }
    case "tuple":
      return Array.isArray(value) && value.length === (shape.elements?.length ?? 0) &&
        shape.elements!.every((item, index) => matchesShape(item, value[index]));
    case "object": {
      if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
      return (shape.properties ?? []).every((property) => {
        const present = Object.hasOwn(value, property.name);
        if (!present) return property.optional || Object.hasOwn(property, "defaultValue") ||
          Object.hasOwn(property, "documentedDefaultValue");
        return matchesShape(property.type, (value as Record<string, unknown>)[property.name]);
      });
    }
    case "union":
      return (shape.variants ?? []).some((variant) => matchesShape(variant, value));
    case "intersection":
      return (shape.members ?? []).every((member) => matchesShape(member, value));
    case "any":
    case "unknown":
    case "never": return false;
    case "opaque":
    case "other":
    default:
      return true;
  }
}

function validateParameter(
  parameter: UiParameterMetadata,
  value: unknown,
  present: boolean,
  errors: UiInputError[],
): void {
  if (!present) {
    if (parameter.required && !parameter.rest && !parameter.shape.allowsUndefined &&
        !Object.hasOwn(parameter, "defaultValue")) {
      errors.push({
        path: parameter.name,
        code: "required",
        message: "A value is required for " + parameter.name + ".",
      });
    }
    return;
  }
  if (!matchesShape(parameter.shape, value)) {
    errors.push({
      path: parameter.name,
      code: "type",
      message: "The value does not match the TypeScript input shape " + parameter.typeText + ".",
    });
  }
}

export function buildFunctionArguments(
  definition: ResolvedUiDefinition,
  values: Readonly<Record<string, unknown>>,
): BuildArgumentsResult {
  const errors: UiInputError[] = [];
  const ordered: Array<{ position: number; present: boolean; value: unknown; rest: boolean }> = [];
  for (const control of definition.controls) {
    if (control.widget === "group" || !control.required ||
        Object.hasOwn(control, "defaultValue") || hasPath(values, control.path)) continue;
    if (control.path.includes(".")) {
      errors.push({
        path: control.path,
        code: "required",
        message: "A value is required for " + control.path + ".",
      });
    }
  }

  for (const parameter of [...definition.parameters].sort((a, b) => a.position - b.position)) {
    const directPresent = hasPath(values, parameter.name);
    let present = directPresent;
    let value = getPath(values, parameter.name);
    const hasNestedControls = definition.controls.some((control) =>
      control.path.startsWith(parameter.name + "."));
    if (hasNestedControls) {
      value = mergeNestedValues(values, parameter.name, directPresent ? value : undefined);
      present = directPresent || Object.keys(values).some((key) => key.startsWith(parameter.name + "."));
    }
    if (parameter.rest && present && !Array.isArray(value)) {
      errors.push({
        path: parameter.name,
        code: "type",
        message: "A rest parameter must be supplied as an array.",
      });
      continue;
    }
    for (const control of definition.controls) {
      if (!control.acceptedValues || !hasPath(values, control.path)) continue;
      const controlValue = getPath(values, control.path);
      if (!control.acceptedValues.some((item) => Object.is(item, controlValue))) {
        errors.push({
          path: control.path,
          code: "choice",
          message: "Choose one of the supported values for " + control.path + ".",
        });
      }
    }
    validateParameter(parameter, value, present, errors);
    ordered.push({ position: parameter.position, present, value, rest: parameter.rest });
  }

  if (errors.length > 0) return { ok: false, errors };
  let lastPresent = -1;
  for (let index = 0; index < ordered.length; index++) {
    if (ordered[index]!.present) lastPresent = index;
  }
  const args: unknown[] = [];
  for (let index = 0; index <= lastPresent; index++) {
    const item = ordered[index]!;
    if (!item.present) {
      args.push(undefined);
    } else if (item.rest) {
      args.push(...(item.value as unknown[]));
    } else {
      args.push(item.value);
    }
  }
  return { ok: true, args };
}

export type InvokeUiFunctionResult<T> =
  | { readonly ok: true; readonly value: T; readonly args: readonly unknown[] }
  | { readonly ok: false; readonly errors: readonly UiInputError[] };

export function invokeUiFunction<Args extends unknown[], Result>(
  fn: (...args: Args) => Result,
  definition: ResolvedUiDefinition,
  values: Readonly<Record<string, unknown>>,
): InvokeUiFunctionResult<Result> {
  const built = buildFunctionArguments(definition, values);
  if (!built.ok) return built;
  const value = Reflect.apply(fn, undefined, [...built.args]) as Result;
  return { ok: true, value, args: built.args };
}
