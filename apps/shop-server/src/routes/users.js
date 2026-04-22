const express = require("express");
const { readDbFile, withDb } = require("../db/fileDb");
const { requireAuth } = require("../middleware/auth");
const { requireRoles } = require("../middleware/roles");
const { sanitizeUser } = require("../utils/sanitize");

const router = express.Router();

const VALID_ROLES = ["USER", "SELLER", "ADMIN"];

/**
 * @openapi
 * /api/users:
 *   get:
 *     tags: [Users]
 *     summary: Получить список пользователей
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: OK }
 */
router.get("/", requireAuth, requireRoles(["ADMIN"]), async (_req, res) => {
  const db = await readDbFile();
  return res.json({ users: db.users.map(sanitizeUser) });
});

/**
 * @openapi
 * /api/users/{id}:
 *   get:
 *     tags: [Users]
 *     summary: Получить пользователя по id
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: OK }
 */
router.get("/:id", requireAuth, requireRoles(["ADMIN"]), async (req, res) => {
  const db = await readDbFile();
  const user = db.users.find((u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: "Пользователь не найден" });
  return res.json({ user: sanitizeUser(user) });
});

/**
 * @openapi
 * /api/users/{id}:
 *   put:
 *     tags: [Users]
 *     summary: Обновить информацию пользователя
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: OK }
 */
router.put("/:id", requireAuth, requireRoles(["ADMIN"]), async (req, res) => {
  const { email, first_name, last_name, role, blocked } = req.body || {};

  const updated = await withDb(async (db) => {
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) return null;

    if (email !== undefined) {
      const nextEmail = String(email).trim().toLowerCase();
      const occupied = db.users.some((u) => u.id !== user.id && u.email === nextEmail);
      if (occupied) return "EMAIL_TAKEN";
      user.email = nextEmail;
    }
    if (first_name !== undefined) user.first_name = String(first_name).trim();
    if (last_name !== undefined) user.last_name = String(last_name).trim();
    if (role !== undefined) {
      if (!VALID_ROLES.includes(String(role))) return "INVALID_ROLE";
      user.role = String(role);
    }
    if (blocked !== undefined) user.blockedAt = blocked ? Date.now() : null;

    user.updatedAt = Date.now();
    return user;
  });

  if (updated === "EMAIL_TAKEN") return res.status(409).json({ error: "Email уже занят" });
  if (updated === "INVALID_ROLE") return res.status(400).json({ error: "Некорректная роль" });
  if (!updated) return res.status(404).json({ error: "Пользователь не найден" });
  return res.json({ user: sanitizeUser(updated) });
});

/**
 * @openapi
 * /api/users/{id}:
 *   delete:
 *     tags: [Users]
 *     summary: Заблокировать пользователя
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: OK }
 */
router.delete("/:id", requireAuth, requireRoles(["ADMIN"]), async (req, res) => {
  const updated = await withDb(async (db) => {
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) return null;
    user.blockedAt = Date.now();
    user.updatedAt = Date.now();
    return user;
  });
  if (!updated) return res.status(404).json({ error: "Пользователь не найден" });
  return res.json({ ok: true });
});

module.exports = { usersRouter: router };
