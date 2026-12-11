const fs = require("fs-extra");
const path = require("path");
const GroqCaptionGenerator = require("./GroqCaptionGenerator.js");
const Logger = require("../CoreModules/Logger.js");
const Utils = require("../../utils/utils.js");

const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const VIDEO_EXTENSIONS = new Set([".mp4", ".m4v", ".mov", ".webm", ".mkv", ".avi"]);

class CaptionGenerationBackgroundWorker {
  constructor(options = {}) {
    this.projectRoot = path.resolve(process.cwd());
    this.dataDirectory = path.join(this.projectRoot, "data");
    this.captionGenerator = options.captionGenerator || GroqCaptionGenerator;
    this.logger = options.logger || Logger;

    this.scanIntervalMs = this._readPositiveInteger(process.env.CAPTION_WORKER_SCAN_INTERVAL_MS, 30000);
    this.minimumFileAgeMs = this._readPositiveInteger(process.env.CAPTION_WORKER_MINIMUM_FILE_AGE_MS, 10000);
    this.requiredStableScans = Math.max(2, this._readPositiveInteger(process.env.CAPTION_WORKER_REQUIRED_STABLE_SCANS, 2));
    this.retryDelayMs = this._readPositiveInteger(process.env.CAPTION_WORKER_RETRY_DELAY_MS, 600000);
    this.captionCount = this._readPositiveInteger(process.env.CAPTION_GENERATOR_COUNT, 3);
    this.captionLanguage = process.env.CAPTION_GENERATOR_LANGUAGE || "Natural Hinglish, Hindi or informal English";
    this.enabled = this._isTrue(process.env.backgroundCaptionProcess);

    this.started = false;
    this.scanInProgress = false;
    this.scanTimer = null;
    this.fileStates = new Map();
    this.processingFiles = new Set();
    this.retryAfter = new Map();
  }

  _isTrue(value) {
    return (
      String(value || "")
        .trim()
        .toLowerCase() === "true"
    );
  }

  _readPositiveInteger(value, fallback) {
    const parsedValue = Number.parseInt(value, 10);
    return Number.isInteger(parsedValue) && parsedValue > 0 ? parsedValue : fallback;
  }

  _getMediaType(filePath) {
    const extension = path.extname(filePath).toLowerCase();
    if (IMAGE_EXTENSIONS.has(extension)) return "image";
    if (VIDEO_EXTENSIONS.has(extension)) return "video";
    return null;
  }

  _isOriginalMedia(filePath) {
    return !path.basename(filePath).toLowerCase().startsWith("edited_") && Boolean(this._getMediaType(filePath));
  }

  _getRelatedJsonPath(mediaPath) {
    return path.join(path.dirname(mediaPath), `${path.parse(mediaPath).name}.json`);
  }

  _getEditedMediaPath(mediaPath) {
    const mediaType = this._getMediaType(mediaPath);
    const parsedPath = path.parse(mediaPath);

    if (mediaType === "image") {
      const outputExtension = parsedPath.ext.toLowerCase() === ".webp" ? ".webp" : ".jpg";
      return path.join(parsedPath.dir, `edited_low_opac_${parsedPath.name}${outputExtension}`);
    }

    if (mediaType === "video") {
      return path.join(parsedPath.dir, `edited_${parsedPath.name}.mp4`);
    }

    return null;
  }

  _getProfileJsonPath(mediaPath) {
    const profileDirectory = path.dirname(path.dirname(mediaPath));
    const profileName = path.basename(profileDirectory);
    return path.join(profileDirectory, `${profileName}.json`);
  }

  async _collectOriginalMedia(directory, results = []) {
    let entries;

    try {
      entries = await fs.readdir(directory, { withFileTypes: true });
    } catch (error) {
      await this.logger.warn(`Cannot read media directory "${directory}": ${error.message}`);
      return results;
    }

    for (const entry of entries) {
      const fullPath = path.join(directory, entry.name);

      if (entry.isDirectory()) {
        if (!entry.name.toLowerCase().startsWith("media_edit_")) {
          await this._collectOriginalMedia(fullPath, results);
        }
        continue;
      }

      if (entry.isFile() && this._isOriginalMedia(fullPath)) {
        results.push(fullPath);
      }
    }

    return results;
  }

  async _getValidFileStats(filePath) {
    try {
      const stats = await fs.stat(filePath);
      return stats.isFile() && stats.size > 0 ? stats : null;
    } catch {
      return null;
    }
  }

  _isFileStable(filePath, stats, now) {
    const previousState = this.fileStates.get(filePath);

    if (!previousState || previousState.size !== stats.size || previousState.mtimeMs !== stats.mtimeMs) {
      this.fileStates.set(filePath, {
        size: stats.size,
        mtimeMs: stats.mtimeMs,
        stableScans: 1,
      });
      return false;
    }

    previousState.stableScans += 1;

    return now - stats.mtimeMs >= this.minimumFileAgeMs && previousState.stableScans >= this.requiredStableScans;
  }

