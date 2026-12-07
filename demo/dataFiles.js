// Data files tab: reads a file the user chooses (or one of the sample files of demo/samples/, which can also be
// downloaded) with the readers of the io area: CSV and TSV (readCsv, readCsv2, readDelim, readTable), SPSS (readSav,
// readPor), SAS (readSas, readXpt), Stata (readDta) and Excel (readXlsx, excelSheets), and shows the columns, the first rows, the
// warnings and the code to do the same in JavaScript and in R. The file is read in the browser and sent nowhere.

import { t } from "./i18n.js";
import { checkbox, codeBlock, errorBox, field, h, select, setChildren, table } from "./util.js";
import { exampleSection } from "./examples.js";

/** The sample files (demo/samples/, written by scripts/demo-samples.R and scripts/demo-samples.mjs) */
const SAMPLES = [
  { file: "survey.csv", format: "csv", label: "CSV (UTF-8)" },
  { file: "survey-ja.csv", format: "csv", label: "CSV (UTF-8)" },
  { file: "survey-ja-sjis.csv", format: "csv", label: "CSV (Shift_JIS)" },
  { file: "survey.tsv", format: "tsv", label: "TSV" },
  { file: "survey.sav", format: "sav", label: "SPSS .sav" },
  { file: "survey-ja.sav", format: "sav", label: "SPSS .sav" },
  { file: "survey.zsav", format: "sav", label: "SPSS .zsav" },
  { file: "survey.por", format: "por", label: "SPSS .por" },
  { file: "survey.sas7bdat", format: "sas", label: "SAS .sas7bdat" },
  { file: "survey.xpt", format: "xpt", label: "SAS .xpt (v5)" },
  { file: "survey.dta", format: "dta", label: "Stata .dta" },
  { file: "survey-ja.dta", format: "dta", label: "Stata .dta" },
  { file: "survey.xlsx", format: "xlsx", label: "Excel .xlsx" },
];

/** The formats: the reader, R's function, and which options apply */
const FORMATS = {
  csv: { fn: "readCsv", r: "read.csv", text: true, header: true },
  csv2: { fn: "readCsv2", r: "read.csv2", text: true, header: true },
  tsv: { fn: "readDelim", r: "read.delim", text: true, header: true },
  table: { fn: "readTable", r: "read.table", text: true, header: false },
  sav: { fn: "readSav", r: "haven::read_sav", spss: true, labelled: true, encoding: true },
  por: { fn: "readPor", r: "haven::read_por", spss: true, labelled: true },
  sas: { fn: "readSas", r: "haven::read_sas", labelled: true, encoding: true },
  xpt: { fn: "readXpt", r: "haven::read_xpt", labelled: true, encoding: true },
  dta: { fn: "readDta", r: "haven::read_dta", labelled: true, encoding: true },
  xlsx: { fn: "readXlsx", r: "readxl::read_excel", sheets: true },
};
const EXTENSIONS = { csv: "csv", tsv: "tsv", tab: "tsv", txt: "table", dat: "table", sav: "sav", zsav: "sav", por: "por", sas7bdat: "sas", xpt: "xpt", dta: "dta", xlsx: "xlsx" };
const ACCEPT = Object.keys(EXTENSIONS).map((e) => `.${e}`).join(",");
const PREVIEW_ROWS = 50;
/** R's names of the encodings offered (rStats.js takes them as R does) */
const ENCODINGS = ["UTF-8", "CP932", "EUC-JP", "latin1"];

const formatOf = (name) => EXTENSIONS[/\.([^.]+)$/.exec(name.toLowerCase())?.[1] ?? ""] ?? "csv";
const cellText = (v) => (v === null || v === undefined ? "NA" : typeof v === "boolean" ? (v ? "TRUE" : "FALSE") : String(v));
const jsStr = (s) => JSON.stringify(s);

