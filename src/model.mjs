import { HTTP_METHODS, escapePointer, resolveRef, refPointer } from "./loader.mjs";

const WRITE_METHODS = new Set(["post", "put", "patch", "delete"]);

export function isWriteMethod(m) {
  return WRITE_METHODS.has(String(m).toLowerCase());
}

export function isSwagger(doc) {
  return String(doc.swagger) === "2.0";
}

/** Iterate operations: yields { path, method, op, pointer, pathItem, pathPointer } */
export function* operations(doc) {
  const paths = doc.paths && typeof doc.paths === "object" ? doc.paths : {};
  for (const [p, rawItem] of Object.entries(paths)) {
    const pathPointer = "/paths/" + escapePointer(p);
    const pathItem = resolveRef(doc, rawItem);
    if (!pathItem || typeof pathItem !== "object") continue;
    for (const m of HTTP_METHODS) {
      const op = pathItem[m];
      if (!op || typeof op !== "object") continue;
      yield { path: p, method: m, op, pointer: pathPointer + "/" + m, pathItem, pathPointer };
    }
  }
}

/** Effective parameters for an operation (path-level + operation-level), resolved, with pointers. */
export function effectiveParameters(doc, ctx) {
  const out = [];
  const add = (list, basePointer) => {
    if (!Array.isArray(list)) return;
    list.forEach((raw, i) => {
      const pointer = basePointer + "/" + i;
      const param = resolveRef(doc, raw);
      if (!param || typeof param !== "object" || typeof param.name !== "string") return;
      out.push({ param, pointer: refPointer(raw) || pointer, declaredPointer: pointer });
    });
  };
  add(ctx.pathItem.parameters, ctx.pathPointer + "/parameters");
  add(ctx.op.parameters, ctx.pointer + "/parameters");
  // operation-level overrides path-level with same name+in
  const map = new Map();
  for (const e of out) {
    const key = String(e.param.in) + ":" + (e.param.in === "header" ? e.param.name.toLowerCase() : e.param.name);
    map.set(key, e);
  }
  return [...map.values()];
}

/** Schema of a parameter (OAS3 schema or Swagger2 type-on-parameter). */
export function parameterSchema(doc, param) {
  if (param.schema && typeof param.schema === "object") return { schema: param.schema, inSchema: true };
  if (param.content && typeof param.content === "object") {
    const first = Object.values(param.content)[0];
    if (first && first.schema) return { schema: first.schema, inSchema: true, content: true };
  }
  return { schema: param, inSchema: false };
}

/** Request body schemas: [{ schema, pointer, mediaType }] */
export function requestBodySchemas(doc, ctx) {
  const out = [];
  if (isSwagger(doc)) {
    for (const e of effectiveParameters(doc, ctx)) {
      if (e.param.in === "body" && e.param.schema) {
        out.push({ schema: e.param.schema, pointer: e.pointer + "/schema", required: e.param.required === true });
      }
      if (e.param.in === "formData") {
        out.push({ schema: e.param, pointer: e.pointer, required: e.param.required === true, formField: e.param.name });
      }
    }
    return out;
  }
  if (!ctx.op.requestBody) return out;
  const rbPointer = refPointer(ctx.op.requestBody) || ctx.pointer + "/requestBody";
  const rb = resolveRef(doc, ctx.op.requestBody);
  if (!rb || typeof rb !== "object" || !rb.content || typeof rb.content !== "object") return out;
  for (const [mt, media] of Object.entries(rb.content)) {
    if (media && media.schema) {
      out.push({ schema: media.schema, pointer: rbPointer + "/content/" + escapePointer(mt) + "/schema", required: rb.required === true, mediaType: mt });
    }
  }
  return out;
}

/** Response entries: [{ status, response, pointer }] */
export function responses(doc, ctx) {
  const out = [];
  const resps = ctx.op.responses;
  if (!resps || typeof resps !== "object") return out;
  for (const [status, raw] of Object.entries(resps)) {
    const response = resolveRef(doc, raw);
    if (!response || typeof response !== "object") continue;
    out.push({ status: String(status), response, pointer: refPointer(raw) || ctx.pointer + "/responses/" + escapePointer(status) });
  }
  return out;
}

