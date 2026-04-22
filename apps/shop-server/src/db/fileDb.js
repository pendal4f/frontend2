const fs = require("node:fs/promises");
const path = require("node:path");
const { DB_PATH, DATA_DIR } = require("../config");
const { createSeedDb } = require("./seed");

let writeLock = Promise.resolve();

async function ensureDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function readDbFile() {
  await ensureDir();
  try {
    const raw = await fs.readFile(DB_PATH, "utf8");
    return JSON.parse(raw);
  } catch (err) {
    if (err && err.code === "ENOENT") {
      const seed = await createSeedDb();
      await fs.writeFile(DB_PATH, JSON.stringify(seed, null, 2), "utf8");
      return seed;
    }
    throw err;
  }
}

async function writeDbFile(nextDb) {
  await ensureDir();
  const tmpPath = path.join(DATA_DIR, `db.${Date.now()}.tmp.json`);
  await fs.writeFile(tmpPath, JSON.stringify(nextDb, null, 2), "utf8");
  await fs.rename(tmpPath, DB_PATH);
}

async function withDb(mutator) {
  writeLock = writeLock.then(async () => {
    const db = await readDbFile();
    const result = await mutator(db);
    await writeDbFile(db);
    return result;
  });
  return writeLock;
}

module.exports = { readDbFile, withDb };

