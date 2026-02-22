const fs = require("fs");
const path = require("path");

/**
 * Simple JSON file store mapping platform user IDs to Purple Flea API keys.
 * In production, replace with a proper database.
 */
class UserStore {
  constructor(filePath) {
    this.filePath = filePath;
    this.data = {};
    this._load();
  }

  _load() {
    try {
      if (fs.existsSync(this.filePath)) {
        this.data = JSON.parse(fs.readFileSync(this.filePath, "utf-8"));
      }
    } catch {
      this.data = {};
    }
  }

  _save() {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2));
  }

  get(userId) {
    return this.data[String(userId)] || null;
  }

  set(userId, entry) {
    this.data[String(userId)] = entry;
    this._save();
  }

  has(userId) {
    return String(userId) in this.data;
  }

  delete(userId) {
    delete this.data[String(userId)];
    this._save();
  }
}

module.exports = { UserStore };
