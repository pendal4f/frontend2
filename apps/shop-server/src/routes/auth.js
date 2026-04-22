const express = require("express");
const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");
const { withDb, readDbFile } = require("../db/fileDb");
const { createTokenPair, verifyRefreshToken } = require("../auth/tokens");
const { requireAuth } = require("../middleware/auth");
const { sanitizeUser } = require("../utils/sanitize");

const router = express.Router();

function getRefreshTokenFromHeaders(req) {
  return (
    req.headers["x-refresh-token"] ||
    req.headers["refresh-token"] ||
    req.headers["x_refresh_token"] ||
    null
  );
}

/**
 * @openapi
 * /api/auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Регистрация пользователя
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, first_name, last_name, password]
 *             properties:
 *               email: { type: string }
 *               first_name: { type: string }
 *               last_name: { type: string }
 *               password: { type: string }
 *     responses:
 *       201: { description: Created }
 */
router.post("/register", async (req, res) => {
  const { email, first_name, last_name, password } = req.body || {};
  if (!email || !first_name || !last_name || !password) {
    return res.status(400).json({ error: "Заполните все поля" });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const passwordHash = await bcrypt.hash(String(password), 10);

  const createdUser = await withDb(async (db) => {
    const exists = db.users.some((u) => u.email === normalizedEmail);
    if (exists) return null;
    const user = {
      id: uuidv4(),
      email: normalizedEmail,
      first_name: String(first_name).trim(),
      last_name: String(last_name).trim(),
      passwordHash,
      role: "USER",
      blockedAt: null,
      createdAt: Date.now(),
    };
    db.users.push(user);
    return user;
  });

  if (!createdUser) return res.status(409).json({ error: "Email уже занят" });
  return res.status(201).json({ user: sanitizeUser(createdUser) });
});

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Вход в систему
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string }
 *               password: { type: string }
 *     responses:
 *       200:
 *         description: Tokens
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 accessToken: { type: string }
 *                 refreshToken: { type: string }
 */
router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: "Введите email и пароль" });

  const db = await readDbFile();
  const normalizedEmail = String(email).trim().toLowerCase();
  const user = db.users.find((u) => u.email === normalizedEmail);
  if (!user) return res.status(401).json({ error: "Неверный email или пароль" });
  if (user.blockedAt) return res.status(403).json({ error: "Пользователь заблокирован" });

  const ok = await bcrypt.compare(String(password), user.passwordHash);
  if (!ok) return res.status(401).json({ error: "Неверный email или пароль" });

  const pair = createTokenPair(user);
  await withDb(async (nextDb) => {
    nextDb.refreshTokens.push({
      id: pair.refreshTokenId,
      userId: user.id,
      createdAt: Date.now(),
    });
  });

  return res.json({ accessToken: pair.accessToken, refreshToken: pair.refreshToken });
});

/**
 * @openapi
 * /api/auth/refresh:
 *   post:
 *     tags: [Auth]
 *     summary: Обновление пары токенов
 *     parameters:
 *       - in: header
 *         name: x-refresh-token
 *         schema: { type: string }
 *         required: true
 *     responses:
 *       200:
 *         description: Tokens
 */
router.post("/refresh", async (req, res) => {
  const refreshToken = getRefreshTokenFromHeaders(req);
  if (!refreshToken) return res.status(400).json({ error: "Не передан refresh-токен" });

  try {
    const payload = verifyRefreshToken(String(refreshToken));
    const rotated = await withDb(async (db) => {
      const tokenRowIndex = db.refreshTokens.findIndex((t) => t.id === payload.tid);
      if (tokenRowIndex === -1) return null;
      db.refreshTokens.splice(tokenRowIndex, 1);

      const user = db.users.find((u) => u.id === payload.sub);
      if (!user) return null;
      if (user.blockedAt) return null;

      const pair = createTokenPair(user);
      db.refreshTokens.push({ id: pair.refreshTokenId, userId: user.id, createdAt: Date.now() });
      return { accessToken: pair.accessToken, refreshToken: pair.refreshToken };
    });

    if (!rotated) return res.status(401).json({ error: "Invalid or expired refresh token" });
    return res.json(rotated);
  } catch {
    return res.status(401).json({ error: "Invalid or expired refresh token" });
  }
});

/**
 * @openapi
 * /api/auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Получение информации о текущем пользователе
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: OK }
 */
router.get("/me", requireAuth, async (req, res) => {
  const db = await readDbFile();
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: "Пользователь не найден" });
  return res.json({ user: sanitizeUser(user) });
});

module.exports = { authRouter: router };

