const path = require("path");
const fs = require("fs-extra");

const Logger = require("./modules/CoreModules/Logger.js");
const MediaEditor = require("./modules/MediaEditingModules/MediaEditor.js");

const USERNAME = "Jitendra_goswami132";

// null means save edited files beside their originals.
// To use a separate folder, set this to:
// path.resolve(__dirname, "data", USERNAME, "edited")
const OUTPUT_ROOT = null;

const IMAGE_EXTENSIONS = new Set([
  ".jpg", ".jpeg", ".png", ".gif", ".bmp", ".tif", ".tiff", ".webp", ".avif",
]);

const VIDEO_EXTENSIONS = new Set([
  ".mp4", ".m4v", ".mov", ".webm", ".mkv", ".avi",
]);

const isEditedOutput = (fileName) => /^edited_/i.test(fileName);

async function findMediaFiles(directory) {
  const found = [];
  const entries = await fs.readdir(directory, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      // Ignore the separate output directory when one is configured inside profilePath.
      if (OUTPUT_ROOT && path.resolve(fullPath) === path.resolve(OUTPUT_ROOT)) continue;
      found.push(...await findMediaFiles(fullPath));
      continue;
    }

    if (!entry.isFile() || isEditedOutput(entry.name)) continue;

    const extension = path.extname(entry.name).toLowerCase();
    if (IMAGE_EXTENSIONS.has(extension) || VIDEO_EXTENSIONS.has(extension)) {
      found.push(fullPath);
    }
  }

  return found;
}

async function updateSidecarIfPresent(mediaPath, outputFile) {
  const sidecarPath = path.join(
    path.dirname(mediaPath),
    `${path.parse(mediaPath).name}.json`
  );

  if (!(await fs.pathExists(sidecarPath))) {
    console.log(`No JSON sidecar found; skipping metadata update: ${sidecarPath}`);
    return;
  }

  try {
    const metadata = await fs.readJson(sidecarPath);
    metadata.mediaEditedPath = outputFile;
    metadata.mediaEdited = new Date().toISOString();
    await fs.writeJson(sidecarPath, metadata, { spaces: 2 });
    console.log(`Updated metadata: ${sidecarPath}`);
  } catch (error) {
    console.error(`Edited file exists, but metadata update failed for ${sidecarPath}:`, error);
  }
}

async function main() {
  if (Logger && typeof Logger.init === "function") {
    await Logger.init();
  }

  console.log("Starting Media Editing Test...");

  const profilePath = path.resolve(__dirname, "data", USERNAME);
  if (!(await fs.pathExists(profilePath))) {
    throw new Error(`Profile data directory does not exist: ${profilePath}`);
  }

  const mediaFiles = await findMediaFiles(profilePath);
  console.log(`Found ${mediaFiles.length} original media file(s).`);

  let succeeded = 0;
  let failed = 0;

  for (const mediaPath of mediaFiles) {
    const extension = path.extname(mediaPath).toLowerCase();
    const isImage = IMAGE_EXTENSIONS.has(extension);
    const relativeDirectory = path.relative(profilePath, path.dirname(mediaPath));
    const outputDir = OUTPUT_ROOT
      ? path.join(OUTPUT_ROOT, relativeDirectory)
      : path.dirname(mediaPath);

    try {
      console.log(`\nEditing ${isImage ? "image" : "video"}: ${mediaPath}`);

      const result = isImage
        ? await MediaEditor.imageEditor(mediaPath, {
            mirrorImage: true,
            highOpacityOverlay: false,
            outputDir,
          })
        : await MediaEditor.videoEditor(mediaPath, { outputDir });

      if (!result || result.success !== true || !result.outputFile) {
        throw new Error("MediaEditor returned an invalid result.");
      }

      await updateSidecarIfPresent(mediaPath, result.outputFile);
      console.log(`SUCCESS: ${result.outputFile}`);
      succeeded++;
    } catch (error) {
      console.error(`FAILED: ${mediaPath}\n${error.stack || error.message}`);
      failed++;
    }
  }

  console.log("\n========== Media Editing Test Summary ==========");
  console.log(`Found: ${mediaFiles.length}`);
  console.log(`Succeeded: ${succeeded}`);
  console.log(`Failed: ${failed}`);
  console.log("================================================");
}

main().catch((error) => {
  console.error("Media editing test terminated:", error);
  process.exitCode = 1;
});
