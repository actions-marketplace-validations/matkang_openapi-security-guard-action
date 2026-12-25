import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";

import { parseSpecText, detectDialect, resolveSpecPaths, globToRegExp, loadSpecFile } from "../src/loader.mjs";
import { auditSpec, isSensitiveName, RULES, countBySeverity } from "../src/audit.mjs";
import { detectBreakingChanges } from "../src/breaking.mjs";
import { computeScore, gradeFor, readConfig, evaluateGates, parseBoolean } from "../src/score.mjs";
import { buildSarif, validateSarif } from "../src/sarif.mjs";
import { buildSummary } from "../src/report.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(here, "..");
const bundle = path.join(rootDir, "dist", "action.cjs");
const REAL_SPEC = "/workspace/survive-500k-v2/rapidapi-specs/global-tax-fx-api.openapi.json";

function tmpdir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "oasg-"));
}

function write(dir, name, content) {
  const p = path.join(dir, name);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, typeof content === "string" ? content : JSON.stringify(content, null, 2));
  return p;
}

function loadObj(doc, file = "spec.json") {
  const d = detectDialect(doc);
  return { file, doc, ...d };
}

function audit(doc, file = "spec.json") {
  return auditSpec(loadObj(doc, file));
}

function ids(findings) {
  return findings.map((f) => f.ruleId);
}

function brk(base, cur) {
  return detectBreakingChanges(loadObj(base, "base.json"), loadObj(cur, "cur.json"));
}

function runBundle(inputs, extraEnv = {}) {
  const dir = tmpdir();
  const output = path.join(dir, "out.txt");
  const summary = path.join(dir, "summary.md");
  fs.writeFileSync(output, "");
  fs.writeFileSync(summary, "");
  const env = { ...process.env, GITHUB_OUTPUT: output, GITHUB_STEP_SUMMARY: summary, ...extraEnv };
  for (const [k, v] of Object.entries(inputs)) env["INPUT_" + k.toUpperCase()] = String(v);
  const r = spawnSync(process.execPath, [bundle], { encoding: "utf8", env, cwd: extraEnv.cwd || rootDir });
  const outputs = {};
  const text = fs.readFileSync(output, "utf8");
  for (const line of text.split("\n")) {
    const i = line.indexOf("=");
    if (i > 0 && !line.includes("<<")) outputs[line.slice(0, i)] = line.slice(i + 1);
  }
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, outputs, summary: fs.readFileSync(summary, "utf8"), dir };
}

const secureBase = {
  openapi: "3.0.3",
  info: { title: "Secure", version: "1.0.0" },
  servers: [{ url: "https://api.example.com" }],
  security: [{ ApiKeyAuth: [] }],
  components: {
    securitySchemes: { ApiKeyAuth: { type: "apiKey", in: "header", name: "X-API-Key" } },
  },
  paths: {
    "/items": {
      get: {
        operationId: "listItems",
        description: "List items",
        parameters: [{ name: "q", in: "query", required: false, schema: { type: "string", maxLength: 64 } }],
        responses: {
          200: { description: "ok", content: { "application/json": { schema: { type: "object", required: ["id"], properties: { id: { type: "string", maxLength: 32 }, name: { type: "string", maxLength: 80 } } } } } },
          400: { description: "bad" },
          401: { description: "unauth" },
          429: { description: "slow" },
        },
      },
      post: {
        operationId: "createItem",
        description: "Create item",
        requestBody: {
          required: true,
          content: { "application/json": { schema: { type: "object", additionalProperties: false, required: ["name"], properties: { name: { type: "string", maxLength: 80 }, tags: { type: "array", maxItems: 10, items: { type: "string", maxLength: 20 } } } } } },
        },
        responses: { 201: { description: "created" }, 400: { description: "bad" }, 401: { description: "unauth" }, 429: { description: "slow" } },
      },
    },
    "/items/{id}": {
      get: {
        operationId: "getItem",
        description: "Get item",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", maxLength: 36 } }],
        responses: { 200: { description: "ok", content: { "application/json": { schema: { type: "object", properties: { id: { type: "string" }, status: { type: "string", enum: ["a", "b"] } } } } } }, 401: { description: "u" }, 404: { description: "n" }, 429: { description: "r" } },
      },
    },
  },
};