  async _readJsonFile(filePath) {
    if (!(await fs.pathExists(filePath))) return null;

    try {
      return await fs.readJson(filePath);
    } catch (error) {
      throw new Error(`Could not read JSON file "${filePath}": ${error.message}`);
    }
  }

  async _writeJsonFile(filePath, data) {
    await fs.writeJson(filePath, data, { spaces: 2 });
  }

  _findProfilePost(posts, mediaMetadata) {
    if (!Array.isArray(posts)) return -1;

    return posts.findIndex((post) => post.postCode === mediaMetadata.postCode && (post.imgIndex ?? null) === (mediaMetadata.imgIndex ?? null));
  }

  _getReferencePosts(profileData, currentMetadata) {
    if (!Array.isArray(profileData?.posts)) return [];

    // Reference posts are used only to infer the creator's writing style.
    // Do not send engagement counts, comments, URLs, or full metadata.
    return profileData.posts
      .filter((post) => post.postCode !== currentMetadata.postCode)
      .slice(0, 12)
      .map((post) => ({
        originalCaption: String(post.originalPostDescription || post.postDescription || "")
          .trim()
          .slice(0, 500),
        category: String(post.postCategory || "")
          .trim()
          .slice(0, 60),
      }))
      .filter((post) => post.originalCaption || post.category);
  }

  async _isReadyForCaption(mediaPath) {
    const editedMediaPath = this._getEditedMediaPath(mediaPath);
    const editedStats = await this._getValidFileStats(editedMediaPath);
    if (!editedStats) return false;

    const metadataPath = this._getRelatedJsonPath(mediaPath);
    const metadata = await this._readJsonFile(metadataPath);
    if (!metadata || !metadata.mediaEdited) return false;

    const profilePath = this._getProfileJsonPath(mediaPath);
    const profileData = await this._readJsonFile(profilePath);
    if (!profileData) return true;

    const postIndex = this._findProfilePost(profileData.posts, metadata);
    if (postIndex === -1) return true;

    const profilePost = profileData.posts[postIndex];
    const captionExists = Boolean(metadata.captionGeneration?.recommendedCaption);
    const profileIsSynced =
      profilePost.generatedCaptionAt === metadata.generatedCaptionAt &&
      profilePost.postDescription === metadata.postDescription &&
      profilePost.captionGeneration?.recommendedCaption === metadata.captionGeneration?.recommendedCaption;

    return !captionExists || !profileIsSynced;
  }

  async _generateCaption(mediaPath, metadata, profileData) {
    const originalPostDescription = metadata.originalPostDescription ?? metadata.postDescription ?? "";

    // Pass the original downloaded media to Groq. Edited media is only used as
    // a readiness check and is never supplied to the caption-generation API.
    return this.captionGenerator.generateCaptionSuggestions({
      post: {
        ...metadata,
        postDescription: originalPostDescription,
      },
      mediaPath,
      captionCount: this.captionCount,
      languagePreference: this.captionLanguage,
      referencePosts: this._getReferencePosts(profileData, metadata),
    });
  }

  async _updateProfilePost(profilePath, metadata) {
    const profileData = await this._readJsonFile(profilePath);
    if (!profileData) {
      throw new Error(`Profile JSON file is missing: ${profilePath}`);
    }

    const postIndex = this._findProfilePost(profileData.posts, metadata);
    if (postIndex === -1) {
      throw new Error(`Could not find profile post matching postCode "${metadata.postCode}" and imgIndex "${metadata.imgIndex ?? "null"}".`);
    }

    const profilePost = profileData.posts[postIndex];

    profilePost.mediaEdited = metadata.mediaEdited;
    profilePost.originalPostDescription = metadata.originalPostDescription ?? profilePost.originalPostDescription ?? "";
    profilePost.postDescription = metadata.postDescription;
    profilePost.captionGeneration = metadata.captionGeneration;
    profilePost.generatedCaptionAt = metadata.generatedCaptionAt;

    await this._writeJsonFile(profilePath, profileData);
    await this.logger.success(`Updated generated description in profile JSON: ${profilePath}`);
  }

