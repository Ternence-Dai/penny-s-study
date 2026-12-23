#!/usr/bin/env node
"use strict";

// Cross-platform syntax gate for browser code and Node-side project code.
// This parses files without executing browser-dependent scripts.
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const root = process.cwd();
const roots = ["assets/js", "src", "test", "tests", "scripts", "functions"];
const extensions = new Set([".js", ".cjs", ".mjs"]);
const files = [];

function walk(relative) {
  const absolute = path.join(root, relative);
  if (!fs.existsSync(absolute) || !fs.statSync(absolute).isDirectory()) return;
  for (const entry of fs.readdirSync(absolute, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
    const child = path.join(relative, entry.name);
    if (entry.isDirectory()) walk(child);
    else if (entry.isFile() && extensions.has(path.extname(entry.name))) files.push(child);
  }
}

for (const directory of roots) walk(directory);
const uniqueFiles = [...new Set(files)].sort();
if (uniqueFiles.length === 0) {
  console.error("No JavaScript files found in the configured project directories.");
  process.exit(1);
}

// Guard the shared PWA modal-close helper against accidental self-recursion.
const browserSmokePath = path.join(root, "scripts", "browser-pwa-smoke.cjs");
if (fs.existsSync(browserSmokePath)) {
  const browserSmoke = fs.readFileSync(browserSmokePath, "utf8");
  const helperStart = browserSmoke.indexOf("const closeTopicModalAndRestoreSubject = async () => {");
  const helperEnd = helperStart < 0 ? -1 : browserSmoke.indexOf("\n  };", helperStart);
  if (helperStart < 0 || helperEnd < 0) {
    throw new Error("PWA modal-close helper is missing or has an unreadable boundary.");
  }
  const helperBody = browserSmoke.slice(helperStart, helperEnd);
  if (/closeTopicModalAndRestoreSubject\s*\(/.test(helperBody)) {
    throw new Error("PWA modal-close helper must not recursively call itself.");
  }
  if (!/page\.locator\('\.skp-modal \[data-skp-close\]'\)\.first\(\)\.click\(\)/.test(helperBody)) {
    throw new Error("PWA modal-close helper must dispatch the lesson close control.");
  }
}

let failed = 0;
for (const file of uniqueFiles) {
  const result = spawnSync(process.execPath, ["--check", file], {
    cwd: root, encoding: "utf8", windowsHide: true
  });
  if (result.status !== 0) {
    failed += 1;
    console.error("\n[SYNTAX ERROR] " + file);
    if (result.stdout) process.stderr.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
  }
}

if (failed > 0) {
  console.error("\nJavaScript syntax validation failed: " + failed + " of " + uniqueFiles.length + " file(s).");
  process.exit(1);
}
console.log("JavaScript syntax validation passed: " + uniqueFiles.length + " file(s) across " + roots.join(", ") + ".");
