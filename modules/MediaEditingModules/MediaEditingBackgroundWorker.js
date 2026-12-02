const fs = require("fs-extra");
const path = require("path");
const MediaEditor = require("./MediaEditor.js");
const Utils = require("../../utils/utils.js");
const Logger = require("../CoreModules/Logger.js");

const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tif", ".tiff", ".gif", ".avif"]);
const VIDEO_EXTENSIONS = new Set([".mp4", ".m4v", ".mov", ".webm", ".mkv", ".avi"]);

class MediaEditingBackgroundWorker {
  constructor(options = {}) {
    this.projectRoot = path.resolve(process.cwd());
    this.dataDirectory = options.dataDirectory || path.join(this.projectRoot, "data");
    this.editor = options.editor || MediaEditor;
    this.logger = options.logger || Logger;

    this.scanIntervalMs = this._readPositiveInteger(process.env.MEDIA_EDITOR_SCAN_INTERVAL_MS, 15000);
    this.minimumFileAgeMs = this._readPositiveInteger(process.env.MEDIA_EDITOR_MINIMUM_FILE_AGE_MS, 10000);
    this.requiredStableScans = Math.max(2, this._readPositiveInteger(process.env.MEDIA_EDITOR_REQUIRED_STABLE_SCANS, 2));
    this.retryDelayMs = this._readPositiveInteger(process.env.MEDIA_EDITOR_RETRY_DELAY_MS, 60000);
    this.enabled = this._isTrue(process.env.backGroundEditorProcess);

    this.started = false;
    this.scanInProgress = false;
    this.scanTimer = null;
    this.fileStates = new Map();
    this.retryAfter = new Map();
    this.processingFiles = new Set();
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

  _getExpectedOutputPath(inputPath) {
    const mediaType = this._getMediaType(inputPath);
    const parsedPath = path.parse(inputPath);

    if (mediaType === "image") {
      const outputExtension = parsedPath.ext.toLowerCase() === ".webp" ? ".webp" : ".jpg";
      return path.join(parsedPath.dir, `edited_low_opac_${parsedPath.name}${outputExtension}`);
    }

    if (mediaType === "video") {
      return path.join(parsedPath.dir, `edited_${parsedPath.name}.mp4`);
    }

    return null;
  }

  async _collectMediaFiles(directory, results = []) {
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
          await this._collectMediaFiles(fullPath, results);
        }
        continue;
      }

      if (!entry.isFile()) continue;
      if (entry.name.toLowerCase().startsWith("edited_")) continue;
      if (!this._getMediaType(fullPath)) continue;

      results.push(fullPath);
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

  _getRelatedJsonPath(mediaPath) {
    return path.join(path.dirname(mediaPath), `${path.parse(mediaPath).name}.json`);
  }

  _getProfileJsonPath(mediaPath) {
    const profileDirectory = path.dirname(path.dirname(mediaPath));
    const profileName = path.basename(profileDirectory);
    return path.join(profileDirectory, `${profileName}.json`);
  }

  async _readJsonFile(filePath) {
    if (!(await fs.pathExists(filePath))) return null;
    return fs.readJson(filePath);
  }

  async _writeJsonFile(filePath, data) {
    await fs.writeJson(filePath, data, { spaces: 2 });
  }

  _findProfilePost(posts, mediaMetadata) {
    if (!Array.isArray(posts)) return -1;

    return posts.findIndex((post) => post.postCode === mediaMetadata.postCode && (post.imgIndex ?? null) === (mediaMetadata.imgIndex ?? null));
  }

