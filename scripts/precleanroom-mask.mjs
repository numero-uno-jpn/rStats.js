// Prints a source file with the bodies of its top-level functions, constants and classes withheld where they contain
// lines of the cloud
// session that read R's source (session_01SEuAxZnCvKsqSE7TDvmstX; experiments/precleanroom-log.md): the comments and
// TSDoc before them and the declaration's first line stay, the rest becomes a placeholder. The clean-room rewrite of
// 2026-12 reads files through this, never directly, so that the old bodies are not seen.
//
//   node scripts/precleanroom-mask.mjs src/descriptive/basic.ts            (the masked file)
//   node scripts/precleanroom-mask.mjs --list src/descriptive/basic.ts     (only the withheld declarations)
//   node scripts/precleanroom-mask.mjs --no-regex src/numerics/interp.ts   (no regular expression literals)
//
// A declaration is a line at column 0 starting with export/function/const/let/class/interface/type/enum and runs to
// the line where the braces, brackets and parentheses opened in it close again (strings, template literals,
// regular expressions and comments are skipped when counting). Written for rStats.js.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const SESSION = "session_01SEuAxZnCvKsqSE7TDvmstX";
const args = process.argv.slice(2);
const list = args.includes("--list");
// --no-regex: every "/" outside strings and comments is a division (for a file whose divisions the regex-literal
// rule below takes for regular expressions, which then hides the rest of the file: src/numerics/interp.ts)
const noRegex = args.includes("--no-regex");
const file = args.find((a) => !a.startsWith("--"));
if (!file) throw new Error("usage: precleanroom-mask.mjs [--list] <file>");

const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 1 << 28 });
const sessionCommits = new Set(
  git("log", "--all", "--format=%H %(trailers:key=Claude-Session,valueonly)")
    .split("\n")
    .filter((l) => l.includes(SESSION))
    .map((l) => l.split(" ")[0]),
);
// the commit of each line of the committed file (the working copy must equal HEAD for the file)
const owner = [];
for (const l of git("blame", "-w", "--porcelain", "HEAD", "--", file).split("\n")) {
  const m = /^([0-9a-f]{40}) \d+ (\d+)/.exec(l);
  if (m) owner[Number(m[2]) - 1] = m[1];
}
const lines = readFileSync(file, "utf8").split("\n");
if (git("diff", "--quiet", "HEAD", "--", file) !== "") throw new Error(`${file} differs from HEAD`);

/** The net change of open brackets on a line, skipping strings, templates, regex literals and comments (state kept) */
const state = { inBlock: false, inTemplate: 0 };
function delta(line) {
  let d = 0;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    const next = line[i + 1];
    if (state.inBlock) {
      if (ch === "*" && next === "/") {
        state.inBlock = false;
        i++;
      }
      continue;
    }
    if (ch === "/" && next === "/") break;
    if (ch === "/" && next === "*") {
      state.inBlock = true;
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      for (i++; i < line.length && line[i] !== ch; i++) if (line[i] === "\\") i++;
      continue;
    }
    if (ch === "`") {
      for (i++; i < line.length && line[i] !== "`"; i++) if (line[i] === "\\") i++;
      continue;
    }
    if (!noRegex && ch === "/" && /[=(,:;!&|?{}[]\s*$|return\s*$/.test(line.slice(0, i))) {
      for (i++; i < line.length && line[i] !== "/"; i++) {
        if (line[i] === "\\") i++;
        else if (line[i] === "[") while (i < line.length && line[i] !== "]") i++;
      }
      continue;
    }
    if ("({[".includes(ch)) d++;
    else if (")}]".includes(ch)) d--;
  }
  return d;
}

const START = /^(export\s+)?(default\s+)?(async\s+)?(function\*?|const|let|var|class|interface|type|enum|abstract\s+class)\b/;
const out = [];
const withheld = [];
let i = 0;
while (i < lines.length) {
  const line = lines[i];
  if (!START.test(line)) {
    out.push(line);
    delta(line);
    i++;
    continue;
  }
  // the extent of the declaration
  let depth = delta(line);
  let j = i;
  while (depth > 0 && j + 1 < lines.length) {
    j++;
    depth += delta(lines[j]);
  }
  // a one-line declaration ending without a semicolon continues on the next lines (e.g. a type union)
  while (j + 1 < lines.length && depth === 0 && /^\s+[|&]/.test(lines[j + 1])) j++;
  const session = [];
  for (let k = i; k <= j; k++) if (sessionCommits.has(owner[k])) session.push(k + 1);
  // interfaces and types are the API's shapes (kept visible); functions, constants and classes are withheld
  const isType = /^(export\s+)?(interface|type|enum)\b/.test(line);
  if (session.length > 0 && !isType) {
    const name = (/(?:function\*?|const|let|var|class|interface|type|enum)\s+([\w$]+)/.exec(line) ?? [])[1] ?? "?";
    withheld.push({ name, from: i + 1, to: j + 1, sessionLines: session.length });
    out.push(line.replace(/\{\s*$/, "").trimEnd());
    out.push(`  /* withheld (lines ${i + 1}-${j + 1}, ${session.length} written by the session that read R's source): rewrite from the specification */`);
  } else for (let k = i; k <= j; k++) out.push(lines[k]);
  i = j + 1;
}
if (list) for (const w of withheld) console.log(`${w.name}\t${w.from}-${w.to}\t${w.sessionLines}`);
else console.log(out.join("\n"));
