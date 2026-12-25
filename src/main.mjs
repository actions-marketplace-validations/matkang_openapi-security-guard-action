import fs from "node:fs";
import path from "node:path";
import {
  resolveSpecPaths, loadSpecFile, parseSpecText, detectDialect, readFileAtRef,
} from "./loader.mjs";
import { operations } from "./model.mjs";
import { auditSpec, countBySeverity } from "./audit.mjs";
import { detectBreakingChanges } from "./breaking.mjs";
import { computeScore, gradeFor, readConfig, evaluateGates } from "./score.mjs";
import { buildSarif, validateSarif } from "./sarif.mjs";
import { buildSummary } from "./report.mjs";

const escData = (s) => String(s).replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
const escProp = (s) => escData(s).replace(/:/g, "%3A").replace(/,/g, "%2C");

export function annotate(kind, message, props = {}) {
  const p = Object.entries(props)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `${k}=${escProp(v)}`)
    .join(",");
  process.stdout.write(`::${kind}${p ? " " + p : ""}::${escData(message)}\n`);
}

export function setOutput(name, value, env = process.env) {
  const v = String(value ?? "");
  let line;
  if (v.includes("\n") || v.includes("\r")) {
    let delim = "ghadelim_" + Math.random().toString(36).slice(2);
    while (v.includes(delim)) delim += "x";
    line = `${name}<<${delim}\n${v}\n${delim}\n`;
  } else {
    line = `${name}=${v}\n`;
  }
  if (env.GITHUB_OUTPUT) fs.appendFileSync(env.GITHUB_OUTPUT, line);
  else process.stdout.write(`[output] ${name}=${v.length > 300 ? v.slice(0, 300) + "…" : v}\n`);
}

export function appendSummary(mdText, env = process.env) {
  if (env.GITHUB_STEP_SUMMARY) fs.appendFileSync(env.GITHUB_STEP_SUMMARY, mdText + "\n");
}

const OUTPUTS = ["score", "grade", "breaking-changes-count", "security-findings-count", "passed", "critical-count", "high-count", "sarif-file"];

function displayPath(file, cwd) {
  const rel = path.relative(cwd, file);
  return rel && !rel.startsWith("..") ? rel.split(path.sep).join("/") : file;
}

function loadBaseFor(cur, cfg, cwd, notes) {
  if (cfg.baseSpec) {
    const basePath = path.resolve(cwd, cfg.baseSpec);
    if (!fs.existsSync(basePath)) throw new Error(`base-spec not found: ${cfg.baseSpec}`);
    if (fs.statSync(basePath).isDirectory()) {
      const candidate = path.join(basePath, path.basename(cur.file));
      if (!fs.existsSync(candidate)) {
        notes.push(`No base spec ${displayPath(candidate, cwd)} for ${displayPath(cur.file, cwd)}; breaking-change comparison skipped for this file.`);
        return null;
      }
      return loadSpecFile(candidate);
    }
    return loadSpecFile(basePath);
  }
  if (cfg.baseRef) {
    const got = readFileAtRef(cur.file, cfg.baseRef, cwd);
    if (!got) {
      notes.push(`${displayPath(cur.file, cwd)} does not exist at base-ref ${cfg.baseRef}; treated as a new spec (no breaking changes).`);
      return null;
    }
    const doc = parseSpecText(got.text, got.rel);
    const d = detectDialect(doc);
    return { file: cur.file, doc, text: got.text, ...d };
  }
  return null;
}

