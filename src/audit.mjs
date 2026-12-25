import { escapePointer, resolveRef, refPointer } from "./loader.mjs";
import {
  operations, effectiveParameters, parameterSchema, requestBodySchemas, responses, responseSchemas,
  effectiveSecurity, securityMode, securitySchemes, walkSchema, isWriteMethod, isSwagger,
} from "./model.mjs";

export const RULES = [
  { id: "OAS-SEC-001", name: "missing-security-write", severity: "high", owasp: "API2:2023 Broken Authentication / API5:2023 Broken Function Level Authorization", title: "Write operation has no security requirement" },
  { id: "OAS-SEC-002", name: "missing-security-read", severity: "medium", owasp: "API2:2023 Broken Authentication", title: "Operation has no security requirement" },
  { id: "OAS-SEC-003", name: "insecure-server-url", severity: "high", owasp: "API8:2023 Security Misconfiguration", title: "Server URL uses plaintext http://" },
  { id: "OAS-SEC-004", name: "insecure-swagger-scheme", severity: "high", owasp: "API8:2023 Security Misconfiguration", title: "Swagger schemes allow http" },
  { id: "OAS-SEC-005", name: "apikey-in-query", severity: "high", owasp: "API2:2023 Broken Authentication", title: "API key passed in query string" },
  { id: "OAS-SEC-006", name: "unbounded-array", severity: "medium", owasp: "API4:2023 Unrestricted Resource Consumption", title: "Request array has no maxItems" },
  { id: "OAS-SEC-007", name: "unbounded-string", severity: "low", owasp: "API4:2023 Unrestricted Resource Consumption", title: "Request string has no maxLength" },
  { id: "OAS-SEC-008", name: "missing-4xx-response", severity: "medium", owasp: "API8:2023 Security Misconfiguration", title: "No 4xx error response documented" },
  { id: "OAS-SEC-009", name: "missing-auth-error-response", severity: "medium", owasp: "API2:2023 Broken Authentication", title: "Authenticated operation documents neither 401 nor 403" },
  { id: "OAS-SEC-010", name: "missing-429-response", severity: "low", owasp: "API4:2023 Unrestricted Resource Consumption", title: "No 429 rate-limit response documented" },
  { id: "OAS-SEC-011", name: "sensitive-response-field", severity: "high", owasp: "API3:2023 Broken Object Property Level Authorization", title: "Sensitive field exposed in response schema" },
  { id: "OAS-SEC-012", name: "mass-assignment-open-object", severity: "high", owasp: "API3:2023 Broken Object Property Level Authorization", title: "Write request body accepts arbitrary properties" },
  { id: "OAS-SEC-013", name: "missing-operation-id", severity: "low", owasp: "API9:2023 Improper Inventory Management", title: "Operation has no operationId" },
  { id: "OAS-SEC-014", name: "missing-description", severity: "low", owasp: "API9:2023 Improper Inventory Management", title: "Operation has no description" },
  { id: "OAS-SEC-015", name: "undefined-security-scheme", severity: "high", owasp: "API8:2023 Security Misconfiguration", title: "Security requirement references an undefined scheme" },
  { id: "OAS-SEC-016", name: "http-basic-or-plaintext-credential", severity: "medium", owasp: "API2:2023 Broken Authentication", title: "Credentials sent with HTTP Basic or plaintext scheme" },
];

const RULE_BY_ID = new Map(RULES.map((r) => [r.id, r]));

const SENSITIVE = [
  ["password"], ["passwd"], ["secret"], ["token"], ["ssn"], ["credit", "card"], ["creditcard"],
  ["private", "key"], ["privatekey"], ["api", "key"], ["apikey"], ["access", "token"], ["refresh", "token"],
];

