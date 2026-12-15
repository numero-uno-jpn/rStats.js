// The sample datasets of datasets/ (datasets/catalog.json) as the demo's examples read them: where a file is published,
// how it is read (the options of readCsv and of R's read.csv, kept here once for both languages), the line that loads it
// in the code shown to the reader, and the loading itself for the page and its worker (fetched only when an example or
// the Sample datasets tab needs it: Bank and Metro are about 3 MB each).
//
// Shared by the page (demo/datasets.js, demo/examples.js, demo/runModal.js), the worker (demo/exampleWorker.js), the
// generators (scripts/demo-examples.mjs, scripts/demo-display.mjs) and test/demo.test.ts: no DOM here.

/**
 * Where the datasets are published (GitHub Pages serves datasets/ beside demo/): the code shown to the reader loads
 * from here, so that it runs as it is in a console. The page and the worker read the same files from their own site
 * (localDatasetUrl), and oracle/demo.R maps this prefix to the read-only mount /datasets.
 */
export const PAGES_DATASETS = "https://numero-uno-jpn.github.io/rStats.js/datasets/";

/**
 * The options of the reading, by catalog id; the datasets not listed are read with the defaults. Bank Marketing
 * writes the original "unknown" category as the text NaN (docs/datasets.md): it is read as missing in both languages.
 */
export const READ_OPTIONS = {
  "bank-marketing": { naStrings: ["NA", "NaN"] },
};

/** R's names of the options of READ_OPTIONS */
const R_NAMES = { naStrings: "na.strings" };

/** A value of READ_OPTIONS as JavaScript and as R source */
const jsValue = (v) => (Array.isArray(v) ? `[${v.map(jsValue).join(", ")}]` : JSON.stringify(v));
const rValue = (v) => (Array.isArray(v) ? `c(${v.map(rValue).join(", ")})` : typeof v === "boolean" ? (v ? "TRUE" : "FALSE") : JSON.stringify(v));

/** The published URL of a dataset's file (its path in the catalog, such as "real/iris/data.csv") */
export const datasetUrl = (file) => `${PAGES_DATASETS}${file}`;

/** `, { naStrings: ["NA", "NaN"] }` for readCsv, or "" with the defaults */
export function jsReadOptions(id) {
  const o = READ_OPTIONS[id];
  return o ? `, { ${Object.entries(o).map(([k, v]) => `${k}: ${jsValue(v)}`).join(", ")} }` : "";
}

/** `, na.strings = c("NA", "NaN")` for read.csv, or "" with the defaults */
export function rReadOptions(id) {
  const o = READ_OPTIONS[id];
  return o ? `, ${Object.entries(o).map(([k, v]) => `${R_NAMES[k]} = ${rValue(v)}`).join(", ")}` : "";
}

/** The line that loads a dataset into `d` (its columns), as the reader runs it in a console that has readCsv */
export const jsLoadLine = (id, file) => `const d = readCsv(await (await fetch(${JSON.stringify(datasetUrl(file))})).text()${jsReadOptions(id)}).data;`;

/** The same in R (read.csv reads from a URL) */
export const rLoadLine = (id, file) => `d <- read.csv(${JSON.stringify(datasetUrl(file))}${rReadOptions(id)})`;

/**
 * `await (await fetch("url")).text()` in a code: the form of jsLoadLine, also as Prettier lays it out (on several
 * lines, with a comma after the URL). The [Run] button fetches these texts first (the code runs as a script, where
 * await cannot be used) and gives each to the code as a variable (resolveFetches).
 */
export const FETCH_TEXT = /await\s*\(\s*await\s+fetch\(\s*(["'`])([^"'`]+)\1\s*,?\s*\)\s*\)\s*\.text\(\s*\)/g;

/** The name of the variable that holds the i-th fetched text */
export const fetchedName = (i) => `__rsFetched${i}`;

/** A published dataset's URL on the site the demo is served from (the same files); other URLs as they are */
export function localDatasetUrl(url) {
  return url.startsWith(PAGES_DATASETS) ? new URL(`../datasets/${url.slice(PAGES_DATASETS.length)}`, import.meta.url).href : url;
}

/**
 * The texts a code fetches with FETCH_TEXT's form, fetched: { code, vars } with each fetch replaced by a variable of
 * vars (the published datasets are read from the demo's own site). A failed fetch throws.
 */
export async function resolveFetches(code) {
  const urls = [];
  const out = code.replace(FETCH_TEXT, (_, _q, url) => {
    urls.push(url);
    return fetchedName(urls.length - 1);
  });
  if (!urls.length) return { code, vars: {} };
  const texts = await Promise.all(
    urls.map(async (url) => {
      const res = await fetch(localDatasetUrl(url));
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}: ${url}`);
      return res.text();
    }),
  );
  return { code: out, vars: Object.fromEntries(texts.map((t, i) => [fetchedName(i), t])) };
}

let catalog = null;
/** datasets/catalog.json (fetched once) */
export function loadCatalog() {
  catalog ??= fetch(new URL("../datasets/catalog.json", import.meta.url)).then((res) => {
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}: datasets/catalog.json`);
    return res.json();
  });
  catalog.catch(() => (catalog = null));
  return catalog;
}

const loaded = new Map();
/**
 * A dataset read with readCsv (the whole result: data, columns, nrow, warnings), by catalog id; each file is fetched
 * and read once. readCsv is the library's (the page's or the worker's)
 */
export function loadDataset(id, readCsv) {
  if (!loaded.has(id)) {
    const p = (async () => {
      const entry = (await loadCatalog()).datasets.find((d) => d.id === id);
      if (!entry) throw new Error(`no dataset ${id} in datasets/catalog.json`);
      const res = await fetch(new URL(`../datasets/${entry.file}`, import.meta.url));
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}: datasets/${entry.file}`);
      return readCsv(await res.text(), READ_OPTIONS[id] ?? {});
    })();
    loaded.set(id, p);
    p.catch(() => loaded.delete(id));
  }
  return loaded.get(id);
}