  async _processMedia(mediaPath) {
    if (this.processingFiles.has(mediaPath)) return;
    this.processingFiles.add(mediaPath);

    try {
      const metadataPath = this._getRelatedJsonPath(mediaPath);
      const profilePath = this._getProfileJsonPath(mediaPath);
      const metadata = await this._readJsonFile(metadataPath);

      if (!metadata) {
        throw new Error(`Related post metadata JSON is missing: ${metadataPath}`);
      }

      if (!metadata.mediaEdited) {
        throw new Error(`Media has no mediaEdited timestamp yet. Waiting for media editor: ${metadataPath}`);
      }

      const editedMediaPath = this._getEditedMediaPath(mediaPath);
      if (!(await this._getValidFileStats(editedMediaPath))) {
        throw new Error(`Edited counterpart is missing or empty: ${editedMediaPath}`);
      }

      const profileData = await this._readJsonFile(profilePath);
      if (!profileData) {
        throw new Error(`Profile JSON file is missing: ${profilePath}`);
      }

      const profilePostIndex = this._findProfilePost(profileData.posts, metadata);
      if (profilePostIndex === -1) {
        throw new Error(`Matching post not found in profile JSON: ${metadata.postCode}`);
      }

      if (!metadata.captionGeneration?.recommendedCaption) {
        await this.logger.info(`Generating caption from original ${this._getMediaType(mediaPath)}: ${mediaPath}`);

        const captionResult = await this._generateCaption(mediaPath, metadata, profileData);
        const originalPostDescription = metadata.originalPostDescription ?? metadata.postDescription ?? "";

        metadata.originalPostDescription = originalPostDescription;
        metadata.postDescription = captionResult.recommendedCaption;
        metadata.captionGeneration = captionResult;
        metadata.generatedCaptionAt = Utils.getDateTime();

        // Save the sidecar first. If profile synchronization fails, the next
        // scan reuses this result instead of making another paid/quota request.
        await this._writeJsonFile(metadataPath, metadata);
        await this.logger.success(`Saved generated description in media JSON: ${metadataPath}`);
      } else {
        await this.logger.info(`Caption already exists in media JSON; checking profile synchronization: ${mediaPath}`);
      }

      await this._updateProfilePost(profilePath, metadata);
      this.retryAfter.delete(mediaPath);
      await this.logger.success(`Caption processing completed: ${mediaPath}`);
    } catch (error) {
      this.retryAfter.set(mediaPath, Date.now() + this.retryDelayMs);
      await this.logger.error(`Caption processing failed for "${mediaPath}". Retry scheduled in ${this.retryDelayMs} ms.`, error);
    } finally {
      this.processingFiles.delete(mediaPath);
    }
  }

  async scanOnce() {
    if (!this.enabled || !this.started || this.scanInProgress) return;

    this.scanInProgress = true;

    try {
      if (!(await fs.pathExists(this.dataDirectory))) {
        await this.logger.warn(`Data directory does not exist: ${this.dataDirectory}`);
        return;
      }

      const now = Date.now();
      const mediaFiles = await this._collectOriginalMedia(this.dataDirectory);
      const discoveredFiles = new Set(mediaFiles);
      const readyFiles = [];

      for (const mediaPath of mediaFiles) {
        if (this.processingFiles.has(mediaPath) || now < (this.retryAfter.get(mediaPath) || 0)) continue;

        const stats = await this._getValidFileStats(mediaPath);
        if (!stats || !this._isFileStable(mediaPath, stats, now)) continue;

        if (await this._isReadyForCaption(mediaPath)) {
          readyFiles.push(mediaPath);
        }
      }

      for (const trackedPath of this.fileStates.keys()) {
        if (!discoveredFiles.has(trackedPath)) {
          this.fileStates.delete(trackedPath);
          this.retryAfter.delete(trackedPath);
        }
      }

      if (readyFiles.length) {
        await this.logger.info(`${readyFiles.length} original media file(s) ready for caption generation.`);
      }

      // Process one media item at a time to respect Groq's free-tier limits.
      for (const mediaPath of readyFiles) {
        await this._processMedia(mediaPath);
      }
    } catch (error) {
      await this.logger.error("Caption-generation scan failed.", error);
    } finally {
      this.scanInProgress = false;
    }
  }

