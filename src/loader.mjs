import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import yaml from "js-yaml";

export const HTTP_METHODS = ["get", "put", "post", "delete", "options", "head", "patch", "trace"];

export function escapePointer(seg) {
  return String(seg).replace(/~/g, "~0").replace(/\//g, "~1");
}

export function unescapePointer(seg) {
  return String(seg).replace(/~1/g, "/").replace(/~0/g, "~");
}

/** Parse JSON or YAML text into an object. Throws on invalid input. */
export function parseSpecText(text, filename = "") {
  const src = String(text).replace(/^\uFEFF/, "");
  const ext = path.extname(filename).toLowerCase();
  const trimmed = src.trim();
  const tryJsonFirst = ext === ".json" || trimmed.startsWith("{");
  let doc;
  if (tryJsonFirst) {
    try {
      doc = JSON.parse(src);
    } catch (jsonErr) {
      if (ext === ".json") throw new Error(`Invalid JSON in ${filename || "spec"}: ${jsonErr.message}`);
      doc = loadYaml(src, filename);
    }
  } else {
    doc = loadYaml(src, filename);
  }
  if (!doc || typeof doc !== "object" || Array.isArray(doc)) {
    throw new Error(`Spec ${filename || ""} is not an object`.trim());
  }
  return doc;
}

function loadYaml(src, filename) {
  try {
    return yaml.load(src, { schema: yaml.JSON_SCHEMA, json: true });
  } catch (err) {
    throw new Error(`Invalid YAML in ${filename || "spec"}: ${err.message}`);
  }
}

/** Detect spec dialect. Returns { dialect: 'openapi-3.0'|'openapi-3.1'|'swagger-2.0', version } */
export function detectDialect(doc) {
  if (typeof doc.openapi === "string" && /^3\.0(\.\d+)?$/.test(doc.openapi)) return { dialect: "openapi-3.0", version: doc.openapi };
  if (typeof doc.openapi === "string" && /^3\.1(\.\d+)?$/.test(doc.openapi)) return { dialect: "openapi-3.1", version: doc.openapi };
  if (typeof doc.openapi === "string" && /^3\./.test(doc.openapi)) return { dialect: "openapi-3.1", version: doc.openapi };
  if (String(doc.swagger) === "2.0") return { dialect: "swagger-2.0", version: "2.0" };
  throw new Error(`Unsupported spec: expected "openapi: 3.0.x", "openapi: 3.1.x" or "swagger: 2.0" (got openapi=${JSON.stringify(doc.openapi)}, swagger=${JSON.stringify(doc.swagger)})`);
}

export function loadSpecFile(file) {
  const text = fs.readFileSync(file, "utf8");
  const doc = parseSpecText(text, file);
  const d = detectDialect(doc);
  return { file, doc, text, ...d };
}

const GLOB_CHARS = /[*?[\]{}]/;

function hasGlob(p) {
  return GLOB_CHARS.test(p);
}

/** Minimal glob -> RegExp supporting **, *, ?, {a,b}. Matches against posix-style relative paths. */
export function globToRegExp(glob) {
  let re = "";
  const g = glob.replace(/\\/g, "/");
  for (let i = 0; i < g.length; i++) {
    const c = g[i];
    if (c === "*") {
      if (g[i + 1] === "*") {
        // ** followed by / matches zero or more directories
        if (g[i + 2] === "/") { re += "(?:.*/)?"; i += 2; }
        else { re += ".*"; i += 1; }
      } else re += "[^/]*";
    } else if (c === "?") re += "[^/]";
    else if (c === "{") {
      const end = g.indexOf("}", i);
      if (end === -1) re += "\\{";
      else {
        const alts = g.slice(i + 1, end).split(",").map((s) => s.replace(/[.+^$|()[\]\\]/g, "\\$&"));
        re += "(?:" + alts.join("|") + ")";
        i = end;
      }
    } else if (c === "[") {
      const end = g.indexOf("]", i);
      if (end === -1) re += "\\[";
      else { re += g.slice(i, end + 1); i = end; }
    } else re += c.replace(/[.+^$|()\\]/g, "\\$&");
  }
  return new RegExp("^" + re + "$");
}

function walkDir(dir, out, depth = 0) {
  if (depth > 25) return;
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of entries) {
    if (e.name === "node_modules" || e.name === ".git") continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkDir(full, out, depth + 1);
    else if (e.isFile()) out.push(full);
  }
}

