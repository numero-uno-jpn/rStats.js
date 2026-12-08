// The language-neutral intermediate form of format(): blocks of texts that are either final strings (numbers, names
// from the result) or keys of a locale's dictionaries with parameters. The renderers (text, Markdown) look the keys
// up. Written for rStats.js (no ported code).

/** A final string, or a message key with parameters (and the English fallback for a label not in any dictionary) */
export type Text =
  | string
  | { msg: string; params?: Record<string, Text> }
  | { label: string }
  | { term: string }
  | { join: Text[]; sep: string }
  /** the locale's explanation of a property of a family's layout */
  | { explain: string; family: string };

export type Block =
  /** A heading (a test's method, a model's kind) */
  | { type: "title"; text: Text }
  /** A sentence on a line of its own */
  | { type: "line"; text: Text }
  /** Rows of "label: value", aligned */
  | { type: "fields"; title?: Text; rows: { label: Text; value: Text }[] }
  /** A table of strings with column heads and optional row names */
  | { type: "table"; title?: Text; columns: Text[]; rowNames?: string[]; cells: Text[][] }
  /** A list under a heading (warnings) */
  | { type: "list"; title: Text; items: string[] }
  /** A remark in smaller print (what was not shown) */
  | { type: "note"; text: Text };