test("parses JSON OpenAPI 3.0", () => {
  const doc = parseSpecText(JSON.stringify(secureBase), "a.json");
  assert.equal(detectDialect(doc).dialect, "openapi-3.0");
});

test("parses YAML OpenAPI 3.0", () => {
  const text = yaml.dump(secureBase);
  const doc = parseSpecText(text, "a.yaml");
  assert.equal(doc.openapi, "3.0.3");
  assert.equal(detectDialect(doc).dialect, "openapi-3.0");
});

test("detects OpenAPI 3.1", () => {
  assert.equal(detectDialect({ openapi: "3.1.0", info: {}, paths: {} }).dialect, "openapi-3.1");
});

test("detects Swagger 2.0", () => {
  assert.equal(detectDialect({ swagger: "2.0", info: {}, paths: {} }).dialect, "swagger-2.0");
});

test("rejects unsupported documents", () => {
  assert.throws(() => detectDialect({ openapi: "2.0" }), /Unsupported spec/);
});

test("invalid JSON throws", () => {
  assert.throws(() => parseSpecText("{nope", "bad.json"), /Invalid JSON/);
});

test("glob patterns match nested specs", () => {
  const re = globToRegExp("api/**/*.{yaml,yml,json}".replace("{yaml,yml,json}", "{yaml,yml,json}"));
  assert.equal(globToRegExp("specs/*.yaml").test("specs/a.yaml"), true);
  assert.equal(globToRegExp("specs/*.yaml").test("specs/nested/a.yaml"), false);
  assert.equal(globToRegExp("specs/**/*.yaml").test("specs/nested/a.yaml"), true);
  assert.equal(globToRegExp("specs/**/*.yaml").test("specs/a.yaml"), true);
  assert.ok(re);
});

test("resolveSpecPaths supports file, directory and glob", () => {
  const dir = tmpdir();
  write(dir, "one.json", secureBase);
  write(dir, "nested/two.yaml", yaml.dump(secureBase));
  write(dir, "notes.txt", "no");
  assert.equal(resolveSpecPaths(path.join(dir, "one.json"), dir).length, 1);
  assert.equal(resolveSpecPaths(dir, dir).length, 2);
  const globbed = resolveSpecPaths("**/*.{json,yaml}", dir);
  assert.equal(globbed.length, 2);
});

test("secure spec has no high findings", () => {
  const f = audit(secureBase);
  const high = f.filter((x) => x.severity === "high" || x.severity === "critical");
  assert.deepEqual(high, []);
});

test("OAS-SEC-001 flags write operation missing security", () => {
  const doc = structuredClone(secureBase);
  delete doc.security;
  const f = audit(doc).filter((x) => x.ruleId === "OAS-SEC-001");
  assert.equal(f.length, 1);
  assert.equal(f[0].severity, "high");
  assert.equal(f[0].pointer, "/paths/~1items/post");
});

test("OAS-SEC-002 flags read operation missing security", () => {
  const doc = structuredClone(secureBase);
  delete doc.security;
  const f = audit(doc).filter((x) => x.ruleId === "OAS-SEC-002");
  assert.ok(f.length >= 2);
  assert.equal(f[0].severity, "medium");
});

test("explicit security: [] is not treated as missing", () => {
  const doc = structuredClone(secureBase);
  delete doc.security;
  for (const item of Object.values(doc.paths)) {
    for (const op of Object.values(item)) op.security = [];
  }
  const f = audit(doc).filter((x) => x.ruleId === "OAS-SEC-001" || x.ruleId === "OAS-SEC-002");
  assert.equal(f.length, 0);
});

test("OAS-SEC-003 flags http server URLs", () => {
  const doc = structuredClone(secureBase);
  doc.servers = [{ url: "http://api.example.com" }];
  const f = audit(doc).filter((x) => x.ruleId === "OAS-SEC-003");
  assert.equal(f.length, 1);
  assert.equal(f[0].pointer, "/servers/0/url");
  assert.equal(f[0].severity, "high");
});

test("OAS-SEC-004 flags Swagger http scheme", () => {
  const doc = {
    swagger: "2.0",
    info: { title: "s", version: "1" },
    schemes: ["https", "http"],
    paths: { "/x": { get: { operationId: "x", description: "d", security: [], responses: { 200: { description: "ok" } } } } },
  };
  const f = audit(doc).filter((x) => x.ruleId === "OAS-SEC-004");
  assert.equal(f.length, 1);
  assert.equal(f[0].pointer, "/schemes/1");
});

