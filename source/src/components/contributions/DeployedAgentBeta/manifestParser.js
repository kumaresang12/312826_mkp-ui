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
      } else if (c === '"') {
        inString = false;
      }
      out += c;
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
      while (j < len && /[\s\r\n\t]/.test(str[j])) {
        j += 1;
      }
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

export function parseBetaManifestFileContent(text) {
  const input = String(text || "");
  let out = "";
  let i = 0;
  let inString = false;
  let escape = false;
  while (i < input.length) {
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
      } else if (c === '"') {
        inString = false;
      }
      out += c;
      i += 1;
      continue;
    }
    if (c === '"') {
      inString = true;
      out += c;
      i += 1;
      continue;
    }
    if (c === "/" && next === "/") {
      i += 2;
      while (
        i < input.length &&
        input[i] !== "\n" &&
        input[i] !== "\r"
      ) {
        i += 1;
      }
      continue;
    }
    if (c === "/" && next === "*") {
      i += 2;
      while (
        i < input.length - 1 &&
        !(input[i] === "*" && input[i + 1] === "/")
      ) {
        i += 1;
      }
      i += 2;
      continue;
    }
    out += c;
    i += 1;
  }
  const normalized = removeTrailingCommasFromJsonLike(out);
  return JSON.parse(normalized);
}