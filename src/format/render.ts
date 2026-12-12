// Renderers of the intermediate form: plain text (aligned for a monospaced console, East Asian wide characters
// counted as two columns) and Markdown. The texts are looked up in the locale, then in English, and a label in neither
// is the property's name split into words. Written for rStats.js (no ported code).
import type { Block, Text } from "./ir.js";
import { en, type FormatLocale } from "./locale.js";
import { maxOf } from "../internal/extremes.js";

/** A label from a property's name: camelCase and dots split into words ("residDf" -> "resid df"); names with spaces
 * or other punctuation (R's column names such as "F value") as they are */
function humanize(name: string): string {
  if (!/^[A-Za-z][A-Za-z0-9._]*$/.test(name)) return name;
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[._]+/g, " ")
    .replace(/\b([A-Z])([a-z])/g, (_, a: string, b: string) => a.toLowerCase() + b)
    .trim();
}

/** The terms of a locale whose English key has placeholders ("mean in group {a}"), as regular expressions: R builds
 * some names from the data (t.test's formula form names its groups), so that no fixed key can match them */
const patternCache = new WeakMap<Readonly<Record<string, string>>, { re: RegExp; names: string[]; template: string }[]>();
function termPatterns(terms: Readonly<Record<string, string>>): { re: RegExp; names: string[]; template: string }[] {
  let list = patternCache.get(terms);
  if (list === undefined) {
    list = [];
    for (const [key, template] of Object.entries(terms)) {
      if (!/\{\w+\}/.test(key)) continue;
      const names: string[] = [];
      const source = key.split(/(\{\w+\})/).map((part) => {
        const m = /^\{(\w+)\}$/.exec(part);
        if (m) { names.push(m[1]!); return "([\\s\\S]+?)"; }
        return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      }).join("");
      list.push({ re: new RegExp(`^${source}$`), names, template });
    }
    patternCache.set(terms, list);
  }
  return list;
}

/** A term: the locale's translation of the exact string, else of a pattern key that matches it (the parts in the
 * placeholders, such as group labels, kept as they are), else the English string */
function resolveTerm(term: string, locale: FormatLocale): string {
  // (own keys only: a term such as "constructor" must not find the prototype's function)
  const own = (k: string): string | undefined => (Object.hasOwn(locale.terms, k) ? locale.terms[k] : undefined);
  const exact = own(term) ?? own(term.trim());
  if (exact !== undefined) return exact;
  const s = term.trim();
  for (const { re, names, template } of termPatterns(locale.terms)) {
    const m = re.exec(s);
    if (m) return template.replace(/\{(\w+)\}/g, (all, k: string) => { const i = names.indexOf(k); return i < 0 ? all : m[i + 1]!; });
  }
  return s;
}

export function resolve(t: Text, locale: FormatLocale): string {
  if (typeof t === "string") return t;
  if ("label" in t) return locale.labels[t.label] ?? en.labels[t.label] ?? humanize(t.label);
  if ("term" in t) return resolveTerm(t.term, locale);
  if ("join" in t) return t.join.map((x) => resolve(x, locale)).join(t.sep);
  if ("explain" in t) return locale.explain?.[t.family]?.[t.explain] ?? en.explain?.[t.family]?.[t.explain] ?? "";
  const template = locale.messages[t.msg] ?? en.messages[t.msg] ?? t.msg;
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (t.params?.[k] !== undefined ? resolve(t.params[k]!, locale) : m));
}

/** Columns a string takes in a monospaced font (East Asian wide and fullwidth characters take two) */
export function displayWidth(s: string): number {
  let w = 0;
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    const wide =
      (c >= 0x1100 && c <= 0x115f) ||
      (c >= 0x2e80 && c <= 0xa4cf) ||
      (c >= 0xac00 && c <= 0xd7a3) ||
      (c >= 0xf900 && c <= 0xfaff) ||
      (c >= 0xfe30 && c <= 0xfe4f) ||
      (c >= 0xff00 && c <= 0xff60) ||
      (c >= 0xffe0 && c <= 0xffe6);
    w += wide ? 2 : 1;
  }
  return w;
}