test("OAS-SEC-005 flags apiKey in query", () => {
  const doc = structuredClone(secureBase);
  doc.components.securitySchemes.ApiKeyAuth = { type: "apiKey", in: "query", name: "api_key" };
  const f = audit(doc).filter((x) => x.ruleId === "OAS-SEC-005");
  assert.equal(f.length, 1);
  assert.match(f[0].pointer, /securitySchemes/);
});

test("OAS-SEC-006 flags unbounded request arrays", () => {
  const doc = structuredClone(secureBase);
  delete doc.paths["/items"].post.requestBody.content["application/json"].schema.properties.tags.maxItems;
  const f = audit(doc).filter((x) => x.ruleId === "OAS-SEC-006");
  assert.equal(f.length, 1);
  assert.match(f[0].pointer, /tags$/);
});

test("OAS-SEC-007 flags unbounded request strings", () => {
  const doc = structuredClone(secureBase);
  delete doc.paths["/items"].get.parameters[0].schema.maxLength;
  const f = audit(doc).filter((x) => x.ruleId === "OAS-SEC-007");
  assert.ok(f.some((x) => x.pointer.includes("parameters/0")));
});

test("enum strings are treated as bounded", () => {
  const doc = structuredClone(secureBase);
  doc.paths["/items"].get.parameters[0].schema = { type: "string", enum: ["a", "b"] };
  const f = audit(doc).filter((x) => x.ruleId === "OAS-SEC-007" && x.pointer.includes("parameters/0"));
  assert.equal(f.length, 0);
});

test("OAS-SEC-008 flags missing 4xx on write endpoints", () => {
  const doc = structuredClone(secureBase);
  doc.paths["/items"].post.responses = { 201: { description: "created" } };
  const f = audit(doc).filter((x) => x.ruleId === "OAS-SEC-008");
  assert.equal(f.length, 1);
});

test("OAS-SEC-009 flags authenticated operation without 401/403", () => {
  const doc = structuredClone(secureBase);
  doc.paths["/items"].get.responses = { 200: { description: "ok" }, 400: { description: "bad" }, 429: { description: "r" } };
  const f = audit(doc).filter((x) => x.ruleId === "OAS-SEC-009");
  assert.equal(f.length, 1);
});

test("OAS-SEC-010 flags missing 429", () => {
  const doc = structuredClone(secureBase);
  delete doc.paths["/items"].post.responses[429];
  const f = audit(doc).filter((x) => x.ruleId === "OAS-SEC-010");
  assert.equal(f.length, 1);
  assert.equal(f[0].severity, "low");
});

test("OAS-SEC-011 flags sensitive response fields", () => {
  const doc = structuredClone(secureBase);
  doc.paths["/items"].get.responses[200].content["application/json"].schema.properties.password = { type: "string" };
  doc.paths["/items"].get.responses[200].content["application/json"].schema.properties.creditCard = { type: "string" };
  doc.paths["/items"].get.responses[200].content["application/json"].schema.properties.private_key = { type: "string" };
  const f = audit(doc).filter((x) => x.ruleId === "OAS-SEC-011");
  assert.equal(f.length, 3);
  assert.ok(f.every((x) => x.severity === "high"));
});

test("sensitive name matching uses token boundaries", () => {
  assert.equal(isSensitiveName("password"), true);
  assert.equal(isSensitiveName("userSecret"), true);
  assert.equal(isSensitiveName("access_token"), true);
  assert.equal(isSensitiveName("ssn"), true);
  assert.equal(isSensitiveName("tokenizer"), false);
  assert.equal(isSensitiveName("secretary"), false);
  assert.equal(isSensitiveName("name"), false);
});

test("writeOnly sensitive response fields are ignored", () => {
  const doc = structuredClone(secureBase);
  doc.paths["/items"].get.responses[200].content["application/json"].schema.properties.password = { type: "string", writeOnly: true };
  const f = audit(doc).filter((x) => x.ruleId === "OAS-SEC-011");
  assert.equal(f.length, 0);
});

