const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const androidRoot = path.join(root, "android");
const dist = path.join(root, "dist");
const gradleUserHome = path.join(root, ".gradle-cache");
const downloadsInWeb = path.join(root, "www", "downloads");
const downloadsInDist = path.join(dist, "downloads");
const apkSource = path.join(androidRoot, "app", "build", "outputs", "apk", "debug", "app-debug.apk");
const apkName = "chronos-calendar-android.apk";

function run(command, args, cwd = root, extraEnv = {}) {
  const printable = [command, ...args].join(" ");
  console.log(`\n> ${printable}`);
  execFileSync(command, args, {
    cwd,
    env: {
      ...process.env,
      GRADLE_USER_HOME: gradleUserHome,
      ...extraEnv,
    },
    shell: process.platform === "win32",
    stdio: "inherit",
  });
}

function copyApk(destinationDirectory) {
  fs.mkdirSync(destinationDirectory, { recursive: true });
  fs.copyFileSync(apkSource, path.join(destinationDirectory, apkName));
}

function normalizeSdkPath(value) {
  return value.replace(/\\\\/g, "\\").replace(/\\:/g, ":").trim();
}

function sdkFromLocalProperties() {
  const localProperties = path.join(androidRoot, "local.properties");
  if (!fs.existsSync(localProperties)) {
    return null;
  }

  const match = fs
    .readFileSync(localProperties, "utf8")
    .split(/\r?\n/)
    .map((line) => line.match(/^sdk\.dir=(.+)$/))
    .find(Boolean);

  return match ? normalizeSdkPath(match[1]) : null;
}

function findAndroidSdk() {
  const candidates = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    sdkFromLocalProperties(),
    path.join(process.env.LOCALAPPDATA || "", "Android", "Sdk"),
  ].filter(Boolean);

  return candidates.find((candidate) => fs.existsSync(path.join(candidate, "platforms")));
}

run("npm", ["run", "build"]);
run("npx", ["cap", "sync", "android"]);

const androidSdk = findAndroidSdk();

if (!androidSdk) {
  run("node", [path.join("scripts", "package-web.js")]);
  throw new Error(
    "Android SDK not found. Install Android Studio or set ANDROID_HOME/ANDROID_SDK_ROOT, then rerun npm run ship. Web site package was still created in dist/chronos-calendar-site.zip.",
  );
}

run(process.platform === "win32" ? "gradlew.bat" : "./gradlew", ["assembleDebug"], androidRoot, {
  ANDROID_HOME: androidSdk,
  ANDROID_SDK_ROOT: androidSdk,
});

if (!fs.existsSync(apkSource)) {
  throw new Error(`Android build completed, but APK was not found at ${apkSource}`);
}

copyApk(downloadsInWeb);
copyApk(downloadsInDist);
run("node", [path.join("scripts", "package-web.js")]);

console.log("\nShip artifacts ready:");
console.log(`- ${path.relative(root, path.join(dist, "chronos-calendar-site.zip"))}`);
console.log(`- ${path.relative(root, path.join(dist, "downloads", apkName))}`);
console.log(`- ${path.relative(root, path.join(dist, "chronos-calendar-site", "downloads", apkName))}`);
