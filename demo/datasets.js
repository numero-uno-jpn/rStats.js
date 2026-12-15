// Sample datasets tab: the 12 datasets of datasets/ (7 real, 5 synthetic; datasets/catalog.json), each with its license,
// credit and cautions, read here with readCsv (columns, missing values, the first rows, the code to read it in
// JavaScript and R), and the curated examples on them, compared with R as on the other tabs.
//
// Nothing is fetched when the page opens: the catalog when the tab is first shown, a dataset when it is read here or
// when its examples are computed (demo/datasetSource.js; Bank Marketing and Metro are about 3 MB each).

import { t } from "./i18n.js";
import { codeBlock, errorBox, h, setChildren, table } from "./util.js";
import { exampleSection } from "./examples.js";
import { jsLoadLine, loadCatalog, loadDataset, rLoadLine } from "./datasetSource.js";

const PREVIEW_ROWS = 20;

/**
 * The credit each dataset's NOTICE.md asks for (CC BY 4.0 requires it; Palmer Penguins, CC0, asks for its citation);
 * the synthetic datasets were made for this repository (scripts/generate-synthetic-datasets.py)
 */
const CREDIT = {
  "palmer-penguins": "Horst AM, Hill AP, Gorman KB (2020). palmerpenguins: Palmer Archipelago (Antarctica) penguin data. doi:10.5281/zenodo.3960218.",
  iris: "Fisher, R. A. (1936). Iris [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C56C76",
  "wine-quality": "Cortez, P., Cerdeira, A., Almeida, F., Matos, T., & Reis, J. (2009). Wine Quality [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C56S3T",
  "student-performance": "Cortez, P. (2008). Student Performance [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C5TG7T",
  "metro-interstate-traffic-volume": "Hogue, J. (2019). Metro Interstate Traffic Volume [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C5X60B",
  "breast-cancer-wisconsin-diagnostic": "Wolberg, W., Mangasarian, O., Street, N., & Street, W. (1993). Breast Cancer Wisconsin (Diagnostic) [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C5DW2B",
  "bank-marketing": "Moro, S., Rita, P., & Cortez, P. (2014). Bank Marketing [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C5K306",
};

/** The datasets with a caution of docs/datasets.md (the synthetic ones share one) */
const NOTES = new Set(["iris", "student-performance", "metro-interstate-traffic-volume", "breast-cancer-wisconsin-diagnostic", "bank-marketing"]);

/** A license's short name: the SPDX id of the catalog as people write it */
const licenseName = (s) => (s === "CC0-1.0" ? "CC0 1.0" : s);
const cellText = (v) => (v === null || v === undefined ? "NA" : typeof v === "boolean" ? (v ? "TRUE" : "FALSE") : String(v));
const count = (n) => n.toLocaleString("en-US");
/** A dataset's name in the page's language */
const nameOf = (d) => t(`datasets.name.${d.id}`);