const padEnd = (s: string, n: number): string => s + " ".repeat(Math.max(0, n - displayWidth(s)));
const padStart = (s: string, n: number): string => " ".repeat(Math.max(0, n - displayWidth(s))) + s;

export function renderText(blocks: readonly Block[], locale: FormatLocale): string {
  const r = (t: Text): string => resolve(t, locale);
  const out: string[] = [];
  let prev: Block["type"] | undefined;
  // (the hints for the programmer are not part of the text: print writes them after it)
  for (const b of blocks.filter((x) => !(x.type === "note" && x.developer === true))) {
    // (fields or a table without a heading after other fields or tables start after a blank line)
    if ((b.type === "fields" || b.type === "table") && b.title === undefined && (prev === "fields" || prev === "table")) out.push("");
    prev = b.type;
    switch (b.type) {
      case "title":
        out.push("", `\t${r(b.text)}`, "");
        break;
      case "line":
        out.push(r(b.text));
        break;
      case "fields": {
        if (b.title !== undefined) out.push(r(b.title));
        const labels = b.rows.map((x) => r(x.label));
        const w = Math.max(0, maxOf(labels.map(displayWidth)));
        b.rows.forEach((x, i) => out.push(labels[i] === "" ? ` ${r(x.value)}` : `${padEnd(labels[i]!, w)}  ${r(x.value)}`));
        break;
      }
      case "table": {
        if (b.title !== undefined) out.push(r(b.title));
        const head = b.columns.map(r);
        const cells = b.cells.map((row) => row.map(r));
        const names = (b.rowNames ?? []).map(r);
        const nw = Math.max(0, maxOf(names.map(displayWidth)));
        const widths = head.map((h, j) => Math.max(displayWidth(h), maxOf(cells.map((row) => displayWidth(row[j] ?? "")))));
        const line = (first: string, cols: string[]): string =>
          [names.length > 0 ? padEnd(first, nw) : undefined, ...cols.map((c, j) => padStart(c, widths[j]!))].filter((x) => x !== undefined).join("  ");
        out.push(line("", head));
        cells.forEach((row, i) => out.push(line(names[i] ?? "", row)));
        break;
      }
      case "list":
        out.push(r(b.title), ...b.items.map((s) => `  - ${s}`));
        break;
      case "note":
        out.push("", r(b.text));
        break;
    }
  }
  return out.join("\n").replace(/^\n+/, "");
}

export function renderMarkdown(blocks: readonly Block[], locale: FormatLocale): string {
  const r = (t: Text): string => resolve(t, locale);
  const cell = (s: string): string => s.replace(/\|/g, "\\|");
  const out: string[] = [];
  for (const b of blocks.filter((x) => !(x.type === "note" && x.developer === true))) {
    switch (b.type) {
      case "title":
        out.push(`### ${r(b.text)}`, "");
        break;
      case "line":
        out.push(r(b.text), "");
        break;
      case "fields":
        if (b.title !== undefined) out.push(`**${r(b.title)}**`, "");
        for (const x of b.rows) {
          const l = r(x.label);
          out.push(l === "" ? `- ${r(x.value)}` : `- ${l}: ${r(x.value)}`);
        }
        out.push("");
        break;
      case "table": {
        if (b.title !== undefined) out.push(`**${r(b.title)}**`, "");
        const named = b.rowNames !== undefined;
        out.push(`| ${[...(named ? [""] : []), ...b.columns.map(r)].map(cell).join(" | ")} |`);
        out.push(`|${[...(named ? ["---"] : []), ...b.columns.map(() => "---:")].join("|")}|`);
        b.cells.forEach((row, i) => out.push(`| ${[...(named ? [r(b.rowNames![i] ?? "")] : []), ...row.map(r)].map(cell).join(" | ")} |`));
        out.push("");
        break;
      }
      case "list":
        out.push(`**${r(b.title)}**`, "", ...b.items.map((s) => `- ${s}`), "");
        break;
      case "note":
        out.push(`*${r(b.text)}*`, "");
        break;
    }
  }
  return out.join("\n").trim() + "\n";
}
