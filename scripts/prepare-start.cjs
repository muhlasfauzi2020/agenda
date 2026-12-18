const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const projectRoot = process.cwd();
const nextDir = path.join(projectRoot, ".next");
const serverDir = path.join(nextDir, "server");
const buildIdPath = path.join(nextDir, "BUILD_ID");
const pagesManifestPath = path.join(serverDir, "pages-manifest.json");
const appPathsManifestPath = path.join(serverDir, "app-paths-manifest.json");
const requiredBuiltinRoutes = ["/_app", "/_error", "/_document"];

function log(message) {
  console.log(`[prepare-start] ${message}`);
}

function runNodeScript(scriptName) {
  const scriptPath = path.join(projectRoot, "scripts", scriptName);
  const result = spawnSync(process.execPath, [scriptPath], {
    stdio: "inherit",
    env: process.env,
  });

  if (typeof result.status === "number") return result.status;
  if (result.error) console.error(result.error);
  return 1;
}

function fileExists(filePath) {
  try {
    return fs.existsSync(filePath);
  } catch {
    return false;
  }
}

function hasValidProdBuild() {
  if (!fileExists(buildIdPath)) {
    return { ok: false, reason: "BUILD_ID tidak ditemukan" };
  }

  if (!fileExists(appPathsManifestPath)) {
    return { ok: false, reason: "app-paths-manifest.json tidak ditemukan" };
  }

  if (!fileExists(pagesManifestPath)) {
    return { ok: false, reason: "pages-manifest.json tidak ditemukan" };
  }

  let pagesManifest;
  try {
    pagesManifest = JSON.parse(fs.readFileSync(pagesManifestPath, "utf8"));
  } catch {
    return { ok: false, reason: "pages-manifest.json tidak valid" };
  }

  for (const route of requiredBuiltinRoutes) {
    const relativeTarget = pagesManifest[route];
    if (!relativeTarget) {
      return {
        ok: false,
        reason: `manifest route ${route} tidak ada`,
      };
    }

    const absoluteTarget = path.join(serverDir, ...relativeTarget.split("/"));
    if (!fileExists(absoluteTarget)) {
      return {
        ok: false,
        reason: `file bawaan Next hilang: ${relativeTarget}`,
      };
    }
  }

  return { ok: true, reason: "ok" };
}

function main() {
  const repairStatus = runNodeScript("repair-next-runtime.cjs");
  if (repairStatus !== 0) process.exit(repairStatus);

  const check = hasValidProdBuild();
  if (!check.ok) {
    log(`build belum valid (${check.reason}).`);
    log("jalankan: npm run build, lalu ulangi: npm run start");
    process.exit(1);
  }

  log("siap menjalankan next start.");
}

main();