/** Response schemas for a response object. */
export function responseSchemas(doc, entry) {
  const out = [];
  const r = entry.response;
  if (r.schema) out.push({ schema: r.schema, pointer: entry.pointer + "/schema" });
  if (r.content && typeof r.content === "object") {
    for (const [mt, media] of Object.entries(r.content)) {
      if (media && media.schema) out.push({ schema: media.schema, pointer: entry.pointer + "/content/" + escapePointer(mt) + "/schema" });
    }
  }
  return out;
}

/**
 * Effective security requirement for an operation.
 * Returns { defined: boolean, requirements: array|null, pointer }
 */
export function effectiveSecurity(doc, ctx) {
  if (Object.prototype.hasOwnProperty.call(ctx.op, "security")) {
    return { defined: true, requirements: ctx.op.security, pointer: ctx.pointer + "/security", level: "operation" };
  }
  if (Object.prototype.hasOwnProperty.call(doc, "security")) {
    return { defined: true, requirements: doc.security, pointer: "/security", level: "global" };
  }
  return { defined: false, requirements: null, pointer: ctx.pointer, level: "none" };
}

/** Classify security: 'none' (undefined or []), 'optional' (contains {}), 'mandatory'. */
export function securityMode(sec) {
  if (!sec.defined || !Array.isArray(sec.requirements) || sec.requirements.length === 0) return "none";
  const optional = sec.requirements.some((r) => r && typeof r === "object" && Object.keys(r).length === 0);
  return optional ? "optional" : "mandatory";
}

export function isAuthenticated(doc, ctx) {
  return securityMode(effectiveSecurity(doc, ctx)) === "mandatory";
}

export function securitySchemes(doc) {
  if (isSwagger(doc)) {
    const sd = doc.securityDefinitions;
    return sd && typeof sd === "object" ? { map: sd, pointer: "/securityDefinitions" } : { map: {}, pointer: "/securityDefinitions" };
  }
  const ss = doc.components && doc.components.securitySchemes;
  return ss && typeof ss === "object" ? { map: ss, pointer: "/components/securitySchemes" } : { map: {}, pointer: "/components/securitySchemes" };
}

/**
 * Walk a schema tree, resolving local refs, invoking visit(schema, pointer, ctx).
 * Tracks ref targets to avoid cycles. Pointers point at the definition site for $refs.
 */
export function walkSchema(doc, schema, pointer, visit, opts = {}) {
  const seen = new Set();
  const maxDepth = opts.maxDepth || 60;
  const rec = (node, ptr, depth, propName) => {
    if (!node || typeof node !== "object" || depth > maxDepth) return;
    if (Array.isArray(node)) return;
    let target = node;
    let targetPtr = ptr;
    if (typeof node.$ref === "string") {
      const rp = refPointer(node);
      if (!rp) return; // external ref: never fetched
      if (seen.has(rp)) return;
      seen.add(rp);
      target = resolveRef(doc, node);
      targetPtr = rp;
      if (!target || typeof target !== "object") return;
    }
    if (seen.has(target)) return;
    seen.add(target);
    visit(target, targetPtr, { propName, depth });

    const props = target.properties;
    if (props && typeof props === "object") {
      for (const [k, v] of Object.entries(props)) rec(v, targetPtr + "/properties/" + escapePointer(k), depth + 1, k);
    }
    if (target.items) {
      if (Array.isArray(target.items)) target.items.forEach((it, i) => rec(it, targetPtr + "/items/" + i, depth + 1, propName));
      else rec(target.items, targetPtr + "/items", depth + 1, propName);
    }
    if (target.prefixItems && Array.isArray(target.prefixItems)) {
      target.prefixItems.forEach((it, i) => rec(it, targetPtr + "/prefixItems/" + i, depth + 1, propName));
    }
    if (target.additionalProperties && typeof target.additionalProperties === "object") {
      rec(target.additionalProperties, targetPtr + "/additionalProperties", depth + 1, propName);
    }
    for (const key of ["allOf", "anyOf", "oneOf"]) {
      if (Array.isArray(target[key])) target[key].forEach((s, i) => rec(s, targetPtr + "/" + key + "/" + i, depth + 1, propName));
    }
    if (target.not && typeof target.not === "object") rec(target.not, targetPtr + "/not", depth + 1, propName);
    if (target.additionalItems && typeof target.additionalItems === "object") rec(target.additionalItems, targetPtr + "/additionalItems", depth + 1, propName);
  };
  rec(schema, pointer, 0, opts.propName);
}
