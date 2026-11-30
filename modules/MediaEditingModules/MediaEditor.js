const fs = require("fs-extra");
const path = require("path");
const { spawn } = require("child_process");

const PYTHON_EXECUTABLE = process.env.PYTHON_EXECUTABLE || "python";

class MediaEditor {
  constructor() {
    this.imageScriptPath = path.join(__dirname, "imageEditor", "imgEditorScr.py");
    this.videoScriptPath = path.join(__dirname, "videoEditor", "scr.py");
  }

  _runPython(scriptPath, args, label, showConsoleLogs = true) {
    return new Promise((resolve, reject) => {
      if (!fs.existsSync(scriptPath)) {
        return reject(new Error(`${label} Python script not found: ${scriptPath}`));
      }

      const child = spawn(PYTHON_EXECUTABLE, [scriptPath, ...args], {
        windowsHide: true,
        env: process.env,
      });

      let stdout = "";
      let stderr = "";
      let settled = false;

      child.stdout.on("data", (chunk) => {
        const value = chunk.toString();
        stdout += value;
        if (showConsoleLogs) process.stdout.write(`${label} [stdout]: ${value}`);
      });

      child.stderr.on("data", (chunk) => {
        const value = chunk.toString();
        stderr += value;
        if (showConsoleLogs) process.stderr.write(`${label} [stderr]: ${value}`);
      });

      child.on("error", (error) => {
        if (settled) return;
        settled = true;
        reject(
          new Error(
            `Could not start ${label} using Python executable "${PYTHON_EXECUTABLE}". ` +
            `Check PYTHON_EXECUTABLE and Python installation. ${error.message}`
          )
        );
      });

      child.on("close", (code, signal) => {
        if (settled) return;
        settled = true;

        if (code !== 0) {
          return reject(
            new Error(
              `${label} failed (exit code: ${code}, signal: ${signal || "none"}).\n` +
              `${stderr || stdout || "No output was returned by the Python script."}`
            )
          );
        }

        resolve({ stdout, stderr });
      });
    });
  }

  async imageEditor(imagePath, options = {}) {
    if (!imagePath) throw new Error("imageEditor requires an image file path.");

    const absoluteInput = path.resolve(imagePath);
    if (!(await fs.pathExists(absoluteInput))) {
      throw new Error(`Image file does not exist: ${absoluteInput}`);
    }

    const settings = {
      mirrorImage: true,
      highOpacityOverlay: false,
      showConsoleLogs: true,
      outputDir: null,
      ...options,
    };

    const outputDir = settings.outputDir
      ? path.resolve(settings.outputDir)
      : path.dirname(absoluteInput);

    await fs.ensureDir(outputDir);

    const args = [
      absoluteInput,
      String(Boolean(settings.mirrorImage)),
      String(Boolean(settings.highOpacityOverlay)),
      outputDir,
    ];

    console.log(`Starting image editing: ${absoluteInput}`);
    console.log(`Python executable: ${PYTHON_EXECUTABLE}`);
    console.log(`Output directory: ${outputDir}`);

    const { stdout, stderr } = await this._runPython(
      this.imageScriptPath,
      args,
      "Image Editor",
      settings.showConsoleLogs
    );

    const outputFile = this._getImageOutputPath(
      absoluteInput,
      outputDir,
      Boolean(settings.highOpacityOverlay)
    );

    if (!(await fs.pathExists(outputFile))) {
      throw new Error(
        `Image script completed but expected output was not found: ${outputFile}\n${stderr}`
      );
    }

    return { success: true, inputFile: absoluteInput, outputFile, logs: stdout, errors: stderr };
  }

  _getImageOutputPath(inputPath, outputDir, highOpacityOverlay) {
    const ext = path.extname(inputPath).toLowerCase();
    const supportedWebp = ext === ".webp";
    const outputExt = supportedWebp ? ".webp" : ".jpg";
    const prefix = highOpacityOverlay ? "edited_high_opac_" : "edited_low_opac_";
    return path.join(outputDir, `${prefix}${path.parse(inputPath).name}${outputExt}`);
  }

  async videoEditor(videoPath, options = {}) {
    if (!videoPath) throw new Error("videoEditor requires a video file path.");

    const absoluteInput = path.resolve(videoPath);
    if (!(await fs.pathExists(absoluteInput))) {
      throw new Error(`Video file does not exist: ${absoluteInput}`);
    }

    const settings = {
      showConsoleLogs: true,
      outputDir: null,
      ...options,
    };

    const outputDir = settings.outputDir
      ? path.resolve(settings.outputDir)
      : path.dirname(absoluteInput);

    await fs.ensureDir(outputDir);

    console.log(`Starting video editing: ${absoluteInput}`);
    console.log(`Python executable: ${PYTHON_EXECUTABLE}`);
    console.log(`Output directory: ${outputDir}`);

    const { stdout, stderr } = await this._runPython(
      this.videoScriptPath,
      [absoluteInput, outputDir],
      "Video Editor",
      settings.showConsoleLogs
    );

    const outputFile = path.join(outputDir, `edited_${path.parse(absoluteInput).name}.mp4`);

    if (!(await fs.pathExists(outputFile))) {
      throw new Error(
        `Video script completed but expected output was not found: ${outputFile}\n${stderr}`
      );
    }

    return { success: true, inputFile: absoluteInput, outputFile, logs: stdout, errors: stderr };
  }
}

module.exports = new MediaEditor();
