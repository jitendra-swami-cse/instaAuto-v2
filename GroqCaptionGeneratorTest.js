/**
 * Standalone Groq caption-generation test.
 *
 * Pass original (un-edited) media paths. This test reads the related sidecar
 * JSON and calls the same Groq module used by the background worker.
 * It does not modify media files or JSON files.
 *
 * Usage:
 * npm run test:captions -- "path-to-original-image" "path-to-original-video"
 */

const fs = require("fs-extra");
const path = require("path");

require("dotenv").config({ path: path.resolve(__dirname, ".env") });

const Logger = require("./modules/CoreModules/Logger.js");
const GroqCaptionGenerator = require("./modules/CaptionGenerationModules/GroqCaptionGenerator.js");

function getMetadataPath(mediaPath) {
  return path.join(path.dirname(mediaPath), `${path.parse(mediaPath).name}.json`);
}

async function testMedia(mediaPath) {
  const absoluteMediaPath = path.resolve(mediaPath);

  if (path.basename(absoluteMediaPath).toLowerCase().startsWith("edited_")) {
    throw new Error("Pass the ORIGINAL downloaded media file, not an edited_ file.");
  }

  const mediaStats = await fs.stat(absoluteMediaPath).catch(() => null);

  if (!mediaStats?.isFile() || mediaStats.size === 0) {
    throw new Error(`Original media file does not exist or is empty: ${absoluteMediaPath}`);
  }

  const metadataPath = getMetadataPath(absoluteMediaPath);
  const postMetadata = await fs.readJson(metadataPath).catch((error) => {
    throw new Error(`Could not read related post JSON "${metadataPath}": ${error.message}`);
  });

  await Logger.info(`Testing original media: ${absoluteMediaPath}`);
  await Logger.info(`Related metadata: ${metadataPath}`);

  const result = await GroqCaptionGenerator.generateCaptionSuggestions({
    post: postMetadata,
    mediaPath: absoluteMediaPath,
    captionCount: Number.parseInt(process.env.CAPTION_GENERATOR_COUNT || "3", 10),
    languagePreference: process.env.CAPTION_GENERATOR_LANGUAGE || "Natural Hinglish, Hindi or informal English",
    referencePosts: [],
  });

  console.log("\n" + "=".repeat(65));
  console.log(`CAPTION RESULT: ${path.basename(absoluteMediaPath)}`);
  console.log("=".repeat(65));
  console.log("Model:", result.model);
  console.log("Request ID:", result.requestId || "Not supplied");
  console.log("Token usage:", JSON.stringify(result.usage, null, 2));
  console.log("Rate limits:", JSON.stringify(result.rateLimits, null, 2));
  console.log("Category:", result.postCategory);
  console.log("Visual summary:", result.visualSummary);
  console.log("Mood:", result.mood);
  console.log("\nRecommended caption:\n" + result.recommendedCaption);

  result.captionSuggestions.forEach((suggestion, index) => {
    console.log(`\n${index + 1}. ${suggestion.style}`);
    console.log("Caption:", suggestion.caption);
    console.log("Reason:", suggestion.reason);
  });

  await Logger.success(`Caption test passed: ${absoluteMediaPath}`);
}

async function main() {
  const mediaPaths = process.argv.slice(2);

  if (!mediaPaths.length) {
    console.log(`
Usage:
  npm run test:captions -- "original-image.jpg" "original-video.webm"

Pass one or more ORIGINAL media paths. The matching JSON sidecar must exist
beside each media file. No media or JSON files are modified.
`);
    return;
  }

  await Logger.init();

  let failedTests = 0;

  for (const mediaPath of mediaPaths) {
    try {
      await testMedia(mediaPath);
    } catch (error) {
      failedTests += 1;
      await Logger.error(`Caption test failed for "${mediaPath}".`, error);
    }
  }

  console.log("\n================ TEST SUMMARY ================");
  console.log("Media tested:", mediaPaths.length);
  console.log("Passed:", mediaPaths.length - failedTests);
  console.log("Failed:", failedTests);
  console.log("Original media modified: No");
  console.log("Original JSON modified: No");

  if (failedTests) process.exitCode = 1;
}

main().catch(async (error) => {
  await Logger.error("Groq caption test could not start.", error);
  process.exitCode = 1;
});