test("OAS-SEC-012 flags additionalProperties true on POST body", () => {
  const doc = structuredClone(secureBase);
  doc.paths["/items"].post.requestBody.content["application/json"].schema.additionalProperties = true;
  const f = audit(doc).filter((x) => x.ruleId === "OAS-SEC-012");
  assert.equal(f.length, 1);
  assert.equal(f[0].severity, "high");
});

test("OAS-SEC-012 flags empty object request body", () => {
  const doc = structuredClone(secureBase);
  doc.paths["/items"].post.requestBody.content["application/json"].schema = { type: "object" };
  const f = audit(doc).filter((x) => x.ruleId === "OAS-SEC-012");
  assert.equal(f.length, 1);
});

test("OAS-SEC-013 and OAS-SEC-014 flag missing operationId and description", () => {
  const doc = structuredClone(secureBase);
  delete doc.paths["/items"].get.operationId;
  delete doc.paths["/items"].get.description;
  const f = audit(doc);
  assert.ok(f.some((x) => x.ruleId === "OAS-SEC-013"));
  assert.ok(f.some((x) => x.ruleId === "OAS-SEC-014"));
});

test("OAS-SEC-015 flags undefined security scheme", () => {
  const doc = structuredClone(secureBase);
  doc.security = [{ MissingScheme: [] }];
  const f = audit(doc).filter((x) => x.ruleId === "OAS-SEC-015");
  assert.ok(f.length >= 1);
});

test("OAS-SEC-016 flags HTTP basic", () => {
  const doc = structuredClone(secureBase);
  doc.components.securitySchemes.ApiKeyAuth = { type: "http", scheme: "basic" };
  const f = audit(doc).filter((x) => x.ruleId === "OAS-SEC-016");
  assert.equal(f.length, 1);
});

test("resolves local $ref in request bodies and responses", () => {
  const doc = structuredClone(secureBase);
  doc.components.schemas = {
    Create: { type: "object", additionalProperties: true, properties: { name: { type: "string" } } },
    Item: { type: "object", properties: { secret: { type: "string" } } },
  };
  doc.paths["/items"].post.requestBody.content["application/json"].schema = { $ref: "#/components/schemas/Create" };
  doc.paths["/items"].get.responses[200].content["application/json"].schema = { $ref: "#/components/schemas/Item" };
  const f = audit(doc);
  assert.ok(f.some((x) => x.ruleId === "OAS-SEC-012" && x.pointer.startsWith("/components/schemas/Create")));
  assert.ok(f.some((x) => x.ruleId === "OAS-SEC-011" && x.pointer.includes("/secret")));
});

test("OpenAPI 3.1 nullable type arrays and Swagger 2 body params are audited", () => {
  const oas31 = {
    openapi: "3.1.0",
    info: { title: "t", version: "1" },
    servers: [{ url: "https://example.com" }],
    security: [{ k: [] }],
    components: { securitySchemes: { k: { type: "apiKey", in: "header", name: "X" } } },
    paths: {
      "/a": {
        post: {
          operationId: "a",
          description: "a",
          requestBody: { content: { "application/json": { schema: { type: ["object", "null"], additionalProperties: true } } } },
          responses: { 200: { description: "ok" }, 400: { description: "bad" }, 401: { description: "u" }, 429: { description: "r" } },
        },
      },
    },
  };
  assert.ok(audit(oas31).some((x) => x.ruleId === "OAS-SEC-012"));

  const sw = {
    swagger: "2.0",
    info: { title: "t", version: "1" },
    schemes: ["https"],
    security: [{ k: [] }],
    securityDefinitions: { k: { type: "apiKey", in: "header", name: "X" } },
    paths: {
      "/a": {
        post: {
          operationId: "a",
          description: "a",
          parameters: [{ name: "body", in: "body", required: true, schema: { type: "object", additionalProperties: true } }],
          responses: { 200: { description: "ok", schema: { type: "object", properties: { token: { type: "string" } } } }, 400: { description: "bad" }, 401: { description: "u" }, 429: { description: "r" } },
        },
      },
    },
  };
  const f = audit(sw);
  assert.ok(f.some((x) => x.ruleId === "OAS-SEC-012"));
  assert.ok(f.some((x) => x.ruleId === "OAS-SEC-011"));
});

test("rule catalog has at least 12 rules with severities", () => {
  assert.ok(RULES.length >= 12);
  for (const r of RULES) assert.ok(["critical", "high", "medium", "low"].includes(r.severity));
});