/**
 * Resolve spec-path: a file, a directory (all *.json/*.yaml/*.yml inside), or a glob.
 * Returns sorted absolute file paths.
 */
export function resolveSpecPaths(specPath, cwd = process.cwd()) {
  const raw = String(specPath || "").trim();
  if (!raw) throw new Error("spec-path is required");
  const abs = path.resolve(cwd, raw);
  if (!hasGlob(raw)) {
    if (!fs.existsSync(abs)) throw new Error(`spec-path not found: ${raw}`);
    const st = fs.statSync(abs);
    if (st.isFile()) return [abs];
    if (st.isDirectory()) {
      const all = [];
      walkDir(abs, all);
      const files = all.filter((f) => /\.(json|ya?ml)$/i.test(f)).sort();
      if (!files.length) throw new Error(`No .json/.yaml/.yml specs found in directory ${raw}`);
      return files;
    }
  }
  // glob: find static prefix directory
  const norm = raw.replace(/\\/g, "/");
  const idx = norm.search(GLOB_CHARS);
  const prefix = norm.slice(0, idx);
  const baseDir = path.resolve(cwd, prefix.endsWith("/") ? prefix : path.dirname(prefix) || ".");
  if (!fs.existsSync(baseDir)) throw new Error(`spec-path glob base not found: ${raw}`);
  const all = [];
  walkDir(baseDir, all);
  const re = globToRegExp(path.isAbsolute(norm) ? norm : norm.replace(/^\.\//, ""));
  const files = all.filter((f) => {
    const rel = path.isAbsolute(norm)
      ? f.replace(/\\/g, "/")
      : path.relative(cwd, f).replace(/\\/g, "/");
    return re.test(rel) || re.test("./" + rel);
  }).sort();
  if (!files.length) throw new Error(`spec-path glob matched no files: ${raw}`);
  return files;
}

function git(args, cwd) {
  const r = spawnSync("git", args, { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.error) throw new Error(`git ${args[0]} failed: ${r.error.message}`);
  return r;
}

export function assertSafeRef(ref) {
  const r = String(ref || "").trim();
  if (!r) throw new Error("base-ref is empty");
  if (r.startsWith("-") || /[\s~^:?*\[\\]/.test(r) || r.includes("..")) {
    throw new Error(`Invalid base-ref: ${JSON.stringify(ref)}`);
  }
  return r;
}

/** Read a file's content at a git ref. Returns null if the file does not exist at that ref. */
export function readFileAtRef(file, ref, cwd = process.cwd()) {
  const safe = assertSafeRef(ref);
  const top = git(["rev-parse", "--show-toplevel"], cwd);
  if (top.status !== 0) throw new Error(`base-ref requires a git repository: ${(top.stderr || "").trim()}`);
  const root = top.stdout.trim();
  const verify = git(["rev-parse", "--verify", "--quiet", `${safe}^{commit}`], root);
  if (verify.status !== 0) throw new Error(`base-ref not found: ${ref}`);
  const rel = path.relative(root, path.resolve(file)).replace(/\\/g, "/");
  if (rel.startsWith("..")) throw new Error(`Spec ${file} is outside the git repository`);
  const show = git(["show", `${safe}:${rel}`], root);
  if (show.status !== 0) return null;
  return { text: show.stdout, rel };
}

/** Resolve a local JSON pointer $ref (and OpenAPI 3.1 $ref siblings). External refs are left as-is. */
export function resolveRef(doc, node, depth = 0) {
  let cur = node;
  let d = depth;
  const seen = new Set();
  while (cur && typeof cur === "object" && !Array.isArray(cur) && typeof cur.$ref === "string" && d < 50) {
    const ref = cur.$ref;
    if (!ref.startsWith("#/") || seen.has(ref)) break;
    seen.add(ref);
    let target = doc;
    for (const part of ref.slice(2).split("/").map(unescapePointer)) {
      if (target == null || typeof target !== "object") { target = undefined; break; }
      target = target[part];
    }
    if (target === undefined) break;
    const siblings = Object.keys(cur).filter((k) => k !== "$ref");
    if (siblings.length && target && typeof target === "object" && !Array.isArray(target)) {
      const merged = { ...target };
      for (const k of siblings) merged[k] = cur[k];
      cur = merged;
    } else cur = target;
    d++;
  }
  return cur;
}

/** Pointer of a local $ref target, or null. */
export function refPointer(node) {
  if (node && typeof node === "object" && typeof node.$ref === "string" && node.$ref.startsWith("#/")) return node.$ref.slice(1);
  return null;
}
