import { escapePointer, resolveRef, refPointer } from "./loader.mjs";
import {
  operations, effectiveParameters, parameterSchema, requestBodySchemas, responses, responseSchemas,
  effectiveSecurity, securityMode, isSwagger,
} from "./model.mjs";

export const BREAKING_RULES = [
  { id: "OAS-BRK-001", name: "path-removed", title: "Path removed" },
  { id: "OAS-BRK-002", name: "method-removed", title: "HTTP method removed" },
  { id: "OAS-BRK-003", name: "required-parameter-added", title: "Required parameter added or made required" },
  { id: "OAS-BRK-004", name: "required-request-property-added", title: "Required request body property added" },
  { id: "OAS-BRK-005", name: "request-body-became-required", title: "Request body became required" },
  { id: "OAS-BRK-006", name: "response-field-removed", title: "Response field removed" },
  { id: "OAS-BRK-007", name: "enum-narrowed", title: "Enum values removed" },
  { id: "OAS-BRK-008", name: "type-changed", title: "Primitive type changed" },
  { id: "OAS-BRK-009", name: "request-constraint-tightened", title: "Request constraint tightened" },
  { id: "OAS-BRK-010", name: "response-guarantee-loosened", title: "Response guarantee loosened" },
  { id: "OAS-BRK-011", name: "security-became-mandatory", title: "Security changed from optional/none to mandatory" },
  { id: "OAS-BRK-012", name: "success-response-removed", title: "Success response removed" },
  { id: "OAS-BRK-013", name: "parameter-removed", title: "Parameter removed" },
];

const BRK = new Map(BREAKING_RULES.map((r) => [r.id, r]));

function change(ruleId, file, pointer, message) {
  const r = BRK.get(ruleId);
  return { ruleId, rule: r.name, title: r.title, severity: "high", breaking: true, file, pointer, message };
}

function typesOf(schema) {
  if (!schema || typeof schema !== "object") return [];
  let t = [];
  if (Array.isArray(schema.type)) t = schema.type.map(String);
  else if (typeof schema.type === "string") t = [schema.type];
  return t.filter((x) => x !== "null").sort();
}