export function createDataFilesTab(ctx) {
  const { lib } = ctx;
  const err = errorBox("files-error");
  const output = h("div", { class: "output", "data-testid": "files-output" });
  const jsCode = codeBlock("js", "code.js", "files-code-js", { run: false });
  const rCode = codeBlock("r", "code.r", "files-code-r");
  /** The file read last: its name and bytes */
  let current = null;

  const fileInput = h("input", { type: "file", accept: ACCEPT, "data-testid": "files-input", on: { change: onFile } });
  const formatSelect = select(Object.keys(FORMATS).map((k) => ({ value: k, i18n: `files.format.${k}` })), { testid: "files-format", onChange: () => { syncOptions(); read(); } });
  const encodingSelect = select([{ value: "", i18n: "files.encoding.default" }, { value: "auto", i18n: "files.encoding.auto" }, ...ENCODINGS.map((e) => ({ value: e, text: e }))], { testid: "files-encoding", onChange: read });
  const header = checkbox("files.header", { checked: true, testid: "files-header", onChange: read });
  const factors = checkbox("files.asFactor", { testid: "files-asfactor", onChange: read });
  const userNa = checkbox("files.userNa", { testid: "files-userna", onChange: read });
  const isoDates = checkbox("files.isoDates", { checked: true, testid: "files-isodates", onChange: read });
  const sheetSelect = select([], { testid: "files-sheet", onChange: read });
  const optionFields = {
    encoding: field("files.encoding", encodingSelect),
    header: header.el,
    factors: factors.el,
    userNa: userNa.el,
    isoDates: isoDates.el,
    sheet: field("files.sheet", sheetSelect),
  };

  /** Shows the options that apply to the format chosen */
  function syncOptions() {
    const f = FORMATS[formatSelect.value];
    optionFields.encoding.hidden = !(f.text || f.encoding);
    optionFields.header.hidden = !f.text;
    optionFields.factors.hidden = !f.labelled;
    optionFields.userNa.hidden = !f.spss;
    optionFields.isoDates.hidden = f.text;
    optionFields.sheet.hidden = !f.sheets;
    if (f.text) header.input.checked = f.header;
  }

  async function onFile() {
    const file = fileInput.files?.[0];
    if (!file) return;
    load(file.name, new Uint8Array(await file.arrayBuffer()));
  }

  async function loadSample(sample, button) {
    button.disabled = true;
    try {
      const res = await fetch(`samples/${sample.file}`);
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}: samples/${sample.file}`);
      fileInput.value = "";
      load(sample.file, new Uint8Array(await res.arrayBuffer()));
    } catch (e) {
      err.show(e);
    } finally {
      button.disabled = false;
    }
  }

  /** A new file: its format from the extension, the sheets of a workbook, then the reading */
  function load(name, bytes) {
    current = { name, bytes };
    formatSelect.value = formatOf(name);
    encodingSelect.value = "";
    setChildren(sheetSelect);
    syncOptions();
    if (formatSelect.value === "xlsx") {
      try {
        setChildren(sheetSelect, lib.excelSheets(bytes).map((s) => h("option", { value: s, text: s })));
      } catch {
        // (readXlsx below reports the error)
      }
    }
    read();
  }

  /** The options of the call, for the reader and for the code shown (JS and R) */
  function callOptions() {
    const f = FORMATS[formatSelect.value];
    const js = {};
    const r = [];
    const enc = encodingSelect.value;
    // (R has no automatic choice of the encoding: "auto" adds nothing to the R code)
    if (f.text && enc && enc !== "auto") {
      js.encoding = enc;
      r.push(`fileEncoding = ${jsStr(enc)}`);
    } else if (f.encoding && enc) {
      js.encoding = enc;
      if (enc !== "auto") r.push(`encoding = ${jsStr(enc)}`);
    }
    if (f.text && header.input.checked !== f.header) {
      js.header = header.input.checked;
      r.push(`header = ${header.input.checked ? "TRUE" : "FALSE"}`);
    }
    if (f.spss && userNa.input.checked) {
      js.userNa = true;
      r.push("user_na = TRUE");
    }
    if (f.sheets && sheetSelect.selectedIndex > 0) {
      js.sheet = sheetSelect.value;
      r.push(`sheet = ${jsStr(sheetSelect.value)}`);
    }
    if (!f.text && isoDates.input.checked) js.dates = "iso";
    return { js, r };
  }

  function read() {
    err.clear();
    if (!current) return;
    const f = FORMATS[formatSelect.value];
    const { js, r } = callOptions();
    try {
      if (typeof lib[f.fn] !== "function") throw new Error(t("files.noReader", f.fn));
      const t0 = performance.now();
      const result = lib[f.fn](current.bytes, js);
      const asFactor = f.labelled && factors.input.checked;
      const data = asFactor ? lib.asFactor(result).data : result.data;
      const ms = performance.now() - t0;
      render(result, data, f, ms);
      showCode(f, js, r, asFactor);
    } catch (e) {
      err.show(e);
      setChildren(output);
      jsCode.set("");
      rCode.set("");
    }
  }

  function render(result, data, f, ms) {
    const names = Object.keys(data);
    const nrow = result.nrow;
    const columns = columnRows(result, f, names);
    const rows = Array.from({ length: Math.min(nrow, PREVIEW_ROWS) }, (_, i) => [String(i + 1), ...names.map((n) => cellText(data[n][i]))]);
    // (a portable file and a workbook have no encoding to tell)
    const encoding = result.encoding ?? null;
    setChildren(
      output,
      h("p", { class: "files-summary", "data-testid": "files-summary" },
        h("strong", { text: current.name }), " · ", t("files.size", nrow, names.length),
        result.sheet ? [" · ", t("files.sheetName", result.sheet)] : null,
        encoding ? [" · ", t("files.encodingUsed", encoding)] : null,
        " · ", t("files.ms", ms.toFixed(1))),
      result.warnings?.length
        ? h("div", { class: "notice", role: "status", "data-testid": "files-warnings" }, h("strong", { i18n: "files.warnings" }), h("ul", { class: "files-warning-list" }, result.warnings.map((w) => h("li", { text: w }))))
        : null,
      h("h4", { class: "sub-heading", i18n: "files.columns" }),
      table([t("files.col.name"), t("files.col.type"), t("files.col.label"), t("files.col.values")], columns, { testid: "files-columns", className: "data-table kv" }),
      h("h4", { class: "sub-heading" }, t("files.rows", Math.min(nrow, PREVIEW_ROWS), nrow)),
      table(["", ...names], rows, { testid: "files-data", className: "data-table compact" }),
    );
  }

  /** One row per column: its name, type, label and value labels (or levels) */
  function columnRows(result, f, names) {
    if (result.variables) {
      const byName = new Map(result.variables.map((v) => [v.name, v]));
      return names.map((n) => {
        const v = byName.get(n);
        const labels = (v?.valueLabels ?? []).map((x) => `${x.value} = ${x.label}`);
        const missing = v?.userMissing ? [`${t("files.userMissing")}: ${[...v.userMissing.values, ...(v.userMissing.range ? [v.userMissing.range.join("–")] : [])].join(", ")}`] : [];
        return [n, `${v?.type ?? ""}${v?.format ? ` (${v.format})` : ""}`, v?.label ?? "", [...labels, ...missing].join("; ")];
      });
    }
    const types = new Map((result.columns ?? []).map((c) => [c.name, c.type]));
    return names.map((n) => [n, types.get(n) ?? "", "", (result.levels?.[n] ?? []).join(", ")]);
  }

  function showCode(f, js, r, asFactor) {
    const opts = Object.keys(js).length ? `, ${JSON.stringify(js).replace(/"([a-zA-Z]+)":/g, "$1: ")}` : "";
    const fns = [f.fn, ...(asFactor ? ["asFactor"] : [])];
    jsCode.set([
      ctx.importLine(fns),
      `// ${t("files.code.bytes")}`,
      `// const bytes = new Uint8Array(await file.arrayBuffer());`,
      `// const bytes = readFileSync(${jsStr(current.name)});`,
      `const result = ${f.fn}(bytes${opts});`,
      asFactor ? "const data = asFactor(result).data;" : "const data = result.data;",
    ].join("\n"));
    const call = `${f.r}(${[jsStr(current.name), ...r].join(", ")})`;
    rCode.set(asFactor ? `d <- ${call}\nhaven::as_factor(d)` : `d <- ${call}`);
  }

  const samples = h(
    "section",
    { class: "card", "data-testid": "files-samples" },
    h("h3", { class: "sub-heading", i18n: "files.samples" }),
    h("p", { class: "hint", i18n: "files.samplesHint" }),
    h("ul", { class: "sample-list" }, SAMPLES.map((s) => {
      const readButton = h("button", { type: "button", class: "btn btn-small", i18n: "files.sample.read", "data-testid": `files-sample-${s.file}`, on: { click: () => loadSample(s, readButton) } });
      return h("li", { class: "sample-item" },
        h("div", { class: "sample-main" },
          h("code", { text: s.file }), " ", h("span", { class: "sample-format", text: s.label }),
          h("p", { class: "hint", i18n: `files.sample.${s.file}` })),
        h("div", { class: "sample-actions" }, h("a", { href: `samples/${s.file}`, download: s.file, i18n: "files.sample.download" }), readButton));
    })),
  );

  const form = h(
    "form",
    { class: "card form-card", on: { submit: (e) => e.preventDefault() } },
    h("h2", { class: "card-title", i18n: "tab.files" }),
    h("p", { class: "hint", i18n: "files.intro" }),
    h("p", { class: "hint" }, h("span", { i18n: "area.importFrom" }), " ", h("code", { text: "@numero-uno-jpn/rstats/io" })),
    field("files.choose", fileInput, { hintKey: "files.privacy", wide: true }),
    field("files.format", formatSelect),
    optionFields.encoding,
    optionFields.sheet,
    optionFields.header,
    optionFields.factors,
    optionFields.userNa,
    optionFields.isoDates,
    err.el,
  );
  syncOptions();
  const el = h(
    "div",
    { class: "tab-body" },
    h("div", { class: "workbench" }, form, h("div", { class: "card result-card" },
      h("h3", { class: "sub-heading", i18n: "results" }),
      output,
      h("section", { class: "code-panel" }, h("h3", { class: "sub-heading", i18n: "code.heading" }), h("p", { class: "hint", i18n: "files.codeHint" }), h("div", { class: "code-grid" }, rCode.el, jsCode.el)))),
    samples,
    exampleSection(ctx, "files"),
  );
  setChildren(output, h("p", { class: "hint", i18n: "files.empty" }));
  return { el, update: () => current && read() };
}