test("breaking: removed path", () => {
  const cur = structuredClone(secureBase);
  delete cur.paths["/items/{id}"];
  const c = brk(secureBase, cur);
  assert.ok(c.some((x) => x.ruleId === "OAS-BRK-001" && x.message.includes("/items/{id}")));
});

test("breaking: removed method", () => {
  const cur = structuredClone(secureBase);
  delete cur.paths["/items"].post;
  const c = brk(secureBase, cur);
  assert.ok(c.some((x) => x.ruleId === "OAS-BRK-002"));
});

test("breaking: new required query parameter", () => {
  const cur = structuredClone(secureBase);
  cur.paths["/items"].get.parameters.push({ name: "tenant", in: "query", required: true, schema: { type: "string", maxLength: 10 } });
  const c = brk(secureBase, cur);
  assert.ok(c.some((x) => x.ruleId === "OAS-BRK-003" && x.message.includes("tenant")));
});

test("breaking: optional parameter became required", () => {
  const cur = structuredClone(secureBase);
  cur.paths["/items"].get.parameters[0].required = true;
  const c = brk(secureBase, cur);
  assert.ok(c.some((x) => x.ruleId === "OAS-BRK-003"));
});

test("breaking: new required request body property", () => {
  const cur = structuredClone(secureBase);
  cur.paths["/items"].post.requestBody.content["application/json"].schema.required.push("owner");
  cur.paths["/items"].post.requestBody.content["application/json"].schema.properties.owner = { type: "string", maxLength: 10 };
  const c = brk(secureBase, cur);
  assert.ok(c.some((x) => x.ruleId === "OAS-BRK-004" && x.message.includes("owner")));
});

test("breaking: removed response field", () => {
  const cur = structuredClone(secureBase);
  delete cur.paths["/items"].get.responses[200].content["application/json"].schema.properties.name;
  const c = brk(secureBase, cur);
  assert.ok(c.some((x) => x.ruleId === "OAS-BRK-006" && x.message.includes("name")));
});

test("breaking: narrowed request enum", () => {
  const base = structuredClone(secureBase);
  base.paths["/items"].get.parameters[0].schema = { type: "string", enum: ["a", "b", "c"] };
  const cur = structuredClone(base);
  cur.paths["/items"].get.parameters[0].schema.enum = ["a", "b"];
  const c = brk(base, cur);
  assert.ok(c.some((x) => x.ruleId === "OAS-BRK-007"));
});

test("breaking: changed primitive type", () => {
  const cur = structuredClone(secureBase);
  cur.paths["/items"].get.parameters[0].schema.type = "integer";
  const c = brk(secureBase, cur);
  assert.ok(c.some((x) => x.ruleId === "OAS-BRK-008"));
});

test("breaking: tightened request maxLength", () => {
  const cur = structuredClone(secureBase);
  cur.paths["/items"].get.parameters[0].schema.maxLength = 8;
  const c = brk(secureBase, cur);
  assert.ok(c.some((x) => x.ruleId === "OAS-BRK-009"));
});

test("breaking: loosened response guarantee", () => {
  const cur = structuredClone(secureBase);
  cur.paths["/items"].get.responses[200].content["application/json"].schema.required = [];
  const c = brk(secureBase, cur);
  assert.ok(c.some((x) => x.ruleId === "OAS-BRK-010" && x.message.includes("id")));
});

test("breaking: security became mandatory", () => {
  const base = structuredClone(secureBase);
  base.security = [];
  const c = brk(base, secureBase);
  assert.ok(c.some((x) => x.ruleId === "OAS-BRK-011"));
});

test("identical specs have no breaking changes", () => {
  assert.equal(brk(secureBase, structuredClone(secureBase)).length, 0);
});

test("adding an optional parameter is not breaking", () => {
  const cur = structuredClone(secureBase);
  cur.paths["/items"].get.parameters.push({ name: "limit", in: "query", required: false, schema: { type: "integer" } });
  assert.equal(brk(secureBase, cur).filter((x) => x.ruleId === "OAS-BRK-003").length, 0);
});

