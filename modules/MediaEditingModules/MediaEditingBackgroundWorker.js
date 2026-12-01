const fs = require("fs-extra");
const path = require("path");
const MediaEditor = require("./MediaEditor.js");

const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tif", ".tiff", ".gif", ".avif"]);

const VIDEO_EXTENSIONS = new Set([".mp4", ".m4v", ".mov", ".webm", ".mkv", ".avi"]);

const isTrue = (value) =>
  String(value || "")
    .trim()
    .toLowerCase() === "true";

class MediaEditingBackgroundWorker {
  constructor(options = {}) {
    this.projectRoot = options.projectRoot || path.resolve(__dirname, "..", "..");
    this.dataDirectory = options.dataDirectory || path.join(this.projectRoot, "data");
    this.editor = options.editor || MediaEditor;

    this.scanIntervalMs = this._readPositiveInteger(process.env.MEDIA_EDITOR_SCAN_INTERVAL_MS, 15000);
    this.minimumFileAgeMs = this._readPositiveInteger(process.env.MEDIA_EDITOR_MINIMUM_FILE_AGE_MS, 10000);
    this.requiredStableScans = Math.max(2, this._readPositiveInteger(process.env.MEDIA_EDITOR_REQUIRED_STABLE_SCANS, 2));
    this.retryDelayMs = this._readPositiveInteger(process.env.MEDIA_EDITOR_RETRY_DELAY_MS, 60000);

    this.enabled = isTrue(process.env.backGroundEditorProcess);
    this.started = false;
    this.scanInProgress = false;
    this.scanTimer = null;

    // File stability information is intentionally kept in memory.
    // Existing edited outputs are the durable "already processed" marker.
    this.fileStates = new Map();
    this.processingFiles = new Set();
    this.retryAfter = new Map();
  }

