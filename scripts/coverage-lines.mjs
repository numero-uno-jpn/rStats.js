// The lines of src/ that a test worker ran, from V8's block coverage of one transformed module (scripts/fuzz-branches-setup.mjs
// computes them in the worker, so that only a small summary leaves it; scripts/fuzz-branches.mjs merges the workers).
//
// A position of the transformed source counts as run when the innermost coverage range around it has a count above 0
// (V8's ranges nest, and V8 leaves out a nested range whose count is that of its parent). A line of the original file
// is "mapped" when the inline source map points a position at it (types, comments and blank lines are not mapped) and
// "covered" when one of those positions ran. This is the usual line coverage, not a count of branches.

const B64 = new Map([..."ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"].map((c, i) => [c, i]));

/** The segments of a source map's mappings per generated line: [column, source, line, column] (absolute) */
export function decodeMappings(mappings) {
  const lines = [];
  let src = 0;
  let line = 0;
  let col = 0;
  for (const text of mappings.split(";")) {
    const segs = [];
    let gen = 0;
    for (const seg of text.split(",")) {
      if (seg === "") continue;
      const v = [];
      let shift = 0;
      let value = 0;
      for (const c of seg) {
        const d = B64.get(c);
        value += (d & 31) << shift;
        if (d & 32) shift += 5;
        else {
          v.push(value & 1 ? -(value >>> 1) : value >>> 1);
          value = 0;
          shift = 0;
        }
      }
      gen += v[0];
      if (v.length >= 4) {
        src += v[1];
        line += v[2];
        col += v[3];
        segs.push([gen, src, line, col]);
      }
    }
    lines.push(segs);
  }
  return lines;
}

/** The decoded inline source map of a transformed module, or undefined */
function inlineMap(source) {
  // (the module runner wraps the module on its first line and closes it after the map: the map's lines are the lines)
  const m = [...source.matchAll(/\/\/# sourceMappingURL=data:application\/json;(?:charset=utf-8;)?base64,([A-Za-z0-9+/=]+)/g)].at(-1);
  return m ? decodeMappings(JSON.parse(Buffer.from(m[1], "base64").toString("utf8")).mappings) : undefined;
}

/** The offsets at which the lines of a source start */
function lineStarts(source) {
  const starts = [0];
  for (let i = 0; i < source.length; i++) if (source[i] === "\n") starts.push(i + 1);
  return starts;
}

/** offset in the transformed source -> line (1-based) in the original, by the inline source map */
export function lineMapper(source) {
  const starts = lineStarts(source);
  const map = inlineMap(source);
  return (offset) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= offset) lo = mid;
      else hi = mid - 1;
    }
    if (map === undefined) return lo + 1;
    const col = offset - starts[lo];
    // the last segment at or before the column, else the first segment of an earlier line
    for (let l = lo; l >= 0; l--) {
      const segs = map[l] ?? [];
      const seg = l === lo ? segs.filter((s) => s[0] <= col).at(-1) : segs.at(-1);
      if (seg) return seg[2] + 1;
    }
    return undefined;
  };
}

/**
 * The summary of one module's coverage in one worker: the original lines mapped and those covered (sorted, 1-based),
 * and its functions as [start offset, end offset, called (0/1), line, name]. Offsets are those of the transformed
 * source, which is the same in every worker.
 */
export function coverScript(source, functions) {
  const map = inlineMap(source);
  const starts = lineStarts(source);
  const ranges = [];
  const fns = [];
  for (const fn of functions) {
    fn.ranges.forEach((r, i) => {
      ranges.push([r.startOffset, r.endOffset, r.count]);
      if (i === 0 && fn.functionName !== "") fns.push([r.startOffset, r.endOffset, r.count > 0 ? 1 : 0, 0, fn.functionName]);
    });
  }
  ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const mapped = new Set();
  const covered = new Set();
  if (map !== undefined) {
    // the positions in increasing offset, each with the innermost range around it (a sweep over nested ranges)
    const stack = [];
    let next = 0;
    for (let l = 0; l < map.length; l++) {
      for (const seg of map[l]) {
        const off = starts[l] + seg[0];
        while (stack.length && stack.at(-1)[1] <= off) stack.pop();
        while (next < ranges.length && ranges[next][0] <= off) {
          const r = ranges[next++];
          while (stack.length && stack.at(-1)[1] <= r[0]) stack.pop();
          if (r[1] > off) stack.push(r);
        }
        const line = seg[2] + 1;
        mapped.add(line);
        if (stack.length && stack.at(-1)[2] > 0) covered.add(line);
      }
    }
  }
  const line = lineMapper(source);
  for (const f of fns) f[3] = line(f[0]) ?? 0;
  return { mapped: [...mapped].sort((a, b) => a - b), covered: [...covered].sort((a, b) => a - b), fns };
}