export async function run(env = process.env) {
  const cwd = env.GITHUB_WORKSPACE && fs.existsSync(env.GITHUB_WORKSPACE) ? env.GITHUB_WORKSPACE : process.cwd();
  let cfg;
  try {
    cfg = readConfig(env);
  } catch (err) {
    annotate("error", err.message);
    for (const o of OUTPUTS) setOutput(o, o === "passed" ? "false" : "", env);
    return 1;
  }

  const notes = [];
  let files;
  let loaded;
  try {
    files = resolveSpecPaths(cfg.specPath, cwd);
    loaded = files.map((f) => loadSpecFile(f));
  } catch (err) {
    annotate("error", `OpenAPI Guard could not load spec: ${err.message}`);
    for (const o of OUTPUTS) setOutput(o, o === "passed" ? "false" : "", env);
    return 1;
  }

  if (cfg.baseSpec && loaded.length > 1 && fs.existsSync(path.resolve(cwd, cfg.baseSpec)) && fs.statSync(path.resolve(cwd, cfg.baseSpec)).isFile()) {
    annotate("error", "base-spec is a single file but spec-path matched multiple specs. Point base-spec at a directory of base specs, or audit one spec at a time.");
    for (const o of OUTPUTS) setOutput(o, o === "passed" ? "false" : "", env);
    return 1;
  }

  const findings = [];
  const breakingChanges = [];
  const specs = [];
  let breakingCompared = false;

  try {
    for (const cur of loaded) {
      const display = displayPath(cur.file, cwd);
      const curFindings = auditSpec({ ...cur, file: display }).map((f) => ({ ...f, display }));
      findings.push(...curFindings);
      specs.push({ display, dialect: cur.dialect, version: cur.version, operations: [...operations(cur.doc)].length });

      if (cfg.baseSpec || cfg.baseRef) {
        const base = loadBaseFor(cur, cfg, cwd, notes);
        if (base) {
          breakingCompared = true;
          const changes = detectBreakingChanges(base, { ...cur, file: display }).map((b) => ({ ...b, display }));
          breakingChanges.push(...changes);
        }
      }
    }
  } catch (err) {
    annotate("error", `OpenAPI Guard failed: ${err.message}`);
    for (const o of OUTPUTS) setOutput(o, o === "passed" ? "false" : "", env);
    return 1;
  }

  const counts = countBySeverity(findings);
  const score = computeScore(counts);
  const grade = gradeFor(score);
  const gates = evaluateGates(cfg, { score, findings, breakingChanges });

  let sarifFile = "";
  if (cfg.sarifOutput) {
    const sarif = buildSarif({ findings, breakingChanges, cwd });
    const errs = validateSarif(sarif);
    if (errs.length) {
      annotate("error", `Generated SARIF is invalid: ${errs.join("; ")}`);
      return 1;
    }
    const outPath = path.resolve(cwd, cfg.sarifOutput);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(sarif, null, 2) + "\n");
    sarifFile = cfg.sarifOutput;
  }

  setOutput("score", score, env);
  setOutput("grade", grade, env);
  setOutput("breaking-changes-count", breakingChanges.length, env);
  setOutput("security-findings-count", findings.length, env);
  setOutput("passed", gates.passed ? "true" : "false", env);
  setOutput("critical-count", counts.critical, env);
  setOutput("high-count", counts.high, env);
  setOutput("sarif-file", sarifFile, env);

  const summary = buildSummary({ cfg, specs, findings, breakingChanges, counts, score, grade, gates, breakingCompared, notes });
  appendSummary(summary, env);
  process.stdout.write("\n" + summary.replace(/<\/?sub>/g, "") + "\n");

  const threshold = { critical: 4, high: 3, medium: 2, none: 0 }[cfg.failOnSeverity];
  let emitted = 0;
  for (const f of findings) {
    if (emitted >= 50) break;
    const rank = { critical: 4, high: 3, medium: 2, low: 1 }[f.severity] || 0;
    const kind = threshold > 0 && rank >= threshold ? "error" : f.severity === "low" ? "notice" : "warning";
    annotate(kind, `[${f.severity}] ${f.ruleId} ${f.message}`, { file: f.display || f.file, title: `${f.ruleId} ${f.title}` });
    emitted++;
  }
  for (const b of breakingChanges.slice(0, 50)) {
    annotate(cfg.failOnBreaking ? "error" : "warning", `[breaking] ${b.ruleId} ${b.message}`, { file: b.file, title: `${b.ruleId} ${b.title}` });
  }

  if (!gates.passed) {
    for (const f of gates.failures) annotate("error", `OpenAPI Guard gate failed: ${f}`);
    return 1;
  }
  process.stdout.write(`✅ OpenAPI Guard passed: score ${score}/100, grade ${grade}, ${findings.length} security finding(s), ${breakingChanges.length} breaking change(s).\n`);
  return 0;
}

const isEntry = typeof require !== "undefined" && typeof module !== "undefined" && require.main === module;
if (isEntry || process.env.OPENAPI_GUARD_RUN === "1") {
  run().then(
    (code) => { process.exitCode = code; },
    (err) => {
      annotate("error", `Unexpected error: ${err && err.stack ? err.stack : err}`);
      process.exitCode = 1;
    },
  );
}
