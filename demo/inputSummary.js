// The "Input data" lines in the page's language, from the descriptions of demo/inputStats.js: under a test's result
// in the forms of the tests tab, and with each result of the [Run] modal's Readable tab.

import { t } from "./i18n.js";
import { h } from "./util.js";

/** Four significant digits, as a summary needs (not the 7 of the results) */
const num = (x) => (Number.isFinite(x) ? String(Number(x.toPrecision(4))) : Number.isNaN(x) ? "NaN" : x > 0 ? "Inf" : "-Inf");

function vectorText(d) {
  const na = d.na ? t("input.na", d.na) : "";
  if (d.n === 0) return `n = 0${na}`;
  return t("input.vector", d.n, num(d.mean), num(d.sd), num(d.min), num(d.max)) + na;
}

/** The lines of one described value, the first one starting with label */
function lines(label, d) {
  switch (d.kind) {
    case "vector":
      return [`${label}: ${vectorText(d)}`];
    case "groups": {
      const ns = d.groups.map((g) => g.n + g.na);
      const head = `${label}: ${t("input.groups", d.k, ns.join(", ") + (d.k > d.groups.length ? ", …" : ""), ns.reduce((a, b) => a + b, 0))}`;
      return [head, ...d.groups.map((g, i) => `  ${t("input.group", i + 1)}: ${vectorText(g)}`), ...(d.k > d.groups.length ? [`  ${t("input.moreGroups", d.k - d.groups.length)}`] : [])];
    }
    case "matrix":
      return [`${label}: ${t("input.matrix", d.rows, d.cols, num(d.sum))}`];
    case "array3":
      return [`${label}: ${t("input.array3", ...d.dims)}`];
    case "frame":
      return [
        `${label}: ${t("input.frame", d.rows, d.columns.length + d.more)}`,
        ...d.columns.map((c) => `  ${c.name}: ${c.desc.kind === "vector" ? vectorText(c.desc) : t("input.factor", c.desc.levels)}`),
        ...(d.more ? [`  ${t("input.moreColumns", d.more)}`] : []),
      ];
    default:
      return [];
  }
}

/**
 * The "Input data" block: items are [{ name } or { arg }, desc] pairs given as { name?, arg?, desc }; null when there
 * is nothing to show
 */
export function inputsView(items, testid) {
  const text = items.flatMap((it) => lines(it.name ?? t("input.arg", it.arg), it.desc));
  if (!text.length) return null;
  return h("div", { class: "input-summary", "data-testid": testid ?? "input-summary" }, h("strong", { class: "input-summary-title", i18n: "input.title" }), h("pre", { class: "input-summary-lines mono", tabindex: "0", text: text.join("\n") }));
}
