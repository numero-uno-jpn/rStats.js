// node experiments/dup1491/bundle.mjs <out>: every public function in one module, from src
import { build } from "esbuild"; import { AREAS } from "../../scripts/areas.mjs";
await build({ stdin: { contents: ["index", ...AREAS.map((a) => `entries/${a}`)].map((f) => `export * from "./src/${f}.ts";`).join("\n"), resolveDir: process.cwd(), loader: "ts" }, bundle: true, format: "esm", platform: "node", outfile: process.argv[2], logLevel: "error" });
