#!/usr/bin/env node

/**
 * Drift detection hook — pure Node.js, zero external dependencies.
 * Compares entity configs against generated outputs to detect staleness.
 * Runs on every Edit/Write via PostToolUse hook.
 */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const root = process.cwd();
const generatedPath = path.join(root, ".claude/starter/generated");
const integrationsPath = path.join(root, ".claude/starter/integrations");
const entitiesPath = path.join(integrationsPath, "entities");

if (!fs.existsSync(generatedPath) || !fs.existsSync(entitiesPath)) {
  console.log("Drift check skipped: scaffold not initialized.");
  process.exit(0);
}

// Minimal YAML id extractor — reads just the top-level "id:" field
function extractId(filePath) {
  const lines = fs.readFileSync(filePath, "utf8").split("\n");
  for (const line of lines) {
    const match = line.match(/^id:\s*(.+)/);
    if (match) return match[1].trim();
  }
  return null;
}

function getEntityIds() {
  return fs
    .readdirSync(entitiesPath)
    .filter((f) => f.endsWith(".yml") || f.endsWith(".yaml"))
    .map((f) => extractId(path.join(entitiesPath, f)))
    .filter(Boolean);
}

const warnings = [];
const entityIds = getEntityIds();
const generatedSubdirs = ["logic-apps", "function-apps", "bicep", "procedures"];

for (const entityId of entityIds) {
  const expectedDirs = generatedSubdirs.map((sub) =>
    path.join(generatedPath, sub, entityId)
  );

  for (const dir of expectedDirs) {
    if (!fs.existsSync(dir)) {
      warnings.push(`Missing generated output: ${path.relative(root, dir)}`);
    }
  }

  // Check that entity config is newer than generated outputs
  const entityConfigPath = path.join(entitiesPath, `${entityId}.yml`);
  if (fs.existsSync(entityConfigPath)) {
    const configMtime = fs.statSync(entityConfigPath).mtimeMs;

    for (const dir of expectedDirs) {
      if (!fs.existsSync(dir)) continue;
      const files = fs.readdirSync(dir);
      for (const file of files) {
        const filePath = path.join(dir, file);
        const genMtime = fs.statSync(filePath).mtimeMs;
        if (configMtime > genMtime) {
          warnings.push(
            `Stale: ${path.relative(root, filePath)} is older than entity config ${entityId}.yml`
          );
        }
      }
    }
  }
}

// Check for orphaned generated dirs with no matching entity config
for (const subdir of generatedSubdirs) {
  const subdirPath = path.join(generatedPath, subdir);
  if (!fs.existsSync(subdirPath)) continue;
  const dirs = fs
    .readdirSync(subdirPath, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
  for (const dir of dirs) {
    if (!entityIds.includes(dir)) {
      warnings.push(
        `Orphaned generated output: ${subdir}/${dir} has no matching entity config`
      );
    }
  }
}

if (warnings.length > 0) {
  console.warn("Drift warnings:\n");
  warnings.forEach((w) => console.warn(`- ${w}`));
  process.exit(0);
}

console.log("No drift detected.");
