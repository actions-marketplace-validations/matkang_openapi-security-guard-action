var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.mjs
var main_exports = {};
__export(main_exports, {
  annotate: () => annotate,
  appendSummary: () => appendSummary,
  run: () => run,
  setOutput: () => setOutput
});
module.exports = __toCommonJS(main_exports);
var import_node_fs2 = __toESM(require("node:fs"), 1);
var import_node_path3 = __toESM(require("node:path"), 1);

// src/loader.mjs
var import_node_fs = __toESM(require("node:fs"), 1);
var import_node_path = __toESM(require("node:path"), 1);
var import_node_child_process = require("node:child_process");

// node_modules/js-yaml/dist/js-yaml.mjs
function getDefaultExportFromCjs(x) {
  return x && x.__esModule && Object.prototype.hasOwnProperty.call(x, "default") ? x["default"] : x;
}
var jsYaml = {};
var loader = {};
var common = {};
var hasRequiredCommon;
function requireCommon() {
  if (hasRequiredCommon) return common;
  hasRequiredCommon = 1;
  function isNothing(subject) {
    return typeof subject === "undefined" || subject === null;
  }
  function isObject(subject) {
    return typeof subject === "object" && subject !== null;
  }
  function toArray(sequence) {
    if (Array.isArray(sequence)) return sequence;
    else if (isNothing(sequence)) return [];
    return [sequence];
  }
  function extend(target, source) {
    if (source) {
      const sourceKeys = Object.keys(source);
      for (let index = 0, length = sourceKeys.length; index < length; index += 1) {
        const key = sourceKeys[index];
        target[key] = source[key];
      }
    }
    return target;
  }
  function repeat(string, count) {
    let result = "";
    for (let cycle = 0; cycle < count; cycle += 1) {
      result += string;
    }
    return result;
  }
  function isNegativeZero(number) {
    return number === 0 && Number.NEGATIVE_INFINITY === 1 / number;
  }
  common.isNothing = isNothing;
  common.isObject = isObject;
  common.toArray = toArray;
  common.repeat = repeat;
  common.isNegativeZero = isNegativeZero;
  common.extend = extend;
  return common;
}
var exception;
var hasRequiredException;
function requireException() {
  if (hasRequiredException) return exception;
  hasRequiredException = 1;
  function formatError(exception2, compact) {
    let where = "";
    const message = exception2.reason || "(unknown reason)";
    if (!exception2.mark) return message;
    if (exception2.mark.name) {
      where += 'in "' + exception2.mark.name + '" ';
    }
    where += "(" + (exception2.mark.line + 1) + ":" + (exception2.mark.column + 1) + ")";
    if (!compact && exception2.mark.snippet) {
      where += "\n\n" + exception2.mark.snippet;
    }
    return message + " " + where;
  }
  function YAMLException2(reason, mark) {
    Error.call(this);
    this.name = "YAMLException";
    this.reason = reason;
    this.mark = mark;
    this.message = formatError(this, false);
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    } else {
      this.stack = new Error().stack || "";
    }
  }
  YAMLException2.prototype = Object.create(Error.prototype);
  YAMLException2.prototype.constructor = YAMLException2;
  YAMLException2.prototype.toString = function toString(compact) {
    return this.name + ": " + formatError(this, compact);
  };
  exception = YAMLException2;
  return exception;
}
var snippet;
var hasRequiredSnippet;
function requireSnippet() {
  if (hasRequiredSnippet) return snippet;
  hasRequiredSnippet = 1;
  const common2 = requireCommon();
  function getLine(buffer, lineStart, lineEnd, position, maxLineLength) {
    let head = "";
    let tail = "";
    const maxHalfLength = Math.floor(maxLineLength / 2) - 1;
    if (position - lineStart > maxHalfLength) {
      head = " ... ";
      lineStart = position - maxHalfLength + head.length;
    }
    if (lineEnd - position > maxHalfLength) {
      tail = " ...";
      lineEnd = position + maxHalfLength - tail.length;
    }
    return {
      str: head + buffer.slice(lineStart, lineEnd).replace(/\t/g, "\u2192") + tail,
      pos: position - lineStart + head.length
      // relative position
    };
  }
  function padStart(string, max) {
    return common2.repeat(" ", max - string.length) + string;
  }
  function makeSnippet(mark, options) {
    options = Object.create(options || null);
    if (!mark.buffer) return null;
    if (!options.maxLength) options.maxLength = 79;
    if (typeof options.indent !== "number") options.indent = 1;
    if (typeof options.linesBefore !== "number") options.linesBefore = 3;
    if (typeof options.linesAfter !== "number") options.linesAfter = 2;
    const re = /\r?\n|\r|\0/g;
    const lineStarts = [0];
    const lineEnds = [];
    let match;
    let foundLineNo = -1;
    while (match = re.exec(mark.buffer)) {
      lineEnds.push(match.index);
      lineStarts.push(match.index + match[0].length);
      if (mark.position <= match.index && foundLineNo < 0) {
        foundLineNo = lineStarts.length - 2;
      }
    }
    if (foundLineNo < 0) foundLineNo = lineStarts.length - 1;
    let result = "";
    const lineNoLength = Math.min(mark.line + options.linesAfter, lineEnds.length).toString().length;
    const maxLineLength = options.maxLength - (options.indent + lineNoLength + 3);
    for (let i = 1; i <= options.linesBefore; i++) {
      if (foundLineNo - i < 0) break;
      const line2 = getLine(
        mark.buffer,
        lineStarts[foundLineNo - i],
        lineEnds[foundLineNo - i],
        mark.position - (lineStarts[foundLineNo] - lineStarts[foundLineNo - i]),
        maxLineLength
      );
      result = common2.repeat(" ", options.indent) + padStart((mark.line - i + 1).toString(), lineNoLength) + " | " + line2.str + "\n" + result;
    }
    const line = getLine(mark.buffer, lineStarts[foundLineNo], lineEnds[foundLineNo], mark.position, maxLineLength);
    result += common2.repeat(" ", options.indent) + padStart((mark.line + 1).toString(), lineNoLength) + " | " + line.str + "\n";
    result += common2.repeat("-", options.indent + lineNoLength + 3 + line.pos) + "^\n";
    for (let i = 1; i <= options.linesAfter; i++) {
      if (foundLineNo + i >= lineEnds.length) break;
      const line2 = getLine(
        mark.buffer,
        lineStarts[foundLineNo + i],
        lineEnds[foundLineNo + i],
        mark.position - (lineStarts[foundLineNo] - lineStarts[foundLineNo + i]),
        maxLineLength
      );
      result += common2.repeat(" ", options.indent) + padStart((mark.line + i + 1).toString(), lineNoLength) + " | " + line2.str + "\n";
    }
    return result.replace(/\n$/, "");
  }
  snippet = makeSnippet;
  return snippet;
}
var type;
var hasRequiredType;
function requireType() {
  if (hasRequiredType) return type;
  hasRequiredType = 1;
  const YAMLException2 = requireException();
  const TYPE_CONSTRUCTOR_OPTIONS = [
    "kind",
    "multi",
    "resolve",
    "construct",
    "instanceOf",
    "predicate",
    "represent",
    "representName",
    "defaultStyle",
    "styleAliases"
  ];
  const YAML_NODE_KINDS = [
    "scalar",
    "sequence",
    "mapping"
  ];
  function compileStyleAliases(map2) {
    const result = {};
    if (map2 !== null) {
      Object.keys(map2).forEach(function(style) {
        map2[style].forEach(function(alias) {
          result[String(alias)] = style;
        });
      });
    }
    return result;
  }
  function Type2(tag, options) {
    options = options || {};
    Object.keys(options).forEach(function(name) {
      if (TYPE_CONSTRUCTOR_OPTIONS.indexOf(name) === -1) {
        throw new YAMLException2('Unknown option "' + name + '" is met in definition of "' + tag + '" YAML type.');
      }
    });
    this.options = options;
    this.tag = tag;
    this.kind = options["kind"] || null;
    this.resolve = options["resolve"] || function() {
      return true;
    };
    this.construct = options["construct"] || function(data) {
      return data;
    };
    this.instanceOf = options["instanceOf"] || null;
    this.predicate = options["predicate"] || null;
    this.represent = options["represent"] || null;
    this.representName = options["representName"] || null;
    this.defaultStyle = options["defaultStyle"] || null;
    this.multi = options["multi"] || false;
    this.styleAliases = compileStyleAliases(options["styleAliases"] || null);
    if (YAML_NODE_KINDS.indexOf(this.kind) === -1) {
      throw new YAMLException2('Unknown kind "' + this.kind + '" is specified for "' + tag + '" YAML type.');
    }
  }
  type = Type2;
  return type;
}
var schema;
var hasRequiredSchema;
function requireSchema() {
  if (hasRequiredSchema) return schema;
  hasRequiredSchema = 1;
  const YAMLException2 = requireException();
  const Type2 = requireType();
  function compileList(schema2, name) {
    const result = [];
    schema2[name].forEach(function(currentType) {
      let newIndex = result.length;
      result.forEach(function(previousType, previousIndex) {
        if (previousType.tag === currentType.tag && previousType.kind === currentType.kind && previousType.multi === currentType.multi) {
          newIndex = previousIndex;
        }
      });
      result[newIndex] = currentType;
    });
    return result;
  }
  function compileMap() {
    const result = {
      scalar: {},
      sequence: {},
      mapping: {},
      fallback: {},
      multi: {
        scalar: [],
        sequence: [],
        mapping: [],
        fallback: []
      }
    };
    function collectType(type2) {
      if (type2.multi) {
        result.multi[type2.kind].push(type2);
        result.multi["fallback"].push(type2);
      } else {
        result[type2.kind][type2.tag] = result["fallback"][type2.tag] = type2;
      }
    }
    for (let index = 0, length = arguments.length; index < length; index += 1) {
      arguments[index].forEach(collectType);
    }
    return result;
  }
  function Schema2(definition) {
    return this.extend(definition);
  }
  Schema2.prototype.extend = function extend(definition) {
    let implicit = [];
    let explicit = [];
    if (definition instanceof Type2) {
      explicit.push(definition);
    } else if (Array.isArray(definition)) {
      explicit = explicit.concat(definition);
    } else if (definition && (Array.isArray(definition.implicit) || Array.isArray(definition.explicit))) {
      if (definition.implicit) implicit = implicit.concat(definition.implicit);
      if (definition.explicit) explicit = explicit.concat(definition.explicit);
    } else {
      throw new YAMLException2("Schema.extend argument should be a Type, [ Type ], or a schema definition ({ implicit: [...], explicit: [...] })");
    }
    implicit.forEach(function(type2) {
      if (!(type2 instanceof Type2)) {
        throw new YAMLException2("Specified list of YAML types (or a single Type object) contains a non-Type object.");
      }
      if (type2.loadKind && type2.loadKind !== "scalar") {
        throw new YAMLException2("There is a non-scalar type in the implicit list of a schema. Implicit resolving of such types is not supported.");
      }
      if (type2.multi) {
        throw new YAMLException2("There is a multi type in the implicit list of a schema. Multi tags can only be listed as explicit.");
      }
    });
    explicit.forEach(function(type2) {
      if (!(type2 instanceof Type2)) {
        throw new YAMLException2("Specified list of YAML types (or a single Type object) contains a non-Type object.");
      }
    });
    const result = Object.create(Schema2.prototype);
    result.implicit = (this.implicit || []).concat(implicit);
    result.explicit = (this.explicit || []).concat(explicit);
    result.compiledImplicit = compileList(result, "implicit");
    result.compiledExplicit = compileList(result, "explicit");
    result.compiledTypeMap = compileMap(result.compiledImplicit, result.compiledExplicit);
    return result;
  };
  schema = Schema2;
  return schema;
}
var str;
var hasRequiredStr;
function requireStr() {
  if (hasRequiredStr) return str;
  hasRequiredStr = 1;
  const Type2 = requireType();
  str = new Type2("tag:yaml.org,2002:str", {
    kind: "scalar",
    construct: function(data) {
      return data !== null ? data : "";
    }
  });
  return str;
}
var seq;
var hasRequiredSeq;
function requireSeq() {
  if (hasRequiredSeq) return seq;
  hasRequiredSeq = 1;
  const Type2 = requireType();
  seq = new Type2("tag:yaml.org,2002:seq", {
    kind: "sequence",
    construct: function(data) {
      return data !== null ? data : [];
    }
  });
  return seq;
}
var map;
var hasRequiredMap;
function requireMap() {
  if (hasRequiredMap) return map;
  hasRequiredMap = 1;
  const Type2 = requireType();
  map = new Type2("tag:yaml.org,2002:map", {
    kind: "mapping",
    construct: function(data) {
      return data !== null ? data : {};
    }
  });
  return map;
}
var failsafe;
var hasRequiredFailsafe;
function requireFailsafe() {
  if (hasRequiredFailsafe) return failsafe;
  hasRequiredFailsafe = 1;
  const Schema2 = requireSchema();
  failsafe = new Schema2({
    explicit: [
      requireStr(),
      requireSeq(),
      requireMap()
    ]
  });
  return failsafe;
}
var _null;
var hasRequired_null;
function require_null() {
  if (hasRequired_null) return _null;
  hasRequired_null = 1;
  const Type2 = requireType();
  function resolveYamlNull(data) {
    if (data === null) return true;
    const max = data.length;
    return max === 1 && data === "~" || max === 4 && (data === "null" || data === "Null" || data === "NULL");
  }
  function constructYamlNull() {
    return null;
  }
  function isNull(object) {
    return object === null;
  }
  _null = new Type2("tag:yaml.org,2002:null", {
    kind: "scalar",
    resolve: resolveYamlNull,
    construct: constructYamlNull,
    predicate: isNull,
    represent: {
      canonical: function() {
        return "~";
      },
      lowercase: function() {
        return "null";
      },
      uppercase: function() {
        return "NULL";
      },
      camelcase: function() {
        return "Null";
      },
      empty: function() {
        return "";
      }
    },
    defaultStyle: "lowercase"
  });
  return _null;
}
var bool;
var hasRequiredBool;
function requireBool() {
  if (hasRequiredBool) return bool;
  hasRequiredBool = 1;
  const Type2 = requireType();
  function resolveYamlBoolean(data) {
    if (data === null) return false;
    const max = data.length;
    return max === 4 && (data === "true" || data === "True" || data === "TRUE") || max === 5 && (data === "false" || data === "False" || data === "FALSE");
  }
  function constructYamlBoolean(data) {
    return data === "true" || data === "True" || data === "TRUE";
  }
  function isBoolean(object) {
    return Object.prototype.toString.call(object) === "[object Boolean]";
  }
  bool = new Type2("tag:yaml.org,2002:bool", {
    kind: "scalar",
    resolve: resolveYamlBoolean,
    construct: constructYamlBoolean,
    predicate: isBoolean,
    represent: {
      lowercase: function(object) {
        return object ? "true" : "false";
      },
      uppercase: function(object) {
        return object ? "TRUE" : "FALSE";
      },
      camelcase: function(object) {
        return object ? "True" : "False";
      }
    },
    defaultStyle: "lowercase"
  });
  return bool;
}
var int;
var hasRequiredInt;
function requireInt() {
  if (hasRequiredInt) return int;
  hasRequiredInt = 1;
  const common2 = requireCommon();
  const Type2 = requireType();
  function isHexCode(c) {
    return c >= 48 && c <= 57 || c >= 65 && c <= 70 || c >= 97 && c <= 102;
  }
  function isOctCode(c) {
    return c >= 48 && c <= 55;
  }
  function isDecCode(c) {
    return c >= 48 && c <= 57;
  }
  function resolveYamlInteger(data) {
    if (data === null) return false;
    const max = data.length;
    let index = 0;
    let hasDigits = false;
    if (!max) return false;
    let ch = data[index];
    if (ch === "-" || ch === "+") {
      ch = data[++index];
    }
    if (ch === "0") {
      if (index + 1 === max) return true;
      ch = data[++index];
      if (ch === "b") {
        index++;
        for (; index < max; index++) {
          ch = data[index];
          if (ch !== "0" && ch !== "1") return false;
          hasDigits = true;
        }
        return hasDigits && isFinite(parseYamlInteger(data));
      }
      if (ch === "x") {
        index++;
        for (; index < max; index++) {
          if (!isHexCode(data.charCodeAt(index))) return false;
          hasDigits = true;
        }
        return hasDigits && isFinite(parseYamlInteger(data));
      }
      if (ch === "o") {
        index++;
        for (; index < max; index++) {
          if (!isOctCode(data.charCodeAt(index))) return false;
          hasDigits = true;
        }
        return hasDigits && isFinite(parseYamlInteger(data));
      }
    }
    for (; index < max; index++) {
      if (!isDecCode(data.charCodeAt(index))) {
        return false;
      }
      hasDigits = true;
    }
    if (!hasDigits) return false;
    return isFinite(parseYamlInteger(data));
  }
  function parseYamlInteger(data) {
    let value = data;
    let sign = 1;
    let ch = value[0];
    if (ch === "-" || ch === "+") {
      if (ch === "-") sign = -1;
      value = value.slice(1);
      ch = value[0];
    }
    if (value === "0") return 0;
    if (ch === "0") {
      if (value[1] === "b") return sign * parseInt(value.slice(2), 2);
      if (value[1] === "x") return sign * parseInt(value.slice(2), 16);
      if (value[1] === "o") return sign * parseInt(value.slice(2), 8);
    }
    return sign * parseInt(value, 10);
  }
  function constructYamlInteger(data) {
    return parseYamlInteger(data);
  }
  function isInteger(object) {
    return Object.prototype.toString.call(object) === "[object Number]" && (object % 1 === 0 && !common2.isNegativeZero(object));
  }
  int = new Type2("tag:yaml.org,2002:int", {
    kind: "scalar",
    resolve: resolveYamlInteger,
    construct: constructYamlInteger,
    predicate: isInteger,
    represent: {
      binary: function(obj) {
        return obj >= 0 ? "0b" + obj.toString(2) : "-0b" + obj.toString(2).slice(1);
      },
      octal: function(obj) {
        return obj >= 0 ? "0o" + obj.toString(8) : "-0o" + obj.toString(8).slice(1);
      },
      decimal: function(obj) {
        return obj.toString(10);
      },
      hexadecimal: function(obj) {
        return obj >= 0 ? "0x" + obj.toString(16).toUpperCase() : "-0x" + obj.toString(16).toUpperCase().slice(1);
      }
    },
    defaultStyle: "decimal",
    styleAliases: {
      binary: [2, "bin"],
      octal: [8, "oct"],
      decimal: [10, "dec"],
      hexadecimal: [16, "hex"]
    }
  });
  return int;
}
var float;
var hasRequiredFloat;
function requireFloat() {
  if (hasRequiredFloat) return float;
  hasRequiredFloat = 1;
  const common2 = requireCommon();
  const Type2 = requireType();
  const YAML_FLOAT_PATTERN = new RegExp(
    // 2.5e4, 2.5 and integers
    "^(?:[-+]?(?:[0-9]+)(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$"
  );
  const YAML_FLOAT_SPECIAL_PATTERN = new RegExp(
    "^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$"
  );
  function resolveYamlFloat(data) {
    if (data === null) return false;
    if (!YAML_FLOAT_PATTERN.test(data)) {
      return false;
    }
    if (isFinite(parseFloat(data, 10))) {
      return true;
    }
    return YAML_FLOAT_SPECIAL_PATTERN.test(data);
  }
  function constructYamlFloat(data) {
    let value = data.toLowerCase();
    const sign = value[0] === "-" ? -1 : 1;
    if ("+-".indexOf(value[0]) >= 0) {
      value = value.slice(1);
    }
    if (value === ".inf") {
      return sign === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
    } else if (value === ".nan") {
      return NaN;
    }
    return sign * parseFloat(value, 10);
  }
  const SCIENTIFIC_WITHOUT_DOT = /^[-+]?[0-9]+e/;
  function representYamlFloat(object, style) {
    if (isNaN(object)) {
      switch (style) {
        case "lowercase":
          return ".nan";
        case "uppercase":
          return ".NAN";
        case "camelcase":
          return ".NaN";
      }
    } else if (Number.POSITIVE_INFINITY === object) {
      switch (style) {
        case "lowercase":
          return ".inf";
        case "uppercase":
          return ".INF";
        case "camelcase":
          return ".Inf";
      }
    } else if (Number.NEGATIVE_INFINITY === object) {
      switch (style) {
        case "lowercase":
          return "-.inf";
        case "uppercase":
          return "-.INF";
        case "camelcase":
          return "-.Inf";
      }
    } else if (common2.isNegativeZero(object)) {
      return "-0.0";
    }
    const res = object.toString(10);
    return SCIENTIFIC_WITHOUT_DOT.test(res) ? res.replace("e", ".e") : res;
  }
  function isFloat(object) {
    return Object.prototype.toString.call(object) === "[object Number]" && (object % 1 !== 0 || common2.isNegativeZero(object));
  }
  float = new Type2("tag:yaml.org,2002:float", {
    kind: "scalar",
    resolve: resolveYamlFloat,
    construct: constructYamlFloat,
    predicate: isFloat,
    represent: representYamlFloat,
    defaultStyle: "lowercase"
  });
  return float;
}
var json;
var hasRequiredJson;
function requireJson() {
  if (hasRequiredJson) return json;
  hasRequiredJson = 1;
  json = requireFailsafe().extend({
    implicit: [
      require_null(),
      requireBool(),
      requireInt(),
      requireFloat()
    ]
  });
  return json;
}
var core;
var hasRequiredCore;
function requireCore() {
  if (hasRequiredCore) return core;
  hasRequiredCore = 1;
  core = requireJson();
  return core;
}
var timestamp;
var hasRequiredTimestamp;
function requireTimestamp() {
  if (hasRequiredTimestamp) return timestamp;
  hasRequiredTimestamp = 1;
  const Type2 = requireType();
  const YAML_DATE_REGEXP = new RegExp(
    "^([0-9][0-9][0-9][0-9])-([0-9][0-9])-([0-9][0-9])$"
  );
  const YAML_TIMESTAMP_REGEXP = new RegExp(
    "^([0-9][0-9][0-9][0-9])-([0-9][0-9]?)-([0-9][0-9]?)(?:[Tt]|[ \\t]+)([0-9][0-9]?):([0-9][0-9]):([0-9][0-9])(?:\\.([0-9]*))?(?:[ \\t]*(Z|([-+])([0-9][0-9]?)(?::([0-9][0-9]))?))?$"
  );
  function resolveYamlTimestamp(data) {
    if (data === null) return false;
    if (YAML_DATE_REGEXP.exec(data) !== null) return true;
    if (YAML_TIMESTAMP_REGEXP.exec(data) !== null) return true;
    return false;
  }
  function constructYamlTimestamp(data) {
    let fraction = 0;
    let delta = null;
    let match = YAML_DATE_REGEXP.exec(data);
    if (match === null) match = YAML_TIMESTAMP_REGEXP.exec(data);
    if (match === null) throw new Error("Date resolve error");
    const year = +match[1];
    const month = +match[2] - 1;
    const day = +match[3];
    if (!match[4]) {
      return new Date(Date.UTC(year, month, day));
    }
    const hour = +match[4];
    const minute = +match[5];
    const second = +match[6];
    if (match[7]) {
      fraction = match[7].slice(0, 3);
      while (fraction.length < 3) {
        fraction += "0";
      }
      fraction = +fraction;
    }
    if (match[9]) {
      const tzHour = +match[10];
      const tzMinute = +(match[11] || 0);
      delta = (tzHour * 60 + tzMinute) * 6e4;
      if (match[9] === "-") delta = -delta;
    }
    const date = new Date(Date.UTC(year, month, day, hour, minute, second, fraction));
    if (delta) date.setTime(date.getTime() - delta);
    return date;
  }
  function representYamlTimestamp(object) {
    return object.toISOString();
  }
  timestamp = new Type2("tag:yaml.org,2002:timestamp", {
    kind: "scalar",
    resolve: resolveYamlTimestamp,
    construct: constructYamlTimestamp,
    instanceOf: Date,
    represent: representYamlTimestamp
  });
  return timestamp;
}
var merge;
var hasRequiredMerge;
function requireMerge() {
  if (hasRequiredMerge) return merge;
  hasRequiredMerge = 1;
  const Type2 = requireType();
  function resolveYamlMerge(data) {
    return data === "<<" || data === null;
  }
  merge = new Type2("tag:yaml.org,2002:merge", {
    kind: "scalar",
    resolve: resolveYamlMerge
  });
  return merge;
}
var binary;
var hasRequiredBinary;
function requireBinary() {
  if (hasRequiredBinary) return binary;
  hasRequiredBinary = 1;
  const Type2 = requireType();
  const BASE64_MAP = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=\n\r";
  function resolveYamlBinary(data) {
    if (data === null) return false;
    let bitlen = 0;
    const max = data.length;
    const map2 = BASE64_MAP;
    for (let idx = 0; idx < max; idx++) {
      const code2 = map2.indexOf(data.charAt(idx));
      if (code2 > 64) continue;
      if (code2 < 0) return false;
      bitlen += 6;
    }
    return bitlen % 8 === 0;
  }
  function constructYamlBinary(data) {
    const input = data.replace(/[\r\n=]/g, "");
    const max = input.length;
    const map2 = BASE64_MAP;
    let bits = 0;
    const result = [];
    for (let idx = 0; idx < max; idx++) {
      if (idx % 4 === 0 && idx) {
        result.push(bits >> 16 & 255);
        result.push(bits >> 8 & 255);
        result.push(bits & 255);
      }
      bits = bits << 6 | map2.indexOf(input.charAt(idx));
    }
    const tailbits = max % 4 * 6;
    if (tailbits === 0) {
      result.push(bits >> 16 & 255);
      result.push(bits >> 8 & 255);
      result.push(bits & 255);
    } else if (tailbits === 18) {
      result.push(bits >> 10 & 255);
      result.push(bits >> 2 & 255);
    } else if (tailbits === 12) {
      result.push(bits >> 4 & 255);
    }
    return new Uint8Array(result);
  }
  function representYamlBinary(object) {
    let result = "";
    let bits = 0;
    const max = object.length;
    const map2 = BASE64_MAP;
    for (let idx = 0; idx < max; idx++) {
      if (idx % 3 === 0 && idx) {
        result += map2[bits >> 18 & 63];
        result += map2[bits >> 12 & 63];
        result += map2[bits >> 6 & 63];
        result += map2[bits & 63];
      }
      bits = (bits << 8) + object[idx];
    }
    const tail = max % 3;
    if (tail === 0) {
      result += map2[bits >> 18 & 63];
      result += map2[bits >> 12 & 63];
      result += map2[bits >> 6 & 63];
      result += map2[bits & 63];
    } else if (tail === 2) {
      result += map2[bits >> 10 & 63];
      result += map2[bits >> 4 & 63];
      result += map2[bits << 2 & 63];
      result += map2[64];
    } else if (tail === 1) {
      result += map2[bits >> 2 & 63];
      result += map2[bits << 4 & 63];
      result += map2[64];
      result += map2[64];
    }
    return result;
  }
  function isBinary(obj) {
    return Object.prototype.toString.call(obj) === "[object Uint8Array]";
  }
  binary = new Type2("tag:yaml.org,2002:binary", {
    kind: "scalar",
    resolve: resolveYamlBinary,
    construct: constructYamlBinary,
    predicate: isBinary,
    represent: representYamlBinary
  });
  return binary;
}
var omap;
var hasRequiredOmap;
function requireOmap() {
  if (hasRequiredOmap) return omap;
  hasRequiredOmap = 1;
  const Type2 = requireType();
  const _hasOwnProperty = Object.prototype.hasOwnProperty;
  const _toString = Object.prototype.toString;
  function resolveYamlOmap(data) {
    if (data === null) return true;
    const objectKeys = {};
    const object = data;
    for (let index = 0, length = object.length; index < length; index += 1) {
      const pair = object[index];
      let pairHasKey = false;
      if (_toString.call(pair) !== "[object Object]") return false;
      let pairKey;
      for (pairKey in pair) {
        if (_hasOwnProperty.call(pair, pairKey)) {
          if (!pairHasKey) pairHasKey = true;
          else return false;
        }
      }
      if (!pairHasKey) return false;
      if (_hasOwnProperty.call(objectKeys, pairKey)) return false;
      Object.defineProperty(objectKeys, pairKey, { value: true });
    }
    return true;
  }
  function constructYamlOmap(data) {
    return data !== null ? data : [];
  }
  omap = new Type2("tag:yaml.org,2002:omap", {
    kind: "sequence",
    resolve: resolveYamlOmap,
    construct: constructYamlOmap
  });
  return omap;
}
var pairs;
var hasRequiredPairs;
function requirePairs() {
  if (hasRequiredPairs) return pairs;
  hasRequiredPairs = 1;
  const Type2 = requireType();
  const _toString = Object.prototype.toString;
  function resolveYamlPairs(data) {
    if (data === null) return true;
    const object = data;
    const result = new Array(object.length);
    for (let index = 0, length = object.length; index < length; index += 1) {
      const pair = object[index];
      if (_toString.call(pair) !== "[object Object]") return false;
      const keys = Object.keys(pair);
      if (keys.length !== 1) return false;
      result[index] = [keys[0], pair[keys[0]]];
    }
    return true;
  }
  function constructYamlPairs(data) {
    if (data === null) return [];
    const object = data;
    const result = new Array(object.length);
    for (let index = 0, length = object.length; index < length; index += 1) {
      const pair = object[index];
      const keys = Object.keys(pair);
      result[index] = [keys[0], pair[keys[0]]];
    }
    return result;
  }
  pairs = new Type2("tag:yaml.org,2002:pairs", {
    kind: "sequence",
    resolve: resolveYamlPairs,
    construct: constructYamlPairs
  });
  return pairs;
}
var set;
var hasRequiredSet;
function requireSet() {
  if (hasRequiredSet) return set;
  hasRequiredSet = 1;
  const Type2 = requireType();
  const _hasOwnProperty = Object.prototype.hasOwnProperty;
  function resolveYamlSet(data) {
    if (data === null) return true;
    const object = data;
    for (const key in object) {
      if (_hasOwnProperty.call(object, key)) {
        if (object[key] !== null) return false;
      }
    }
    return true;
  }
  function constructYamlSet(data) {
    return data !== null ? data : {};
  }
  set = new Type2("tag:yaml.org,2002:set", {
    kind: "mapping",
    resolve: resolveYamlSet,
    construct: constructYamlSet
  });
  return set;
}
var _default;
var hasRequired_default;
function require_default() {
  if (hasRequired_default) return _default;
  hasRequired_default = 1;
  _default = requireCore().extend({
    implicit: [
      requireTimestamp(),
      requireMerge()
    ],
    explicit: [
      requireBinary(),
      requireOmap(),
      requirePairs(),
      requireSet()
    ]
  });
  return _default;
}
var hasRequiredLoader;
function requireLoader() {
  if (hasRequiredLoader) return loader;
  hasRequiredLoader = 1;
  const common2 = requireCommon();
  const YAMLException2 = requireException();
  const makeSnippet = requireSnippet();
  const DEFAULT_SCHEMA2 = require_default();
  const _hasOwnProperty = Object.prototype.hasOwnProperty;
  const CONTEXT_FLOW_IN = 1;
  const CONTEXT_FLOW_OUT = 2;
  const CONTEXT_BLOCK_IN = 3;
  const CONTEXT_BLOCK_OUT = 4;
  const CHOMPING_CLIP = 1;
  const CHOMPING_STRIP = 2;
  const CHOMPING_KEEP = 3;
  const MAX_SEQ_KEY_ITEMS = 20;
  const MAX_SEQ_KEY_LENGTH = 256;
  const PATTERN_NON_PRINTABLE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x84\x86-\x9F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/;
  const PATTERN_NON_ASCII_LINE_BREAKS = /[\x85\u2028\u2029]/;
  const PATTERN_FLOW_INDICATORS = /[,\[\]{}]/;
  const PATTERN_TAG_HANDLE = /^(?:!|!!|![0-9A-Za-z-]+!)$/;
  const PATTERN_TAG_URI = /^(?:!|[^,\[\]{}])(?:%[0-9a-f]{2}|[0-9a-z\-#;/?:@&=+$,_.!~*'()\[\]])*$/i;
  function _class(obj) {
    return Object.prototype.toString.call(obj);
  }
  function isEol(c) {
    return c === 10 || c === 13;
  }
  function isWhiteSpace(c) {
    return c === 9 || c === 32;
  }
  function isWsOrEol(c) {
    return c === 9 || c === 32 || c === 10 || c === 13;
  }
  function isFlowIndicator(c) {
    return c === 44 || c === 91 || c === 93 || c === 123 || c === 125;
  }
  function fromHexCode(c) {
    if (c >= 48 && c <= 57) {
      return c - 48;
    }
    const lc = c | 32;
    if (lc >= 97 && lc <= 102) {
      return lc - 97 + 10;
    }
    return -1;
  }
  function escapedHexLen(c) {
    if (c === 120) {
      return 2;
    }
    if (c === 117) {
      return 4;
    }
    if (c === 85) {
      return 8;
    }
    return 0;
  }
  function fromDecimalCode(c) {
    if (c >= 48 && c <= 57) {
      return c - 48;
    }
    return -1;
  }
  function simpleEscapeSequence(c) {
    switch (c) {
      case 48:
        return "\0";
      case 97:
        return "\x07";
      case 98:
        return "\b";
      case 116:
        return "	";
      case 9:
        return "	";
      case 110:
        return "\n";
      case 118:
        return "\v";
      case 102:
        return "\f";
      case 114:
        return "\r";
      case 101:
        return "\x1B";
      case 32:
        return " ";
      case 34:
        return '"';
      case 47:
        return "/";
      case 92:
        return "\\";
      case 78:
        return "\x85";
      case 95:
        return "\xA0";
      case 76:
        return "\u2028";
      case 80:
        return "\u2029";
      default:
        return "";
    }
  }
  function charFromCodepoint(c) {
    if (c <= 65535) {
      return String.fromCharCode(c);
    }
    return String.fromCharCode(
      (c - 65536 >> 10) + 55296,
      (c - 65536 & 1023) + 56320
    );
  }
  function setProperty(object, key, value) {
    if (key === "__proto__") {
      Object.defineProperty(object, key, {
        configurable: true,
        enumerable: true,
        writable: true,
        value
      });
    } else {
      object[key] = value;
    }
  }
  const simpleEscapeCheck = new Array(256);
  const simpleEscapeMap = new Array(256);
  for (let i = 0; i < 256; i++) {
    simpleEscapeCheck[i] = simpleEscapeSequence(i) ? 1 : 0;
    simpleEscapeMap[i] = simpleEscapeSequence(i);
  }
  function State(input, options) {
    this.input = input;
    this.filename = options["filename"] || null;
    this.schema = options["schema"] || DEFAULT_SCHEMA2;
    this.onWarning = options["onWarning"] || null;
    this.legacy = options["legacy"] || false;
    this.json = options["json"] || false;
    this.listener = options["listener"] || null;
    this.maxDepth = typeof options["maxDepth"] === "number" ? options["maxDepth"] : 100;
    this.maxTotalMergeKeys = typeof options["maxTotalMergeKeys"] === "number" ? options["maxTotalMergeKeys"] : 1e4;
    this.implicitTypes = this.schema.compiledImplicit;
    this.typeMap = this.schema.compiledTypeMap;
    this.length = input.length;
    this.position = 0;
    this.line = 0;
    this.lineStart = 0;
    this.lineIndent = 0;
    this.depth = 0;
    this.totalMergeKeys = 0;
    this.firstTabInLine = -1;
    this.documents = [];
    this.anchorMapTransactions = [];
  }
  function generateError(state, message) {
    const mark = {
      name: state.filename,
      buffer: state.input.slice(0, -1),
      // omit trailing \0
      position: state.position,
      line: state.line,
      column: state.position - state.lineStart
    };
    mark.snippet = makeSnippet(mark);
    return new YAMLException2(message, mark);
  }
  function throwError(state, message) {
    throw generateError(state, message);
  }
  function throwWarning(state, message) {
    if (state.onWarning) {
      state.onWarning.call(null, generateError(state, message));
    }
  }
  function storeAnchor(state, name, value) {
    const transactions = state.anchorMapTransactions;
    if (transactions.length !== 0) {
      const transaction = transactions[transactions.length - 1];
      if (!_hasOwnProperty.call(transaction, name)) {
        transaction[name] = {
          existed: _hasOwnProperty.call(state.anchorMap, name),
          value: state.anchorMap[name]
        };
      }
    }
    state.anchorMap[name] = value;
  }
  function beginAnchorTransaction(state) {
    state.anchorMapTransactions.push(/* @__PURE__ */ Object.create(null));
  }
  function commitAnchorTransaction(state) {
    const transaction = state.anchorMapTransactions.pop();
    const transactions = state.anchorMapTransactions;
    if (transactions.length === 0) return;
    const parent = transactions[transactions.length - 1];
    const names = Object.keys(transaction);
    for (let index = 0, length = names.length; index < length; index += 1) {
      const name = names[index];
      if (!_hasOwnProperty.call(parent, name)) {
        parent[name] = transaction[name];
      }
    }
  }
  function rollbackAnchorTransaction(state) {
    const transaction = state.anchorMapTransactions.pop();
    const names = Object.keys(transaction);
    for (let index = names.length - 1; index >= 0; index -= 1) {
      const entry = transaction[names[index]];
      if (entry.existed) {
        state.anchorMap[names[index]] = entry.value;
      } else {
        delete state.anchorMap[names[index]];
      }
    }
  }
  function snapshotState(state) {
    return {
      position: state.position,
      line: state.line,
      lineStart: state.lineStart,
      lineIndent: state.lineIndent,
      firstTabInLine: state.firstTabInLine,
      tag: state.tag,
      anchor: state.anchor,
      kind: state.kind,
      result: state.result
    };
  }
  function restoreState(state, snapshot) {
    state.position = snapshot.position;
    state.line = snapshot.line;
    state.lineStart = snapshot.lineStart;
    state.lineIndent = snapshot.lineIndent;
    state.firstTabInLine = snapshot.firstTabInLine;
    state.tag = snapshot.tag;
    state.anchor = snapshot.anchor;
    state.kind = snapshot.kind;
    state.result = snapshot.result;
  }
  const directiveHandlers = {
    YAML: function handleYamlDirective(state, name, args) {
      if (state.version !== null) {
        throwError(state, "duplication of %YAML directive");
      }
      if (args.length !== 1) {
        throwError(state, "YAML directive accepts exactly one argument");
      }
      const match = /^([0-9]+)\.([0-9]+)$/.exec(args[0]);
      if (match === null) {
        throwError(state, "ill-formed argument of the YAML directive");
      }
      const major = parseInt(match[1], 10);
      const minor = parseInt(match[2], 10);
      if (major !== 1) {
        throwError(state, "unacceptable YAML version of the document");
      }
      state.version = args[0];
      state.checkLineBreaks = minor < 2;
      if (minor !== 1 && minor !== 2) {
        throwWarning(state, "unsupported YAML version of the document");
      }
    },
    TAG: function handleTagDirective(state, name, args) {
      let prefix;
      if (args.length !== 2) {
        throwError(state, "TAG directive accepts exactly two arguments");
      }
      const handle = args[0];
      prefix = args[1];
      if (!PATTERN_TAG_HANDLE.test(handle)) {
        throwError(state, "ill-formed tag handle (first argument) of the TAG directive");
      }
      if (_hasOwnProperty.call(state.tagMap, handle)) {
        throwError(state, 'there is a previously declared suffix for "' + handle + '" tag handle');
      }
      if (!PATTERN_TAG_URI.test(prefix)) {
        throwError(state, "ill-formed tag prefix (second argument) of the TAG directive");
      }
      try {
        prefix = decodeURIComponent(prefix);
      } catch (err) {
        throwError(state, "tag prefix is malformed: " + prefix);
      }
      state.tagMap[handle] = prefix;
    }
  };
  function captureSegment(state, start, end, checkJson) {
    if (start < end) {
      const _result = state.input.slice(start, end);
      if (checkJson) {
        for (let _position = 0, _length = _result.length; _position < _length; _position += 1) {
          const _character = _result.charCodeAt(_position);
          if (!(_character === 9 || _character >= 32 && _character <= 1114111)) {
            throwError(state, "expected valid JSON character");
          }
        }
      } else if (PATTERN_NON_PRINTABLE.test(_result)) {
        throwError(state, "the stream contains non-printable characters");
      }
      state.result += _result;
    }
  }
  function chargeMergeWork(state) {
    state.totalMergeKeys++;
    if (state.maxTotalMergeKeys !== -1 && state.totalMergeKeys > state.maxTotalMergeKeys) {
      throwError(state, "merge keys exceeded maxTotalMergeKeys (" + state.maxTotalMergeKeys + ")");
    }
  }
  function mergeMappings(state, destination, source, overridableKeys) {
    if (!common2.isObject(source)) {
      throwError(state, "cannot merge mappings; the provided source object is unacceptable");
    }
    chargeMergeWork(state);
    const sourceKeys = Object.keys(source);
    for (let index = 0, quantity = sourceKeys.length; index < quantity; index += 1) {
      const key = sourceKeys[index];
      chargeMergeWork(state);
      if (!_hasOwnProperty.call(destination, key)) {
        setProperty(destination, key, source[key]);
        overridableKeys[key] = true;
      }
    }
  }
  function normalizeKey(key) {
    if (Array.isArray(key)) {
      let result = "";
      for (let index = 0; index < key.length; index++) {
        if (index === MAX_SEQ_KEY_ITEMS || result.length === MAX_SEQ_KEY_LENGTH) return result + "...";
        let item = key[index];
        if (Array.isArray(item)) return null;
        if (index > 0) result += ",";
        const remaining = MAX_SEQ_KEY_LENGTH - result.length;
        if (item === null || item === void 0) {
          item = "";
        } else if (typeof item === "object") {
          const cls = _class(item);
          if (cls === "[object Object]") item = "[object Object]";
          else if (cls === "[object Uint8Array]") item = "[Binary]";
        }
        const part = String(item);
        if (part.length > remaining) return result + part.slice(0, remaining) + "...";
        result += part;
      }
      return result;
    }
    if (typeof key === "object" && key !== null) {
      const cls = _class(key);
      if (cls === "[object Object]") return "[object Object]";
      if (cls === "[object Uint8Array]") return null;
    }
    return String(key);
  }
  function storeMappingPair(state, _result, overridableKeys, keyTag, keyNode, valueNode, startLine, startLineStart, startPos) {
    const normalizedKey = normalizeKey(keyNode);
    if (normalizedKey === null) {
      throwError(state, Array.isArray(keyNode) ? "nested arrays are not supported inside keys" : "binary keys are not supported");
    }
    keyNode = normalizedKey;
    if (_result === null) {
      _result = {};
    }
    if (keyTag === "tag:yaml.org,2002:merge") {
      if (Array.isArray(valueNode)) {
        if (valueNode.length > 100) {
          throwError(state, "abnormal merge sequence size");
        }
        for (let index = 0, quantity = valueNode.length; index < quantity; index += 1) {
          mergeMappings(state, _result, valueNode[index], overridableKeys);
        }
      } else {
        mergeMappings(state, _result, valueNode, overridableKeys);
      }
    } else {
      if (!state.json && !_hasOwnProperty.call(overridableKeys, keyNode) && _hasOwnProperty.call(_result, keyNode)) {
        state.line = startLine || state.line;
        state.lineStart = startLineStart || state.lineStart;
        state.position = startPos || state.position;
        throwError(state, "duplicated mapping key");
      }
      setProperty(_result, keyNode, valueNode);
      delete overridableKeys[keyNode];
    }
    return _result;
  }
  function readLineBreak(state) {
    const ch = state.input.charCodeAt(state.position);
    if (ch === 10) {
      state.position++;
    } else if (ch === 13) {
      state.position++;
      if (state.input.charCodeAt(state.position) === 10) {
        state.position++;
      }
    } else {
      throwError(state, "a line break is expected");
    }
    state.line += 1;
    state.lineStart = state.position;
    state.firstTabInLine = -1;
  }
  function skipSeparationSpace(state, allowComments, checkIndent) {
    let lineBreaks = 0;
    let ch = state.input.charCodeAt(state.position);
    while (ch !== 0) {
      while (isWhiteSpace(ch)) {
        if (ch === 9 && state.firstTabInLine === -1) {
          state.firstTabInLine = state.position;
        }
        ch = state.input.charCodeAt(++state.position);
      }
      if (allowComments && ch === 35) {
        do {
          ch = state.input.charCodeAt(++state.position);
        } while (ch !== 10 && ch !== 13 && ch !== 0);
      }
      if (isEol(ch)) {
        readLineBreak(state);
        ch = state.input.charCodeAt(state.position);
        lineBreaks++;
        state.lineIndent = 0;
        while (ch === 32) {
          state.lineIndent++;
          ch = state.input.charCodeAt(++state.position);
        }
      } else {
        break;
      }
    }
    if (checkIndent !== -1 && lineBreaks !== 0 && state.lineIndent < checkIndent) {
      throwWarning(state, "deficient indentation");
    }
    return lineBreaks;
  }
  function testDocumentSeparator(state) {
    let _position = state.position;
    let ch = state.input.charCodeAt(_position);
    if ((ch === 45 || ch === 46) && ch === state.input.charCodeAt(_position + 1) && ch === state.input.charCodeAt(_position + 2)) {
      _position += 3;
      ch = state.input.charCodeAt(_position);
      if (ch === 0 || isWsOrEol(ch)) {
        return true;
      }
    }
    return false;
  }
  function writeFoldedLines(state, count) {
    if (count === 1) {
      state.result += " ";
    } else if (count > 1) {
      state.result += common2.repeat("\n", count - 1);
    }
  }
  function readPlainScalar(state, nodeIndent, withinFlowCollection) {
    let captureStart;
    let captureEnd;
    let hasPendingContent;
    let _line;
    let _lineStart;
    let _lineIndent;
    const _kind = state.kind;
    const _result = state.result;
    let ch = state.input.charCodeAt(state.position);
    if (isWsOrEol(ch) || isFlowIndicator(ch) || ch === 35 || ch === 38 || ch === 42 || ch === 33 || ch === 124 || ch === 62 || ch === 39 || ch === 34 || ch === 37 || ch === 64 || ch === 96) {
      return false;
    }
    if (ch === 63 || ch === 45) {
      const following = state.input.charCodeAt(state.position + 1);
      if (isWsOrEol(following) || withinFlowCollection && isFlowIndicator(following)) {
        return false;
      }
    }
    state.kind = "scalar";
    state.result = "";
    captureStart = captureEnd = state.position;
    hasPendingContent = false;
    while (ch !== 0) {
      if (ch === 58) {
        const following = state.input.charCodeAt(state.position + 1);
        if (isWsOrEol(following) || withinFlowCollection && isFlowIndicator(following)) {
          break;
        }
      } else if (ch === 35) {
        const preceding = state.input.charCodeAt(state.position - 1);
        if (isWsOrEol(preceding)) {
          break;
        }
      } else if (state.position === state.lineStart && testDocumentSeparator(state) || withinFlowCollection && isFlowIndicator(ch)) {
        break;
      } else if (isEol(ch)) {
        _line = state.line;
        _lineStart = state.lineStart;
        _lineIndent = state.lineIndent;
        skipSeparationSpace(state, false, -1);
        if (state.lineIndent >= nodeIndent) {
          hasPendingContent = true;
          ch = state.input.charCodeAt(state.position);
          continue;
        } else {
          state.position = captureEnd;
          state.line = _line;
          state.lineStart = _lineStart;
          state.lineIndent = _lineIndent;
          break;
        }
      }
      if (hasPendingContent) {
        captureSegment(state, captureStart, captureEnd, false);
        writeFoldedLines(state, state.line - _line);
        captureStart = captureEnd = state.position;
        hasPendingContent = false;
      }
      if (!isWhiteSpace(ch)) {
        captureEnd = state.position + 1;
      }
      ch = state.input.charCodeAt(++state.position);
    }
    captureSegment(state, captureStart, captureEnd, false);
    if (state.result) {
      return true;
    }
    state.kind = _kind;
    state.result = _result;
    return false;
  }
  function readSingleQuotedScalar(state, nodeIndent) {
    let captureStart;
    let captureEnd;
    let ch = state.input.charCodeAt(state.position);
    if (ch !== 39) {
      return false;
    }
    state.kind = "scalar";
    state.result = "";
    state.position++;
    captureStart = captureEnd = state.position;
    while ((ch = state.input.charCodeAt(state.position)) !== 0) {
      if (ch === 39) {
        captureSegment(state, captureStart, state.position, true);
        ch = state.input.charCodeAt(++state.position);
        if (ch === 39) {
          captureStart = state.position;
          state.position++;
          captureEnd = state.position;
        } else {
          return true;
        }
      } else if (isEol(ch)) {
        captureSegment(state, captureStart, captureEnd, true);
        writeFoldedLines(state, skipSeparationSpace(state, false, nodeIndent));
        captureStart = captureEnd = state.position;
      } else if (state.position === state.lineStart && testDocumentSeparator(state)) {
        throwError(state, "unexpected end of the document within a single quoted scalar");
      } else {
        state.position++;
        if (!isWhiteSpace(ch)) {
          captureEnd = state.position;
        }
      }
    }
    throwError(state, "unexpected end of the stream within a single quoted scalar");
  }
  function readDoubleQuotedScalar(state, nodeIndent) {
    let captureStart;
    let captureEnd;
    let tmp;
    let ch = state.input.charCodeAt(state.position);
    if (ch !== 34) {
      return false;
    }
    state.kind = "scalar";
    state.result = "";
    state.position++;
    captureStart = captureEnd = state.position;
    while ((ch = state.input.charCodeAt(state.position)) !== 0) {
      if (ch === 34) {
        captureSegment(state, captureStart, state.position, true);
        state.position++;
        return true;
      } else if (ch === 92) {
        captureSegment(state, captureStart, state.position, true);
        ch = state.input.charCodeAt(++state.position);
        if (isEol(ch)) {
          skipSeparationSpace(state, false, nodeIndent);
        } else if (ch < 256 && simpleEscapeCheck[ch]) {
          state.result += simpleEscapeMap[ch];
          state.position++;
        } else if ((tmp = escapedHexLen(ch)) > 0) {
          let hexLength = tmp;
          let hexResult = 0;
          for (; hexLength > 0; hexLength--) {
            ch = state.input.charCodeAt(++state.position);
            if ((tmp = fromHexCode(ch)) >= 0) {
              hexResult = (hexResult << 4) + tmp;
            } else {
              throwError(state, "expected hexadecimal character");
            }
          }
          state.result += charFromCodepoint(hexResult);
          state.position++;
        } else {
          throwError(state, "unknown escape sequence");
        }
        captureStart = captureEnd = state.position;
      } else if (isEol(ch)) {
        captureSegment(state, captureStart, captureEnd, true);
        writeFoldedLines(state, skipSeparationSpace(state, false, nodeIndent));
        captureStart = captureEnd = state.position;
      } else if (state.position === state.lineStart && testDocumentSeparator(state)) {
        throwError(state, "unexpected end of the document within a double quoted scalar");
      } else {
        state.position++;
        if (!isWhiteSpace(ch)) {
          captureEnd = state.position;
        }
      }
    }
    throwError(state, "unexpected end of the stream within a double quoted scalar");
  }
  function readFlowCollection(state, nodeIndent) {
    let readNext = true;
    let _line;
    let _lineStart;
    let _pos;
    const _tag = state.tag;
    let _result;
    const _anchor = state.anchor;
    let terminator;
    let isPair;
    let isExplicitPair;
    let isMapping;
    const overridableKeys = /* @__PURE__ */ Object.create(null);
    let keyNode;
    let keyTag;
    let valueNode;
    let ch = state.input.charCodeAt(state.position);
    if (ch === 91) {
      terminator = 93;
      isMapping = false;
      _result = [];
    } else if (ch === 123) {
      terminator = 125;
      isMapping = true;
      _result = {};
    } else {
      return false;
    }
    if (state.anchor !== null) {
      storeAnchor(state, state.anchor, _result);
    }
    ch = state.input.charCodeAt(++state.position);
    while (ch !== 0) {
      skipSeparationSpace(state, true, nodeIndent);
      ch = state.input.charCodeAt(state.position);
      if (ch === terminator) {
        state.position++;
        state.tag = _tag;
        state.anchor = _anchor;
        state.kind = isMapping ? "mapping" : "sequence";
        state.result = _result;
        return true;
      } else if (!readNext) {
        throwError(state, "missed comma between flow collection entries");
      } else if (ch === 44) {
        throwError(state, "expected the node content, but found ','");
      }
      keyTag = keyNode = valueNode = null;
      isPair = isExplicitPair = false;
      if (ch === 63) {
        const following = state.input.charCodeAt(state.position + 1);
        if (isWsOrEol(following)) {
          isPair = isExplicitPair = true;
          state.position++;
          skipSeparationSpace(state, true, nodeIndent);
        }
      }
      _line = state.line;
      _lineStart = state.lineStart;
      _pos = state.position;
      composeNode(state, nodeIndent, CONTEXT_FLOW_IN, false, true);
      keyTag = state.tag;
      keyNode = state.result;
      skipSeparationSpace(state, true, nodeIndent);
      ch = state.input.charCodeAt(state.position);
      if ((isExplicitPair || state.line === _line) && ch === 58) {
        isPair = true;
        ch = state.input.charCodeAt(++state.position);
        skipSeparationSpace(state, true, nodeIndent);
        composeNode(state, nodeIndent, CONTEXT_FLOW_IN, false, true);
        valueNode = state.result;
      }
      if (isMapping) {
        storeMappingPair(state, _result, overridableKeys, keyTag, keyNode, valueNode, _line, _lineStart, _pos);
      } else if (isPair) {
        _result.push(storeMappingPair(state, null, overridableKeys, keyTag, keyNode, valueNode, _line, _lineStart, _pos));
      } else {
        _result.push(keyNode);
      }
      skipSeparationSpace(state, true, nodeIndent);
      ch = state.input.charCodeAt(state.position);
      if (ch === 44) {
        readNext = true;
        ch = state.input.charCodeAt(++state.position);
      } else {
        readNext = false;
      }
    }
    throwError(state, "unexpected end of the stream within a flow collection");
  }
  function readBlockScalar(state, nodeIndent) {
    let folding;
    let chomping = CHOMPING_CLIP;
    let didReadContent = false;
    let detectedIndent = false;
    let textIndent = nodeIndent;
    let emptyLines = 0;
    let atMoreIndented = false;
    let tmp;
    let ch = state.input.charCodeAt(state.position);
    if (ch === 124) {
      folding = false;
    } else if (ch === 62) {
      folding = true;
    } else {
      return false;
    }
    state.kind = "scalar";
    state.result = "";
    while (ch !== 0) {
      ch = state.input.charCodeAt(++state.position);
      if (ch === 43 || ch === 45) {
        if (CHOMPING_CLIP === chomping) {
          chomping = ch === 43 ? CHOMPING_KEEP : CHOMPING_STRIP;
        } else {
          throwError(state, "repeat of a chomping mode identifier");
        }
      } else if ((tmp = fromDecimalCode(ch)) >= 0) {
        if (tmp === 0) {
          throwError(state, "bad explicit indentation width of a block scalar; it cannot be less than one");
        } else if (!detectedIndent) {
          textIndent = nodeIndent + tmp - 1;
          detectedIndent = true;
        } else {
          throwError(state, "repeat of an indentation width identifier");
        }
      } else {
        break;
      }
    }
    if (isWhiteSpace(ch)) {
      do {
        ch = state.input.charCodeAt(++state.position);
      } while (isWhiteSpace(ch));
      if (ch === 35) {
        do {
          ch = state.input.charCodeAt(++state.position);
        } while (!isEol(ch) && ch !== 0);
      }
    }
    while (ch !== 0) {
      readLineBreak(state);
      state.lineIndent = 0;
      ch = state.input.charCodeAt(state.position);
      while ((!detectedIndent || state.lineIndent < textIndent) && ch === 32) {
        state.lineIndent++;
        ch = state.input.charCodeAt(++state.position);
      }
      if (!detectedIndent && state.lineIndent > textIndent) {
        textIndent = state.lineIndent;
      }
      if (isEol(ch)) {
        emptyLines++;
        continue;
      }
      if (!detectedIndent && textIndent === 0) {
        throwError(state, "missing indentation for block scalar");
      }
      if (state.lineIndent < textIndent) {
        if (chomping === CHOMPING_KEEP) {
          state.result += common2.repeat("\n", didReadContent ? 1 + emptyLines : emptyLines);
        } else if (chomping === CHOMPING_CLIP) {
          if (didReadContent) {
            state.result += "\n";
          }
        }
        break;
      }
      if (folding) {
        if (isWhiteSpace(ch)) {
          atMoreIndented = true;
          state.result += common2.repeat("\n", didReadContent ? 1 + emptyLines : emptyLines);
        } else if (atMoreIndented) {
          atMoreIndented = false;
          state.result += common2.repeat("\n", emptyLines + 1);
        } else if (emptyLines === 0) {
          if (didReadContent) {
            state.result += " ";
          }
        } else {
          state.result += common2.repeat("\n", emptyLines);
        }
      } else {
        state.result += common2.repeat("\n", didReadContent ? 1 + emptyLines : emptyLines);
      }
      didReadContent = true;
      detectedIndent = true;
      emptyLines = 0;
      const captureStart = state.position;
      while (!isEol(ch) && ch !== 0) {
        ch = state.input.charCodeAt(++state.position);
      }
      captureSegment(state, captureStart, state.position, false);
    }
    return true;
  }
  function readBlockSequence(state, nodeIndent) {
    const _tag = state.tag;
    const _anchor = state.anchor;
    const _result = [];
    let detected = false;
    if (state.firstTabInLine !== -1) return false;
    if (state.anchor !== null) {
      storeAnchor(state, state.anchor, _result);
    }
    let ch = state.input.charCodeAt(state.position);
    while (ch !== 0) {
      if (state.firstTabInLine !== -1) {
        state.position = state.firstTabInLine;
        throwError(state, "tab characters must not be used in indentation");
      }
      if (ch !== 45) {
        break;
      }
      const following = state.input.charCodeAt(state.position + 1);
      if (!isWsOrEol(following)) {
        break;
      }
      detected = true;
      state.position++;
      if (skipSeparationSpace(state, true, -1)) {
        if (state.lineIndent <= nodeIndent) {
          _result.push(null);
          ch = state.input.charCodeAt(state.position);
          continue;
        }
      }
      const _line = state.line;
      composeNode(state, nodeIndent, CONTEXT_BLOCK_IN, false, true);
      _result.push(state.result);
      skipSeparationSpace(state, true, -1);
      ch = state.input.charCodeAt(state.position);
      if ((state.line === _line || state.lineIndent > nodeIndent) && ch !== 0) {
        throwError(state, "bad indentation of a sequence entry");
      } else if (state.lineIndent < nodeIndent) {
        break;
      }
    }
    if (detected) {
      state.tag = _tag;
      state.anchor = _anchor;
      state.kind = "sequence";
      state.result = _result;
      return true;
    }
    return false;
  }
  function readBlockMapping(state, nodeIndent, flowIndent) {
    let allowCompact;
    let _keyLine;
    let _keyLineStart;
    let _keyPos;
    const _tag = state.tag;
    const _anchor = state.anchor;
    const _result = {};
    const overridableKeys = /* @__PURE__ */ Object.create(null);
    let keyTag = null;
    let keyNode = null;
    let valueNode = null;
    let atExplicitKey = false;
    let detected = false;
    if (state.firstTabInLine !== -1) return false;
    if (state.anchor !== null) {
      storeAnchor(state, state.anchor, _result);
    }
    let ch = state.input.charCodeAt(state.position);
    while (ch !== 0) {
      if (!atExplicitKey && state.firstTabInLine !== -1) {
        state.position = state.firstTabInLine;
        throwError(state, "tab characters must not be used in indentation");
      }
      const following = state.input.charCodeAt(state.position + 1);
      const _line = state.line;
      if ((ch === 63 || ch === 58) && isWsOrEol(following)) {
        if (ch === 63) {
          if (atExplicitKey) {
            storeMappingPair(state, _result, overridableKeys, keyTag, keyNode, null, _keyLine, _keyLineStart, _keyPos);
            keyTag = keyNode = valueNode = null;
          }
          detected = true;
          atExplicitKey = true;
          allowCompact = true;
        } else if (atExplicitKey) {
          atExplicitKey = false;
          allowCompact = true;
        } else {
          throwError(state, "incomplete explicit mapping pair; a key node is missed; or followed by a non-tabulated empty line");
        }
        state.position += 1;
        ch = following;
      } else {
        _keyLine = state.line;
        _keyLineStart = state.lineStart;
        _keyPos = state.position;
        if (!composeNode(state, flowIndent, CONTEXT_FLOW_OUT, false, true)) {
          break;
        }
        if (state.line === _line) {
          ch = state.input.charCodeAt(state.position);
          while (isWhiteSpace(ch)) {
            ch = state.input.charCodeAt(++state.position);
          }
          if (ch === 58) {
            ch = state.input.charCodeAt(++state.position);
            if (!isWsOrEol(ch)) {
              throwError(state, "a whitespace character is expected after the key-value separator within a block mapping");
            }
            if (atExplicitKey) {
              storeMappingPair(state, _result, overridableKeys, keyTag, keyNode, null, _keyLine, _keyLineStart, _keyPos);
              keyTag = keyNode = valueNode = null;
            }
            detected = true;
            atExplicitKey = false;
            allowCompact = false;
            keyTag = state.tag;
            keyNode = state.result;
          } else if (detected) {
            throwError(state, "can not read an implicit mapping pair; a colon is missed");
          } else {
            state.tag = _tag;
            state.anchor = _anchor;
            return true;
          }
        } else if (detected) {
          throwError(state, "can not read a block mapping entry; a multiline key may not be an implicit key");
        } else {
          state.tag = _tag;
          state.anchor = _anchor;
          return true;
        }
      }
      if (state.line === _line || state.lineIndent > nodeIndent) {
        if (atExplicitKey) {
          _keyLine = state.line;
          _keyLineStart = state.lineStart;
          _keyPos = state.position;
        }
        if (composeNode(state, nodeIndent, CONTEXT_BLOCK_OUT, true, allowCompact)) {
          if (atExplicitKey) {
            keyNode = state.result;
          } else {
            valueNode = state.result;
          }
        }
        if (!atExplicitKey) {
          storeMappingPair(state, _result, overridableKeys, keyTag, keyNode, valueNode, _keyLine, _keyLineStart, _keyPos);
          keyTag = keyNode = valueNode = null;
        }
        skipSeparationSpace(state, true, -1);
        ch = state.input.charCodeAt(state.position);
      }
      if ((state.line === _line || state.lineIndent > nodeIndent) && ch !== 0) {
        throwError(state, "bad indentation of a mapping entry");
      } else if (state.lineIndent < nodeIndent) {
        break;
      }
    }
    if (atExplicitKey) {
      storeMappingPair(state, _result, overridableKeys, keyTag, keyNode, null, _keyLine, _keyLineStart, _keyPos);
    }
    if (detected) {
      state.tag = _tag;
      state.anchor = _anchor;
      state.kind = "mapping";
      state.result = _result;
    }
    return detected;
  }
  function readTagProperty(state) {
    let isVerbatim = false;
    let isNamed = false;
    let tagHandle;
    let tagName;
    let ch = state.input.charCodeAt(state.position);
    if (ch !== 33) return false;
    if (state.tag !== null) {
      throwError(state, "duplication of a tag property");
    }
    ch = state.input.charCodeAt(++state.position);
    if (ch === 60) {
      isVerbatim = true;
      ch = state.input.charCodeAt(++state.position);
    } else if (ch === 33) {
      isNamed = true;
      tagHandle = "!!";
      ch = state.input.charCodeAt(++state.position);
    } else {
      tagHandle = "!";
    }
    let _position = state.position;
    if (isVerbatim) {
      do {
        ch = state.input.charCodeAt(++state.position);
      } while (ch !== 0 && ch !== 62);
      if (state.position < state.length) {
        tagName = state.input.slice(_position, state.position);
        ch = state.input.charCodeAt(++state.position);
      } else {
        throwError(state, "unexpected end of the stream within a verbatim tag");
      }
    } else {
      while (ch !== 0 && !isWsOrEol(ch)) {
        if (ch === 33) {
          if (!isNamed) {
            tagHandle = state.input.slice(_position - 1, state.position + 1);
            if (!PATTERN_TAG_HANDLE.test(tagHandle)) {
              throwError(state, "named tag handle cannot contain such characters");
            }
            isNamed = true;
            _position = state.position + 1;
          } else {
            throwError(state, "tag suffix cannot contain exclamation marks");
          }
        }
        ch = state.input.charCodeAt(++state.position);
      }
      tagName = state.input.slice(_position, state.position);
      if (PATTERN_FLOW_INDICATORS.test(tagName)) {
        throwError(state, "tag suffix cannot contain flow indicator characters");
      }
    }
    if (tagName && !PATTERN_TAG_URI.test(tagName)) {
      throwError(state, "tag name cannot contain such characters: " + tagName);
    }
    try {
      tagName = decodeURIComponent(tagName);
    } catch (err) {
      throwError(state, "tag name is malformed: " + tagName);
    }
    if (isVerbatim) {
      state.tag = tagName;
    } else if (_hasOwnProperty.call(state.tagMap, tagHandle)) {
      state.tag = state.tagMap[tagHandle] + tagName;
    } else if (tagHandle === "!") {
      state.tag = "!" + tagName;
    } else if (tagHandle === "!!") {
      state.tag = "tag:yaml.org,2002:" + tagName;
    } else {
      throwError(state, 'undeclared tag handle "' + tagHandle + '"');
    }
    return true;
  }
  function readAnchorProperty(state) {
    let ch = state.input.charCodeAt(state.position);
    if (ch !== 38) return false;
    if (state.anchor !== null) {
      throwError(state, "duplication of an anchor property");
    }
    ch = state.input.charCodeAt(++state.position);
    const _position = state.position;
    while (ch !== 0 && !isWsOrEol(ch) && !isFlowIndicator(ch)) {
      ch = state.input.charCodeAt(++state.position);
    }
    if (state.position === _position) {
      throwError(state, "name of an anchor node must contain at least one character");
    }
    state.anchor = state.input.slice(_position, state.position);
    return true;
  }
  function readAlias(state) {
    let ch = state.input.charCodeAt(state.position);
    if (ch !== 42) return false;
    ch = state.input.charCodeAt(++state.position);
    const _position = state.position;
    while (ch !== 0 && !isWsOrEol(ch) && !isFlowIndicator(ch)) {
      ch = state.input.charCodeAt(++state.position);
    }
    if (state.position === _position) {
      throwError(state, "name of an alias node must contain at least one character");
    }
    const alias = state.input.slice(_position, state.position);
    if (!_hasOwnProperty.call(state.anchorMap, alias)) {
      throwError(state, 'unidentified alias "' + alias + '"');
    }
    state.result = state.anchorMap[alias];
    skipSeparationSpace(state, true, -1);
    return true;
  }
  function tryReadBlockMappingFromProperty(state, propertyStart, nodeIndent, flowIndent) {
    const fallbackState = snapshotState(state);
    beginAnchorTransaction(state);
    restoreState(state, propertyStart);
    state.tag = null;
    state.anchor = null;
    state.kind = null;
    state.result = null;
    if (readBlockMapping(state, nodeIndent, flowIndent) && state.kind === "mapping") {
      commitAnchorTransaction(state);
      return true;
    }
    rollbackAnchorTransaction(state);
    restoreState(state, fallbackState);
    return false;
  }
  function composeNode(state, parentIndent, nodeContext, allowToSeek, allowCompact) {
    let allowBlockScalars;
    let allowBlockCollections;
    let indentStatus = 1;
    let atNewLine = false;
    let hasContent = false;
    let propertyStart = null;
    let type2;
    let flowIndent;
    let blockIndent;
    if (state.depth >= state.maxDepth) {
      throwError(state, "nesting exceeded maxDepth (" + state.maxDepth + ")");
    }
    state.depth += 1;
    if (state.listener !== null) {
      state.listener("open", state);
    }
    state.tag = null;
    state.anchor = null;
    state.kind = null;
    state.result = null;
    const allowBlockStyles = allowBlockScalars = allowBlockCollections = CONTEXT_BLOCK_OUT === nodeContext || CONTEXT_BLOCK_IN === nodeContext;
    if (allowToSeek) {
      if (skipSeparationSpace(state, true, -1)) {
        atNewLine = true;
        if (state.lineIndent > parentIndent) {
          indentStatus = 1;
        } else if (state.lineIndent === parentIndent) {
          indentStatus = 0;
        } else if (state.lineIndent < parentIndent) {
          indentStatus = -1;
        }
      }
    }
    if (indentStatus === 1) {
      while (true) {
        const ch = state.input.charCodeAt(state.position);
        const propertyState = snapshotState(state);
        if (atNewLine && (ch === 33 && state.tag !== null || ch === 38 && state.anchor !== null)) {
          break;
        }
        if (!readTagProperty(state) && !readAnchorProperty(state)) {
          break;
        }
        if (propertyStart === null) {
          propertyStart = propertyState;
        }
        if (skipSeparationSpace(state, true, -1)) {
          atNewLine = true;
          allowBlockCollections = allowBlockStyles;
          if (state.lineIndent > parentIndent) {
            indentStatus = 1;
          } else if (state.lineIndent === parentIndent) {
            indentStatus = 0;
          } else if (state.lineIndent < parentIndent) {
            indentStatus = -1;
          }
        } else {
          allowBlockCollections = false;
        }
      }
    }
    if (allowBlockCollections) {
      allowBlockCollections = atNewLine || allowCompact;
    }
    if (indentStatus === 1 || CONTEXT_BLOCK_OUT === nodeContext) {
      if (CONTEXT_FLOW_IN === nodeContext || CONTEXT_FLOW_OUT === nodeContext) {
        flowIndent = parentIndent;
      } else {
        flowIndent = parentIndent + 1;
      }
      blockIndent = state.position - state.lineStart;
      if (indentStatus === 1) {
        if (allowBlockCollections && (readBlockSequence(state, blockIndent) || readBlockMapping(state, blockIndent, flowIndent)) || readFlowCollection(state, flowIndent)) {
          hasContent = true;
        } else {
          const ch = state.input.charCodeAt(state.position);
          if (propertyStart !== null && allowBlockStyles && !allowBlockCollections && ch !== 124 && ch !== 62 && tryReadBlockMappingFromProperty(
            state,
            propertyStart,
            propertyStart.position - propertyStart.lineStart,
            flowIndent
          )) {
            hasContent = true;
          } else if (allowBlockScalars && readBlockScalar(state, flowIndent) || readSingleQuotedScalar(state, flowIndent) || readDoubleQuotedScalar(state, flowIndent)) {
            hasContent = true;
          } else if (readAlias(state)) {
            hasContent = true;
            if (state.tag !== null || state.anchor !== null) {
              throwError(state, "alias node should not have any properties");
            }
          } else if (readPlainScalar(state, flowIndent, CONTEXT_FLOW_IN === nodeContext)) {
            hasContent = true;
            if (state.tag === null) {
              state.tag = "?";
            }
          }
          if (state.anchor !== null) {
            storeAnchor(state, state.anchor, state.result);
          }
        }
      } else if (indentStatus === 0) {
        hasContent = allowBlockCollections && readBlockSequence(state, blockIndent);
      }
    }
    if (state.tag === null) {
      if (state.anchor !== null) {
        storeAnchor(state, state.anchor, state.result);
      }
    } else if (state.tag === "?") {
      if (state.result !== null && state.kind !== "scalar") {
        throwError(state, 'unacceptable node kind for !<?> tag; it should be "scalar", not "' + state.kind + '"');
      }
      for (let typeIndex = 0, typeQuantity = state.implicitTypes.length; typeIndex < typeQuantity; typeIndex += 1) {
        type2 = state.implicitTypes[typeIndex];
        if (type2.resolve(state.result)) {
          state.result = type2.construct(state.result);
          state.tag = type2.tag;
          if (state.anchor !== null) {
            storeAnchor(state, state.anchor, state.result);
          }
          break;
        }
      }
    } else if (state.tag !== "!") {
      if (_hasOwnProperty.call(state.typeMap[state.kind || "fallback"], state.tag)) {
        type2 = state.typeMap[state.kind || "fallback"][state.tag];
      } else {
        type2 = null;
        const typeList = state.typeMap.multi[state.kind || "fallback"];
        for (let typeIndex = 0, typeQuantity = typeList.length; typeIndex < typeQuantity; typeIndex += 1) {
          if (state.tag.slice(0, typeList[typeIndex].tag.length) === typeList[typeIndex].tag) {
            type2 = typeList[typeIndex];
            break;
          }
        }
      }
      if (!type2) {
        throwError(state, "unknown tag !<" + state.tag + ">");
      }
      if (state.result !== null && type2.kind !== state.kind) {
        throwError(state, "unacceptable node kind for !<" + state.tag + '> tag; it should be "' + type2.kind + '", not "' + state.kind + '"');
      }
      if (!type2.resolve(state.result, state.tag)) {
        throwError(state, "cannot resolve a node with !<" + state.tag + "> explicit tag");
      } else {
        state.result = type2.construct(state.result, state.tag);
        if (state.anchor !== null) {
          storeAnchor(state, state.anchor, state.result);
        }
      }
    }
    if (state.listener !== null) {
      state.listener("close", state);
    }
    state.depth -= 1;
    return state.tag !== null || state.anchor !== null || hasContent;
  }
  function readDocument(state) {
    const documentStart = state.position;
    let hasDirectives = false;
    let ch;
    state.version = null;
    state.checkLineBreaks = state.legacy;
    state.tagMap = /* @__PURE__ */ Object.create(null);
    state.anchorMap = /* @__PURE__ */ Object.create(null);
    while ((ch = state.input.charCodeAt(state.position)) !== 0) {
      skipSeparationSpace(state, true, -1);
      ch = state.input.charCodeAt(state.position);
      if (state.lineIndent > 0 || ch !== 37) {
        break;
      }
      hasDirectives = true;
      ch = state.input.charCodeAt(++state.position);
      let _position = state.position;
      while (ch !== 0 && !isWsOrEol(ch)) {
        ch = state.input.charCodeAt(++state.position);
      }
      const directiveName = state.input.slice(_position, state.position);
      const directiveArgs = [];
      if (directiveName.length < 1) {
        throwError(state, "directive name must not be less than one character in length");
      }
      while (ch !== 0) {
        while (isWhiteSpace(ch)) {
          ch = state.input.charCodeAt(++state.position);
        }
        if (ch === 35) {
          do {
            ch = state.input.charCodeAt(++state.position);
          } while (ch !== 0 && !isEol(ch));
          break;
        }
        if (isEol(ch)) break;
        _position = state.position;
        while (ch !== 0 && !isWsOrEol(ch)) {
          ch = state.input.charCodeAt(++state.position);
        }
        directiveArgs.push(state.input.slice(_position, state.position));
      }
      if (ch !== 0) readLineBreak(state);
      if (_hasOwnProperty.call(directiveHandlers, directiveName)) {
        directiveHandlers[directiveName](state, directiveName, directiveArgs);
      } else {
        throwWarning(state, 'unknown document directive "' + directiveName + '"');
      }
    }
    skipSeparationSpace(state, true, -1);
    if (state.lineIndent === 0 && state.input.charCodeAt(state.position) === 45 && state.input.charCodeAt(state.position + 1) === 45 && state.input.charCodeAt(state.position + 2) === 45) {
      state.position += 3;
      skipSeparationSpace(state, true, -1);
    } else if (hasDirectives) {
      throwError(state, "directives end mark is expected");
    }
    composeNode(state, state.lineIndent - 1, CONTEXT_BLOCK_OUT, false, true);
    skipSeparationSpace(state, true, -1);
    if (state.checkLineBreaks && PATTERN_NON_ASCII_LINE_BREAKS.test(state.input.slice(documentStart, state.position))) {
      throwWarning(state, "non-ASCII line breaks are interpreted as content");
    }
    state.documents.push(state.result);
    if (state.position === state.lineStart && testDocumentSeparator(state)) {
      if (state.input.charCodeAt(state.position) === 46) {
        state.position += 3;
        skipSeparationSpace(state, true, -1);
      }
      return;
    }
    if (state.position < state.length - 1) {
      throwError(state, "end of the stream or a document separator is expected");
    }
  }
  function loadDocuments(input, options) {
    input = String(input);
    options = options || {};
    if (input.length !== 0) {
      if (input.charCodeAt(input.length - 1) !== 10 && input.charCodeAt(input.length - 1) !== 13) {
        input += "\n";
      }
      if (input.charCodeAt(0) === 65279) {
        input = input.slice(1);
      }
    }
    const state = new State(input, options);
    const nullpos = input.indexOf("\0");
    if (nullpos !== -1) {
      state.position = nullpos;
      throwError(state, "null byte is not allowed in input");
    }
    state.input += "\0";
    while (state.input.charCodeAt(state.position) === 32) {
      state.lineIndent += 1;
      state.position += 1;
    }
    while (state.position < state.length - 1) {
      readDocument(state);
    }
    return state.documents;
  }
  function loadAll2(input, iterator, options) {
    if (iterator !== null && typeof iterator === "object" && typeof options === "undefined") {
      options = iterator;
      iterator = null;
    }
    const documents = loadDocuments(input, options);
    if (typeof iterator !== "function") {
      return documents;
    }
    for (let index = 0, length = documents.length; index < length; index += 1) {
      iterator(documents[index]);
    }
  }
  function load2(input, options) {
    const documents = loadDocuments(input, options);
    if (documents.length === 0) {
      return void 0;
    } else if (documents.length === 1) {
      return documents[0];
    }
    throw new YAMLException2("expected a single document in the stream, but found more");
  }
  loader.loadAll = loadAll2;
  loader.load = load2;
  return loader;
}
var dumper = {};
var hasRequiredDumper;
function requireDumper() {
  if (hasRequiredDumper) return dumper;
  hasRequiredDumper = 1;
  const common2 = requireCommon();
  const YAMLException2 = requireException();
  const DEFAULT_SCHEMA2 = require_default();
  const _toString = Object.prototype.toString;
  const _hasOwnProperty = Object.prototype.hasOwnProperty;
  const CHAR_BOM = 65279;
  const CHAR_TAB = 9;
  const CHAR_LINE_FEED = 10;
  const CHAR_CARRIAGE_RETURN = 13;
  const CHAR_SPACE = 32;
  const CHAR_EXCLAMATION = 33;
  const CHAR_DOUBLE_QUOTE = 34;
  const CHAR_SHARP = 35;
  const CHAR_PERCENT = 37;
  const CHAR_AMPERSAND = 38;
  const CHAR_SINGLE_QUOTE = 39;
  const CHAR_ASTERISK = 42;
  const CHAR_COMMA = 44;
  const CHAR_MINUS = 45;
  const CHAR_COLON = 58;
  const CHAR_EQUALS = 61;
  const CHAR_GREATER_THAN = 62;
  const CHAR_QUESTION = 63;
  const CHAR_COMMERCIAL_AT = 64;
  const CHAR_LEFT_SQUARE_BRACKET = 91;
  const CHAR_RIGHT_SQUARE_BRACKET = 93;
  const CHAR_GRAVE_ACCENT = 96;
  const CHAR_LEFT_CURLY_BRACKET = 123;
  const CHAR_VERTICAL_LINE = 124;
  const CHAR_RIGHT_CURLY_BRACKET = 125;
  const ESCAPE_SEQUENCES = {};
  ESCAPE_SEQUENCES[0] = "\\0";
  ESCAPE_SEQUENCES[7] = "\\a";
  ESCAPE_SEQUENCES[8] = "\\b";
  ESCAPE_SEQUENCES[9] = "\\t";
  ESCAPE_SEQUENCES[10] = "\\n";
  ESCAPE_SEQUENCES[11] = "\\v";
  ESCAPE_SEQUENCES[12] = "\\f";
  ESCAPE_SEQUENCES[13] = "\\r";
  ESCAPE_SEQUENCES[27] = "\\e";
  ESCAPE_SEQUENCES[34] = '\\"';
  ESCAPE_SEQUENCES[92] = "\\\\";
  ESCAPE_SEQUENCES[133] = "\\N";
  ESCAPE_SEQUENCES[160] = "\\_";
  ESCAPE_SEQUENCES[8232] = "\\L";
  ESCAPE_SEQUENCES[8233] = "\\P";
  const DEPRECATED_BOOLEANS_SYNTAX = [
    "y",
    "Y",
    "yes",
    "Yes",
    "YES",
    "on",
    "On",
    "ON",
    "n",
    "N",
    "no",
    "No",
    "NO",
    "off",
    "Off",
    "OFF"
  ];
  const DEPRECATED_BASE60_SYNTAX = /^[-+]?[0-9_]+(?::[0-9_]+)+(?:\.[0-9_]*)?$/;
  function compileStyleMap(schema2, map2) {
    if (map2 === null) return {};
    const result = {};
    const keys = Object.keys(map2);
    for (let index = 0, length = keys.length; index < length; index += 1) {
      let tag = keys[index];
      let style = String(map2[tag]);
      if (tag.slice(0, 2) === "!!") {
        tag = "tag:yaml.org,2002:" + tag.slice(2);
      }
      const type2 = schema2.compiledTypeMap["fallback"][tag];
      if (type2 && _hasOwnProperty.call(type2.styleAliases, style)) {
        style = type2.styleAliases[style];
      }
      result[tag] = style;
    }
    return result;
  }
  function encodeHex(character) {
    let handle;
    let length;
    const string = character.toString(16).toUpperCase();
    if (character <= 255) {
      handle = "x";
      length = 2;
    } else if (character <= 65535) {
      handle = "u";
      length = 4;
    } else if (character <= 4294967295) {
      handle = "U";
      length = 8;
    } else {
      throw new YAMLException2("code point within a string may not be greater than 0xFFFFFFFF");
    }
    return "\\" + handle + common2.repeat("0", length - string.length) + string;
  }
  const QUOTING_TYPE_SINGLE = 1;
  const QUOTING_TYPE_DOUBLE = 2;
  function State(options) {
    this.schema = options["schema"] || DEFAULT_SCHEMA2;
    this.indent = Math.max(1, options["indent"] || 2);
    this.noArrayIndent = options["noArrayIndent"] || false;
    this.skipInvalid = options["skipInvalid"] || false;
    this.flowLevel = common2.isNothing(options["flowLevel"]) ? -1 : options["flowLevel"];
    this.styleMap = compileStyleMap(this.schema, options["styles"] || null);
    this.sortKeys = options["sortKeys"] || false;
    this.lineWidth = options["lineWidth"] || 80;
    this.noRefs = options["noRefs"] || false;
    this.noCompatMode = options["noCompatMode"] || false;
    this.condenseFlow = options["condenseFlow"] || false;
    this.quotingType = options["quotingType"] === '"' ? QUOTING_TYPE_DOUBLE : QUOTING_TYPE_SINGLE;
    this.forceQuotes = options["forceQuotes"] || false;
    this.replacer = typeof options["replacer"] === "function" ? options["replacer"] : null;
    this.implicitTypes = this.schema.compiledImplicit;
    this.explicitTypes = this.schema.compiledExplicit;
    this.tag = null;
    this.result = "";
    this.duplicates = [];
    this.usedDuplicates = null;
  }
  function indentString(string, spaces) {
    const ind = common2.repeat(" ", spaces);
    let position = 0;
    let result = "";
    const length = string.length;
    while (position < length) {
      let line;
      const next = string.indexOf("\n", position);
      if (next === -1) {
        line = string.slice(position);
        position = length;
      } else {
        line = string.slice(position, next + 1);
        position = next + 1;
      }
      if (line.length && line !== "\n") result += ind;
      result += line;
    }
    return result;
  }
  function generateNextLine(state, level) {
    return "\n" + common2.repeat(" ", state.indent * level);
  }
  function testImplicitResolving(state, str2) {
    for (let index = 0, length = state.implicitTypes.length; index < length; index += 1) {
      const type2 = state.implicitTypes[index];
      if (type2.resolve(str2)) {
        return true;
      }
    }
    return false;
  }
  function isWhitespace(c) {
    return c === CHAR_SPACE || c === CHAR_TAB;
  }
  function isPrintable(c) {
    return c >= 32 && c <= 126 || c >= 161 && c <= 55295 && c !== 8232 && c !== 8233 || c >= 57344 && c <= 65533 && c !== CHAR_BOM || c >= 65536 && c <= 1114111;
  }
  function isNsCharOrWhitespace(c) {
    return isPrintable(c) && c !== CHAR_BOM && // - b-char
    c !== CHAR_CARRIAGE_RETURN && c !== CHAR_LINE_FEED;
  }
  function isPlainSafe(c, prev, inblock) {
    const cIsNsCharOrWhitespace = isNsCharOrWhitespace(c);
    const cIsNsChar = cIsNsCharOrWhitespace && !isWhitespace(c);
    return (
      // ns-plain-safe
      (inblock ? cIsNsCharOrWhitespace : cIsNsCharOrWhitespace && // - c-flow-indicator
      c !== CHAR_COMMA && c !== CHAR_LEFT_SQUARE_BRACKET && c !== CHAR_RIGHT_SQUARE_BRACKET && c !== CHAR_LEFT_CURLY_BRACKET && c !== CHAR_RIGHT_CURLY_BRACKET) && // ns-plain-char
      c !== CHAR_SHARP && // false on '#'
      !(prev === CHAR_COLON && !cIsNsChar) || // false on ': '
      isNsCharOrWhitespace(prev) && !isWhitespace(prev) && c === CHAR_SHARP || // change to true on '[^ ]#'
      prev === CHAR_COLON && cIsNsChar
    );
  }
  function isPlainSafeFirst(c) {
    return isPrintable(c) && c !== CHAR_BOM && !isWhitespace(c) && // - s-white
    // - (c-indicator ::=
    // “-” | “?” | “:” | “,” | “[” | “]” | “{” | “}”
    c !== CHAR_MINUS && c !== CHAR_QUESTION && c !== CHAR_COLON && c !== CHAR_COMMA && c !== CHAR_LEFT_SQUARE_BRACKET && c !== CHAR_RIGHT_SQUARE_BRACKET && c !== CHAR_LEFT_CURLY_BRACKET && c !== CHAR_RIGHT_CURLY_BRACKET && // | “#” | “&” | “*” | “!” | “|” | “=” | “>” | “'” | “"”
    c !== CHAR_SHARP && c !== CHAR_AMPERSAND && c !== CHAR_ASTERISK && c !== CHAR_EXCLAMATION && c !== CHAR_VERTICAL_LINE && c !== CHAR_EQUALS && c !== CHAR_GREATER_THAN && c !== CHAR_SINGLE_QUOTE && c !== CHAR_DOUBLE_QUOTE && // | “%” | “@” | “`”)
    c !== CHAR_PERCENT && c !== CHAR_COMMERCIAL_AT && c !== CHAR_GRAVE_ACCENT;
  }
  function isPlainSafeLast(c) {
    return !isWhitespace(c) && c !== CHAR_COLON;
  }
  function codePointAt(string, pos) {
    const first = string.charCodeAt(pos);
    let second;
    if (first >= 55296 && first <= 56319 && pos + 1 < string.length) {
      second = string.charCodeAt(pos + 1);
      if (second >= 56320 && second <= 57343) {
        return (first - 55296) * 1024 + second - 56320 + 65536;
      }
    }
    return first;
  }
  function needIndentIndicator(string) {
    const leadingSpaceRe = /^\n* /;
    return leadingSpaceRe.test(string);
  }
  const STYLE_PLAIN = 1;
  const STYLE_SINGLE = 2;
  const STYLE_LITERAL = 3;
  const STYLE_FOLDED = 4;
  const STYLE_DOUBLE = 5;
  function chooseScalarStyle(string, singleLineOnly, indentPerLevel, lineWidth, testAmbiguousType, quotingType, forceQuotes, inblock) {
    let i;
    let char = 0;
    let prevChar = null;
    let hasLineBreak = false;
    let hasFoldableLine = false;
    const shouldTrackWidth = lineWidth !== -1;
    let previousLineBreak = -1;
    let plain = isPlainSafeFirst(codePointAt(string, 0)) && isPlainSafeLast(codePointAt(string, string.length - 1));
    if (singleLineOnly || forceQuotes) {
      for (i = 0; i < string.length; char >= 65536 ? i += 2 : i++) {
        char = codePointAt(string, i);
        if (!isPrintable(char)) {
          return STYLE_DOUBLE;
        }
        plain = plain && isPlainSafe(char, prevChar, inblock);
        prevChar = char;
      }
    } else {
      for (i = 0; i < string.length; char >= 65536 ? i += 2 : i++) {
        char = codePointAt(string, i);
        if (char === CHAR_LINE_FEED) {
          hasLineBreak = true;
          if (shouldTrackWidth) {
            hasFoldableLine = hasFoldableLine || // Foldable line = too long, and not more-indented.
            i - previousLineBreak - 1 > lineWidth && string[previousLineBreak + 1] !== " ";
            previousLineBreak = i;
          }
        } else if (!isPrintable(char)) {
          return STYLE_DOUBLE;
        }
        plain = plain && isPlainSafe(char, prevChar, inblock);
        prevChar = char;
      }
      hasFoldableLine = hasFoldableLine || shouldTrackWidth && (i - previousLineBreak - 1 > lineWidth && string[previousLineBreak + 1] !== " ");
    }
    if (!hasLineBreak && !hasFoldableLine) {
      if (plain && !forceQuotes && !testAmbiguousType(string)) {
        return STYLE_PLAIN;
      }
      return quotingType === QUOTING_TYPE_DOUBLE ? STYLE_DOUBLE : STYLE_SINGLE;
    }
    if (indentPerLevel > 9 && needIndentIndicator(string)) {
      return STYLE_DOUBLE;
    }
    if (!forceQuotes) {
      return hasFoldableLine ? STYLE_FOLDED : STYLE_LITERAL;
    }
    return quotingType === QUOTING_TYPE_DOUBLE ? STYLE_DOUBLE : STYLE_SINGLE;
  }
  function writeScalar(state, string, level, iskey, inblock) {
    state.dump = (function() {
      if (string.length === 0) {
        return state.quotingType === QUOTING_TYPE_DOUBLE ? '""' : "''";
      }
      if (!state.noCompatMode) {
        if (DEPRECATED_BOOLEANS_SYNTAX.indexOf(string) !== -1 || DEPRECATED_BASE60_SYNTAX.test(string)) {
          return state.quotingType === QUOTING_TYPE_DOUBLE ? '"' + string + '"' : "'" + string + "'";
        }
      }
      const indent = state.indent * Math.max(1, level);
      const lineWidth = state.lineWidth === -1 ? -1 : Math.max(Math.min(state.lineWidth, 40), state.lineWidth - indent);
      const singleLineOnly = iskey || // No block styles in flow mode.
      state.flowLevel > -1 && level >= state.flowLevel;
      function testAmbiguity(string2) {
        return testImplicitResolving(state, string2);
      }
      switch (chooseScalarStyle(
        string,
        singleLineOnly,
        state.indent,
        lineWidth,
        testAmbiguity,
        state.quotingType,
        state.forceQuotes && !iskey,
        inblock
      )) {
        case STYLE_PLAIN:
          return string;
        case STYLE_SINGLE:
          return "'" + string.replace(/'/g, "''") + "'";
        case STYLE_LITERAL:
          return "|" + blockHeader(string, state.indent) + dropEndingNewline(indentString(string, indent));
        case STYLE_FOLDED:
          return ">" + blockHeader(string, state.indent) + dropEndingNewline(indentString(foldString(string, lineWidth), indent));
        case STYLE_DOUBLE:
          return '"' + escapeString(string) + '"';
        default:
          throw new YAMLException2("impossible error: invalid scalar style");
      }
    })();
  }
  function blockHeader(string, indentPerLevel) {
    const indentIndicator = needIndentIndicator(string) ? String(indentPerLevel) : "";
    const clip = string[string.length - 1] === "\n";
    const keep = clip && (string[string.length - 2] === "\n" || string === "\n");
    const chomp = keep ? "+" : clip ? "" : "-";
    return indentIndicator + chomp + "\n";
  }
  function dropEndingNewline(string) {
    return string[string.length - 1] === "\n" ? string.slice(0, -1) : string;
  }
  function foldString(string, width) {
    const lineRe = /(\n+)([^\n]*)/g;
    let result = (function() {
      let nextLF = string.indexOf("\n");
      nextLF = nextLF !== -1 ? nextLF : string.length;
      lineRe.lastIndex = nextLF;
      return foldLine(string.slice(0, nextLF), width);
    })();
    let prevMoreIndented = string[0] === "\n" || string[0] === " ";
    let moreIndented;
    let match;
    while (match = lineRe.exec(string)) {
      const prefix = match[1];
      const line = match[2];
      moreIndented = line[0] === " ";
      result += prefix + (!prevMoreIndented && !moreIndented && line !== "" ? "\n" : "") + foldLine(line, width);
      prevMoreIndented = moreIndented;
    }
    return result;
  }
  function foldLine(line, width) {
    if (line === "" || line[0] === " ") return line;
    const breakRe = / [^ ]/g;
    let match;
    let start = 0;
    let end;
    let curr = 0;
    let next = 0;
    let result = "";
    while (match = breakRe.exec(line)) {
      next = match.index;
      if (next - start > width) {
        end = curr > start ? curr : next;
        result += "\n" + line.slice(start, end);
        start = end + 1;
      }
      curr = next;
    }
    result += "\n";
    if (line.length - start > width && curr > start) {
      result += line.slice(start, curr) + "\n" + line.slice(curr + 1);
    } else {
      result += line.slice(start);
    }
    return result.slice(1);
  }
  function escapeString(string) {
    let result = "";
    let char = 0;
    for (let i = 0; i < string.length; char >= 65536 ? i += 2 : i++) {
      char = codePointAt(string, i);
      const escapeSeq = ESCAPE_SEQUENCES[char];
      if (!escapeSeq && isPrintable(char)) {
        result += string[i];
        if (char >= 65536) result += string[i + 1];
      } else {
        result += escapeSeq || encodeHex(char);
      }
    }
    return result;
  }
  function writeFlowSequence(state, level, object) {
    let _result = "";
    const _tag = state.tag;
    for (let index = 0, length = object.length; index < length; index += 1) {
      let value = object[index];
      if (state.replacer) {
        value = state.replacer.call(object, String(index), value);
      }
      if (writeNode(state, level, value, false, false) || typeof value === "undefined" && writeNode(state, level, null, false, false)) {
        if (_result !== "") _result += "," + (!state.condenseFlow ? " " : "");
        _result += state.dump;
      }
    }
    state.tag = _tag;
    state.dump = "[" + _result + "]";
  }
  function writeBlockSequence(state, level, object, compact) {
    let _result = "";
    const _tag = state.tag;
    for (let index = 0, length = object.length; index < length; index += 1) {
      let value = object[index];
      if (state.replacer) {
        value = state.replacer.call(object, String(index), value);
      }
      if (writeNode(state, level + 1, value, true, true, false, true) || typeof value === "undefined" && writeNode(state, level + 1, null, true, true, false, true)) {
        if (!compact || _result !== "") {
          _result += generateNextLine(state, level);
        }
        if (state.dump && CHAR_LINE_FEED === state.dump.charCodeAt(0)) {
          _result += "-";
        } else {
          _result += "- ";
        }
        _result += state.dump;
      }
    }
    state.tag = _tag;
    state.dump = _result || "[]";
  }
  function writeFlowMapping(state, level, object) {
    let _result = "";
    const _tag = state.tag;
    const objectKeyList = Object.keys(object);
    for (let index = 0, length = objectKeyList.length; index < length; index += 1) {
      let pairBuffer = "";
      if (_result !== "") pairBuffer += ", ";
      if (state.condenseFlow) pairBuffer += '"';
      const objectKey = objectKeyList[index];
      let objectValue = object[objectKey];
      if (state.replacer) {
        objectValue = state.replacer.call(object, objectKey, objectValue);
      }
      if (!writeNode(state, level, objectKey, false, false)) {
        continue;
      }
      if (state.dump.length > 1024) pairBuffer += "? ";
      pairBuffer += state.dump + (state.condenseFlow ? '"' : "") + ":" + (state.condenseFlow ? "" : " ");
      if (!writeNode(state, level, objectValue, false, false)) {
        continue;
      }
      pairBuffer += state.dump;
      _result += pairBuffer;
    }
    state.tag = _tag;
    state.dump = "{" + _result + "}";
  }
  function writeBlockMapping(state, level, object, compact) {
    let _result = "";
    const _tag = state.tag;
    const objectKeyList = Object.keys(object);
    if (state.sortKeys === true) {
      objectKeyList.sort();
    } else if (typeof state.sortKeys === "function") {
      objectKeyList.sort(state.sortKeys);
    } else if (state.sortKeys) {
      throw new YAMLException2("sortKeys must be a boolean or a function");
    }
    for (let index = 0, length = objectKeyList.length; index < length; index += 1) {
      let pairBuffer = "";
      if (!compact || _result !== "") {
        pairBuffer += generateNextLine(state, level);
      }
      const objectKey = objectKeyList[index];
      let objectValue = object[objectKey];
      if (state.replacer) {
        objectValue = state.replacer.call(object, objectKey, objectValue);
      }
      if (!writeNode(state, level + 1, objectKey, true, true, true)) {
        continue;
      }
      const explicitPair = state.tag !== null && state.tag !== "?" || state.dump && state.dump.length > 1024;
      if (explicitPair) {
        if (state.dump && CHAR_LINE_FEED === state.dump.charCodeAt(0)) {
          pairBuffer += "?";
        } else {
          pairBuffer += "? ";
        }
      }
      pairBuffer += state.dump;
      if (explicitPair) {
        pairBuffer += generateNextLine(state, level);
      }
      if (!writeNode(state, level + 1, objectValue, true, explicitPair)) {
        continue;
      }
      if (state.dump && CHAR_LINE_FEED === state.dump.charCodeAt(0)) {
        pairBuffer += ":";
      } else {
        pairBuffer += ": ";
      }
      pairBuffer += state.dump;
      _result += pairBuffer;
    }
    state.tag = _tag;
    state.dump = _result || "{}";
  }
  function detectType(state, object, explicit) {
    const typeList = explicit ? state.explicitTypes : state.implicitTypes;
    for (let index = 0, length = typeList.length; index < length; index += 1) {
      const type2 = typeList[index];
      if ((type2.instanceOf || type2.predicate) && (!type2.instanceOf || typeof object === "object" && object instanceof type2.instanceOf) && (!type2.predicate || type2.predicate(object))) {
        if (explicit) {
          if (type2.multi && type2.representName) {
            state.tag = type2.representName(object);
          } else {
            state.tag = type2.tag;
          }
        } else {
          state.tag = "?";
        }
        if (type2.represent) {
          const style = state.styleMap[type2.tag] || type2.defaultStyle;
          let _result;
          if (_toString.call(type2.represent) === "[object Function]") {
            _result = type2.represent(object, style);
          } else if (_hasOwnProperty.call(type2.represent, style)) {
            _result = type2.represent[style](object, style);
          } else {
            throw new YAMLException2("!<" + type2.tag + '> tag resolver accepts not "' + style + '" style');
          }
          state.dump = _result;
        }
        return true;
      }
    }
    return false;
  }
  function writeNode(state, level, object, block, compact, iskey, isblockseq) {
    state.tag = null;
    state.dump = object;
    if (!detectType(state, object, false)) {
      detectType(state, object, true);
    }
    const type2 = _toString.call(state.dump);
    const inblock = block;
    if (block) {
      block = state.flowLevel < 0 || state.flowLevel > level;
    }
    const objectOrArray = type2 === "[object Object]" || type2 === "[object Array]";
    let duplicateIndex;
    let duplicate;
    if (objectOrArray) {
      duplicateIndex = state.duplicates.indexOf(object);
      duplicate = duplicateIndex !== -1;
    }
    if (state.tag !== null && state.tag !== "?" || duplicate || state.indent !== 2 && level > 0) {
      compact = false;
    }
    if (duplicate && state.usedDuplicates[duplicateIndex]) {
      state.dump = "*ref_" + duplicateIndex;
    } else {
      if (objectOrArray && duplicate && !state.usedDuplicates[duplicateIndex]) {
        state.usedDuplicates[duplicateIndex] = true;
      }
      if (type2 === "[object Object]") {
        if (block && Object.keys(state.dump).length !== 0) {
          writeBlockMapping(state, level, state.dump, compact);
          if (duplicate) {
            state.dump = "&ref_" + duplicateIndex + state.dump;
          }
        } else {
          writeFlowMapping(state, level, state.dump);
          if (duplicate) {
            state.dump = "&ref_" + duplicateIndex + " " + state.dump;
          }
        }
      } else if (type2 === "[object Array]") {
        if (block && state.dump.length !== 0) {
          if (state.noArrayIndent && !isblockseq && level > 0) {
            writeBlockSequence(state, level - 1, state.dump, compact);
          } else {
            writeBlockSequence(state, level, state.dump, compact);
          }
          if (duplicate) {
            state.dump = "&ref_" + duplicateIndex + state.dump;
          }
        } else {
          writeFlowSequence(state, level, state.dump);
          if (duplicate) {
            state.dump = "&ref_" + duplicateIndex + " " + state.dump;
          }
        }
      } else if (type2 === "[object String]") {
        if (state.tag !== "?") {
          writeScalar(state, state.dump, level, iskey, inblock);
        }
      } else if (type2 === "[object Undefined]") {
        return false;
      } else {
        if (state.skipInvalid) return false;
        throw new YAMLException2("unacceptable kind of an object to dump " + type2);
      }
      if (state.tag !== null && state.tag !== "?") {
        let tagStr = encodeURI(
          state.tag[0] === "!" ? state.tag.slice(1) : state.tag
        ).replace(/!/g, "%21");
        if (state.tag[0] === "!") {
          tagStr = "!" + tagStr;
        } else if (tagStr.slice(0, 18) === "tag:yaml.org,2002:") {
          tagStr = "!!" + tagStr.slice(18);
        } else {
          tagStr = "!<" + tagStr + ">";
        }
        state.dump = tagStr + " " + state.dump;
      }
    }
    return true;
  }
  function getDuplicateReferences(object, state) {
    const objects = [];
    const duplicatesIndexes = [];
    inspectNode(object, objects, duplicatesIndexes);
    const length = duplicatesIndexes.length;
    for (let index = 0; index < length; index += 1) {
      state.duplicates.push(objects[duplicatesIndexes[index]]);
    }
    state.usedDuplicates = new Array(length);
  }
  function inspectNode(object, objects, duplicatesIndexes) {
    if (object !== null && typeof object === "object") {
      const index = objects.indexOf(object);
      if (index !== -1) {
        if (duplicatesIndexes.indexOf(index) === -1) {
          duplicatesIndexes.push(index);
        }
      } else {
        objects.push(object);
        if (Array.isArray(object)) {
          for (let i = 0, length = object.length; i < length; i += 1) {
            inspectNode(object[i], objects, duplicatesIndexes);
          }
        } else {
          const objectKeyList = Object.keys(object);
          for (let i = 0, length = objectKeyList.length; i < length; i += 1) {
            inspectNode(object[objectKeyList[i]], objects, duplicatesIndexes);
          }
        }
      }
    }
  }
  function dump2(input, options) {
    options = options || {};
    const state = new State(options);
    if (!state.noRefs) getDuplicateReferences(input, state);
    let value = input;
    if (state.replacer) {
      value = state.replacer.call({ "": value }, "", value);
    }
    if (writeNode(state, 0, value, true, true)) return state.dump + "\n";
    return "";
  }
  dumper.dump = dump2;
  return dumper;
}
var hasRequiredJsYaml;
function requireJsYaml() {
  if (hasRequiredJsYaml) return jsYaml;
  hasRequiredJsYaml = 1;
  const loader2 = requireLoader();
  const dumper2 = requireDumper();
  function renamed(from, to) {
    return function() {
      throw new Error("Function yaml." + from + " is removed in js-yaml 4. Use yaml." + to + " instead, which is now safe by default.");
    };
  }
  jsYaml.Type = requireType();
  jsYaml.Schema = requireSchema();
  jsYaml.FAILSAFE_SCHEMA = requireFailsafe();
  jsYaml.JSON_SCHEMA = requireJson();
  jsYaml.CORE_SCHEMA = requireCore();
  jsYaml.DEFAULT_SCHEMA = require_default();
  jsYaml.load = loader2.load;
  jsYaml.loadAll = loader2.loadAll;
  jsYaml.dump = dumper2.dump;
  jsYaml.YAMLException = requireException();
  jsYaml.types = {
    binary: requireBinary(),
    float: requireFloat(),
    map: requireMap(),
    null: require_null(),
    pairs: requirePairs(),
    set: requireSet(),
    timestamp: requireTimestamp(),
    bool: requireBool(),
    int: requireInt(),
    merge: requireMerge(),
    omap: requireOmap(),
    seq: requireSeq(),
    str: requireStr()
  };
  jsYaml.safeLoad = renamed("safeLoad", "load");
  jsYaml.safeLoadAll = renamed("safeLoadAll", "loadAll");
  jsYaml.safeDump = renamed("safeDump", "dump");
  return jsYaml;
}
var jsYamlExports = requireJsYaml();
var yaml = /* @__PURE__ */ getDefaultExportFromCjs(jsYamlExports);
var {
  Type,
  Schema,
  FAILSAFE_SCHEMA,
  JSON_SCHEMA,
  CORE_SCHEMA,
  DEFAULT_SCHEMA,
  load,
  loadAll,
  dump,
  YAMLException,
  types,
  safeLoad,
  safeLoadAll,
  safeDump
} = yaml;

// src/loader.mjs
var HTTP_METHODS = ["get", "put", "post", "delete", "options", "head", "patch", "trace"];
function escapePointer(seg) {
  return String(seg).replace(/~/g, "~0").replace(/\//g, "~1");
}
function unescapePointer(seg) {
  return String(seg).replace(/~1/g, "/").replace(/~0/g, "~");
}
function parseSpecText(text, filename = "") {
  const src = String(text).replace(/^\uFEFF/, "");
  const ext = import_node_path.default.extname(filename).toLowerCase();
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
function detectDialect(doc) {
  if (typeof doc.openapi === "string" && /^3\.0(\.\d+)?$/.test(doc.openapi)) return { dialect: "openapi-3.0", version: doc.openapi };
  if (typeof doc.openapi === "string" && /^3\.1(\.\d+)?$/.test(doc.openapi)) return { dialect: "openapi-3.1", version: doc.openapi };
  if (typeof doc.openapi === "string" && /^3\./.test(doc.openapi)) return { dialect: "openapi-3.1", version: doc.openapi };
  if (String(doc.swagger) === "2.0") return { dialect: "swagger-2.0", version: "2.0" };
  throw new Error(`Unsupported spec: expected "openapi: 3.0.x", "openapi: 3.1.x" or "swagger: 2.0" (got openapi=${JSON.stringify(doc.openapi)}, swagger=${JSON.stringify(doc.swagger)})`);
}
function loadSpecFile(file) {
  const text = import_node_fs.default.readFileSync(file, "utf8");
  const doc = parseSpecText(text, file);
  const d = detectDialect(doc);
  return { file, doc, text, ...d };
}
var GLOB_CHARS = /[*?[\]{}]/;
function hasGlob(p) {
  return GLOB_CHARS.test(p);
}
function globToRegExp(glob) {
  let re = "";
  const g = glob.replace(/\\/g, "/");
  for (let i = 0; i < g.length; i++) {
    const c = g[i];
    if (c === "*") {
      if (g[i + 1] === "*") {
        if (g[i + 2] === "/") {
          re += "(?:.*/)?";
          i += 2;
        } else {
          re += ".*";
          i += 1;
        }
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
      else {
        re += g.slice(i, end + 1);
        i = end;
      }
    } else re += c.replace(/[.+^$|()\\]/g, "\\$&");
  }
  return new RegExp("^" + re + "$");
}
function walkDir(dir, out, depth = 0) {
  if (depth > 25) return;
  let entries;
  try {
    entries = import_node_fs.default.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    if (e.name === "node_modules" || e.name === ".git") continue;
    const full = import_node_path.default.join(dir, e.name);
    if (e.isDirectory()) walkDir(full, out, depth + 1);
    else if (e.isFile()) out.push(full);
  }
}
function resolveSpecPaths(specPath, cwd = process.cwd()) {
  const raw = String(specPath || "").trim();
  if (!raw) throw new Error("spec-path is required");
  const abs = import_node_path.default.resolve(cwd, raw);
  if (!hasGlob(raw)) {
    if (!import_node_fs.default.existsSync(abs)) throw new Error(`spec-path not found: ${raw}`);
    const st = import_node_fs.default.statSync(abs);
    if (st.isFile()) return [abs];
    if (st.isDirectory()) {
      const all2 = [];
      walkDir(abs, all2);
      const files2 = all2.filter((f) => /\.(json|ya?ml)$/i.test(f)).sort();
      if (!files2.length) throw new Error(`No .json/.yaml/.yml specs found in directory ${raw}`);
      return files2;
    }
  }
  const norm = raw.replace(/\\/g, "/");
  const idx = norm.search(GLOB_CHARS);
  const prefix = norm.slice(0, idx);
  const baseDir = import_node_path.default.resolve(cwd, prefix.endsWith("/") ? prefix : import_node_path.default.dirname(prefix) || ".");
  if (!import_node_fs.default.existsSync(baseDir)) throw new Error(`spec-path glob base not found: ${raw}`);
  const all = [];
  walkDir(baseDir, all);
  const re = globToRegExp(import_node_path.default.isAbsolute(norm) ? norm : norm.replace(/^\.\//, ""));
  const files = all.filter((f) => {
    const rel = import_node_path.default.isAbsolute(norm) ? f.replace(/\\/g, "/") : import_node_path.default.relative(cwd, f).replace(/\\/g, "/");
    return re.test(rel) || re.test("./" + rel);
  }).sort();
  if (!files.length) throw new Error(`spec-path glob matched no files: ${raw}`);
  return files;
}
function git(args, cwd) {
  const r = (0, import_node_child_process.spawnSync)("git", args, { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.error) throw new Error(`git ${args[0]} failed: ${r.error.message}`);
  return r;
}
function assertSafeRef(ref) {
  const r = String(ref || "").trim();
  if (!r) throw new Error("base-ref is empty");
  if (r.startsWith("-") || /[\s~^:?*\[\\]/.test(r) || r.includes("..")) {
    throw new Error(`Invalid base-ref: ${JSON.stringify(ref)}`);
  }
  return r;
}
function readFileAtRef(file, ref, cwd = process.cwd()) {
  const safe = assertSafeRef(ref);
  const top = git(["rev-parse", "--show-toplevel"], cwd);
  if (top.status !== 0) throw new Error(`base-ref requires a git repository: ${(top.stderr || "").trim()}`);
  const root = top.stdout.trim();
  const verify = git(["rev-parse", "--verify", "--quiet", `${safe}^{commit}`], root);
  if (verify.status !== 0) throw new Error(`base-ref not found: ${ref}`);
  const rel = import_node_path.default.relative(root, import_node_path.default.resolve(file)).replace(/\\/g, "/");
  if (rel.startsWith("..")) throw new Error(`Spec ${file} is outside the git repository`);
  const show = git(["show", `${safe}:${rel}`], root);
  if (show.status !== 0) return null;
  return { text: show.stdout, rel };
}
function resolveRef(doc, node, depth = 0) {
  let cur = node;
  let d = depth;
  const seen = /* @__PURE__ */ new Set();
  while (cur && typeof cur === "object" && !Array.isArray(cur) && typeof cur.$ref === "string" && d < 50) {
    const ref = cur.$ref;
    if (!ref.startsWith("#/") || seen.has(ref)) break;
    seen.add(ref);
    let target = doc;
    for (const part of ref.slice(2).split("/").map(unescapePointer)) {
      if (target == null || typeof target !== "object") {
        target = void 0;
        break;
      }
      target = target[part];
    }
    if (target === void 0) break;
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
function refPointer(node) {
  if (node && typeof node === "object" && typeof node.$ref === "string" && node.$ref.startsWith("#/")) return node.$ref.slice(1);
  return null;
}

// src/model.mjs
var WRITE_METHODS = /* @__PURE__ */ new Set(["post", "put", "patch", "delete"]);
function isWriteMethod(m) {
  return WRITE_METHODS.has(String(m).toLowerCase());
}
function isSwagger(doc) {
  return String(doc.swagger) === "2.0";
}
function* operations(doc) {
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
function effectiveParameters(doc, ctx) {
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
  const map2 = /* @__PURE__ */ new Map();
  for (const e of out) {
    const key = String(e.param.in) + ":" + (e.param.in === "header" ? e.param.name.toLowerCase() : e.param.name);
    map2.set(key, e);
  }
  return [...map2.values()];
}
function parameterSchema(doc, param) {
  if (param.schema && typeof param.schema === "object") return { schema: param.schema, inSchema: true };
  if (param.content && typeof param.content === "object") {
    const first = Object.values(param.content)[0];
    if (first && first.schema) return { schema: first.schema, inSchema: true, content: true };
  }
  return { schema: param, inSchema: false };
}
function requestBodySchemas(doc, ctx) {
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
function responses(doc, ctx) {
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
function responseSchemas(doc, entry) {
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
function effectiveSecurity(doc, ctx) {
  if (Object.prototype.hasOwnProperty.call(ctx.op, "security")) {
    return { defined: true, requirements: ctx.op.security, pointer: ctx.pointer + "/security", level: "operation" };
  }
  if (Object.prototype.hasOwnProperty.call(doc, "security")) {
    return { defined: true, requirements: doc.security, pointer: "/security", level: "global" };
  }
  return { defined: false, requirements: null, pointer: ctx.pointer, level: "none" };
}
function securityMode(sec) {
  if (!sec.defined || !Array.isArray(sec.requirements) || sec.requirements.length === 0) return "none";
  const optional = sec.requirements.some((r) => r && typeof r === "object" && Object.keys(r).length === 0);
  return optional ? "optional" : "mandatory";
}
function securitySchemes(doc) {
  if (isSwagger(doc)) {
    const sd = doc.securityDefinitions;
    return sd && typeof sd === "object" ? { map: sd, pointer: "/securityDefinitions" } : { map: {}, pointer: "/securityDefinitions" };
  }
  const ss = doc.components && doc.components.securitySchemes;
  return ss && typeof ss === "object" ? { map: ss, pointer: "/components/securitySchemes" } : { map: {}, pointer: "/components/securitySchemes" };
}
function walkSchema(doc, schema2, pointer, visit, opts = {}) {
  const seen = /* @__PURE__ */ new Set();
  const maxDepth = opts.maxDepth || 60;
  const rec = (node, ptr, depth, propName) => {
    if (!node || typeof node !== "object" || depth > maxDepth) return;
    if (Array.isArray(node)) return;
    let target = node;
    let targetPtr = ptr;
    if (typeof node.$ref === "string") {
      const rp = refPointer(node);
      if (!rp) return;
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
  rec(schema2, pointer, 0, opts.propName);
}

// src/audit.mjs
var RULES = [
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
  { id: "OAS-SEC-016", name: "http-basic-or-plaintext-credential", severity: "medium", owasp: "API2:2023 Broken Authentication", title: "Credentials sent with HTTP Basic or plaintext scheme" }
];
var RULE_BY_ID = new Map(RULES.map((r) => [r.id, r]));
var SENSITIVE = [
  ["password"],
  ["passwd"],
  ["secret"],
  ["token"],
  ["ssn"],
  ["credit", "card"],
  ["creditcard"],
  ["private", "key"],
  ["privatekey"],
  ["api", "key"],
  ["apikey"],
  ["access", "token"],
  ["refresh", "token"]
];
function nameTokens(name) {
  return String(name).replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}
function isSensitiveName(name) {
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
function schemaTypes(schema2) {
  if (!schema2 || typeof schema2 !== "object") return [];
  if (Array.isArray(schema2.type)) return schema2.type.map(String);
  if (typeof schema2.type === "string") return [schema2.type];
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
    ...extra
  };
}
function isBoundedString(schema2) {
  if (schema2.maxLength !== void 0) return true;
  if (Array.isArray(schema2.enum) && schema2.enum.length) return true;
  if (schema2.const !== void 0) return true;
  const fmt = String(schema2.format || "").toLowerCase();
  if (["uuid", "date", "date-time", "time", "ipv4", "ipv6", "duration"].includes(fmt)) return true;
  return false;
}
function auditSpec(loaded) {
  const { doc, file } = loaded;
  const findings = [];
  const seen = /* @__PURE__ */ new Set();
  const push = (f) => {
    const key = f.ruleId + "|" + f.pointer + "|" + f.message;
    if (seen.has(key)) return;
    seen.add(key);
    findings.push(f);
  };
  const rel = file;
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
  const schemes = securitySchemes(doc);
  for (const [name, raw] of Object.entries(schemes.map)) {
    const sch = resolveRef(doc, raw);
    if (!sch || typeof sch !== "object") continue;
    const ptr = schemes.pointer + "/" + escapePointer(name);
    const type2 = String(sch.type || "").toLowerCase();
    if (type2 === "apikey" && String(sch.in || "").toLowerCase() === "query") {
      push(finding("OAS-SEC-005", rel, ptr + "/in", `Security scheme "${name}" sends an apiKey in the query string (${sch.name ? "parameter " + sch.name : "in: query"}). Query strings are recorded in access logs, proxies and browser history; send the key in a header instead.`));
    }
    if (type2 === "basic" || type2 === "http" && String(sch.scheme || "").toLowerCase() === "basic") {
      push(finding("OAS-SEC-016", rel, ptr, `Security scheme "${name}" uses HTTP Basic authentication, which transmits reusable credentials on every request. Prefer OAuth2, OpenID Connect or short-lived bearer tokens.`));
    }
    if (type2 === "oauth2") {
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
    if (typeof op.operationId !== "string" || !op.operationId.trim()) {
      push(finding("OAS-SEC-013", rel, pointer, `${label} has no operationId. Stable operationIds keep generated clients and API inventory consistent.`));
    }
    const hasDesc = typeof op.description === "string" && op.description.trim() || typeof op.summary === "string" && op.summary.trim();
    if (!hasDesc) {
      push(finding("OAS-SEC-014", rel, pointer, `${label} has no description or summary.`));
    }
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
    for (const e of effectiveParameters(doc, ctx)) {
      const param = e.param;
      if (param.in === "body") continue;
      const ps = parameterSchema(doc, param);
      const basePtr = ps.inSchema && !ps.content ? e.pointer + "/schema" : ps.content ? e.pointer + "/content" : e.pointer;
      walkSchema(doc, ps.schema, ps.content ? e.pointer + "/content" : basePtr, (schema2, ptr, meta) => {
        checkBounds(schema2, ptr, `parameter "${param.name}" of ${label}`, meta.propName);
      }, { propName: param.name });
    }
    const bodies = requestBodySchemas(doc, ctx);
    for (const b of bodies) {
      walkSchema(doc, b.schema, b.pointer, (schema2, ptr, meta) => {
        checkBounds(schema2, ptr, `request body of ${label}`, meta.propName);
        if (["post", "put", "patch"].includes(method)) checkMassAssignment(schema2, ptr, label);
      });
    }
    for (const entry of respEntries) {
      for (const rs of responseSchemas(doc, entry)) {
        walkSchema(doc, rs.schema, rs.pointer, (schema2, ptr) => {
          const props = schema2.properties;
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
  function checkBounds(schema2, ptr, where, propName) {
    const types2 = schemaTypes(schema2);
    const isArray = types2.includes("array") || !types2.length && schema2.items !== void 0;
    const isString = types2.includes("string");
    const field = propName ? ` "${propName}"` : "";
    if (isArray && schema2.maxItems === void 0) {
      push(finding("OAS-SEC-006", rel, ptr, `Array${field} in ${where} has no maxItems. Unbounded arrays allow unrestricted resource consumption.`));
    }
    if (isString && !isBoundedString(schema2)) {
      push(finding("OAS-SEC-007", rel, ptr, `String${field} in ${where} has no maxLength (and no enum/const). Set maxLength to bound input size.`));
    }
  }
  function checkMassAssignment(schema2, ptr, label) {
    const types2 = schemaTypes(schema2);
    const looksObject = types2.includes("object") || !types2.length && (schema2.properties !== void 0 || schema2.additionalProperties !== void 0);
    if (schema2.additionalProperties === true) {
      push(finding("OAS-SEC-012", rel, ptr + "/additionalProperties", `Request body of ${label} sets additionalProperties: true, so clients can inject undeclared properties (mass assignment). Set additionalProperties: false.`));
      return;
    }
    const emptyUntyped = Object.keys(schema2).filter((k) => !["description", "title", "example", "examples", "nullable", "deprecated"].includes(k)).length === 0;
    if (emptyUntyped) {
      push(finding("OAS-SEC-012", rel, ptr, `Request body of ${label} is an empty schema that accepts any JSON value (mass assignment). Declare an explicit object schema with properties and additionalProperties: false.`));
      return;
    }
    if (looksObject && schema2.properties === void 0 && schema2.additionalProperties === void 0 && !schema2.allOf && !schema2.oneOf && !schema2.anyOf) {
      push(finding("OAS-SEC-012", rel, ptr, `Request body of ${label} is an object schema without properties or additionalProperties: false, so arbitrary properties are accepted (mass assignment).`));
    }
  }
  const order = { critical: 0, high: 1, medium: 2, low: 3 };
  findings.sort((a, b) => order[a.severity] - order[b.severity] || a.ruleId.localeCompare(b.ruleId) || a.pointer.localeCompare(b.pointer));
  return findings;
}
function countBySeverity(findings) {
  const counts = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const f of findings) if (counts[f.severity] !== void 0) counts[f.severity]++;
  return counts;
}

// src/breaking.mjs
var BREAKING_RULES = [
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
  { id: "OAS-BRK-013", name: "parameter-removed", title: "Parameter removed" }
];
var BRK = new Map(BREAKING_RULES.map((r) => [r.id, r]));
function change(ruleId, file, pointer, message) {
  const r = BRK.get(ruleId);
  return { ruleId, rule: r.name, title: r.title, severity: "high", breaking: true, file, pointer, message };
}
function typesOf(schema2) {
  if (!schema2 || typeof schema2 !== "object") return [];
  let t = [];
  if (Array.isArray(schema2.type)) t = schema2.type.map(String);
  else if (typeof schema2.type === "string") t = [schema2.type];
  return t.filter((x) => x !== "null").sort();
}
function sameTypes(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}
function opIndex(doc) {
  const map2 = /* @__PURE__ */ new Map();
  const paths = /* @__PURE__ */ new Set();
  for (const ctx of operations(doc)) {
    paths.add(ctx.path);
    map2.set(ctx.method + " " + ctx.path, ctx);
  }
  if (doc.paths && typeof doc.paths === "object") for (const p of Object.keys(doc.paths)) paths.add(p);
  return { map: map2, paths };
}
function paramKey(param) {
  const name = param.in === "header" ? String(param.name).toLowerCase() : String(param.name);
  return String(param.in) + ":" + name;
}
function resolvedSchema(doc, schema2) {
  const s = resolveRef(doc, schema2);
  return s && typeof s === "object" ? s : null;
}
function compareRequest(baseDoc, curDoc, baseSchema, curSchema, curPtr, file, where, out, depth = 0, seen = /* @__PURE__ */ new Set()) {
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
  const tightenMax = [
    ["maxLength", "maximum length"],
    ["maximum", "maximum"],
    ["maxItems", "maximum items"],
    ["maxProperties", "maximum properties"]
  ];
  for (const [k, label] of tightenMax) {
    if (typeof c[k] === "number" && (typeof b[k] !== "number" || c[k] < b[k])) {
      out.push(change("OAS-BRK-009", file, curPtr + "/" + k, `${where}: request ${label} ${typeof b[k] === "number" ? "tightened from " + b[k] : "added as"} ${typeof b[k] === "number" ? " to " + c[k] : c[k]}.`));
    }
  }
  const tightenMin = [
    ["minLength", "minimum length"],
    ["minimum", "minimum"],
    ["minItems", "minimum items"]
  ];
  for (const [k, label] of tightenMin) {
    if (typeof c[k] === "number" && (typeof b[k] !== "number" || c[k] > b[k])) {
      out.push(change("OAS-BRK-009", file, curPtr + "/" + k, `${where}: request ${label} ${typeof b[k] === "number" ? "tightened from " + b[k] + " to " + c[k] : "added as " + c[k]}.`));
    }
  }
  if (typeof c.pattern === "string" && b.pattern !== c.pattern) {
    out.push(change("OAS-BRK-009", file, curPtr + "/pattern", `${where}: request pattern ${b.pattern ? "changed" : "added"} (${c.pattern}).`));
  }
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
function compareResponse(baseDoc, curDoc, baseSchema, curSchema, curPtr, file, where, out, depth = 0, seen = /* @__PURE__ */ new Set()) {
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
  for (const k of ["maxLength", "maximum", "maxItems"]) {
    if (typeof b[k] === "number" && (typeof c[k] !== "number" || c[k] > b[k])) {
      out.push(change("OAS-BRK-010", file, curPtr, `${where}: response ${k} guarantee ${typeof c[k] === "number" ? "loosened from " + b[k] + " to " + c[k] : "removed (was " + b[k] + ")"}.`));
    }
  }
  if (b.nullable === false || b.nullable === void 0) {
    const bNull = b.nullable === true || Array.isArray(b.type) && b.type.includes("null");
    const cNull = c.nullable === true || Array.isArray(c.type) && c.type.includes("null");
    if (!bNull && cNull && (bProps && Object.keys(bProps).length ? false : true)) {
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
function detectBreakingChanges(baseLoaded, curLoaded) {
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
    if (!cur.paths.has(bctx.path)) continue;
    const cctx = cur.map.get(key);
    if (!cctx) {
      out.push(change("OAS-BRK-002", file, bctx.pointer, `${label} was removed.`));
      continue;
    }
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
        const cs = resolvedSchema(curDoc, cbod.schema);
        if (cs && Array.isArray(cs.required)) {
          for (const name of cs.required) {
            out.push(change("OAS-BRK-004", file, cbod.pointer + "/required", `${label}: request body with required property "${name}" was added.`));
          }
        }
      }
    }
    const bForm = new Map(effectiveParameters(baseDoc, bctx).filter((e) => e.param.in === "formData").map((e) => [e.param.name, e]));
    for (const e of effectiveParameters(curDoc, cctx).filter((x) => x.param.in === "formData")) {
      const prev = bForm.get(e.param.name);
      if (e.param.required === true && (!prev || prev.param.required !== true)) {
        out.push(change("OAS-BRK-004", file, e.pointer, `${label}: form field "${e.param.name}" is now required.`));
      }
    }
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
    const bm = securityMode(effectiveSecurity(baseDoc, bctx));
    const cm = securityMode(effectiveSecurity(curDoc, cctx));
    if (cm === "mandatory" && bm !== "mandatory") {
      out.push(change("OAS-BRK-011", file, cctx.pointer, `${label}: security changed from ${bm} to mandatory.`));
    }
  }
  const seen = /* @__PURE__ */ new Set();
  const dedup = out.filter((c) => {
    const k = c.ruleId + "|" + c.pointer + "|" + c.message;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  dedup.sort((a, b) => a.ruleId.localeCompare(b.ruleId) || a.pointer.localeCompare(b.pointer));
  return dedup;
}

// src/score.mjs
var SEVERITY_WEIGHTS = {
  critical: { each: 25, cap: 50 },
  high: { each: 10, cap: 40 },
  medium: { each: 4, cap: 20 },
  low: { each: 1, cap: 10 }
};
function computeScore(counts) {
  let deduction = 0;
  for (const [sev, w] of Object.entries(SEVERITY_WEIGHTS)) {
    deduction += Math.min(w.cap, (counts[sev] || 0) * w.each);
  }
  return Math.max(0, Math.min(100, 100 - deduction));
}
function gradeFor(score) {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}
var SEV_RANK = { critical: 4, high: 3, medium: 2, low: 1, none: 0 };
function severityRank(s) {
  return SEV_RANK[String(s || "").toLowerCase()] ?? 0;
}
function parseBoolean(value, fallback) {
  if (value === void 0 || value === null || String(value).trim() === "") return fallback;
  const v = String(value).trim().toLowerCase();
  if (["true", "1", "yes", "y", "on"].includes(v)) return true;
  if (["false", "0", "no", "n", "off"].includes(v)) return false;
  throw new Error(`Invalid boolean value: ${JSON.stringify(value)}`);
}
function readConfig(env = process.env) {
  const get = (name) => {
    const key = "INPUT_" + name.replace(/ /g, "_").toUpperCase();
    const v = env[key];
    return v === void 0 ? "" : String(v).trim();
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
    sarifOutput: get("sarif-output")
  };
}
function evaluateGates(cfg, { score, findings, breakingChanges }) {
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

// src/sarif.mjs
var import_node_path2 = __toESM(require("node:path"), 1);
var LEVEL = { critical: "error", high: "error", medium: "warning", low: "note" };
function uriFor(file, cwd) {
  if (!file) return "";
  const rel = import_node_path2.default.relative(cwd, import_node_path2.default.resolve(cwd, file));
  return (rel && !rel.startsWith("..") ? rel : file).replace(/\\/g, "/");
}
function buildSarif({ findings, breakingChanges, cwd = process.cwd(), version = "1.0.0" }) {
  const rules = [
    ...RULES.map((r) => ({
      id: r.id,
      name: r.name,
      shortDescription: { text: r.title },
      fullDescription: { text: `${r.title} (${r.owasp})` },
      defaultConfiguration: { level: LEVEL[r.severity] || "warning" },
      properties: { severity: r.severity, owasp: r.owasp, tags: ["security", "openapi", r.owasp.split(" ")[0]] },
      helpUri: "https://github.com/matkang/openapi-security-guard-action#security-rules"
    })),
    ...BREAKING_RULES.map((r) => ({
      id: r.id,
      name: r.name,
      shortDescription: { text: r.title },
      defaultConfiguration: { level: "error" },
      properties: { tags: ["breaking-change", "openapi"] },
      helpUri: "https://github.com/matkang/openapi-security-guard-action#breaking-change-rules"
    }))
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
          region: { startLine: 1 }
        },
        logicalLocations: [{ fullyQualifiedName: f.pointer || "#", kind: "member" }]
      }],
      properties: { severity: f.severity, pointer: f.pointer, owasp: f.owasp }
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
          region: { startLine: 1 }
        },
        logicalLocations: [{ fullyQualifiedName: b.pointer || "#", kind: "member" }]
      }],
      properties: { breaking: true, pointer: b.pointer }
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
          rules
        }
      },
      results
    }]
  };
}
function validateSarif(sarif) {
  const errors = [];
  if (!sarif || typeof sarif !== "object") return ["not an object"];
  if (sarif.version !== "2.1.0") errors.push("version must be 2.1.0");
  if (!Array.isArray(sarif.runs) || sarif.runs.length === 0) errors.push("runs must be a non-empty array");
  for (const run2 of sarif.runs || []) {
    const driver = run2.tool && run2.tool.driver;
    if (!driver || typeof driver.name !== "string") errors.push("tool.driver.name missing");
    const ids = new Set((driver && driver.rules || []).map((r) => r.id));
    if (!Array.isArray(run2.results)) errors.push("results must be an array");
    for (const res of run2.results || []) {
      if (!ids.has(res.ruleId)) errors.push(`result ruleId ${res.ruleId} not declared`);
      if (!["none", "note", "warning", "error"].includes(res.level)) errors.push(`bad level ${res.level}`);
      if (!res.message || typeof res.message.text !== "string") errors.push("message.text missing");
      const loc = res.locations && res.locations[0];
      if (!loc || !loc.physicalLocation || !loc.physicalLocation.artifactLocation) errors.push("location missing");
    }
  }
  return errors;
}

// src/report.mjs
var BADGE = { critical: "\u{1F534} critical", high: "\u{1F7E0} high", medium: "\u{1F7E1} medium", low: "\u{1F535} low" };
function md(s) {
  return String(s ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function code(s) {
  return "`" + String(s ?? "").replace(/`/g, "'") + "`";
}
function buildSummary({ cfg, specs, findings, breakingChanges, counts, score, grade, gates, breakingCompared, notes }) {
  const lines = [];
  const status = gates.passed ? "\u2705 Passed" : "\u274C Failed";
  lines.push("# OpenAPI Security & Breaking Change Guard");
  lines.push("");
  lines.push(`**${status}** \xB7 Security score **${score}/100** \xB7 Grade **${grade}**`);
  lines.push("");
  lines.push("| Metric | Value |");
  lines.push("|---|---|");
  lines.push(`| Security score | ${score} / 100 |`);
  lines.push(`| Grade | ${grade} |`);
  lines.push(`| Specs audited | ${specs.length} |`);
  lines.push(`| Security findings | ${findings.length} |`);
  lines.push(`| \u{1F534} Critical | ${counts.critical} |`);
  lines.push(`| \u{1F7E0} High | ${counts.high} |`);
  lines.push(`| \u{1F7E1} Medium | ${counts.medium} |`);
  lines.push(`| \u{1F535} Low | ${counts.low} |`);
  lines.push(`| Breaking changes | ${breakingCompared ? breakingChanges.length : "not compared"} |`);
  lines.push(`| Gate | ${gates.passed ? "passed" : "failed"} |`);
  lines.push("");
  lines.push("## Specs");
  lines.push("");
  lines.push("| File | Dialect | Version | Operations |");
  lines.push("|---|---|---|---|");
  for (const s of specs) {
    lines.push(`| ${code(s.display)} | ${md(s.dialect)} | ${md(s.version)} | ${s.operations} |`);
  }
  lines.push("");
  if (gates.failures.length) {
    lines.push("## Gate failures");
    lines.push("");
    for (const f of gates.failures) lines.push(`- \u274C ${md(f)}`);
    lines.push("");
  }
  if (notes && notes.length) {
    lines.push("## Notes");
    lines.push("");
    for (const n of notes) lines.push(`- ${md(n)}`);
    lines.push("");
  }
  lines.push("## Top security findings");
  lines.push("");
  if (!findings.length) {
    lines.push("No security findings. \u{1F389}");
  } else {
    lines.push("| Severity | Rule | Location | Finding |");
    lines.push("|---|---|---|---|");
    for (const f of findings.slice(0, 30)) {
      lines.push(`| ${BADGE[f.severity] || md(f.severity)} | ${code(f.ruleId)} | ${code((f.display || "") + "#" + f.pointer)} | ${md(f.message)} |`);
    }
    if (findings.length > 30) lines.push(`
_\u2026and ${findings.length - 30} more finding(s). See SARIF or the log for the full list._`);
  }
  lines.push("");
  if (breakingCompared) {
    lines.push("## Breaking changes");
    lines.push("");
    if (!breakingChanges.length) {
      lines.push("No breaking changes detected against the base spec. \u2705");
    } else {
      lines.push("| Rule | Location | Change |");
      lines.push("|---|---|---|");
      for (const b of breakingChanges.slice(0, 30)) {
        lines.push(`| ${code(b.ruleId)} | ${code((b.display || "") + "#" + b.pointer)} | ${md(b.message)} |`);
      }
      if (breakingChanges.length > 30) lines.push(`
_\u2026and ${breakingChanges.length - 30} more breaking change(s)._`);
    }
    lines.push("");
  }
  lines.push("---");
  lines.push("");
  lines.push("<sub>OpenAPI Security & Breaking Change Guard \xB7 Pro API suite: [minjaenova on RapidAPI](https://rapidapi.com/user/minjaenova) \xB7 [Install Guard Pro](https://vortex4844.gumroad.com/l/qpdija)</sub>");
  lines.push("");
  return lines.join("\n");
}

// src/main.mjs
var escData = (s) => String(s).replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
var escProp = (s) => escData(s).replace(/:/g, "%3A").replace(/,/g, "%2C");
function annotate(kind, message, props = {}) {
  const p = Object.entries(props).filter(([, v]) => v !== void 0 && v !== null && v !== "").map(([k, v]) => `${k}=${escProp(v)}`).join(",");
  process.stdout.write(`::${kind}${p ? " " + p : ""}::${escData(message)}
`);
}
function setOutput(name, value, env = process.env) {
  const v = String(value ?? "");
  let line;
  if (v.includes("\n") || v.includes("\r")) {
    let delim = "ghadelim_" + Math.random().toString(36).slice(2);
    while (v.includes(delim)) delim += "x";
    line = `${name}<<${delim}
${v}
${delim}
`;
  } else {
    line = `${name}=${v}
`;
  }
  if (env.GITHUB_OUTPUT) import_node_fs2.default.appendFileSync(env.GITHUB_OUTPUT, line);
  else process.stdout.write(`[output] ${name}=${v.length > 300 ? v.slice(0, 300) + "\u2026" : v}
`);
}
function appendSummary(mdText, env = process.env) {
  if (env.GITHUB_STEP_SUMMARY) import_node_fs2.default.appendFileSync(env.GITHUB_STEP_SUMMARY, mdText + "\n");
}
var OUTPUTS = ["score", "grade", "breaking-changes-count", "security-findings-count", "passed", "critical-count", "high-count", "sarif-file"];
function displayPath(file, cwd) {
  const rel = import_node_path3.default.relative(cwd, file);
  return rel && !rel.startsWith("..") ? rel.split(import_node_path3.default.sep).join("/") : file;
}
function loadBaseFor(cur, cfg, cwd, notes) {
  if (cfg.baseSpec) {
    const basePath = import_node_path3.default.resolve(cwd, cfg.baseSpec);
    if (!import_node_fs2.default.existsSync(basePath)) throw new Error(`base-spec not found: ${cfg.baseSpec}`);
    if (import_node_fs2.default.statSync(basePath).isDirectory()) {
      const candidate = import_node_path3.default.join(basePath, import_node_path3.default.basename(cur.file));
      if (!import_node_fs2.default.existsSync(candidate)) {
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
async function run(env = process.env) {
  const cwd = env.GITHUB_WORKSPACE && import_node_fs2.default.existsSync(env.GITHUB_WORKSPACE) ? env.GITHUB_WORKSPACE : process.cwd();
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
  if (cfg.baseSpec && loaded.length > 1 && import_node_fs2.default.existsSync(import_node_path3.default.resolve(cwd, cfg.baseSpec)) && import_node_fs2.default.statSync(import_node_path3.default.resolve(cwd, cfg.baseSpec)).isFile()) {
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
    const outPath = import_node_path3.default.resolve(cwd, cfg.sarifOutput);
    import_node_fs2.default.mkdirSync(import_node_path3.default.dirname(outPath), { recursive: true });
    import_node_fs2.default.writeFileSync(outPath, JSON.stringify(sarif, null, 2) + "\n");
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
  process.stdout.write(`\u2705 OpenAPI Guard passed: score ${score}/100, grade ${grade}, ${findings.length} security finding(s), ${breakingChanges.length} breaking change(s).
`);
  return 0;
}
var isEntry = typeof require !== "undefined" && typeof module !== "undefined" && require.main === module;
if (isEntry || process.env.OPENAPI_GUARD_RUN === "1") {
  run().then(
    (code2) => {
      process.exitCode = code2;
    },
    (err) => {
      annotate("error", `Unexpected error: ${err && err.stack ? err.stack : err}`);
      process.exitCode = 1;
    }
  );
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  annotate,
  appendSummary,
  run,
  setOutput
});
