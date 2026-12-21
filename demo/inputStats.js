// The data given to a function, described without words (for the "Input data" lines of the demo: the [Run] modal's
// Readable tab and the forms of the tests tab). Pure: it runs in the examples' worker too; demo/inputSummary.js turns
// the descriptions into text in the page's language.
//
//   { kind: "vector", n, na, mean, sd, min, max }       numbers (NaN counted as missing, the rest summarised)
//   { kind: "groups", groups: [vector, ...] }            several samples (k-sample tests)
//   { kind: "matrix", rows, cols, sum }                  a table of counts or a numeric matrix
//   { kind: "array3", dims: [rows, cols, layers] }        strata (a 2 × 2 × K table)
//   { kind: "frame", rows, columns: [{ name, desc }], more }   a data frame (an object of columns)
//   { kind: "factor", n, levels }                        a column of strings or booleans

/** How many columns of a data frame and how many groups are described one by one */
const MAX_COLUMNS = 8;
const MAX_GROUPS = 8;

const isNumArray = (v) => (Array.isArray(v) || (ArrayBuffer.isView(v) && !(v instanceof DataView))) && v.length > 0 && Array.prototype.every.call(v, (x) => typeof x === "number");
const isNumMatrix = (v) => Array.isArray(v) && v.length > 0 && v.every(isNumArray);

/** Mean, SD (n − 1) and range of the values that are not NaN */
function vector(v) {
  const xs = Array.prototype.filter.call(v, (x) => !Number.isNaN(x));
  const n = xs.length;
  let sum = 0;
  let min = Infinity;
  let max = -Infinity;
  for (const x of xs) {
    sum += x;
    if (x < min) min = x;
    if (x > max) max = x;
  }
  const mean = n ? sum / n : NaN;
  let ss = 0;
  for (const x of xs) ss += (x - mean) ** 2;
  return { kind: "vector", n, na: v.length - n, mean, sd: n > 1 ? Math.sqrt(ss / (n - 1)) : NaN, min: n ? min : NaN, max: n ? max : NaN };
}

function matrix(m) {
  let sum = 0;
  for (const row of m) for (const x of row) sum += x;
  return { kind: "matrix", rows: m.length, cols: Math.max(...m.map((r) => r.length)), sum };
}

const groups = (g) => ({ kind: "groups", groups: g.slice(0, MAX_GROUPS).map(vector), k: g.length });

/** A table of counts: equal rows of whole numbers, not too wide; other arrays of samples are groups */
const looksLikeTable = (m) => m.every((r) => r.length === m[0].length) && m[0].length <= 10 && m.every((r) => Array.prototype.every.call(r, (x) => Number.isInteger(x)));

/** A data frame: an object whose values are columns (arrays) of one length */
function frame(o) {
  const entries = Object.entries(o).filter(([, v]) => Array.isArray(v) || ArrayBuffer.isView(v));
  if (!entries.length || entries.length !== Object.keys(o).length) return null;
  const rows = entries[0][1].length;
  if (!rows || entries.some(([, v]) => v.length !== rows)) return null;
  const columns = entries.slice(0, MAX_COLUMNS).map(([name, v]) => ({
    name,
    desc: isNumArray(v) ? vector(v) : { kind: "factor", n: v.length, levels: new Set(Array.from(v, (x) => String(x))).size },
  }));
  return { kind: "frame", rows, columns, more: entries.length - columns.length };
}

/**
 * The description of one value, or null when it is not data (a number, a string such as a formula, a function, an
 * options object). kind forces "vector", "groups", "matrix" or "array3" where the caller knows it (the forms)
 */
export function describeValue(v, kind) {
  try {
    if (kind === "vector" && isNumArray(v)) return vector(v);
    if (kind === "groups" && isNumMatrix(v)) return groups(v);
    if (kind === "matrix" && isNumMatrix(v)) return matrix(v);
    if (kind === "array3" && Array.isArray(v) && v.length && v.every(isNumMatrix)) return { kind: "array3", dims: [v[0].length, v[0][0].length, v.length] };
    if (kind) return null;
    if (isNumArray(v)) return v.length > 1 ? vector(v) : null;
    if (isNumMatrix(v)) return looksLikeTable(v) ? matrix(v) : groups(v);
    if (Array.isArray(v) && v.length && v.every(isNumMatrix)) return { kind: "array3", dims: [v[0].length, v[0][0].length, v.length] };
    if (v !== null && typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype) return frame(v);
  } catch {
    // a value that cannot be read (a getter that throws): not described
  }
  return null;
}

/** The descriptions of a call's arguments: [{ arg: position from 1, desc }] for those that are data */
export function describeArgs(args) {
  const out = [];
  args.forEach((a, i) => {
    const desc = describeValue(a);
    if (desc) out.push({ arg: i + 1, desc });
  });
  return out;
}