  async _updateMediaEditedMetadata(mediaPath) {
    const metadataPath = this._getRelatedJsonPath(mediaPath);
    const mediaMetadata = await this._readJsonFile(metadataPath);

    if (!mediaMetadata) {
      await this.logger.warn(`Edited media, but its sidecar JSON is missing: ${metadataPath}`);
      return;
    }

    if (!mediaMetadata.mediaEdited) {
      mediaMetadata.mediaEdited = Utils.getDateTime();
      await this._writeJsonFile(metadataPath, mediaMetadata);
      await this.logger.success(`Saved mediaEdited timestamp: ${metadataPath}`);
    }

    const profilePath = this._getProfileJsonPath(mediaPath);
    const profileData = await this._readJsonFile(profilePath);

    if (!profileData) {
      await this.logger.warn(`Profile JSON is missing; mediaEdited was saved only in sidecar: ${profilePath}`);
      return;
    }

    const postIndex = this._findProfilePost(profileData.posts, mediaMetadata);
    if (postIndex === -1) {
      await this.logger.warn(`Could not match postCode "${mediaMetadata.postCode}" in profile JSON: ${profilePath}`);
      return;
    }

    const profilePost = profileData.posts[postIndex];

    if (profilePost.mediaEdited !== mediaMetadata.mediaEdited) {
      profilePost.mediaEdited = mediaMetadata.mediaEdited;
      await this._writeJsonFile(profilePath, profileData);
      await this.logger.success(`Updated mediaEdited in profile JSON: ${profilePath}`);
    }
  }

  async _isMediaStageComplete(mediaPath) {
    const editedPath = this._getExpectedOutputPath(mediaPath);
    if (!(await this._getValidFileStats(editedPath))) return false;

    const metadata = await this._readJsonFile(this._getRelatedJsonPath(mediaPath));
    if (!metadata?.mediaEdited) return false;

    const profileData = await this._readJsonFile(this._getProfileJsonPath(mediaPath));
    if (!profileData) return false;

    const postIndex = this._findProfilePost(profileData.posts, metadata);
    if (postIndex === -1) return false;

    return profileData.posts[postIndex].mediaEdited === metadata.mediaEdited;
  }

  async _editMedia(mediaPath) {
    const mediaType = this._getMediaType(mediaPath);
    await this.logger.info(`Editing ${mediaType}: ${mediaPath}`);

    const editResult =
      mediaType === "image"
        ? await this.editor.imageEditor(mediaPath, {
            mirrorImage: true,
            highOpacityOverlay: false,
            showConsoleLogs: true,
          })
        : await this.editor.videoEditor(mediaPath, { showConsoleLogs: true });

    if (!editResult?.success || !editResult.outputFile) {
      throw new Error("MediaEditor did not return a successful result and output path.");
    }

    const outputStats = await this._getValidFileStats(editResult.outputFile);
    if (!outputStats) {
      throw new Error(`Edited output is missing or empty: ${editResult.outputFile}`);
    }

    await this.logger.success(`Edited output verified: ${editResult.outputFile}`);
    return editResult.outputFile;
  }

