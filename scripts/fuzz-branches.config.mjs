// The vitest configuration of scripts/fuzz-branches.mjs: the repository's, with the setup file that records V8's block
// coverage of src/ in each worker. A plain object (the scripts folder cannot resolve vitest/config).
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
export default {
  root,
  test: {
    include: ["test/**/*.test.ts"],
    setupFiles: [`${root}test/helpers/precision.ts`, `${root}scripts/fuzz-branches-setup.mjs`],
    testTimeout: 1_200_000,
  },
};