export function nameTokens(name) {
  return String(name)
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

export function isSensitiveName(name) {
  const t = nameTokens(name);
  const joined = t.join("");
  for (const pat of SENSITIVE) {
    if (pat.length === 1) {
      if (t.includes(pat[0])) return true;
    } else {
      for (let i = 0; i + pat.length <= t.length; i++) {
        if (pat.every((p, j) => t[i + j] === p)) return true;
      }
      if (joined === pat.join("")) return true;
    }
  }
  return false;
}

function schemaTypes(schema) {
  if (!schema || typeof schema !== "object") return [];
  if (Array.isArray(schema.type)) return schema.type.map(String);
  if (typeof schema.type === "string") return [schema.type];
  return [];
}

function finding(ruleId, file, pointer, message, extra = {}) {
  const rule = RULE_BY_ID.get(ruleId);
  return {
    ruleId,
    rule: rule.name,
    severity: extra.severity || rule.severity,
    owasp: rule.owasp,
    title: rule.title,
    message,
    file,
    pointer,
    ...extra,
  };
}

function isBoundedString(schema) {
  if (schema.maxLength !== undefined) return true;
  if (Array.isArray(schema.enum) && schema.enum.length) return true;
  if (schema.const !== undefined) return true;
  const fmt = String(schema.format || "").toLowerCase();
  // Formats with an inherent small bound.
  if (["uuid", "date", "date-time", "time", "ipv4", "ipv6", "duration"].includes(fmt)) return true;
  return false;
}

/** Audit one loaded spec. Returns findings array. */
export function auditSpec(loaded) {
  const { doc, file } = loaded;
  const findings = [];
  const seen = new Set();
  const push = (f) => {
    const key = f.ruleId + "|" + f.pointer + "|" + f.message;
    if (seen.has(key)) return;
    seen.add(key);
    findings.push(f);
  };
  const rel = file;

  // --- Servers (API8) ---
  if (Array.isArray(doc.servers)) {
    doc.servers.forEach((s, i) => {
      if (s && typeof s.url === "string" && /^http:\/\//i.test(s.url.trim())) {
        push(finding("OAS-SEC-003", rel, `/servers/${i}/url`, `Server URL "${s.url}" uses plaintext http://. Use https:// so credentials and payloads are encrypted in transit.`));
      }
    });
  }
  const checkScopedServers = (obj, ptr) => {
    if (obj && Array.isArray(obj.servers)) {
      obj.servers.forEach((s, i) => {
        if (s && typeof s.url === "string" && /^http:\/\//i.test(s.url.trim())) {
          push(finding("OAS-SEC-003", rel, `${ptr}/servers/${i}/url`, `Server URL "${s.url}" uses plaintext http://. Use https://.`));
        }
      });
    }
  };

  if (isSwagger(doc) && Array.isArray(doc.schemes)) {
    doc.schemes.forEach((sch, i) => {
      if (String(sch).toLowerCase() === "http") {
        push(finding("OAS-SEC-004", rel, `/schemes/${i}`, `Swagger schemes include "http". Remove http so clients only use https.`));
      }
    });
  }

  // --- Security schemes ---
  const schemes = securitySchemes(doc);
  for (const [name, raw] of Object.entries(schemes.map)) {
    const sch = resolveRef(doc, raw);
    if (!sch || typeof sch !== "object") continue;
    const ptr = schemes.pointer + "/" + escapePointer(name);
    const type = String(sch.type || "").toLowerCase();
    if (type === "apikey" && String(sch.in || "").toLowerCase() === "query") {
      push(finding("OAS-SEC-005", rel, ptr + "/in", `Security scheme "${name}" sends an apiKey in the query string (${sch.name ? "parameter " + sch.name : "in: query"}). Query strings are recorded in access logs, proxies and browser history; send the key in a header instead.`));
    }
    if (type === "basic" || (type === "http" && String(sch.scheme || "").toLowerCase() === "basic")) {
      push(finding("OAS-SEC-016", rel, ptr, `Security scheme "${name}" uses HTTP Basic authentication, which transmits reusable credentials on every request. Prefer OAuth2, OpenID Connect or short-lived bearer tokens.`));
    }
    if (type === "oauth2") {
      // Swagger 2 implicit/password flows, OAS3 flows
      if (String(sch.flow || "").toLowerCase() === "password") {
        push(finding("OAS-SEC-016", rel, ptr + "/flow", `Security scheme "${name}" uses the OAuth2 password flow, which is removed in OAuth 2.1. Use authorization code with PKCE.`));
      }
      if (sch.flows && typeof sch.flows === "object" && sch.flows.password) {
        push(finding("OAS-SEC-016", rel, ptr + "/flows/password", `Security scheme "${name}" uses the OAuth2 password flow, which is removed in OAuth 2.1. Use authorization code with PKCE.`));
      }
    }
  }

  const ops = [...operations(doc)];
  if (doc.paths && typeof doc.paths === "object") {
    for (const [p, rawItem] of Object.entries(doc.paths)) {
      const item = resolveRef(doc, rawItem);
      checkScopedServers(item, "/paths/" + escapePointer(p));
    }
  }

  for (const ctx of ops) {
    const { op, method, path: p, pointer } = ctx;
    const label = `${method.toUpperCase()} ${p}`;
    checkScopedServers(op, pointer);

    // operationId / description
    if (typeof op.operationId !== "string" || !op.operationId.trim()) {
      push(finding("OAS-SEC-013", rel, pointer, `${label} has no operationId. Stable operationIds keep generated clients and API inventory consistent.`));
    }
    const hasDesc = (typeof op.description === "string" && op.description.trim()) || (typeof op.summary === "string" && op.summary.trim());
    if (!hasDesc) {
      push(finding("OAS-SEC-014", rel, pointer, `${label} has no description or summary.`));
    }

    // security
    const sec = effectiveSecurity(doc, ctx);
    const mode = securityMode(sec);
    if (!sec.defined) {
      if (isWriteMethod(method)) {
        push(finding("OAS-SEC-001", rel, pointer, `${label} defines no security requirement at the operation or global level. State-changing operations must require authentication (or explicitly opt out with "security: []").`));
      } else {
        push(finding("OAS-SEC-002", rel, pointer, `${label} defines no security requirement at the operation or global level. Declare a security scheme, or "security: []" if the endpoint is intentionally public.`));
      }
    } else if (Array.isArray(sec.requirements)) {
      sec.requirements.forEach((req, i) => {
        if (!req || typeof req !== "object") return;
        for (const schemeName of Object.keys(req)) {
          if (!Object.prototype.hasOwnProperty.call(schemes.map, schemeName)) {
            push(finding("OAS-SEC-015", rel, `${sec.pointer}/${i}/${escapePointer(schemeName)}`, `${label} requires security scheme "${schemeName}", which is not defined in ${schemes.pointer}.`));
          }
        }
      });
    }

    const authed = mode === "mandatory";
    const write = isWriteMethod(method);
    const respEntries = responses(doc, ctx);
    const statuses = respEntries.map((r) => r.status.toUpperCase());
    const hasDefault = statuses.includes("DEFAULT");
    const has4xx = statuses.some((s) => /^4(\d\d|XX)$/.test(s)) || hasDefault;
    if ((authed || write) && !has4xx) {
      push(finding("OAS-SEC-008", rel, pointer + "/responses", `${label} is ${authed ? "authenticated" : "a write operation"} but documents no 4xx error response (400/401/403/422 or 4XX).`));
    }
    if (authed && !statuses.includes("401") && !statuses.includes("403") && !statuses.includes("4XX") && !hasDefault) {
      push(finding("OAS-SEC-009", rel, pointer + "/responses", `${label} requires authentication but documents neither a 401 nor a 403 response.`));
    }
    if ((authed || write) && !statuses.includes("429") && !hasDefault) {
      push(finding("OAS-SEC-010", rel, pointer + "/responses", `${label} documents no 429 Too Many Requests response, so clients cannot rely on rate-limit signalling.`));
    }

    // request parameters: unbounded arrays / strings
    for (const e of effectiveParameters(doc, ctx)) {
      const param = e.param;
      if (param.in === "body") continue; // handled as request body
      const ps = parameterSchema(doc, param);
      const basePtr = ps.inSchema && !ps.content ? e.pointer + "/schema" : ps.content ? e.pointer + "/content" : e.pointer;
      walkSchema(doc, ps.schema, ps.content ? e.pointer + "/content" : basePtr, (schema, ptr, meta) => {
        checkBounds(schema, ptr, `parameter "${param.name}" of ${label}`, meta.propName);
      }, { propName: param.name });
    }

    // request bodies
    const bodies = requestBodySchemas(doc, ctx);
    for (const b of bodies) {
      walkSchema(doc, b.schema, b.pointer, (schema, ptr, meta) => {
        checkBounds(schema, ptr, `request body of ${label}`, meta.propName);
        if (["post", "put", "patch"].includes(method)) checkMassAssignment(schema, ptr, label);
      });
    }

    // responses: sensitive fields
    for (const entry of respEntries) {
      for (const rs of responseSchemas(doc, entry)) {
        walkSchema(doc, rs.schema, rs.pointer, (schema, ptr) => {
          const props = schema.properties;
          if (!props || typeof props !== "object") return;
          for (const name of Object.keys(props)) {
            if (isSensitiveName(name)) {
              const propSchema = resolveRef(doc, props[name]);
              if (propSchema && typeof propSchema === "object" && propSchema.writeOnly === true) continue;
              push(finding("OAS-SEC-011", rel, ptr + "/properties/" + escapePointer(name), `Response ${entry.status} of ${label} exposes sensitive field "${name}". Remove it from responses or mark it writeOnly.`));
            }
          }
        });
      }
    }
  }

  function checkBounds(schema, ptr, where, propName) {
    const types = schemaTypes(schema);
    const isArray = types.includes("array") || (!types.length && schema.items !== undefined);
    const isString = types.includes("string");
    const field = propName ? ` "${propName}"` : "";
    if (isArray && schema.maxItems === undefined) {
      push(finding("OAS-SEC-006", rel, ptr, `Array${field} in ${where} has no maxItems. Unbounded arrays allow unrestricted resource consumption.`));
    }
    if (isString && !isBoundedString(schema)) {
      push(finding("OAS-SEC-007", rel, ptr, `String${field} in ${where} has no maxLength (and no enum/const). Set maxLength to bound input size.`));
    }
  }

  function checkMassAssignment(schema, ptr, label) {
    const types = schemaTypes(schema);
    const looksObject = types.includes("object") || (!types.length && (schema.properties !== undefined || schema.additionalProperties !== undefined));
    if (schema.additionalProperties === true) {
      push(finding("OAS-SEC-012", rel, ptr + "/additionalProperties", `Request body of ${label} sets additionalProperties: true, so clients can inject undeclared properties (mass assignment). Set additionalProperties: false.`));
      return;
    }
    const emptyUntyped = Object.keys(schema).filter((k) => !["description", "title", "example", "examples", "nullable", "deprecated"].includes(k)).length === 0;
    if (emptyUntyped) {
      push(finding("OAS-SEC-012", rel, ptr, `Request body of ${label} is an empty schema that accepts any JSON value (mass assignment). Declare an explicit object schema with properties and additionalProperties: false.`));
      return;
    }
    if (looksObject && schema.properties === undefined && schema.additionalProperties === undefined && !schema.allOf && !schema.oneOf && !schema.anyOf) {
      push(finding("OAS-SEC-012", rel, ptr, `Request body of ${label} is an object schema without properties or additionalProperties: false, so arbitrary properties are accepted (mass assignment).`));
    }
  }

  const order = { critical: 0, high: 1, medium: 2, low: 3 };
  findings.sort((a, b) => order[a.severity] - order[b.severity] || a.ruleId.localeCompare(b.ruleId) || a.pointer.localeCompare(b.pointer));
  return findings;
}

export function countBySeverity(findings) {
  const counts = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const f of findings) if (counts[f.severity] !== undefined) counts[f.severity]++;
  return counts;
}