function sameTypes(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function opIndex(doc) {
  const map = new Map();
  const paths = new Set();
  for (const ctx of operations(doc)) {
    paths.add(ctx.path);
    map.set(ctx.method + " " + ctx.path, ctx);
  }
  if (doc.paths && typeof doc.paths === "object") for (const p of Object.keys(doc.paths)) paths.add(p);
  return { map, paths };
}

function paramKey(param) {
  const name = param.in === "header" ? String(param.name).toLowerCase() : String(param.name);
  return String(param.in) + ":" + name;
}

function resolvedSchema(doc, schema) {
  const s = resolveRef(doc, schema);
  return s && typeof s === "object" ? s : null;
}

/** Compare request schemas recursively. */
function compareRequest(baseDoc, curDoc, baseSchema, curSchema, curPtr, file, where, out, depth = 0, seen = new Set()) {
  if (depth > 30) return;
  const b = resolvedSchema(baseDoc, baseSchema);
  const c = resolvedSchema(curDoc, curSchema);
  if (!b || !c) return;
  const key = curPtr;
  if (seen.has(key)) return;
  seen.add(key);

  const bt = typesOf(b);
  const ct = typesOf(c);
  if (bt.length && ct.length && !sameTypes(bt, ct)) {
    out.push(change("OAS-BRK-008", file, curPtr, `${where}: request type changed from ${bt.join("|")} to ${ct.join("|")}.`));
  }
  if (Array.isArray(b.enum) && Array.isArray(c.enum)) {
    const curSet = new Set(c.enum.map((v) => JSON.stringify(v)));
    const removed = b.enum.filter((v) => !curSet.has(JSON.stringify(v)));
    if (removed.length) {
      out.push(change("OAS-BRK-007", file, curPtr + "/enum", `${where}: request enum no longer accepts ${removed.map((v) => JSON.stringify(v)).join(", ")}.`));
    }
  } else if (!Array.isArray(b.enum) && Array.isArray(c.enum)) {
    out.push(change("OAS-BRK-007", file, curPtr + "/enum", `${where}: request value is now restricted to an enum.`));
  }

  // tightened constraints
  const tightenMax = [
    ["maxLength", "maximum length"],
    ["maximum", "maximum"],
    ["maxItems", "maximum items"],
    ["maxProperties", "maximum properties"],
  ];
  for (const [k, label] of tightenMax) {
    if (typeof c[k] === "number" && (typeof b[k] !== "number" || c[k] < b[k])) {
      out.push(change("OAS-BRK-009", file, curPtr + "/" + k, `${where}: request ${label} ${typeof b[k] === "number" ? "tightened from " + b[k] : "added as"} ${typeof b[k] === "number" ? " to " + c[k] : c[k]}.`));
    }
  }
  const tightenMin = [
    ["minLength", "minimum length"],
    ["minimum", "minimum"],
    ["minItems", "minimum items"],
  ];
  for (const [k, label] of tightenMin) {
    if (typeof c[k] === "number" && (typeof b[k] !== "number" || c[k] > b[k])) {
      out.push(change("OAS-BRK-009", file, curPtr + "/" + k, `${where}: request ${label} ${typeof b[k] === "number" ? "tightened from " + b[k] + " to " + c[k] : "added as " + c[k]}.`));
    }
  }
  if (typeof c.pattern === "string" && b.pattern !== c.pattern) {
    out.push(change("OAS-BRK-009", file, curPtr + "/pattern", `${where}: request pattern ${b.pattern ? "changed" : "added"} (${c.pattern}).`));
  }

  // required properties
  const bReq = new Set(Array.isArray(b.required) ? b.required : []);
  const cReq = new Set(Array.isArray(c.required) ? c.required : []);
  const bProps = b.properties && typeof b.properties === "object" ? b.properties : {};
  const cProps = c.properties && typeof c.properties === "object" ? c.properties : {};
  for (const name of cReq) {
    if (!bReq.has(name)) {
      const existed = Object.prototype.hasOwnProperty.call(bProps, name);
      out.push(change("OAS-BRK-004", file, curPtr + "/required", `${where}: request property "${name}" is now required${existed ? " (was optional)" : " (new required property)"}.`));
    }
  }
  for (const [name, bs] of Object.entries(bProps)) {
    if (Object.prototype.hasOwnProperty.call(cProps, name)) {
      compareRequest(baseDoc, curDoc, bs, cProps[name], curPtr + "/properties/" + escapePointer(name), file, `${where} property "${name}"`, out, depth + 1, seen);
    }
  }
  if (b.items && c.items && !Array.isArray(b.items) && !Array.isArray(c.items)) {
    compareRequest(baseDoc, curDoc, b.items, c.items, curPtr + "/items", file, `${where} items`, out, depth + 1, seen);
  }
}

/** Compare response schemas recursively. */
function compareResponse(baseDoc, curDoc, baseSchema, curSchema, curPtr, file, where, out, depth = 0, seen = new Set()) {
  if (depth > 30) return;
  const b = resolvedSchema(baseDoc, baseSchema);
  const c = resolvedSchema(curDoc, curSchema);
  if (!b || !c) return;
  if (seen.has(curPtr)) return;
  seen.add(curPtr);

  const bt = typesOf(b);
  const ct = typesOf(c);
  if (bt.length && ct.length && !sameTypes(bt, ct)) {
    out.push(change("OAS-BRK-008", file, curPtr, `${where}: response type changed from ${bt.join("|")} to ${ct.join("|")}.`));
  }
  if (Array.isArray(b.enum) && Array.isArray(c.enum)) {
    const baseSet = new Set(b.enum.map((v) => JSON.stringify(v)));
    const added = c.enum.filter((v) => !baseSet.has(JSON.stringify(v)));
    const curSet = new Set(c.enum.map((v) => JSON.stringify(v)));
    const removed = b.enum.filter((v) => !curSet.has(JSON.stringify(v)));
    if (removed.length) {
      out.push(change("OAS-BRK-007", file, curPtr + "/enum", `${where}: response enum removed ${removed.map((v) => JSON.stringify(v)).join(", ")}.`));
    }
    if (added.length) {
      out.push(change("OAS-BRK-007", file, curPtr + "/enum", `${where}: response enum added ${added.map((v) => JSON.stringify(v)).join(", ")}, which existing clients may not handle.`));
    }
  }

  const bProps = b.properties && typeof b.properties === "object" ? b.properties : {};
  const cProps = c.properties && typeof c.properties === "object" ? c.properties : {};
  for (const [name, bs] of Object.entries(bProps)) {
    if (!Object.prototype.hasOwnProperty.call(cProps, name)) {
      out.push(change("OAS-BRK-006", file, curPtr + "/properties/" + escapePointer(name), `${where}: response field "${name}" was removed.`));
    } else {
      compareResponse(baseDoc, curDoc, bs, cProps[name], curPtr + "/properties/" + escapePointer(name), file, `${where} field "${name}"`, out, depth + 1, seen);
    }
  }

  const bReq = new Set(Array.isArray(b.required) ? b.required : []);
  const cReq = new Set(Array.isArray(c.required) ? c.required : []);
  for (const name of bReq) {
    if (!cReq.has(name) && Object.prototype.hasOwnProperty.call(cProps, name)) {
      out.push(change("OAS-BRK-010", file, curPtr + "/required", `${where}: response field "${name}" is no longer guaranteed (removed from required).`));
    }
  }
  // loosened response guarantees: bounds widened or removed
  for (const k of ["maxLength", "maximum", "maxItems"]) {
    if (typeof b[k] === "number" && (typeof c[k] !== "number" || c[k] > b[k])) {
      out.push(change("OAS-BRK-010", file, curPtr, `${where}: response ${k} guarantee ${typeof c[k] === "number" ? "loosened from " + b[k] + " to " + c[k] : "removed (was " + b[k] + ")"}.`));
    }
  }
  if (b.nullable === false || b.nullable === undefined) {
    const bNull = b.nullable === true || (Array.isArray(b.type) && b.type.includes("null"));
    const cNull = c.nullable === true || (Array.isArray(c.type) && c.type.includes("null"));
    if (!bNull && cNull && (bProps && Object.keys(bProps).length ? false : true)) {
      // nullable added on a leaf response value
      if (!Object.keys(bProps).length) {
        out.push(change("OAS-BRK-010", file, curPtr, `${where}: response value became nullable.`));
      }
    }
  }

  if (b.items && c.items && !Array.isArray(b.items) && !Array.isArray(c.items)) {
    compareResponse(baseDoc, curDoc, b.items, c.items, curPtr + "/items", file, `${where} items`, out, depth + 1, seen);
  }
}

function bodyRequired(doc, ctx) {
  if (isSwagger(doc)) {
    const bodies = requestBodySchemas(doc, ctx);
    if (!bodies.length) return { present: false, required: false };
    return { present: true, required: bodies.some((b) => b.required) };
  }
  if (!ctx.op.requestBody) return { present: false, required: false };
  const rb = resolveRef(doc, ctx.op.requestBody);
  return { present: true, required: !!(rb && rb.required === true) };
}

/** Detect breaking changes between base and current specs. */
export function detectBreakingChanges(baseLoaded, curLoaded) {
  const baseDoc = baseLoaded.doc;
  const curDoc = curLoaded.doc;
  const file = curLoaded.file;
  const out = [];
  const base = opIndex(baseDoc);
  const cur = opIndex(curDoc);

  for (const p of base.paths) {
    if (!cur.paths.has(p)) {
      out.push(change("OAS-BRK-001", file, "/paths/" + escapePointer(p), `Path ${p} was removed.`));
    }
  }

  for (const [key, bctx] of base.map) {
    const label = `${bctx.method.toUpperCase()} ${bctx.path}`;
    if (!cur.paths.has(bctx.path)) continue; // already reported as path removed
    const cctx = cur.map.get(key);
    if (!cctx) {
      out.push(change("OAS-BRK-002", file, bctx.pointer, `${label} was removed.`));
      continue;
    }

    // parameters
    const bParams = new Map(effectiveParameters(baseDoc, bctx).map((e) => [paramKey(e.param), e]));
    const cParams = new Map(effectiveParameters(curDoc, cctx).map((e) => [paramKey(e.param), e]));
    for (const [pk, ce] of cParams) {
      if (ce.param.in === "body") continue;
      const be = bParams.get(pk);
      const requiredNow = ce.param.required === true || ce.param.in === "path";
      if (!be) {
        if (requiredNow && ["query", "header", "path", "cookie"].includes(ce.param.in)) {
          out.push(change("OAS-BRK-003", file, ce.pointer, `${label}: new required ${ce.param.in} parameter "${ce.param.name}" was added.`));
        }
      } else {
        const wasRequired = be.param.required === true || be.param.in === "path";
        if (requiredNow && !wasRequired) {
          out.push(change("OAS-BRK-003", file, ce.pointer, `${label}: ${ce.param.in} parameter "${ce.param.name}" became required.`));
        }
        const bs = parameterSchema(baseDoc, be.param);
        const cs = parameterSchema(curDoc, ce.param);
        compareRequest(baseDoc, curDoc, bs.schema, cs.schema, ce.pointer + (cs.inSchema ? "/schema" : ""), file, `${label} parameter "${ce.param.name}"`, out);
      }
    }
    for (const [pk, be] of bParams) {
      if (be.param.in === "body") continue;
      if (!cParams.has(pk)) {
        out.push(change("OAS-BRK-013", file, be.pointer, `${label}: ${be.param.in} parameter "${be.param.name}" was removed.`));
      }
    }

    // request body
    const bb = bodyRequired(baseDoc, bctx);
    const cb = bodyRequired(curDoc, cctx);
    if (cb.present && cb.required && !(bb.present && bb.required)) {
      out.push(change("OAS-BRK-005", file, cctx.pointer + (isSwagger(curDoc) ? "/parameters" : "/requestBody"), `${label}: request body became required.`));
    }
    const bBodies = requestBodySchemas(baseDoc, bctx).filter((x) => !x.formField);
    const cBodies = requestBodySchemas(curDoc, cctx).filter((x) => !x.formField);
    for (const cbod of cBodies) {
      const match = bBodies.find((x) => x.mediaType === cbod.mediaType) || bBodies[0];
      if (match) compareRequest(baseDoc, curDoc, match.schema, cbod.schema, cbod.pointer, file, `${label} request body`, out);
      else if (bBodies.length === 0) {
        // new body: any required properties are new required inputs
        const cs = resolvedSchema(curDoc, cbod.schema);
        if (cs && Array.isArray(cs.required)) {
          for (const name of cs.required) {
            out.push(change("OAS-BRK-004", file, cbod.pointer + "/required", `${label}: request body with required property "${name}" was added.`));
          }
        }
      }
    }
    // swagger formData required fields
    const bForm = new Map(effectiveParameters(baseDoc, bctx).filter((e) => e.param.in === "formData").map((e) => [e.param.name, e]));
    for (const e of effectiveParameters(curDoc, cctx).filter((x) => x.param.in === "formData")) {
      const prev = bForm.get(e.param.name);
      if (e.param.required === true && (!prev || prev.param.required !== true)) {
        out.push(change("OAS-BRK-004", file, e.pointer, `${label}: form field "${e.param.name}" is now required.`));
      }
    }

    // responses
    const bResp = new Map(responses(baseDoc, bctx).map((r) => [r.status.toUpperCase(), r]));
    const cResp = new Map(responses(curDoc, cctx).map((r) => [r.status.toUpperCase(), r]));
    for (const [status, br] of bResp) {
      if (!/^2/.test(status)) continue;
      const cr = cResp.get(status);
      if (!cr) {
        if (!cResp.has("2XX") && !cResp.has("DEFAULT")) {
          out.push(change("OAS-BRK-012", file, cctx.pointer + "/responses", `${label}: success response ${status} was removed.`));
        }
        continue;
      }
      const bSchemas = responseSchemas(baseDoc, br);
      const cSchemas = responseSchemas(curDoc, cr);
      for (const bs of bSchemas) {
        const cs = cSchemas.find((x) => x.pointer.endsWith(bs.pointer.slice(bs.pointer.lastIndexOf("/content/")))) || cSchemas[0];
        if (cs) compareResponse(baseDoc, curDoc, bs.schema, cs.schema, cs.pointer, file, `${label} response ${status}`, out);
      }
    }

    // security
    const bm = securityMode(effectiveSecurity(baseDoc, bctx));
    const cm = securityMode(effectiveSecurity(curDoc, cctx));
    if (cm === "mandatory" && bm !== "mandatory") {
      out.push(change("OAS-BRK-011", file, cctx.pointer, `${label}: security changed from ${bm} to mandatory.`));
    }
  }

  const seen = new Set();
  const dedup = out.filter((c) => {
    const k = c.ruleId + "|" + c.pointer + "|" + c.message;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  dedup.sort((a, b) => a.ruleId.localeCompare(b.ruleId) || a.pointer.localeCompare(b.pointer));
  return dedup;
}