test("score and grade boundaries", () => {
  assert.equal(computeScore({ critical: 0, high: 0, medium: 0, low: 0 }), 100);
  assert.equal(gradeFor(100), "A");
  assert.equal(gradeFor(90), "A");
  assert.equal(gradeFor(89), "B");
  assert.equal(gradeFor(80), "B");
  assert.equal(gradeFor(70), "C");
  assert.equal(gradeFor(60), "D");
  assert.equal(gradeFor(59), "F");
  assert.equal(computeScore({ critical: 10, high: 10, medium: 10, low: 40 }), 0);
  assert.equal(computeScore({ critical: 0, high: 1, medium: 0, low: 0 }), 90);
});

test("gates respect fail-on-severity, breaking and min-score", () => {
  const findings = [{ severity: "high" }, { severity: "low" }];
  assert.equal(evaluateGates({ failOnSeverity: "high", failOnBreaking: true, minScore: 0 }, { score: 90, findings, breakingChanges: [] }).passed, false);
  assert.equal(evaluateGates({ failOnSeverity: "critical", failOnBreaking: true, minScore: 0 }, { score: 90, findings, breakingChanges: [] }).passed, true);
  assert.equal(evaluateGates({ failOnSeverity: "none", failOnBreaking: true, minScore: 0 }, { score: 90, findings, breakingChanges: [{}] }).passed, false);
  assert.equal(evaluateGates({ failOnSeverity: "none", failOnBreaking: false, minScore: 0 }, { score: 90, findings, breakingChanges: [{}] }).passed, true);
  assert.equal(evaluateGates({ failOnSeverity: "none", failOnBreaking: false, minScore: 95 }, { score: 90, findings, breakingChanges: [] }).passed, false);
});

test("config parsing and validation", () => {
  const cfg = readConfig({ "INPUT_SPEC-PATH": "openapi.yaml" });
  assert.equal(cfg.failOnBreaking, true);
  assert.equal(cfg.failOnSeverity, "high");
  assert.equal(cfg.minScore, 0);
  assert.throws(() => readConfig({}), /spec-path/);
  assert.throws(() => readConfig({ "INPUT_SPEC-PATH": "a", "INPUT_FAIL-ON-SEVERITY": "low" }), /fail-on-severity/);
  assert.equal(parseBoolean("false", true), false);
});

test("SARIF 2.1.0 output is structurally valid", () => {
  const findings = audit((() => { const d = structuredClone(secureBase); d.servers = [{ url: "http://x" }]; return d; })());
  const sarif = buildSarif({ findings, breakingChanges: [{ ruleId: "OAS-BRK-001", message: "Path /x was removed.", file: "spec.json", pointer: "/paths/~1x" }], cwd: rootDir });
  assert.equal(sarif.version, "2.1.0");
  assert.deepEqual(validateSarif(sarif), []);
  assert.ok(sarif.runs[0].results.length >= 2);
});

test("summary includes score, badges and footer links", () => {
  const md = buildSummary({
    cfg: {},
    specs: [{ display: "openapi.yaml", dialect: "openapi-3.0", version: "3.0.3", operations: 2 }],
    findings: [{ severity: "high", ruleId: "OAS-SEC-001", pointer: "/paths/~1x/post", message: "missing", display: "openapi.yaml" }],
    breakingChanges: [],
    counts: { critical: 0, high: 1, medium: 0, low: 0 },
    score: 90,
    grade: "A",
    gates: { passed: false, failures: ["1 security finding(s) at or above severity \"high\""] },
    breakingCompared: false,
    notes: [],
  });
  assert.match(md, /90\/100/);
  assert.match(md, /high/);
  assert.match(md, /https:\/\/rapidapi\.com\/user\/minjaenova/);
  assert.match(md, /https:\/\/vortex4844\.gumroad\.com\/l\/qpdija/);
});

test("bundled action audits the real global-tax-fx spec", () => {
  assert.ok(fs.existsSync(bundle), "dist/action.cjs must exist");
  assert.ok(fs.existsSync(REAL_SPEC));
  const r = runBundle({ "spec-path": REAL_SPEC, "fail-on-severity": "none", "sarif-output": path.join(tmpdir(), "out.sarif") });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.outputs.passed, "true");
  assert.ok(Number(r.outputs["security-findings-count"]) > 0);
  assert.match(r.outputs.grade, /^[A-F]$/);
  assert.ok(Number(r.outputs.score) >= 0 && Number(r.outputs.score) <= 100);
  assert.match(r.summary, /OpenAPI Security/);
  assert.match(r.summary, /Install Guard Pro/);
  const sarif = JSON.parse(fs.readFileSync(r.outputs["sarif-file"], "utf8"));
  assert.deepEqual(validateSarif(sarif), []);
});

