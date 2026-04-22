const path = require("node:path");
const fs = require("node:fs/promises");
const https = require("node:https");

const express = require("express");
const { Server } = require("socket.io");
const webpush = require("web-push");
const selfsigned = require("selfsigned");

const { ensureDir, readJson, writeJsonAtomic } = require("./storage");

const PORT = Number(process.env.PORT || 3001);
const DATA_DIR = path.join(__dirname, "..", "data");
const CERT_DIR = path.join(__dirname, "..", ".cert");
const PUBLIC_DIR = path.join(__dirname, "..", "public");

const VAPID_PATH = path.join(DATA_DIR, "vapid.json");
const SUBS_PATH = path.join(DATA_DIR, "subscriptions.json");
const REMINDERS_PATH = path.join(DATA_DIR, "reminders.json");

function toPublicSubscription(sub) {
  if (!sub) return null;
  return {
    endpoint: sub.endpoint,
    keys: sub.keys,
  };
}

async function ensureHttpsCert() {
  await ensureDir(CERT_DIR);
  const keyPath = path.join(CERT_DIR, "localhost-key.pem");
  const certPath = path.join(CERT_DIR, "localhost-cert.pem");

  try {
    const [key, cert] = await Promise.all([fs.readFile(keyPath, "utf8"), fs.readFile(certPath, "utf8")]);
    return { key, cert };
  } catch (err) {
    if (err && err.code !== "ENOENT") throw err;
  }

  const attrs = [{ name: "commonName", value: "localhost" }];
  const pems = selfsigned.generate(attrs, { days: 365, keySize: 2048 });
  await fs.writeFile(keyPath, pems.private, "utf8");
  await fs.writeFile(certPath, pems.cert, "utf8");
  return { key: pems.private, cert: pems.cert };
}

async function ensureVapidKeys() {
  const existing = await readJson(VAPID_PATH, null);
  if (existing?.publicKey && existing?.privateKey) return existing;
  const keys = webpush.generateVAPIDKeys();
  await writeJsonAtomic(VAPID_PATH, keys);
  return keys;
}

async function main() {
  const app = express();
  app.use(express.json());
  app.use(express.static(PUBLIC_DIR));

  const vapid = await ensureVapidKeys();
  webpush.setVapidDetails("mailto:example@example.com", vapid.publicKey, vapid.privateKey);

  const state = {
    subscriptions: await readJson(SUBS_PATH, []),
    reminders: await readJson(REMINDERS_PATH, {}),
    timers: new Map(),
  };

  function persistSubscriptions() {
    return writeJsonAtomic(SUBS_PATH, state.subscriptions);
  }

  function persistReminders() {
    return writeJsonAtomic(REMINDERS_PATH, state.reminders);
  }

  async function sendPushToAll(payloadObj) {
    const payload = JSON.stringify(payloadObj);
    const subs = state.subscriptions.slice();
    await Promise.all(
      subs.map(async (sub) => {
        try {
          await webpush.sendNotification(sub, payload);
        } catch (err) {
          const statusCode = err?.statusCode;
          if (statusCode === 404 || statusCode === 410) {
            state.subscriptions = state.subscriptions.filter((s) => s.endpoint !== sub.endpoint);
            await persistSubscriptions();
          }
        }
      })
    );
  }

  function clearReminderTimer(id) {
    const t = state.timers.get(id);
    if (t) clearTimeout(t);
    state.timers.delete(id);
  }

  function scheduleReminder(id, text, reminderTs) {
    clearReminderTimer(id);
    const delay = Math.max(0, Number(reminderTs) - Date.now());
    const timeoutId = setTimeout(async () => {
      const payload = {
        title: "Напоминание",
        body: text,
        reminderId: id,
      };
      await sendPushToAll(payload);
      delete state.reminders[id];
      await persistReminders();
    }, delay);
    state.timers.set(id, timeoutId);
  }

  for (const [id, reminder] of Object.entries(state.reminders)) {
    if (!reminder?.reminderTs || !reminder?.text) continue;
    if (Number(reminder.reminderTs) <= Date.now()) continue;
    scheduleReminder(id, reminder.text, reminder.reminderTs);
  }

  app.get("/api/health", (_req, res) => res.json({ ok: true }));

  app.get("/api/push/public-key", (_req, res) => {
    res.json({ publicKey: vapid.publicKey });
  });

  app.post("/api/push/subscribe", async (req, res) => {
    const sub = req.body;
    if (!sub?.endpoint) return res.status(400).json({ error: "Некорректная подписка" });

    const exists = state.subscriptions.some((s) => s.endpoint === sub.endpoint);
    if (!exists) {
      state.subscriptions.push(toPublicSubscription(sub));
      await persistSubscriptions();
    }
    res.json({ ok: true });
  });

  app.post("/api/push/unsubscribe", async (req, res) => {
    const endpoint = req.body?.endpoint;
    if (!endpoint) return res.status(400).json({ error: "Не передан endpoint" });
    state.subscriptions = state.subscriptions.filter((s) => s.endpoint !== endpoint);
    await persistSubscriptions();
    res.json({ ok: true });
  });

  app.post("/api/reminders", async (req, res) => {
    const { id, text, reminder, reminderTs } = req.body || {};
    const rawTs = reminderTs ?? reminder;
    if (!id || !text || !rawTs) return res.status(400).json({ error: "Некорректные данные" });
    const ts = Number(rawTs);
    if (!Number.isFinite(ts) || ts <= Date.now()) return res.status(400).json({ error: "Дата напоминания должна быть в будущем" });

    state.reminders[id] = { text: String(text), reminderTs: ts };
    await persistReminders();
    scheduleReminder(id, String(text), ts);
    res.json({ ok: true });
  });

  app.post("/api/reminders/:id/snooze", async (req, res) => {
    const reminderId = req.params.id;
    const reminder = state.reminders[reminderId];
    if (!reminder) return res.status(404).json({ error: "Напоминание не найдено" });

    const newDelay = 5 * 60 * 1000;
    const newTs = Date.now() + newDelay;
    state.reminders[reminderId] = { ...reminder, reminderTs: newTs };
    await persistReminders();
    scheduleReminder(reminderId, reminder.text, newTs);

    await sendPushToAll({
      title: "Напоминание отложено",
      body: reminder.text,
      reminderId,
    });

    res.status(200).json({ message: "Reminder snoozed for 5 minutes" });
  });

  const { key, cert } = await ensureHttpsCert();
  const server = https.createServer({ key, cert }, app);
  const io = new Server(server);

  io.on("connection", (socket) => {
    socket.on("newTask", async (task) => {
      const text = String(task?.text || "").trim();
      if (!text) return;
      io.emit("taskAdded", { text, createdAt: Date.now() });

      await sendPushToAll({
        title: "Новая задача",
        body: text,
      });
    });
  });

  server.listen(PORT, () => {
    console.log(`PWA сервер запущен на https://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
