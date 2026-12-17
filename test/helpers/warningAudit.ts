import { appendFileSync } from "node:fs";
import { setWarningAuditCollector } from "../../src/internal/warnings.js";

// Enabled only by scripts/warnings/collect-runtime.mjs. The collector is separate from the public handler,
// so tests that exercise setWarningHandler cannot disable runtime coverage collection.
const path = process.env.RSTATS_WARNING_AUDIT_PATH;
if (path !== undefined && path.length > 0) {
  setWarningAuditCollector((message, source) => {
    appendFileSync(`${path}.${process.pid}.jsonl`, JSON.stringify({ message, source }) + "\n", "utf8");
  });
}