  async _processFile(mediaPath) {
    if (this.processingFiles.has(mediaPath)) return;
    this.processingFiles.add(mediaPath);

    try {
      const expectedOutputPath = this._getExpectedOutputPath(mediaPath);
      let outputStats = await this._getValidFileStats(expectedOutputPath);

      if (!outputStats) {
        await this._editMedia(mediaPath);
        outputStats = await this._getValidFileStats(expectedOutputPath);
      } else {
        await this.logger.info(`Edited output already exists; skipping edit: ${expectedOutputPath}`);
      }

      if (!outputStats) {
        throw new Error(`Edited output verification failed: ${expectedOutputPath}`);
      }

      await this._updateMediaEditedMetadata(mediaPath);
      this.retryAfter.delete(mediaPath);
      await this.logger.success(`Media editing stage completed: ${mediaPath}`);
    } catch (error) {
      this.retryAfter.set(mediaPath, Date.now() + this.retryDelayMs);
      await this.logger.error(`Failed to edit "${mediaPath}". Retry scheduled in ${this.retryDelayMs} ms.`, error);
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
      const mediaFiles = await this._collectMediaFiles(this.dataDirectory);
      const discoveredFiles = new Set(mediaFiles);
      const readyFiles = [];

      for (const mediaPath of mediaFiles) {
        if (this.processingFiles.has(mediaPath) || now < (this.retryAfter.get(mediaPath) || 0)) continue;

        const stats = await this._getValidFileStats(mediaPath);
        if (!stats || !this._isFileStable(mediaPath, stats, now)) continue;

        if (!(await this._isMediaStageComplete(mediaPath))) {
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
        await this.logger.info(`${readyFiles.length} stable media file(s) ready for editing.`);
      }

      // Sequential execution keeps FFmpeg/Pillow resource usage predictable.
      for (const mediaPath of readyFiles) {
        await this._processFile(mediaPath);
      }
    } catch (error) {
      await this.logger.error("Media editing scan failed.", error);
    } finally {
      this.scanInProgress = false;
    }
  }

  /** Run a complete, one-shot editing pass. No timers or background worker are started. */
  async runBatch() {
    const startedAt = Date.now();
    const summary = { discovered: 0, alreadyComplete: 0, succeeded: 0, failed: 0 };

    await this.logger.info("============================================================");
    await this.logger.info("PHASE 2/3: MEDIA EDITING — starting sequential batch");
    await this.logger.info(`Scanning data directory: ${this.dataDirectory}`);

    if (!(await fs.pathExists(this.dataDirectory))) {
      await this.logger.warn(`Media editing skipped: data directory does not exist: ${this.dataDirectory}`);
      return summary;
    }

    let mediaFiles = [];
    try {
      mediaFiles = await this._collectMediaFiles(this.dataDirectory);
    } catch (error) {
      await this.logger.error("Could not scan media files for editing.", error);
      return summary;
    }

    mediaFiles.sort((a, b) => a.localeCompare(b));
    summary.discovered = mediaFiles.length;
    await this.logger.info(`Media scan complete. Found ${mediaFiles.length} original media file(s).`);

    for (let index = 0; index < mediaFiles.length; index += 1) {
      const mediaPath = mediaFiles[index];
      const progress = `[${index + 1}/${mediaFiles.length}]`;

      try {
        if (await this._isMediaStageComplete(mediaPath)) {
          summary.alreadyComplete += 1;
          await this.logger.info(`${progress} SKIP — editing already complete: ${mediaPath}`);
          continue;
        }

        await this.logger.info(`${progress} START — ${this._getMediaType(mediaPath)}: ${mediaPath}`);
        await this._processFile(mediaPath);

        if (await this._isMediaStageComplete(mediaPath)) {
          summary.succeeded += 1;
          await this.logger.success(`${progress} COMPLETE — ${mediaPath}`);
        } else {
          summary.failed += 1;
          await this.logger.error(`${progress} FAILED — editing did not reach a fully synchronized state: ${mediaPath}`);
        }
      } catch (error) {
        summary.failed += 1;
        await this.logger.error(`${progress} FAILED — continuing with the next media file: ${mediaPath}`, error);
      }
    }

    const elapsedSeconds = ((Date.now() - startedAt) / 1000).toFixed(1);
    await this.logger.info("PHASE 2/3: MEDIA EDITING — summary");
    await this.logger.info(
      `Discovered: ${summary.discovered} | Already complete: ${summary.alreadyComplete} | Succeeded: ${summary.succeeded} | Failed: ${summary.failed} | Time: ${elapsedSeconds}s`,
    );
    await this.logger.info("PHASE 2/3: MEDIA EDITING — finished");
    return summary;
  }

  start() {
    if (!this.enabled) {
      this.logger.info("Background media editing is disabled.");
      return false;
    }

    if (this.started) return true;

    this.started = true;
    this.logger.info(`Starting media editing worker. Data directory: ${this.dataDirectory}`);
    this.logger.info(`Media editing scan interval: ${this.scanIntervalMs} ms`);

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
    this.logger.info("Media editing worker stopped.");
  }
}

module.exports = new MediaEditingBackgroundWorker();
module.exports.MediaEditingBackgroundWorker = MediaEditingBackgroundWorker;
