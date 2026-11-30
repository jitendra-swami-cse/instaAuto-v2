const path = require("path");
const fs = require("fs").promises;

const Logger = require("./modules/CoreModules/Logger.js");
const MediaEditor = require("./modules/MediaEditingModules/MediaEditor.js");
const Utils = require("./utils/utils.js");

// -=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
// 👇 SET THIS to wherever you want the .webm saved.
// You can give an absolute path or a path relative to this script.
const VIDEO_SAVE_PATH = path.resolve(__dirname, "recordings", "instagram-recording.webm");
// -=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-

async function main() {
  await Logger.init();

  console.log("Starting.....");
  // -=-=-=-=-==-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
  const username = "Jitendra_goswami132";

  const profilePath = path.resolve(process.cwd(), "data", username);

  const mediaItems = [];
  // step 1. get all images exists in the folder "profilePath" or in it's children hirarchy
  // step 2. push there paths in mediaItems array in {mediaPath: pathOfImage}
  // step 3. add there data path in their respective object i.e in mediaItems array if an object have mediaPath "........imageName.jpg" or
  //                               "........imageName.webp" then remove everything after last fullstop (".") and add "json" after that ".",
  //                                                      that will be "profileDataPath"
  // step 4. read json file from that profileDataPath and add in the respective object
  async function getImages(dir) {
    return (
      await Promise.all(
        (await fs.readdir(dir, { withFileTypes: true })).map((entry) => {
          const file = path.join(dir, entry.name);
          return entry.isDirectory() ? getImages(file) : entry.isFile() && /\.(jpe?g|png|gif|webp|bmp|svg|tiff?|avif)$/i.test(entry.name) ? [file] : [];
        }),
      )
    ).flat();
  }
  mediaItems.push(...(await getImages(profilePath)).map((mediaPath) => ({ mediaPath })));
  await Promise.all(
    mediaItems.map(async (item) => {
      item.profileDataPath = item.mediaPath.replace(/\.[^.]+$/, ".json");
      item.profileData = JSON.parse(await fs.readFile(item.profileDataPath, "utf8"));
    }),
  );

  // Edit media that has not been edited, then save the result to its profile data.
  for (const item of mediaItems) {
    if (item.profileData.mediaEdited) continue;

    try {
      const pathToEditedMedia = await MediaEditor.imageEditor(item.mediaPath);
      if (!pathToEditedMedia) continue;

      item.profileData.mediaEditedPath = pathToEditedMedia;
      item.profileData.mediaEdited = Utils.getDateTime();
      await fs.writeFile(item.profileDataPath, JSON.stringify(item.profileData, null, 2), "utf8");
    } catch (error) {
      console.error(`Failed to edit ${item.mediaPath}:`, error);
    }
  }
  // -=-=-=-=-==-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
  console.log("Ended........");
}

main();
