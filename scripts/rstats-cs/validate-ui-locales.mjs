import { readFile } from "node:fs/promises";

const path = "examples/ui-generated-app/locales/catalog.json";
const catalog = JSON.parse(await readFile(path, "utf8"));
if (catalog.formatVersion !== "1.0.0" || !Array.isArray(catalog.resources) || catalog.resources.length === 0 ||
    !Array.isArray(catalog.requiredMessageIds)) {
  throw new Error("Invalid UI localization catalog envelope.");
}
const seenLocales = new Set();
const requiredMessageIds = new Set(catalog.requiredMessageIds);
if (requiredMessageIds.size !== catalog.requiredMessageIds.length ||
    [...requiredMessageIds].some((id) => typeof id !== "string" || !id.trim())) {
  throw new Error("requiredMessageIds must contain unique non-empty strings.");
}
const placeholderSets = new Map();
for (const resource of catalog.resources) {
  let locale;
  try {
    const canonical = Intl.getCanonicalLocales(resource.locale);
    if (canonical.length !== 1) throw new Error();
    locale = canonical[0];
  } catch {
    throw new Error("Invalid BCP 47 locale: " + resource.locale);
  }
  if (seenLocales.has(locale)) throw new Error("Duplicate locale resource: " + locale);
  seenLocales.add(locale);
  if (!resource.messages || typeof resource.messages !== "object" || Array.isArray(resource.messages)) {
    throw new Error("Messages must be an object for locale " + locale);
  }
  for (const id of requiredMessageIds) {
    if (!Object.hasOwn(resource.messages, id)) throw new Error("Missing " + id + " in locale " + locale);
  }
  for (const id of Object.keys(resource.messages)) {
    if (!requiredMessageIds.has(id)) throw new Error("Unreferenced message " + id + " in locale " + locale);
  }
  for (const [id, message] of Object.entries(resource.messages)) {
    if (!id.trim() || typeof message !== "string") throw new Error("Invalid message in " + locale);
    const placeholders = [...message.matchAll(/\{\s*([A-Za-z_][A-Za-z0-9_.-]*)\s*(?:,|\})/g)]
      .map((match) => match[1]).filter((item, index, all) => all.indexOf(item) === index).sort();
    const previous = placeholderSets.get(id);
    if (previous && previous.join("\0") !== placeholders.join("\0")) {
      throw new Error("Placeholder mismatch for message " + id + " in locale " + locale);
    }
    if (!previous) placeholderSets.set(id, placeholders);
  }
}
console.log("Validated " + seenLocales.size + " UI locales and " + placeholderSets.size + " unique message IDs.");