test("bundled action fails default high gate on real spec write endpoint", () => {
  const r = runBundle({ "spec-path": REAL_SPEC });
  assert.equal(r.status, 1);
  assert.equal(r.outputs.passed, "false");
  assert.match(r.stdout, /::error/);
});

test("bundled action loads YAML and detects breaking changes via base-spec", () => {
  const dir = tmpdir();
  const base = write(dir, "base.yaml", yaml.dump(secureBase));
  const curDoc = structuredClone(secureBase);
  delete curDoc.paths["/items/{id}"];
  const cur = write(dir, "cur.yaml", yaml.dump(curDoc));
  const r = runBundle({ "spec-path": cur, "base-spec": base, "fail-on-severity": "none" });
  assert.equal(r.status, 1, r.stdout);
  assert.ok(Number(r.outputs["breaking-changes-count"]) >= 1);
  assert.equal(r.outputs.passed, "false");
  const ok = runBundle({ "spec-path": cur, "base-spec": base, "fail-on-severity": "none", "fail-on-breaking": "false" });
  assert.equal(ok.status, 0, ok.stdout);
  assert.equal(ok.outputs.passed, "true");
});

test("bundled action compares against base-ref", () => {
  const dir = tmpdir();
  const spec = write(dir, "openapi.json", secureBase);
  const git = (args) => spawnSync("git", args, { cwd: dir, encoding: "utf8" });
  git(["init", "-b", "main"]);
  git(["config", "user.email", "dev@example.com"]);
  git(["config", "user.name", "dev"]);
  git(["add", "openapi.json"]);
  git(["commit", "-m", "base"]);
  const cur = structuredClone(secureBase);
  cur.paths["/items"].get.parameters[0].schema.maxLength = 4;
  fs.writeFileSync(spec, JSON.stringify(cur));
  const r = runBundle({ "spec-path": "openapi.json", "base-ref": "HEAD", "fail-on-severity": "none" }, { cwd: dir });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.ok(Number(r.outputs["breaking-changes-count"]) >= 1, r.stdout);
});

test("bundled action supports glob spec-path", () => {
  const dir = tmpdir();
  write(dir, "specs/a.json", secureBase);
  write(dir, "specs/b.yaml", yaml.dump(secureBase));
  const r = runBundle({ "spec-path": "specs/*", "fail-on-severity": "none" }, { cwd: dir });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.summary, /Specs audited \| 2/);
});

test("min-score gate fails the bundled action", () => {
  const r = runBundle({ "spec-path": REAL_SPEC, "fail-on-severity": "none", "min-score": "99" });
  assert.equal(r.status, 1);
  assert.equal(r.outputs.passed, "false");
});

test("action.yml marketplace metadata", () => {
  const text = fs.readFileSync(path.join(rootDir, "action.yml"), "utf8");
  const meta = yaml.load(text);
  assert.equal(meta.runs.using, "node24");
  assert.equal(meta.runs.main, "dist/action.cjs");
  assert.ok(meta.description.length <= 125);
  assert.equal(meta.branding.icon, "shield");
  assert.equal(meta.branding.color, "blue");
  assert.ok(meta.inputs["spec-path"].required);
  assert.equal(String(meta.inputs["fail-on-breaking"].default), "true");
  assert.equal(meta.inputs["fail-on-severity"].default, "high");
  assert.equal(fs.existsSync(path.join(rootDir, ".github", "workflows")), false);
});

test("bundle is self-contained", () => {
  const src = fs.readFileSync(bundle, "utf8");
  assert.equal(/require\(["']js-yaml["']\)/.test(src), false);
  assert.ok(src.includes("OpenAPI Security"));
});

test("countBySeverity", () => {
  assert.deepEqual(countBySeverity([{ severity: "high" }, { severity: "low" }, { severity: "low" }]), { critical: 0, high: 1, medium: 0, low: 2 });
});

test("loadSpecFile reads YAML from disk", () => {
  const dir = tmpdir();
  const p = write(dir, "s.yml", yaml.dump(secureBase));
  const loaded = loadSpecFile(p);
  assert.equal(loaded.dialect, "openapi-3.0");
});
