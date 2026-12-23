'use strict';

// Run deterministic domain/contract tests without coupling them to the
// long-running Playwright browser suite. The latter is executed explicitly
// by the reference-ui-regression workflow after Chromium has been installed.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const testRoot = path.join(root, 'test');
const excluded = new Set(['browser-smoke.test.js']);

function collectTestFiles(directory) {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectTestFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.test.js') && !excluded.has(entry.name)) {
      files.push(fullPath);
    }
  }
  return files.sort();
}

const testFiles = collectTestFiles(testRoot);
if (testFiles.length === 0) {
  throw new Error('No domain test files were found under test/.');
}

const result = spawnSync(process.execPath, ['--test', ...testFiles], {
  cwd: root,
  stdio: 'inherit'
});

if (result.error) throw result.error;
process.exitCode = Number.isInteger(result.status) ? result.status : 1;
