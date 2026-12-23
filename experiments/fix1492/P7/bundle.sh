# sh bundle.sh OUT: bundles every entry of the library for the scripts here (run with NEW=OUT node <script>.mjs)
cd "$(dirname "$0")/../../.." && ls src/entries/*.ts | grep -v 'locales\|format' | sed 's|.*|export * from "./&";|' | (echo 'export * from "./src/index.ts";'; cat) |
  node_modules/.bin/esbuild --bundle --format=esm --platform=node --outfile="$1" --log-level=error --loader=ts
