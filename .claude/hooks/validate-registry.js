#!/usr/bin/env node

/**
 * Registry validation hook — pure Node.js, zero external dependencies.
 * Parses YAML configs and validates against JSON Schemas structurally.
 * Runs on every Edit/Write via PostToolUse hook.
 */

const fs = require("fs");
const path = require("path");

const root = process.cwd();
const schemasDir = path.join(root, ".claude/schemas");
const integrationsDir = path.join(root, ".claude/starter/integrations");

if (!fs.existsSync(schemasDir) || !fs.existsSync(integrationsDir)) {
  console.log("Registry validation skipped: scaffold not initialized.");
  process.exit(0);
}

// --- Minimal YAML parser (handles flat and nested key-value, arrays, inline values) ---

function parseYaml(text) {
  const lines = text.split("\n");
  const result = {};
  const stack = [{ obj: result, indent: -1 }];
  let currentArray = null;
  let currentArrayKey = null;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    if (raw.trim() === "" || raw.trim().startsWith("#")) continue;

    const indent = raw.search(/\S/);
    const trimmed = raw.trim();

    // Pop stack to correct nesting level
    while (stack.length > 1 && indent <= stack[stack.length - 1].indent) {
      stack.pop();
      if (currentArray && indent <= stack[stack.length - 1].indent) {
        currentArray = null;
        currentArrayKey = null;
      }
    }

    const parent = stack[stack.length - 1].obj;

    // Array item
    if (trimmed.startsWith("- ")) {
      const value = trimmed.slice(2).trim();
      if (currentArray && currentArrayKey) {
        // Check if this is a key-value object item
        if (value.includes(": ")) {
          const obj = {};
          // Parse first key-value on this line
          const colonIdx = value.indexOf(": ");
          obj[value.slice(0, colonIdx).trim()] = castValue(value.slice(colonIdx + 2).trim());
          // Peek ahead for more keys at deeper indent
          let j = i + 1;
          while (j < lines.length) {
            const nextRaw = lines[j];
            if (nextRaw.trim() === "" || nextRaw.trim().startsWith("#")) { j++; continue; }
            const nextIndent = nextRaw.search(/\S/);
            const nextTrimmed = nextRaw.trim();
            if (nextIndent > indent && !nextTrimmed.startsWith("- ")) {
              const ci = nextTrimmed.indexOf(": ");
              if (ci > 0) {
                const nk = nextTrimmed.slice(0, ci).trim();
                const nv = nextTrimmed.slice(ci + 2).trim();
                // Handle nested arrays within objects
                if (nv === "") {
                  const arr = [];
                  let k = j + 1;
                  while (k < lines.length) {
                    const arrLine = lines[k].trim();
                    if (arrLine === "" || arrLine.startsWith("#")) { k++; continue; }
                    if (arrLine.startsWith("- ")) {
                      arr.push(castValue(arrLine.slice(2).trim()));
                      k++;
                    } else break;
                  }
                  obj[nk] = arr;
                  j = k;
                  continue;
                }
                obj[nk] = castValue(nv);
              }
              i = j;
              j++;
            } else break;
          }
          i = j - 1;
          currentArray.push(obj);
        } else {
          currentArray.push(castValue(value));
        }
      }
      continue;
    }

    // Key-value pair
    const colonIdx = trimmed.indexOf(":");
    if (colonIdx > 0) {
      const key = trimmed.slice(0, colonIdx).trim();
      const value = trimmed.slice(colonIdx + 1).trim();

      if (value === "") {
        // Could be an object or array — peek ahead
        const nextLine = findNextNonEmpty(lines, i + 1);
        if (nextLine && nextLine.trim().startsWith("- ")) {
          const arr = [];
          parent[key] = arr;
          currentArray = arr;
          currentArrayKey = key;
        } else {
          const child = {};
          parent[key] = child;
          stack.push({ obj: child, indent });
        }
      } else {
        parent[key] = castValue(value);
        currentArray = null;
        currentArrayKey = null;
      }
    }
  }
  return result;
}

function findNextNonEmpty(lines, start) {
  for (let i = start; i < lines.length; i++) {
    if (lines[i].trim() !== "" && !lines[i].trim().startsWith("#")) return lines[i];
  }
  return null;
}

