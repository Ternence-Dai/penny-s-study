const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..", "miniprogram");
const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && entry.name.endsWith(".js")) files.push(full);
  }
}
walk(root);

const forbidden = [
  ["network request", /\bwx\s*\.\s*(?:request|uploadFile|downloadFile)\s*\(/],
  ["account or identity access", /\bwx\s*\.\s*(?:login|getUserProfile|getUserInfo|getPhoneNumber)\s*\(/],
  ["media or camera access", /\bwx\s*\.\s*(?:chooseImage|chooseMedia|chooseVideo|chooseMessageFile|camera)\s*\(/],
  ["location access", /\bwx\s*\.\s*(?:getLocation|chooseLocation|startLocationUpdate)\s*\(/],
  ["clipboard read", /\bwx\s*\.\s*getClipboardData\s*\(/],
  ["cloud data access", /\bwx\s*\.\s*cloud\s*\./]
];

const errors = [];
for (const file of files) {
  const source = fs.readFileSync(file, "utf8");
  for (const [label, pattern] of forbidden) {
    if (pattern.test(source)) errors.push(label + ":" + path.relative(root, file));
  }
}

const appSource = fs.readFileSync(path.join(root, "app.js"), "utf8");
if (!appSource.includes("penny_mini_progress_v1")) {
  errors.push("local-progress-storage-key-missing");
}
if (errors.length) {
  console.error("WeChat privacy-surface audit failed:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("WeChat privacy-surface audit passed: " + files.length +
  " JavaScript files scanned; no network, account, media, location, clipboard-read or cloud APIs detected.");
