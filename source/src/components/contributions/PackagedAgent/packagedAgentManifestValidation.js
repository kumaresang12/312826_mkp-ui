/**
 * Packaged manifest validation and parsing.
 *
 * The strict rule "every key in the upload must exist in the template" rejects valid manifests
 * that add optional/extra fields. We also accept the reverse: the hosted template is a structural
 * subset of the uploaded file (same keys and compatible nesting, extra keys allowed).
 */

function isSubsetOfTemplate(templateObj, dataObj) {
  if (Array.isArray(dataObj)) {
    return Array.isArray(templateObj);
  }
  if (dataObj && typeof dataObj === "object") {
    if (!templateObj || typeof templateObj !== "object" || Array.isArray(templateObj)) return false;
    return Object.keys(dataObj).every((key) => isSubsetOfTemplate(templateObj[key], dataObj[key]));
  }
  return templateObj !== undefined;
}

/**
 * True if either:
 * - Upload uses only keys that exist in the template (strict subset), or
 * - Upload contains every key from the template (template-shaped manifest with possible extra fields).
 */
export function isManifestStructurallyCompatible(templateObj, manifestObj) {
  if (!manifestObj || typeof manifestObj !== "object" || Array.isArray(manifestObj)) return false;
  const uploadFitsTemplate = isSubsetOfTemplate(templateObj, manifestObj);
  const templateFitsUpload = isSubsetOfTemplate(manifestObj, templateObj);
  return uploadFitsTemplate || templateFitsUpload;
}

/** Remove UTF-8 BOM often added by Windows editors. */
function stripBom(input) {
  if (typeof input !== "string") return input;
  return input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
}

/** Replace curly/smart double quotes that break JSON.parse. */
function normalizeJsonDoubleQuotes(input) {
  if (typeof input !== "string") return input;
  return input
    .replace(/\uFEFF/g, "")
    .replace(/\u201c/g, '"')
    .replace(/\u201d/g, '"')
    .replace(/\u00ab/g, '"')
    .replace(/\u00bb/g, '"');
}

/**
 * Remove // and /* *\/ comments only outside JSON strings (full-file scan).
 * Regex-based removal was unsafe: sequences like /* inside string values corrupted the file.
 */
export function stripJsonComments(input) {
  if (typeof input !== "string") return input;
  const out = [];
  let i = 0;
  let inString = false;
  let escape = false;
  while (i < input.length) {
    const c = input[i];
    if (escape) {
      out.push(c);
      escape = false;
      i++;
      continue;
    }
    if (c === "\\" && inString) {
      out.push(c);
      escape = true;
      i++;
      continue;
    }
    if (c === '"') {
      inString = !inString;
      out.push(c);
      i++;
      continue;
    }
    if (!inString && c === "/" && input[i + 1] === "*") {
      const end = input.indexOf("*/", i + 2);
      if (end === -1) {
        out.push(c);
        i++;
        continue;
      }
      i = end + 2;
      continue;
    }
    if (!inString && c === "/" && input[i + 1] === "/") {
      while (i < input.length && input[i] !== "\n" && input[i] !== "\r") i++;
      continue;
    }
    out.push(c);
    i++;
  }
  return out.join("");
}

/**
 * Remove trailing commas before } or ] (invalid in strict JSON, common in hand-edited files).
 * Respects double-quoted strings only (standard JSON).
 */
function removeTrailingCommas(json) {
  const out = [];
  let inString = false;
  let escape = false;
  for (let i = 0; i < json.length; i++) {
    const c = json[i];
    if (escape) {
      out.push(c);
      escape = false;
      continue;
    }
    if (c === "\\" && inString) {
      out.push(c);
      escape = true;
      continue;
    }
    if (c === '"') {
      inString = !inString;
      out.push(c);
      continue;
    }
    if (inString) {
      out.push(c);
      continue;
    }
    if (c === ",") {
      let j = i + 1;
      while (j < json.length && /\s/u.test(json[j])) j++;
      if (j < json.length && (json[j] === "}" || json[j] === "]")) {
        continue;
      }
    }
    out.push(c);
  }
  return out.join("");
}

function tryParseJsonWithRecovery(raw) {
  let lastError = "";
  const attempt = (text) => {
    try {
      return { ok: true, parsed: JSON.parse(text) };
    } catch (e) {
      lastError = e instanceof Error ? e.message : String(e);
      return null;
    }
  };

  let s = stripBom(String(raw)).trim();
  let r = attempt(s);
  if (r) return r;

  s = normalizeJsonDoubleQuotes(s);
  r = attempt(s);
  if (r) return r;

  s = stripJsonComments(s);
  r = attempt(s);
  if (r) return r;

  s = removeTrailingCommas(s);
  r = attempt(s);
  if (r) return r;

  return { ok: false, parseError: lastError };
}

export function parsePackagedManifestJsonString(content, tr) {
  if (!content || !String(content).trim()) {
    return {
      ok: false,
      errors: [
        tr("ppl.registerActivate.manifest.errors.noFileSelected", {
          defaultValue: "Please browse a manifest file before loading.",
        }),
      ],
    };
  }

  const result = tryParseJsonWithRecovery(content);
  if (result.ok) {
    return { ok: true, parsed: result.parsed };
  }

  const parseError = result.parseError || "";
  const base = tr("ppl.registerActivate.manifest.errors.parseFailed", {
    defaultValue: "Unable to parse JSON manifest file.",
  });
  const message = parseError ? `${base} ${parseError}` : base;

  return {
    ok: false,
    errors: [message],
  };
}
