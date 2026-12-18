const fs = require("fs");
const path = require("path");

const log = (message) => {
  console.log(`[repair-next-runtime] ${message}`);
};

const projectRoot = process.cwd();
const DIST_CANDIDATES = [".next", ".next-dev", ".next-prod"];

const BUILTIN_PAGE_MODULES = {
  "/_app": "next/dist/pages/_app",
  "/_error": "next/dist/pages/_error",
  "/_document": "next/dist/pages/_document",
};

function pickDistDir() {
  for (const dirName of DIST_CANDIDATES) {
    const serverPath = path.join(projectRoot, dirName, "server");
    if (fs.existsSync(serverPath)) return dirName;
  }
  return null;
}

function copyMissingFiles(sourceDir, targetDir) {
  if (!fs.existsSync(sourceDir)) return 0;

  fs.mkdirSync(targetDir, { recursive: true });

  const jsFiles = fs
    .readdirSync(sourceDir)
    .filter((name) => name.toLowerCase().endsWith(".js"));

  let copied = 0;
  for (const fileName of jsFiles) {
    const sourcePath = path.join(sourceDir, fileName);
    const targetPath = path.join(targetDir, fileName);

    if (!fs.existsSync(targetPath)) {
      fs.copyFileSync(sourcePath, targetPath);
      copied += 1;
    }
  }

  return copied;
}

function ensureBuiltinPages(serverDir) {
  const pagesDir = path.join(serverDir, "pages");
  const manifestPath = path.join(serverDir, "pages-manifest.json");

  fs.mkdirSync(pagesDir, { recursive: true });

  let manifest = {};
  if (fs.existsSync(manifestPath)) {
    try {
      manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    } catch {
      manifest = {};
    }
  }

  let manifestUpdated = false;
  let created = 0;

  for (const [route, modulePath] of Object.entries(BUILTIN_PAGE_MODULES)) {
    let relativeTarget = manifest[route];
    if (!relativeTarget) {
      relativeTarget = `pages/${route.slice(1)}.js`;
      manifest[route] = relativeTarget;
      manifestUpdated = true;
    }

    const absoluteTarget = path.join(serverDir, ...relativeTarget.split("/"));
    if (!fs.existsSync(absoluteTarget)) {
      fs.mkdirSync(path.dirname(absoluteTarget), { recursive: true });
      fs.writeFileSync(
        absoluteTarget,
        `module.exports = require(\"${modulePath}\");\n`,
        "utf8"
      );
      created += 1;
    }
  }

  if (manifestUpdated) {
    fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  }

  return { created, manifestUpdated };
}

const distDirName = pickDistDir();
if (!distDirName) {
  log("skip: folder dist Next.js belum ada.");
  process.exit(0);
}

const serverDir = path.join(projectRoot, distDirName, "server");
const chunksDir = path.join(serverDir, "chunks");
const vendorChunksDir = path.join(serverDir, "vendor-chunks");
const chunksVendorDir = path.join(chunksDir, "vendor-chunks");

log(`target dist: ${distDirName}`);
log("runtime tidak dimodifikasi, hanya menyiapkan fallback chunk.");

const builtinResult = ensureBuiltinPages(serverDir);
log(`fallback pages bawaan: ${builtinResult.created} file.`);
if (builtinResult.manifestUpdated) {
  log("pages-manifest diperbarui.");
}

if (!fs.existsSync(chunksDir)) {
  log("skip: folder server/chunks tidak ditemukan.");
  process.exit(0);
}

const copiedToRoot = copyMissingFiles(chunksDir, serverDir);
log(`fallback chunk root server: ${copiedToRoot} file.`);

const copiedVendorToChunks = copyMissingFiles(vendorChunksDir, chunksVendorDir);
log(`mirror vendor -> chunks/vendor: ${copiedVendorToChunks} file.`);

const copiedChunksToVendor = copyMissingFiles(chunksVendorDir, vendorChunksDir);
log(`mirror chunks/vendor -> vendor: ${copiedChunksToVendor} file.`);
