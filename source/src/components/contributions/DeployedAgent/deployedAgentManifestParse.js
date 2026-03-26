/** Remove trailing commas before } or ] (respects JSON double-quoted strings). */
function removeTrailingCommasFromJsonLike(str) {
  let out = "";
  let i = 0;
  const len = str.length;
  let inString = false;
  let escape = false;
  while (i < len) {
    const c = str[i];
    if (escape) {
      out += c;
      escape = false;
      i += 1;
      continue;
    }
    if (inString) {
      if (c === "\\") {
        escape = true;
        out += c;
      } else if (c === '"') {
        inString = false;
        out += c;
      } else {
        out += c;
      }
      i += 1;
      continue;
    }
    if (c === '"') {
      inString = true;
      out += c;
      i += 1;
      continue;
    }
    if (c === ",") {
      let j = i + 1;
      while (j < len && /[\s\r\n\t]/.test(str[j])) j += 1;
      if (j < len && (str[j] === "}" || str[j] === "]")) {
        i += 1;
        continue;
      }
    }
    out += c;
    i += 1;
  }
  return out;
}

/**
 * Deployed manifest templates often include // comments and trailing commas.
 * Strips block/line comments outside of strings, then trailing commas, then JSON.parse.
 */
export function parseDeployedManifestFileContent(text) {
  const input = String(text ?? "");
  let out = "";
  let i = 0;
  const len = input.length;
  let inString = false;
  let escape = false;
  while (i < len) {
    const c = input[i];
    const next = input[i + 1];
    if (escape) {
      out += c;
      escape = false;
      i += 1;
      continue;
    }
    if (inString) {
      if (c === "\\") {
        escape = true;
        out += c;
      } else if (c === '"') {
        inString = false;
        out += c;
      } else {
        out += c;
      }
      i += 1;
      continue;
    }
    if (c === '"') {
      inString = true;
      out += c;
      i += 1;
      continue;
    }
    if (c === "/" && next === "*") {
      i += 2;
      while (i < len - 1 && !(input[i] === "*" && input[i + 1] === "/")) i += 1;
      i += 2;
      continue;
    }
    if (c === "/" && next === "/") {
      i += 2;
      while (i < len && input[i] !== "\n" && input[i] !== "\r") i += 1;
      continue;
    }
    out += c;
    i += 1;
  }
  const normalized = removeTrailingCommasFromJsonLike(out);
  return JSON.parse(normalized);
}