function castValue(v) {
  if (v === "true") return true;
  if (v === "false") return false;
  if (v === "null") return null;
  if (/^-?\d+$/.test(v)) return parseInt(v, 10);
  if (/^-?\d+\.\d+$/.test(v)) return parseFloat(v);
  // Strip surrounding quotes
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    return v.slice(1, -1);
  }
  return v;
}

// --- Structural JSON Schema validator ---

function validate(doc, schema) {
  const errors = [];
  checkObject(doc, schema, "", errors);
  return errors;
}

function checkObject(obj, schema, path, errors) {
  if (schema.type === "object") {
    if (typeof obj !== "object" || obj === null || Array.isArray(obj)) {
      errors.push(`${path || "/"}: expected object`);
      return;
    }
    // Required fields
    if (schema.required) {
      for (const req of schema.required) {
        if (!(req in obj)) {
          errors.push(`${path || "/"}: missing required property '${req}'`);
        }
      }
    }
    // Check declared properties
    if (schema.properties) {
      for (const [key, propSchema] of Object.entries(schema.properties)) {
        if (key in obj) {
          checkObject(obj[key], propSchema, `${path}/${key}`, errors);
        }
      }
    }
    // additionalProperties check
    if (schema.additionalProperties === false && schema.properties) {
      for (const key of Object.keys(obj)) {
        if (!(key in schema.properties)) {
          errors.push(`${path}/${key}: unexpected property`);
        }
      }
    }
  } else if (schema.type === "array") {
    if (!Array.isArray(obj)) {
      errors.push(`${path}: expected array`);
      return;
    }
    if (schema.minItems && obj.length < schema.minItems) {
      errors.push(`${path}: must have at least ${schema.minItems} item(s)`);
    }
    if (schema.items) {
      obj.forEach((item, i) => checkObject(item, schema.items, `${path}/${i}`, errors));
    }
  } else if (schema.type === "string") {
    if (typeof obj !== "string") {
      errors.push(`${path}: expected string, got ${typeof obj}`);
      return;
    }
    if (schema.pattern) {
      const re = new RegExp(schema.pattern);
      if (!re.test(obj)) {
        errors.push(`${path}: '${obj}' does not match pattern '${schema.pattern}'`);
      }
    }
  } else if (schema.type === "boolean") {
    if (typeof obj !== "boolean") {
      errors.push(`${path}: expected boolean`);
    }
  } else if (schema.type === "number" || schema.type === "integer") {
    if (typeof obj !== "number") {
      errors.push(`${path}: expected number`);
    }
  }
  // Enum check
  if (schema.enum && !schema.enum.includes(obj)) {
    errors.push(`${path}: '${obj}' not in enum [${schema.enum.join(", ")}]`);
  }
}

// --- Main validation loop ---

const schemaMap = {
  entities: "entity.schema.json",
  connectors: "connector.schema.json",
  mappings: "mapping.schema.json",
  procedures: "procedure.schema.json",
};

const allErrors = [];

for (const [folder, schemaFile] of Object.entries(schemaMap)) {
  const schemaPath = path.join(schemasDir, schemaFile);
  const folderPath = path.join(integrationsDir, folder);

  if (!fs.existsSync(schemaPath)) {
    allErrors.push(`Schema not found: ${schemaFile}`);
    continue;
  }
  if (!fs.existsSync(folderPath)) continue;

  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));

  const files = fs
    .readdirSync(folderPath)
    .filter((f) => f.endsWith(".yml") || f.endsWith(".yaml"));

  for (const file of files) {
    const filePath = path.join(folderPath, file);
    let doc;
    try {
      const content = fs.readFileSync(filePath, "utf8");
      doc = parseYaml(content);
    } catch (e) {
      allErrors.push(`YAML parse error in ${folder}/${file}: ${e.message}`);
      continue;
    }

    const issues = validate(doc, schema);
    if (issues.length > 0) {
      allErrors.push(
        `Validation failed for ${folder}/${file}:\n${issues.map((e) => `  ${e}`).join("\n")}`
      );
    }
  }
}

if (allErrors.length > 0) {
  console.error("Registry validation errors:\n");
  allErrors.forEach((e) => console.error(`- ${e}\n`));
  process.exit(1);
}

console.log("Registry validation passed.");