  /** Run a complete, one-shot caption pass. No timers or background worker are started. */
  async runBatch() {
    const startedAt = Date.now();
    const summary = { discovered: 0, waitingForEdit: 0, alreadyComplete: 0, succeeded: 0, failed: 0 };

    await this.logger.info("============================================================");
    await this.logger.info("PHASE 3/3: CAPTION GENERATION — starting sequential batch");
    await this.logger.info(`Scanning data directory: ${this.dataDirectory}`);

    if (!(await fs.pathExists(this.dataDirectory))) {
      await this.logger.warn(`Caption generation skipped: data directory does not exist: ${this.dataDirectory}`);
      return summary;
    }

    let mediaFiles = [];
    try {
      mediaFiles = await this._collectOriginalMedia(this.dataDirectory);
    } catch (error) {
      await this.logger.error("Could not scan original media files for captions.", error);
      return summary;
    }

    mediaFiles.sort((a, b) => a.localeCompare(b));
    summary.discovered = mediaFiles.length;
    await this.logger.info(`Caption scan complete. Found ${mediaFiles.length} original media file(s).`);

    for (let index = 0; index < mediaFiles.length; index += 1) {
      const mediaPath = mediaFiles[index];
      const progress = `[${index + 1}/${mediaFiles.length}]`;

      try {
        const metadataPath = this._getRelatedJsonPath(mediaPath);
        const metadata = await this._readJsonFile(metadataPath);
        if (!metadata?.mediaEdited) {
          summary.waitingForEdit += 1;
          await this.logger.info(`${progress} SKIP — media editing metadata is not complete yet: ${mediaPath}`);
          continue;
        }

        if (!(await this._isReadyForCaption(mediaPath))) {
          const profilePath = this._getProfileJsonPath(mediaPath);
          const profileData = await this._readJsonFile(profilePath);
          const postIndex = this._findProfilePost(profileData?.posts, metadata);
          const profilePost = postIndex >= 0 ? profileData.posts[postIndex] : null;
          const sidecarHasCaption = Boolean(metadata.captionGeneration?.recommendedCaption);
          const profileInSync =
            sidecarHasCaption &&
            profilePost &&
            profilePost.generatedCaptionAt === metadata.generatedCaptionAt &&
            profilePost.postDescription === metadata.postDescription &&
            profilePost.captionGeneration?.recommendedCaption === metadata.captionGeneration?.recommendedCaption;

          if (profileInSync) {
            summary.alreadyComplete += 1;
            await this.logger.info(`${progress} SKIP — caption already generated and synchronized: ${mediaPath}`);
          } else {
            summary.waitingForEdit += 1;
            await this.logger.info(`${progress} SKIP — edited media/output is not ready for caption generation: ${mediaPath}`);
          }
          continue;
        }

        await this.logger.info(`${progress} START — ${this._getMediaType(mediaPath)} caption: ${mediaPath}`);
        await this._processMedia(mediaPath);

        const refreshedMetadata = await this._readJsonFile(metadataPath);
        const profilePath = this._getProfileJsonPath(mediaPath);
        const profileData = await this._readJsonFile(profilePath);
        const postIndex = this._findProfilePost(profileData?.posts, refreshedMetadata || {});
        const profilePost = postIndex >= 0 ? profileData.posts[postIndex] : null;
        const completed = Boolean(
          refreshedMetadata?.captionGeneration?.recommendedCaption &&
          profilePost &&
          profilePost.generatedCaptionAt === refreshedMetadata.generatedCaptionAt &&
          profilePost.postDescription === refreshedMetadata.postDescription &&
          profilePost.captionGeneration?.recommendedCaption === refreshedMetadata.captionGeneration?.recommendedCaption,
        );

        if (completed) {
          summary.succeeded += 1;
          await this.logger.success(`${progress} COMPLETE — caption saved and profile JSON synchronized: ${mediaPath}`);
        } else {
          summary.failed += 1;
          await this.logger.error(`${progress} FAILED — caption generation or profile synchronization did not complete: ${mediaPath}`);
        }
      } catch (error) {
        summary.failed += 1;
        await this.logger.error(`${progress} FAILED — continuing with the next media file: ${mediaPath}`, error);
      }
    }

    const elapsedSeconds = ((Date.now() - startedAt) / 1000).toFixed(1);
    await this.logger.info("PHASE 3/3: CAPTION GENERATION — summary");
    await this.logger.info(
      `Discovered: ${summary.discovered} | Waiting for editing: ${summary.waitingForEdit} | Already complete: ${summary.alreadyComplete} | Succeeded: ${summary.succeeded} | Failed: ${summary.failed} | Time: ${elapsedSeconds}s`,
    );
    await this.logger.info("PHASE 3/3: CAPTION GENERATION — finished");
    return summary;
  }

  start() {
    if (!this.enabled) {
      this.logger.info("Background caption generation is disabled.");
      return false;
    }

    if (this.started) return true;

    this.started = true;
    this.logger.info(`Starting caption-generation worker. Data directory: ${this.dataDirectory}`);
    this.logger.info(`Caption worker scan interval: ${this.scanIntervalMs} ms`);

    this.scanOnce();

    this.scanTimer = setInterval(() => {
      this.scanOnce();
    }, this.scanIntervalMs);

    return true;
  }

  stop() {
    if (this.scanTimer) clearInterval(this.scanTimer);
    this.scanTimer = null;
    this.started = false;
    this.logger.info("Caption-generation worker stopped.");
  }
}

module.exports = new CaptionGenerationBackgroundWorker();
module.exports.CaptionGenerationBackgroundWorker = CaptionGenerationBackgroundWorker;
