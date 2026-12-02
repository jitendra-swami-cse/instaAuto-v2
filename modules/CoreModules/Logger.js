const fs = require("fs-extra");
const path = require("path");

const LOG_LEVELS = {
  DEBUG: { color: "\x1b[90m", label: "DEBUG" },
  INFO: { color: "\x1b[36m", label: "INFO" },
  SUCCESS: { color: "\x1b[32m", label: "SUCCESS" },
  WARNING: { color: "\x1b[33m", label: "WARNING" },
  ERROR: { color: "\x1b[31m", label: "ERROR" },
};

const RESET_COLOR = "\x1b[0m";

function getLogDate(date = new Date()) {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = String(date.getFullYear()).slice(-2);
  return `${day}-${month}-${year}`;
}

function getTimestamp(date = new Date()) {
  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
}

function formatLogMessage(message) {
  if (message instanceof Error) {
    return message.stack || message.message;
  }

  if (typeof message === "string") return message;

  try {
    return JSON.stringify(message, null, 2);
  } catch {
    return String(message);
  }
}

class Logger {
  constructor() {
    this.projectRoot = path.resolve(__dirname, "..", "..");
    this.logsDirectory = path.join(this.projectRoot, "data", "logs");
    this.logFilePath = null;
    this.initializing = null;
    this.startTime = Date.now();
    this.minimumLevel = String(process.env.LOG_LEVEL || "INFO").toUpperCase();
  }

  async init() {
    if (this.logFilePath) return this.logFilePath;
    if (this.initializing) return this.initializing;

    this.initializing = this._createLogFile();

    try {
      this.logFilePath = await this.initializing;
      return this.logFilePath;
    } finally {
      this.initializing = null;
    }
  }

  async _createLogFile() {
    await fs.ensureDir(this.logsDirectory);

    const logFilePath = path.join(this.logsDirectory, `${getLogDate()}.txt`);
    await fs.ensureFile(logFilePath);

    return logFilePath;
  }

  _shouldLog(level) {
    const levels = ["DEBUG", "INFO", "SUCCESS", "WARNING", "ERROR"];
    const configuredIndex = levels.indexOf(this.minimumLevel);
    const messageIndex = levels.indexOf(level);

    return messageIndex >= Math.max(0, configuredIndex);
  }

  _writeConsole(level, timestamp, message) {
    const levelConfig = LOG_LEVELS[level];
    const useColors = Boolean(process.stdout.isTTY) && !process.env.NO_COLOR;
    const prefix = `[${timestamp}] [${levelConfig.label}]`;
    const output = `${prefix} ${message}`;

    if (!useColors) {
      const method = level === "ERROR" ? "error" : level === "WARNING" ? "warn" : "log";
      console[method](output);
      return;
    }

    const color = levelConfig.color;
    const method = level === "ERROR" ? "error" : level === "WARNING" ? "warn" : "log";
    console[method](`${color}${prefix}${RESET_COLOR} ${message}`);
  }

  async _write(level, message, options = {}) {
    if (!this._shouldLog(level)) return;

    const timestamp = getTimestamp();
    const formattedMessage = formatLogMessage(message);
    const logEntry = `[${timestamp}] [${level}] ${formattedMessage}`;

    // Console output and file output use the same message and severity.
    if (options.console !== false) {
      this._writeConsole(level, timestamp, formattedMessage);
    }

    try {
      if (!this.logFilePath) await this.init();
      await fs.appendFile(this.logFilePath, `${logEntry}\n`, "utf8");
    } catch (error) {
      console.error("[Logger] Failed to write to log file:", error.message);
    }
  }

  debug(message, options) {
    return this._write("DEBUG", message, options);
  }

  info(message, options) {
    return this._write("INFO", message, options);
  }

  success(message, options) {
    return this._write("SUCCESS", message, options);
  }

  warn(message, options) {
    return this._write("WARNING", message, options);
  }

  error(message, error, options = {}) {
    const details = error ? `${formatLogMessage(message)}\n${formatLogMessage(error)}` : message;
    return this._write("ERROR", details, options);
  }

  // Backward-compatible methods used by existing modules.
  logMSG(message, consoleLog = true) {
    return this.info(message, { console: consoleLog });
  }

  logError(message, error) {
    return this.error(message, error);
  }

  logLineBreak() {
    return this.info("=".repeat(90));
  }

  async logTask() {
    return this.info(JSON.stringify(this.task || {}, null, 2));
  }

  async logAction() {
    return this.info(JSON.stringify(this.currentAction || {}, null, 2));
  }

  async logState() {
    return this.info(JSON.stringify(this.state || {}, null, 2));
  }

  async getExecutionTime() {
    const totalSeconds = Math.floor((Date.now() - this.startTime) / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    return `${String(minutes).padStart(2, "0")} minutes & ${String(seconds).padStart(2, "0")} seconds`;
  }

  async logTaskResult(status = "success") {
    const executionTime = await this.getExecutionTime();
    const normalizedStatus = String(status).toLowerCase();

    if (normalizedStatus === "error") {
      return this.error(`Execution failed. Time taken: ${executionTime}`);
    }

    if (normalizedStatus === "terminated") {
      return this.warn(`Execution terminated. Time taken: ${executionTime}`);
    }

    return this.success(`Execution completed. Time taken: ${executionTime}`);
  }
}

module.exports = new Logger();
