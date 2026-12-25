export const SEVERITY_WEIGHTS = {
  critical: { each: 25, cap: 50 },
  high: { each: 10, cap: 40 },
  medium: { each: 4, cap: 20 },
  low: { each: 1, cap: 10 },
};

export function computeScore(counts) {
  let deduction = 0;
  for (const [sev, w] of Object.entries(SEVERITY_WEIGHTS)) {
    deduction += Math.min(w.cap, (counts[sev] || 0) * w.each);
  }
  return Math.max(0, Math.min(100, 100 - deduction));
}

export function gradeFor(score) {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

const SEV_RANK = { critical: 4, high: 3, medium: 2, low: 1, none: 0 };

export function severityRank(s) {
  return SEV_RANK[String(s || "").toLowerCase()] ?? 0;
}

export function parseBoolean(value, fallback) {
  if (value === undefined || value === null || String(value).trim() === "") return fallback;
  const v = String(value).trim().toLowerCase();
  if (["true", "1", "yes", "y", "on"].includes(v)) return true;
  if (["false", "0", "no", "n", "off"].includes(v)) return false;
  throw new Error(`Invalid boolean value: ${JSON.stringify(value)}`);
}

export function readConfig(env = process.env) {
  const get = (name) => {
    const key = "INPUT_" + name.replace(/ /g, "_").toUpperCase();
    const v = env[key];
    return v === undefined ? "" : String(v).trim();
  };
  const specPath = get("spec-path");
  if (!specPath) throw new Error("Input 'spec-path' is required");
  const failOnSeverity = (get("fail-on-severity") || "high").toLowerCase();
  if (!["critical", "high", "medium", "none"].includes(failOnSeverity)) {
    throw new Error(`Invalid fail-on-severity: ${failOnSeverity}. Use critical, high, medium or none.`);
  }
  const minScoreRaw = get("min-score") || "0";
  const minScore = Number(minScoreRaw);
  if (!Number.isFinite(minScore) || minScore < 0 || minScore > 100) {
    throw new Error(`Invalid min-score: ${minScoreRaw}. Use a number from 0 to 100.`);
  }
  return {
    specPath,
    baseSpec: get("base-spec"),
    baseRef: get("base-ref"),
    failOnBreaking: parseBoolean(get("fail-on-breaking"), true),
    failOnSeverity,
    minScore,
    sarifOutput: get("sarif-output"),
  };
}

export function evaluateGates(cfg, { score, findings, breakingChanges }) {
  const failures = [];
  const threshold = severityRank(cfg.failOnSeverity);
  if (threshold > 0) {
    const hits = findings.filter((f) => severityRank(f.severity) >= threshold);
    if (hits.length) failures.push(`${hits.length} security finding(s) at or above severity "${cfg.failOnSeverity}"`);
  }
  if (cfg.failOnBreaking && breakingChanges.length) {
    failures.push(`${breakingChanges.length} breaking change(s) detected`);
  }
  if (cfg.minScore > 0 && score < cfg.minScore) {
    failures.push(`security score ${score} is below min-score ${cfg.minScore}`);
  }
  return { passed: failures.length === 0, failures };
}
