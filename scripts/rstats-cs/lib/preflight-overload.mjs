function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value) && !ArrayBuffer.isView(value);
}
function matchesType(typeId, value, typeDefinitions, seen = new Set()) {
  if (value === undefined) return true;
  if (value === null) return false;
  const definition = typeDefinitions.get(typeId);
  if (!definition || seen.has(typeId)) return true;
  seen.add(typeId);
  switch (definition.kind) {
    case "scalar":
      if (typeId === "number") return typeof value === "number";
      if (typeId === "string") return typeof value === "string";
      if (typeId === "boolean" || typeId === "logical-scalar") return typeof value === "boolean";
      return true;
    case "formula":
      return typeof value === "string";
    case "vector":
      return Array.isArray(value) || ArrayBuffer.isView(value);
    case "matrix":
      return Array.isArray(value) || ArrayBuffer.isView(value) || isRecord(value);
    case "table":
    case "record":
    case "map":
      return isRecord(value);
    case "semantic":
      if (Array.isArray(definition.variants) && definition.variants.length) {
        return definition.variants.some((variant) => matchesType(variant, value, typeDefinitions, new Set(seen)));
      }
      if (Array.isArray(definition.acceptedValues)) return definition.acceptedValues.includes(value);
      return true;
    case "opaque":
    default:
      return true;
  }
}
export function matchesOverload(overload, args, typeDefinitions, decode = (value) => value) {
  const parameters = overload.arguments ?? [];
  const required = parameters.filter((argument) => argument.required).length;
  const hasRest = parameters.some((argument) => argument.rest);
  if (args.length < required || (!hasRest && args.length > parameters.length)) return false;
  for (let index = 0; index < args.length; index++) {
    const parameter = parameters[index] ?? (hasRest ? parameters.at(-1) : undefined);
    if (!parameter) return false;
    if (args[index] !== undefined && !matchesType(parameter.type, decode(args[index]), typeDefinitions)) return false;
  }
  return true;
}
