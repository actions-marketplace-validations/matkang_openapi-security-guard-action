import path from "node:path";
import { RULES } from "./audit.mjs";
import { BREAKING_RULES } from "./breaking.mjs";

const LEVEL = { critical: "error", high: "error", medium: "warning", low: "note" };

function uriFor(file, cwd) {
  if (!file) return "";
  const rel = path.relative(cwd, path.resolve(cwd, file));
  return (rel && !rel.startsWith("..") ? rel : file).replace(/\\/g, "/");
}

export function buildSarif({ findings, breakingChanges, cwd = process.cwd(), version = "1.0.0" }) {
  const rules = [
    ...RULES.map((r) => ({
      id: r.id,
      name: r.name,
      shortDescription: { text: r.title },
      fullDescription: { text: `${r.title} (${r.owasp})` },
      defaultConfiguration: { level: LEVEL[r.severity] || "warning" },
      properties: { severity: r.severity, owasp: r.owasp, tags: ["security", "openapi", r.owasp.split(" ")[0]] },
      helpUri: "https://github.com/matkang/openapi-security-guard-action#security-rules",
    })),
    ...BREAKING_RULES.map((r) => ({
      id: r.id,
      name: r.name,
      shortDescription: { text: r.title },
      defaultConfiguration: { level: "error" },
      properties: { tags: ["breaking-change", "openapi"] },
      helpUri: "https://github.com/matkang/openapi-security-guard-action#breaking-change-rules",
    })),
  ];
  const results = [];
  for (const f of findings) {
    results.push({
      ruleId: f.ruleId,
      level: LEVEL[f.severity] || "warning",
      message: { text: `[${f.severity}] ${f.message}` },
      locations: [{
        physicalLocation: {
          artifactLocation: { uri: uriFor(f.file, cwd) },
          region: { startLine: 1 },
        },
        logicalLocations: [{ fullyQualifiedName: f.pointer || "#", kind: "member" }],
      }],
      properties: { severity: f.severity, pointer: f.pointer, owasp: f.owasp },
    });
  }
  for (const b of breakingChanges) {
    results.push({
      ruleId: b.ruleId,
      level: "error",
      message: { text: `[breaking] ${b.message}` },
      locations: [{
        physicalLocation: {
          artifactLocation: { uri: uriFor(b.file, cwd) },
          region: { startLine: 1 },
        },
        logicalLocations: [{ fullyQualifiedName: b.pointer || "#", kind: "member" }],
      }],
      properties: { breaking: true, pointer: b.pointer },
    });
  }
  return {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [{
      tool: {
        driver: {
          name: "OpenAPI Security & Breaking Change Guard",
          informationUri: "https://github.com/matkang/openapi-security-guard-action",
          version,
          rules,
        },
      },
      results,
    }],
  };
}

/** Structural SARIF 2.1.0 validation used by tests and self-check. */
export function validateSarif(sarif) {
  const errors = [];
  if (!sarif || typeof sarif !== "object") return ["not an object"];
  if (sarif.version !== "2.1.0") errors.push("version must be 2.1.0");
  if (!Array.isArray(sarif.runs) || sarif.runs.length === 0) errors.push("runs must be a non-empty array");
  for (const run of sarif.runs || []) {
    const driver = run.tool && run.tool.driver;
    if (!driver || typeof driver.name !== "string") errors.push("tool.driver.name missing");
    const ids = new Set((driver && driver.rules || []).map((r) => r.id));
    if (!Array.isArray(run.results)) errors.push("results must be an array");
    for (const res of run.results || []) {
      if (!ids.has(res.ruleId)) errors.push(`result ruleId ${res.ruleId} not declared`);
      if (!["none", "note", "warning", "error"].includes(res.level)) errors.push(`bad level ${res.level}`);
      if (!res.message || typeof res.message.text !== "string") errors.push("message.text missing");
      const loc = res.locations && res.locations[0];
      if (!loc || !loc.physicalLocation || !loc.physicalLocation.artifactLocation) errors.push("location missing");
    }
  }
  return errors;
}
