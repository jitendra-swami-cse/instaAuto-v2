const fs = require("fs-extra");
const path = require("path");
const crypto = require("crypto");

/**
 * Loads Groq API keys and persists per-key daily-limit cooldowns.
 *
 * config/groqAccounts.json:
 * {
 *   "accounts": [
 *     { "id": "groq-account-1", "apiKey": "gsk_...", "enabled": true }
 *   ]
 * }
 *
 * Keys are never copied into the state file. Only account IDs and cooldown
 * timestamps are persisted in data/groq-api-key-state.json.
 */
class GroqApiKeyManager {
  constructor(options = {}) {
    this.projectRoot = options.projectRoot || path.resolve(__dirname, "..", "..");
    this.accountsPath = options.accountsPath || path.join(this.projectRoot, "config", "groqAccounts.json");
    this.statePath = options.statePath || path.join(this.projectRoot, "data", "groq-api-key-state.json");
    this.cooldownMs = 24 * 60 * 60 * 1000;
    this._state = null;
  }

  _readJson(filePath, fallback) {
    try {
      if (fs.existsSync(filePath)) return fs.readJsonSync(filePath);
    } catch (error) {
      throw new Error(`Unable to read ${filePath}: ${error.message}`);
    }
    return fallback;
  }

  _fingerprint(apiKey) {
    return crypto.createHash("sha256").update(String(apiKey)).digest("hex");
  }

  _loadAccounts(fallbackApiKey) {
    const raw = this._readJson(this.accountsPath, { accounts: [] });
    const configured = Array.isArray(raw) ? raw : raw.accounts;
    const accounts = (Array.isArray(configured) ? configured : [])
      .filter((item) => item && item.enabled !== false && typeof item.apiKey === "string" && item.apiKey.trim())
      .map((item, index) => ({
        id: String(item.id || `groq-json-${index + 1}`),
        apiKey: item.apiKey.trim(),
        fingerprint: this._fingerprint(item.apiKey.trim()),
      }));

    // Keep compatibility with the existing single-key .env configuration.
    const fallback = String(fallbackApiKey || process.env.GROQ_API_KEY || "").trim();
    if (fallback && !accounts.some((account) => account.apiKey === fallback)) {
      accounts.push({ id: "groq-env-primary", apiKey: fallback, fingerprint: this._fingerprint(fallback) });
    }

    // Avoid duplicate keys even if the same key appears under multiple IDs.
    const seenKeys = new Set();
    return accounts.filter((account) => {
      if (seenKeys.has(account.apiKey)) return false;
      seenKeys.add(account.apiKey);
      return true;
    });
  }

  _loadState() {
    if (this._state) return this._state;
    const state = this._readJson(this.statePath, { accounts: {} });
    this._state = state && typeof state === "object" && state.accounts && typeof state.accounts === "object"
      ? state
      : { accounts: {} };
    return this._state;
  }

  _saveState() {
    fs.ensureDirSync(path.dirname(this.statePath));
    const tempPath = `${this.statePath}.tmp`;
    fs.writeJsonSync(tempPath, this._loadState(), { spaces: 2 });
    fs.moveSync(tempPath, this.statePath, { overwrite: true });
  }

  hasConfiguredAccounts(fallbackApiKey) {
    return this._loadAccounts(fallbackApiKey).length > 0;
  }

  getNextAvailableAccount(fallbackApiKey, excludedIds = new Set()) {
    const accounts = this._loadAccounts(fallbackApiKey);
    const state = this._loadState();
    const now = Date.now();

    for (const account of accounts) {
      if (excludedIds.has(account.id)) continue;
      const accountState = state.accounts[account.fingerprint];
      const unusableUntil = Number(accountState?.unusableUntil || 0);
      if (unusableUntil <= now) return account;
    }

    const cooldowns = accounts
      .map((account) => ({
        id: account.id,
        unusableUntil: Number(state.accounts[account.fingerprint]?.unusableUntil || 0),
      }))
      .filter((item) => item.unusableUntil > now)
      .sort((a, b) => a.unusableUntil - b.unusableUntil);

    if (!accounts.length) {
      throw new Error(
        `No Groq API keys configured. Add accounts to ${this.accountsPath} or set GROQ_API_KEY in .env.`
      );
    }

    if (cooldowns.length) {
      const earliest = new Date(cooldowns[0].unusableUntil).toISOString();
      throw new Error(
        `All configured Groq API accounts are currently unavailable due to daily limits. ` +
        `The earliest account cooldown ends at ${earliest}. Add another API key to ${this.accountsPath} to continue.`
      );
    }

    throw new Error("No unused Groq API account is available for this request.");
  }

  markDailyLimit(account, errorMessage = "") {
    if (!account?.id) return null;
    const now = Date.now();
    const unusableUntil = now + this.cooldownMs;
    const state = this._loadState();

    state.accounts[account.fingerprint || this._fingerprint(account.apiKey)] = {
      reachedDailyLimitAt: new Date(now).toISOString(),
      unusableUntil,
      unusableUntilISO: new Date(unusableUntil).toISOString(),
      reason: String(errorMessage).slice(0, 500),
    };

    this._saveState();
    return unusableUntil;
  }

  getAccountStatus() {
    const state = this._loadState();
    const now = Date.now();
    return this._loadAccounts().map(({ id, fingerprint }) => {
      const saved = state.accounts[fingerprint] || {};
      return {
        id,
        isUsable: Number(saved.unusableUntil || 0) <= now,
        unusableUntil: saved.unusableUntilISO || null,
      };
    });
  }
}

module.exports = GroqApiKeyManager;
