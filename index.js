// Load environment variables before importing modules that read process.env.
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, ".env") });

const Logger = require("./modules/CoreModules/Logger.js");
const InstagramScraper = require("./modules/InstagramModules/InstagramScraper.js");
const MediaEditingBatch = require("./modules/MediaEditingModules/MediaEditingBackgroundWorker.js");
const CaptionGenerationBatch = require("./modules/CaptionGenerationModules/CaptionGenerationBackgroundWorker.js");

async function runPhase(label, operation) {
  await Logger.info("============================================================");
  await Logger.info(label);
  try {
    return await operation();
  } catch (error) {
    // A phase-level failure is recorded, but does not prevent later phases
    // from processing media that is already present on disk.
    await Logger.error(`${label} encountered a fatal phase-level error. Continuing to the next phase.`, error);
    return { phaseError: true, error: error.message };
  }
}

async function main() {
  const applicationStartedAt = Date.now();
  await Logger.init();
  await Logger.info("Starting Insta Auto in sequential, foreground mode.");
  await Logger.info("Execution order: scrape all posts -> edit all eligible media -> generate all eligible captions.");
  await Logger.info("Background worker timers are not started by this entry point.");

  const username = process.env.INSTAGRAM_USERNAME || "whos._.bear";
  // const username = process.env.INSTAGRAM_USERNAME || "Jitendra_goswami132";
  const maxPosts = process.env.INSTAGRAM_MAX_POSTS ? Number.parseInt(process.env.INSTAGRAM_MAX_POSTS, 10) : 100;

  const scrapeSummary = await runPhase("PHASE 1/3: SCRAPING", async () => {
    await Logger.info(`Target Instagram profile: ${username}`);
    return InstagramScraper.scrapeProfile(username, { maxPosts });
  });

  const editingSummary = await runPhase("PHASE 2/3: MEDIA EDITING", async () => MediaEditingBatch.runBatch());

  const captionSummary = await runPhase("PHASE 3/3: CAPTION GENERATION", async () => CaptionGenerationBatch.runBatch());

  const elapsedSeconds = ((Date.now() - applicationStartedAt) / 1000).toFixed(1);
  await Logger.info("============================================================");
  await Logger.info("INSTA AUTO — FINAL RUN SUMMARY");
  await Logger.info(`Profile: ${username}`);
  await Logger.info(`Scraping: ${JSON.stringify(scrapeSummary)}`);
  await Logger.info(`Media editing: ${JSON.stringify(editingSummary)}`);
  await Logger.info(`Caption generation: ${JSON.stringify(captionSummary)}`);
  await Logger.info(`Total execution time: ${elapsedSeconds}s`);
  await Logger.success("All three sequential phases have finished.");

  const hasPhaseError = [scrapeSummary, editingSummary, captionSummary].some((summary) => summary?.phaseError);
  if (hasPhaseError) process.exitCode = 1;
}

main().catch(async (error) => {
  await Logger.error("Unexpected application-level failure.", error);
  process.exitCode = 1;
});
