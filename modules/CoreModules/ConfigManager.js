const fs = require("fs-extra");
const path = require("path");
const Utils = require("../../utils/utils.js");

// require("dotenv").config({
//   path: require("path").join(__dirname, "../../.env"),
// });

class ConfigManager {
  constructor() {
    // Paths
    // const userDataDir = require("path").resolve(__dirname, "../profiles");

    this.configPath = path.join(__dirname, "..", "..", "config");
    this.instaConfigPath = path.join(this.configPath, "instaConfig.json");
    this.browserConfigPath = path.join(this.configPath, "borwserConfig.json");

    this.dataDirPath = path.join(__dirname, "..", "data");
    this.profilesDataDirPath = path.join(this.dataDirPath, "allProfilesData.json");

    this.logsDirPath = path.join(this.dataDirPath, "logs");

    // Variables/Properties
    this.environment = process.env.ENVIRONMENT || "development";
    this.instaConfig = {};
    this.browserConfig = {};

    this.instaConfig = this.loadJson(this.instaConfigPath, {});
    this.browserConfig = this.loadJson(this.browserConfigPath, {});
  }

  loadAll = () => {
    this.instaConfig = this.loadJson(this.instaConfigPath, {});
    this.browserConfig = this.loadJson(this.browserConfigPath, {});
    console.log("[ConfigManager] Configuration loaded.");
  };

  loadJson = (filePath, defaultValue) => {
    try {
      if (fs.existsSync(filePath)) {
        const data = fs.readFileSync(filePath, "utf-8");
        return JSON.parse(data);
      }
    } catch (error) {
      console.error(`[ConfigManager] Error reading file ${filePath}:`, error.message);
    }
    return defaultValue;
  };

  writeJson = (filePath, valueToWrite) => {
    try {
      fs.outputJsonSync(filePath, valueToWrite, { spaces: 2 });
      return true;
    } catch (error) {
      console.error(`[ConfigManager] Error writing file ${filePath}:`, error.message);
      return false;
    }
  };

  createProfileStructure = async (username) => {
    const profilePath = path.resolve(process.cwd(), "data", username);

    await fs.ensureDir(profilePath);
    await fs.ensureDir(path.join(profilePath, "images"));
    await fs.ensureDir(path.join(profilePath, "videos"));
    await fs.ensureDir(path.join(profilePath, "carousels"));

    return profilePath;
  };

  getProfile = async (username) => {
    const profilePath = path.resolve(process.cwd(), "data", username, `${username}.json`);
    const profileData = await this.loadJson(profilePath, { posts: [] });
    profileData.posts ||= [];
    return profileData;
  };

  /**
   * Count distinct Instagram posts already saved for this profile.
   * Carousel media rows share a postCode and therefore count as one Instagram post.
   */
  getScrapeProgress = async (username, targetPostCount) => {
    const profile = username ? await this.getProfile(username) : this.currentProfile;
    const posts = Array.isArray(profile?.posts) ? profile.posts : [];
    const scrapedPostCodes = new Set(
      posts
        .map((post) => String(post?.postCode || "").trim())
        .filter(Boolean)
    );
    const scrapedPostCount = scrapedPostCodes.size;
    const target = Math.max(0, Number.parseInt(targetPostCount, 10) || 0);

    return {
      scrapedPostCount,
      targetPostCount: target,
      remainingPostCount: Math.max(0, target - scrapedPostCount),
      isComplete: target > 0 && scrapedPostCount >= target,
    };
  };

  /* ────────────────────────────── Check status of current Profile or Post ────────────────────────────── */
  checkPostStatus = async (postMediaDetailsArr, username) => {
    const profile = username ? await this.getProfile(username) : this.currentProfile;
    const savedPosts = Array.isArray(profile?.posts) ? profile.posts : [];

    return postMediaDetailsArr.map((postToCheckStatus) => {
      const postDataExists = savedPosts.some((post) => (
        post.postCode === postToCheckStatus.postCode &&
        String(post.imgIndex ?? "") === String(postToCheckStatus.imgIndex ?? "")
      ));

      if (!postDataExists) {
        return { ...postToCheckStatus, postDataExists: false, postNeedUpdate: true };
      }

      const label = postToCheckStatus.imgIndex
        ? `Carousel post ${postToCheckStatus.postCode}, slide ${postToCheckStatus.imgIndex}`
        : `Post ${postToCheckStatus.postCode}`;
      console.log(`[ConfigManager] ${label} already exists; skipping download.`);
      return { ...postToCheckStatus, postDataExists: true, postNeedUpdate: false };
    });
  };

  updatePostStatus = async (postToUpdate) => {
    try {
      if (!postToUpdate || !postToUpdate.postCode) {
        throw new Error("Cannot update profile scrape status: postCode is missing.");
      }

      this.currentProfile ||= { posts: [] };
      if (!Array.isArray(this.currentProfile.posts)) this.currentProfile.posts = [];

      const targetImgIndex = String(postToUpdate.imgIndex ?? "");
      const existingIndex = this.currentProfile.posts.findIndex((post) => (
        post.postCode === postToUpdate.postCode &&
        String(post.imgIndex ?? "") === targetImgIndex
      ));

      const updatedPost = {
        ...(existingIndex >= 0 ? this.currentProfile.posts[existingIndex] : {}),
        ...postToUpdate,
        postLastScrapedAt: Utils.getDateTime(),
      };

      if (existingIndex >= 0) this.currentProfile.posts[existingIndex] = updatedPost;
      else this.currentProfile.posts.push(updatedPost);

      return true;
    } catch (error) {
      console.error("[ConfigManager] Failed to update post status:", error);
      return false;
    }
  };

  /* ────────────────────────────── Write data of current Profile or Post ────────────────────────────── */
  writeCurrenProfileStatus = async (username) => {
    username ||= this.currentProfile?.username;
    if (!username) throw new Error("Cannot save profile status: username is missing.");
    const profilePath = this.currentProfile?.profilePath || path.resolve(process.cwd(), "data", username);
    const filePath = path.join(profilePath, `${username}.json`);
    this.writeJson(filePath, this.currentProfile || {});
  };
  //   getAccounts() {
  //   return this.accounts;
  // }

  // getEnabledAccounts() {
  //   return this.accounts.filter((acc) => acc.enabled);
  // }

  // getAppConfig() {
  //   return this.appConfig;
  // }
}

module.exports = new ConfigManager();
