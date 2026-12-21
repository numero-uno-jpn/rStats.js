/**
 * A canonical form of TypeScript type and signature text (checker.typeToString / signatureToString).
 *
 * The checker prints union and intersection members in the order it created their types, which differs between two
 * programs over the same source (the inventory and check-exports.mjs visit declarations in different orders). The
 * canonical form sorts the members of every union and intersection, at every depth, so that the text is stable:
 * the scaffold stores it (tsType, tsSignature) and check-exports.mjs compares the canonical form of the declaration.
 */

const OPEN = { "(": ")", "[": "]", "{": "}", "<": ">" };
const CLOSE = new Set([")", "]", "}", ">"]);

/** Split at top-level occurrences of `separator` (a single character, or "=>"), outside brackets and strings. */
function splitTop(text, separator) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let start = 0;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quote) {
      if (char === "\\") index += 1;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === "\"" || char === "'" || char === "`") { quote = char; continue; }
    if (char === "=" && text[index + 1] === ">") {
      if (depth === 0 && separator === "=>") {
        parts.push(text.slice(start, index));
        start = index + 2;
      }
      index += 1;
      continue;
    }
    if (OPEN[char]) depth += 1;
    else if (CLOSE.has(char)) depth -= 1;
    else if (depth === 0 && char === separator) {
      parts.push(text.slice(start, index));
      start = index + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

/** The index of the bracket closing the one at `open`. */
function matching(text, open) {
  let depth = 0;
  let quote = null;
  for (let index = open; index < text.length; index += 1) {
    const char = text[index];
    if (quote) {
      if (char === "\\") index += 1;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === "\"" || char === "'" || char === "`") { quote = char; continue; }
    if (char === "=" && text[index + 1] === ">") { index += 1; continue; }
    if (OPEN[char]) depth += 1;
    else if (CLOSE.has(char)) {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return text.length - 1;
}

/** `name: type`, `name?: type`, `...name: type`, `[key: string]: type`, `readonly name: type`. */
function canonMember(member) {
  const text = member.trim();
  if (!text) return "";
  const parts = splitTop(text, ":");
  if (parts.length < 2) return canonType(text);
  return `${parts[0].trim()}: ${canonType(parts.slice(1).join(":"))}`;
}

function canonList(inner, separator, item) {
  return splitTop(inner, separator).map((part) => item(part)).filter((part) => part !== "");
}

/** Canonical text of a type. */
export function canonType(input) {
  const text = input.trim();
  if (!text) return text;
  const arrow = splitTop(text, "=>");
  if (arrow.length > 1) {
    const left = arrow[0].trim();
    const parameters = left.startsWith("(")
      ? `(${canonList(left.slice(1, matching(left, 0)), ",", canonMember).join(", ")})`
      : canonAtom(left);
    return `${parameters} => ${canonType(arrow.slice(1).join("=>"))}`;
  }
  const union = splitTop(text, "|").filter((part) => part.trim() !== "");
  if (union.length > 1) return union.map(canonType).sort().join(" | ");
  const intersection = splitTop(text, "&");
  if (intersection.length > 1) return intersection.map(canonType).sort().join(" & ");
  return canonAtom(text);
}

/** Canonical text of a type without top-level union or intersection: rewrite each bracket group. */
function canonAtom(text) {
  let out = "";
  let index = 0;
  while (index < text.length) {
    const char = text[index];
    if (char === "\"" || char === "'" || char === "`") {
      let end = index + 1;
      while (end < text.length && text[end] !== char) end += text[end] === "\\" ? 2 : 1;
      out += text.slice(index, end + 1);
      index = end + 1;
      continue;
    }
    if (char === "=" && text[index + 1] === ">") { out += "=>"; index += 2; continue; }
    if (!OPEN[char]) { out += char; index += 1; continue; }
    const end = matching(text, index);
    const inner = text.slice(index + 1, end);
    if (char === "(") {
      // A parameter list (followed by =>) or a parenthesized type.
      const isParameters = /^\s*=>/.test(text.slice(end + 1)) || /^\s*:/.test(text.slice(end + 1));
      out += isParameters ? `(${canonList(inner, ",", canonMember).join(", ")})` : `(${canonType(inner)})`;
    } else if (char === "[") {
      out += inner.trim() === "" ? "[]" : `[${canonList(inner, ",", canonMember).join(", ")}]`;
    } else if (char === "{") {
      const members = canonList(inner, ";", canonMember);
      out += members.length === 0 ? "{}" : `{ ${members.join("; ")}; }`;
    } else {
      out += `<${canonList(inner, ",", canonType).join(", ")}>`;
    }
    index = end + 1;
  }
  return out;
}

/** The canonical texts of the top-level union members of a type (one member for a type that is not a union). */
export function unionMembers(input) {
  return splitTop(canonType(input), "|").map((part) => part.trim()).filter((part) => part !== "");
}

/** Canonical text of a call signature `<T extends X>(a: A, b?: B): R`. */
export function canonSignature(input) {
  const text = input.trim();
  let index = 0;
  let generics = "";
  if (text[0] === "<") {
    const end = matching(text, 0);
    generics = `<${canonList(text.slice(1, end), ",", (part) => {
      const [name, ...constraint] = part.trim().split(/\s+extends\s+/);
      return constraint.length > 0 ? `${name} extends ${canonType(constraint.join(" extends "))}` : name;
    }).join(", ")}>`;
    index = end + 1;
  }
  if (text[index] !== "(") return canonType(text);
  const end = matching(text, index);
  const parameters = canonList(text.slice(index + 1, end), ",", canonMember).join(", ");
  const rest = text.slice(end + 1).replace(/^\s*:\s*/, "");
  return `${generics}(${parameters}): ${canonType(rest)}`;
}
