// Load .env before importing modules that read process.env during initialization.
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, ".env") });

const ConfigManager = require("./modules/CoreModules/ConfigManager.js");
const Logger = require("./modules/CoreModules/Logger.js");
const Browser = require("./modules/CoreModules/Browser");
const EnhancedPage = require("./modules/CoreModules/EnhancedPage");
const InstagramScraper = require("./modules/InstagramModules/InstagramScraper.js");
const Instagram = require("./modules/InstagramModules/Instagram.js");
const BackgroundMediaEditor = require("./modules/MediaEditingModules/MediaEditingBackgroundWorker.js");

async function main() {
  console.log("Starting.....");

  await Logger.init();

  // Start media editing independently of Instagram scraping.
  // It scans data/ and processes stable, not-yet-edited media in the background.
  if (String(process.env.backGroundEditorProcess).trim().toLowerCase() === "true") {
    BackgroundMediaEditor.start();
  } else {
    console.log("[Main] Background media editing is disabled. " + "Set backGroundEditorProcess=true in .env to enable it.");
  }

  // =========== Code under testing and Development ==============
  const username = "Jitendra_goswami132";

  const profileInfo = await InstagramScraper.scrapeProfile(username);
  console.log("Profile Info:", profileInfo);

  // =========================
  console.log("Ended........");
}

main().catch((error) => {
  console.error("[Main] Application failed:", error);
  BackgroundMediaEditor.stop();
  process.exitCode = 1;
});

// -=-=-=-=-=-=-=- functions tested and working -=-=-=-=-=-=-=-
//1.
// await Browser.initialize(2);
// await EnhancedPage.navigateTo("https://www.youtube.com/");
// const els = await EnhancedPage.getAllElementIds();
// 2.
// await InstagramScraper.init();
// 3.
// await Instagram.init();
// await Instagram.navigateToProfile("Jitendra_goswami132");
// const profileInfo = await InstagramScraper.scrapeProfileMetadata();
