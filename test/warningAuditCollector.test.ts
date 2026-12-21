import { describe, expect, it } from "vitest";
import { reportWarnings, setWarningAuditCollector } from "../src/internal/warnings.js";

describe("the internal warning audit collector", () => {
  it("receives distinct warnings in order even when no public handler is set", () => {
    const seen: Array<{ message: string; source: string }> = [];
    let previous: ((message: string, source: string) => void) | null = null;
    previous = setWarningAuditCollector((message, source) => {
      seen.push({ message, source });
      previous?.(message, source);
    });
    try {
      reportWarnings("warningAuditCollectorTest", [
        "essentially perfect fit: summary may be unreliable",
        "essentially perfect fit: summary may be unreliable",
        "glm.fit: algorithm did not converge",
      ]);
      expect(seen).toEqual([
        { message: "essentially perfect fit: summary may be unreliable", source: "warningAuditCollectorTest" },
        { message: "glm.fit: algorithm did not converge", source: "warningAuditCollectorTest" },
      ]);
    } finally {
      setWarningAuditCollector(previous);
    }
  });
});
