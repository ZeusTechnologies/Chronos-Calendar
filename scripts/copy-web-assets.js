const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const output = path.join(root, "www");
const files = [
  "index.html",
  "styles.css",
  "app.js",
  "manifest.webmanifest",
  "service-worker.js",
  "Chronos logo a.png",
  path.join("assets", "icons", "icon-192.png"),
  path.join("assets", "icons", "icon-180.png"),
  path.join("assets", "icons", "icon-512.png"),
];

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });

for (const file of files) {
  const destination = path.join(output, file);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(path.join(root, file), destination);
}

console.log(`Copied ${files.length} web assets to ${path.relative(root, output)}`);