export function createDatasetsTab(ctx) {
  const { lib } = ctx;
  const err = errorBox("datasets-error");
  const list = h("div", { class: "dataset-grid", "data-testid": "datasets-list" }, h("p", { class: "hint", i18n: "datasets.loading" }));
  const output = h("div", { class: "output", "data-testid": "datasets-output" }, h("p", { class: "hint", i18n: "datasets.empty" }));
  const jsCode = codeBlock("js", "code.js", "datasets-code-js");
  const rCode = codeBlock("r", "code.r", "datasets-code-r");
  // (shown once a dataset has been read: empty code blocks before that say nothing)
  const codePanel = h("section", { class: "code-panel", hidden: true }, h("h3", { class: "sub-heading", i18n: "datasets.code" }), h("p", { class: "hint", i18n: "datasets.codeHint" }), h("div", { class: "code-grid" }, rCode.el, jsCode.el));
  const viewer = h(
    "section",
    { class: "card result-card", "data-testid": "datasets-viewer" },
    h("h3", { class: "sub-heading", i18n: "datasets.viewer" }),
    err.el,
    output,
    codePanel,
  );
  /** The catalog's datasets once fetched, and the dataset shown with its reading */
  let catalog = null;
  let current = null;

  /** One card of the list: what the dataset is, its license and credit, its cautions, the files and [Read] */
  function datasetCard(d) {
    const base = "../datasets/";
    const read = h("button", { type: "button", class: "btn btn-small", i18n: "datasets.read", "data-testid": `datasets-read-${d.id}`, on: { click: () => show(d, read) } });
    const credit = CREDIT[d.id];
    return h(
      "article",
      { class: "dataset-card", "data-testid": "datasets-card", "data-id": d.id },
      h("h3", { class: "dataset-name", text: nameOf(d) }),
      h(
        "p",
        { class: "dataset-meta" },
        t("files.size", count(d.rows), d.columns),
        " · ",
        h("span", { i18n: d.origin === "synthetic" ? "datasets.synthetic" : "datasets.real" }),
        " · ",
        h("a", { href: d.licenseUrl, rel: "license noopener", target: "_blank", text: licenseName(d.license) }),
      ),
      h("p", { class: "hint", i18n: `datasets.about.${d.id}` }),
      credit
        ? h("p", { class: "dataset-credit" }, h("span", { i18n: "datasets.credit" }), " ", credit)
        : h("p", { class: "dataset-credit", i18n: "datasets.creditSynthetic" }),
      NOTES.has(d.id) || d.origin === "synthetic" ? h("p", { class: "dataset-note", i18n: NOTES.has(d.id) ? `datasets.note.${d.id}` : "datasets.note.synthetic" }) : null,
      h(
        "div",
        { class: "dataset-actions" },
        h("a", { href: `${base}${d.file}`, download: `${d.id}.csv`, i18n: "datasets.csv" }),
        h("a", { href: `${base}${d.metadata}`, target: "_blank", rel: "noopener", text: "metadata.json" }),
        h("a", { href: `${base}${d.notice}`, target: "_blank", rel: "noopener", text: "NOTICE.md" }),
        read,
      ),
    );
  }

  function renderList() {
    if (!catalog) return;
    setChildren(list, catalog.map(datasetCard));
  }

  /** Reads a dataset (each file once: the examples share it) and shows its columns, first rows and code */
  async function show(d, button) {
    err.clear();
    button.disabled = true;
    setChildren(output, h("p", { class: "hint", text: t("datasets.reading", nameOf(d)) }));
    try {
      if (typeof lib.readCsv !== "function") throw new Error(t("files.noReader", "readCsv"));
      const t0 = performance.now();
      const result = await loadDataset(d.id, lib.readCsv);
      current = { d, result, ms: performance.now() - t0 };
      render();
      viewer.scrollIntoView?.({ block: "start", behavior: "smooth" });
    } catch (e) {
      err.show(e);
      setChildren(output);
    } finally {
      button.disabled = false;
    }
  }

  function render() {
    if (!current) return;
    const { d, result, ms } = current;
    const names = Object.keys(result.data);
    const types = new Map((result.columns ?? []).map((c) => [c.name, c.type]));
    const columns = names.map((n) => [n, types.get(n) ?? "", String(result.data[n].filter((v) => v === null || v === undefined || Number.isNaN(v)).length)]);
    const rows = Array.from({ length: Math.min(result.nrow, PREVIEW_ROWS) }, (_, i) => [String(i + 1), ...names.map((n) => cellText(result.data[n][i]))]);
    setChildren(
      output,
      h("p", { class: "files-summary", "data-testid": "datasets-summary", "data-id": d.id, "data-rows": result.nrow, "data-columns": names.length },
        h("strong", { text: nameOf(d) }), " · ", t("files.size", count(result.nrow), names.length), " · ", t("datasets.ms", ms.toFixed(0))),
      result.warnings?.length
        ? h("div", { class: "notice", role: "status" }, h("strong", { i18n: "files.warnings" }), h("ul", { class: "files-warning-list" }, result.warnings.map((w) => h("li", { text: w }))))
        : null,
      h("h4", { class: "sub-heading", i18n: "files.columns" }),
      table([t("files.col.name"), t("files.col.type"), t("datasets.col.na")], columns, { testid: "datasets-columns", className: "data-table kv" }),
      h("h4", { class: "sub-heading" }, t("files.rows", Math.min(result.nrow, PREVIEW_ROWS), count(result.nrow))),
      table(["", ...names], rows, { testid: "datasets-data", className: "data-table compact" }),
    );
    codePanel.hidden = false;
    jsCode.set([ctx.importLine(["readCsv"]), jsLoadLine(d.id, d.file), "d;"].join("\n"));
    rCode.set(`${rLoadLine(d.id, d.file)}\nstr(d)`);
  }

  /** The catalog, fetched when the tab is first shown */
  let requested = false;
  async function onShow() {
    if (requested) return;
    requested = true;
    try {
      catalog = (await loadCatalog()).datasets;
      renderList();
    } catch (e) {
      requested = false;
      setChildren(list, h("p", { class: "error-box", role: "alert", text: `${t("error")}: ${e?.message ?? e}` }));
    }
  }

  const el = h(
    "div",
    { class: "tab-body" },
    h(
      "section",
      { class: "card" },
      h("h2", { class: "card-title", i18n: "tab.datasets" }),
      h("p", { class: "hint", i18n: "datasets.intro" }),
      h("p", { class: "notice", "data-testid": "datasets-license" }, h("span", { i18n: "datasets.license" }), " ",
        h("a", { target: "_blank", rel: "noopener", i18n: "datasets.catalogLink", i18nAttr: { href: "datasets.catalogUrl" } })),
      list,
    ),
    viewer,
    exampleSection(ctx, "datasets", { group: (ex) => ex.data, groupTitle: (id) => t(`datasets.name.${id}`) }),
  );
  return {
    el,
    show: onShow,
    update: () => {
      renderList();
      render();
    },
  };
}
