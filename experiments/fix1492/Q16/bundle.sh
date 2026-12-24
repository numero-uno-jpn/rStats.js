# sh bundle.sh OUT: loess of the working tree and the helper of the test, in one file, for search.mjs
cd "$(dirname "$0")/../../.." && printf 'export * from "%s/src/entries/smoothing.ts"; export { setWarningHandler } from "%s/src/internal/warnings.ts"; export * from "%s/test/helpers/loessKinds.ts";' "$PWD" "$PWD" "$PWD" | node_modules/.bin/esbuild --bundle --format=esm --platform=node --outfile="$1" --log-level=error
# For ratio.mjs: sed -E 's/(MAX_AT_DATA|MAX_BETWEEN) = [0-9.e]+/\1 = Infinity/' OUT > PURE; echo 'export { interpolantRow, localFit, growth };' >> PURE