  _readPositiveInteger(value, fallback) {
    const parsed = Number.parseInt(value, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
  }

  start() {
    if (!this.enabled) {
      console.log("[BackgroundMediaEditor] Disabled. Set backGroundEditorProcess=true in .env to enable.");
      return false;
    }

    if (this.started) {
      console.log("[BackgroundMediaEditor] Worker is already running.");
      return true;
    }

    this.started = true;

    console.log("[BackgroundMediaEditor] Starting background media editor.");
    console.log(`[BackgroundMediaEditor] Data directory: ${this.dataDirectory}`);
    console.log(`[BackgroundMediaEditor] Scan interval: ${this.scanIntervalMs} ms`);
    console.log(`[BackgroundMediaEditor] Stability requirement: ${this.requiredStableScans} scans`);

    // Start the first scan immediately. It is deliberately not awaited so
    // application startup and Instagram scraping are not blocked.
    this.scanOnce().catch((error) => {
      console.error("[BackgroundMediaEditor] Initial scan failed:", error);
    });

    this.scanTimer = setInterval(() => {
      this.scanOnce().catch((error) => {
        console.error("[BackgroundMediaEditor] Scheduled scan failed:", error);
      });
    }, this.scanIntervalMs);

    return true;
  }

  stop() {
    if (this.scanTimer) {
      clearInterval(this.scanTimer);
      this.scanTimer = null;
    }

    this.started = false;
    console.log("[BackgroundMediaEditor] Worker stopped.");
  }

  _isSupportedMedia(filePath) {
    const extension = path.extname(filePath).toLowerCase();
    return IMAGE_EXTENSIONS.has(extension) || VIDEO_EXTENSIONS.has(extension);
  }

  _isGeneratedFile(filePath) {
    return path.basename(filePath).toLowerCase().startsWith("edited_");
  }

  _isTemporaryDirectory(directoryName) {
    return directoryName.toLowerCase().startsWith("media_edit_");
  }

  _getExpectedOutputPath(inputPath) {
    const extension = path.extname(inputPath).toLowerCase();
    const parsed = path.parse(inputPath);

    if (IMAGE_EXTENSIONS.has(extension)) {
      const outputExtension = extension === ".webp" ? ".webp" : ".jpg";
      return path.join(parsed.dir, `edited_low_opac_${parsed.name}${outputExtension}`);
    }

    if (VIDEO_EXTENSIONS.has(extension)) {
      return path.join(parsed.dir, `edited_${parsed.name}.mp4`);
    }

    return null;
  }

  async _isOutputAlreadyAvailable(inputPath) {
    const outputPath = this._getExpectedOutputPath(inputPath);
    if (!outputPath || !(await fs.pathExists(outputPath))) return false;

    try {
      const stats = await fs.stat(outputPath);
      return stats.isFile() && stats.size > 0;
    } catch {
      return false;
    }
  }

  async _collectMediaFiles(directory, results = []) {
    let entries;

    try {
      entries = await fs.readdir(directory, { withFileTypes: true });
    } catch (error) {
      console.warn(`[BackgroundMediaEditor] Cannot read directory "${directory}": ${error.message}`);
      return results;
    }

    for (const entry of entries) {
      const fullPath = path.join(directory, entry.name);

      if (entry.isDirectory()) {
        if (this._isTemporaryDirectory(entry.name)) continue;
        await this._collectMediaFiles(fullPath, results);
        continue;
      }

      // Do not follow symlinks; only process regular files.
      if (!entry.isFile()) continue;
      if (this._isGeneratedFile(fullPath)) continue;
      if (!this._isSupportedMedia(fullPath)) continue;

      results.push(fullPath);
    }

    return results;
  }

  _isFileStable(filePath, stats, now) {
    const current = this.fileStates.get(filePath);

    if (!current || current.size !== stats.size || current.mtimeMs !== stats.mtimeMs) {
      this.fileStates.set(filePath, {
        size: stats.size,
        mtimeMs: stats.mtimeMs,
        stableScans: 1,
        lastSeenAt: now,
      });
      return false;
    }

    current.stableScans += 1;
    current.lastSeenAt = now;

    const oldEnough = now - stats.mtimeMs >= this.minimumFileAgeMs;
    const enoughStableScans = current.stableScans >= this.requiredStableScans;

    return oldEnough && enoughStableScans;
  }

  async _processFile(filePath) {
    if (this.processingFiles.has(filePath)) return;
    if (Date.now() < (this.retryAfter.get(filePath) || 0)) return;

    this.processingFiles.add(filePath);

    try {
      if (await this._isOutputAlreadyAvailable(filePath)) {
        return;
      }

      const extension = path.extname(filePath).toLowerCase();
      const isImage = IMAGE_EXTENSIONS.has(extension);

      console.log(`[BackgroundMediaEditor] Editing ${isImage ? "image" : "video"}: ${filePath}`);

      const result = isImage
        ? await this.editor.imageEditor(filePath, {
            mirrorImage: true,
            highOpacityOverlay: false,
            showConsoleLogs: false,
          })
        : await this.editor.videoEditor(filePath, {
            showConsoleLogs: false,
          });

      if (!result || result.success !== true || !result.outputFile) {
        throw new Error("MediaEditor returned an unsuccessful or invalid result.");
      }

      const outputStats = await fs.stat(result.outputFile);
      if (!outputStats.isFile() || outputStats.size === 0) {
        throw new Error(`Edited output is missing or empty: ${result.outputFile}`);
      }

      this.retryAfter.delete(filePath);
      console.log(`[BackgroundMediaEditor] Successfully edited: ${result.outputFile}`);
    } catch (error) {
      this.retryAfter.set(filePath, Date.now() + this.retryDelayMs);
      console.error(`[BackgroundMediaEditor] Failed to edit "${filePath}". ` + `Will retry after ${this.retryDelayMs} ms.\n${error.stack || error.message}`);
    } finally {
      this.processingFiles.delete(filePath);
    }
  }

  async scanOnce() {
    if (!this.enabled || !this.started) return;
    if (this.scanInProgress) {
      console.log("[BackgroundMediaEditor] Previous scan is still running; skipping this cycle.");
      return;
    }

    this.scanInProgress = true;

    try {
      if (!(await fs.pathExists(this.dataDirectory))) {
        console.warn(`[BackgroundMediaEditor] Data directory does not exist: ${this.dataDirectory}`);
        return;
      }

      const now = Date.now();
      const mediaFiles = await this._collectMediaFiles(this.dataDirectory);
      const seenFiles = new Set(mediaFiles);
      const readyFiles = [];

      for (const filePath of mediaFiles) {
        if (this.processingFiles.has(filePath)) continue;
        if (now < (this.retryAfter.get(filePath) || 0)) continue;

        let stats;
        try {
          stats = await fs.stat(filePath);
        } catch {
          continue;
        }

        if (!stats.isFile() || stats.size === 0) continue;

        const stable = this._isFileStable(filePath, stats, now);
        if (!stable) continue;

        if (await this._isOutputAlreadyAvailable(filePath)) continue;

        readyFiles.push(filePath);
      }

      // Remove stale tracking entries for files that were deleted or moved.
      for (const trackedPath of this.fileStates.keys()) {
        if (!seenFiles.has(trackedPath) && !this.processingFiles.has(trackedPath)) {
          this.fileStates.delete(trackedPath);
          this.retryAfter.delete(trackedPath);
        }
      }

      if (readyFiles.length > 0) {
        console.log(`[BackgroundMediaEditor] ${readyFiles.length} stable media file(s) ready for editing.`);
      }

      // Sequential processing limits CPU and disk pressure while scraping continues.
      for (const filePath of readyFiles) {
        await this._processFile(filePath);
      }
    } catch (error) {
      console.error("[BackgroundMediaEditor] Scan error:", error);
    } finally {
      this.scanInProgress = false;
    }
  }
}

module.exports = new MediaEditingBackgroundWorker();
