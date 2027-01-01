#!/bin/bash
# bundle.sh <directory>: the library of this checkout as one file, <directory>/fixed.mjs, with every name that
# src/index.ts and the files of src/entries/ export (read from the files, so that a new function is never left out)
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$HERE/../.." && pwd)
mkdir -p "$1" && cd "$1"
E="$ROOT/node_modules/.bin/esbuild"
node --input-type=module - "$ROOT/src" <<'MJS'
import { readdirSync, writeFileSync } from "node:fs";
const src = process.argv[2], files = [`${src}/index.ts`, ...readdirSync(`${src}/entries`).filter((f) => f.endsWith(".ts")).map((f) => `${src}/entries/${f}`)];
writeFileSync("entry.ts", files.map((f, i) => `import * as m${i} from ${JSON.stringify(f)};\n`).join("") + `export default Object.assign({}, ${files.map((_, i) => `m${i}`).join(", ")}) as any;\n`);
MJS
"$E" entry.ts --bundle --format=esm --platform=node --outfile=all.mjs --log-level=error
node --input-type=module - "$PWD/all.mjs" <<'MJS'
import { writeFileSync } from "node:fs";
const names = Object.keys((await import(process.argv[2])).default).filter((n) => n !== "default").sort();
writeFileSync("entry2.mjs", `import all from "./all.mjs";\nexport const { ${names.join(", ")} } = all;\n`);
console.log(`${names.length} names`);
MJS
"$E" entry2.mjs --bundle --format=esm --platform=node --outfile=fixed.mjs --log-level=error
ls -la fixed.mjs
