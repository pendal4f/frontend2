const express = require("express");
const { v4: uuidv4 } = require("uuid");
const { readDbFile, withDb } = require("../db/fileDb");
const { requireAuth } = require("../middleware/auth");
const { requireRoles } = require("../middleware/roles");

const router = express.Router();

/**
 * @openapi
 * /api/products:
 *   get:
 *     tags: [Products]
 *     summary: Получить список товаров
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: OK }
 */
router.get("/", requireAuth, requireRoles(["USER", "SELLER", "ADMIN"]), async (_req, res) => {
  const db = await readDbFile();
  return res.json({ products: db.products });
});

/**
 * @openapi
 * /api/products:
 *   post:
 *     tags: [Products]
 *     summary: Создать товар
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: Created }
 */
router.post("/", requireAuth, requireRoles(["SELLER", "ADMIN"]), async (req, res) => {
  const { title, category, description, price, stock, rating, imageUrl } = req.body || {};
  if (!title || !category || !description || price === undefined) {
    return res.status(400).json({ error: "Заполните обязательные поля" });
  }

  const numericPrice = Number(price);
  if (!Number.isFinite(numericPrice) || numericPrice < 0) {
    return res.status(400).json({ error: "Некорректная цена" });
  }

  const created = await withDb(async (db) => {
    const product = {
      id: uuidv4(),
      title: String(title).trim(),
      category: String(category).trim(),
      description: String(description).trim(),
      price: numericPrice,
      stock: stock === undefined ? 0 : Number(stock),
      rating: rating === undefined ? null : Number(rating),
      imageUrl: imageUrl ? String(imageUrl).trim() : null,
      createdAt: Date.now(),
    };
    db.products.push(product);
    return product;
  });

  return res.status(201).json({ product: created });
});

/**
 * @openapi
 * /api/products/{id}:
 *   get:
 *     tags: [Products]
 *     summary: Получить товар по id
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: OK }
 */
router.get("/:id", requireAuth, requireRoles(["USER", "SELLER", "ADMIN"]), async (req, res) => {
  const db = await readDbFile();
  const product = db.products.find((p) => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: "Товар не найден" });
  return res.json({ product });
});

/**
 * @openapi
 * /api/products/{id}:
 *   put:
 *     tags: [Products]
 *     summary: Обновить параметры товара
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: OK }
 */
router.put("/:id", requireAuth, requireRoles(["SELLER", "ADMIN"]), async (req, res) => {
  const { title, category, description, price, stock, rating, imageUrl } = req.body || {};

  const updated = await withDb(async (db) => {
    const product = db.products.find((p) => p.id === req.params.id);
    if (!product) return null;

    if (title !== undefined) product.title = String(title).trim();
    if (category !== undefined) product.category = String(category).trim();
    if (description !== undefined) product.description = String(description).trim();
    if (price !== undefined) product.price = Number(price);
    if (stock !== undefined) product.stock = Number(stock);
    if (rating !== undefined) product.rating = rating === null ? null : Number(rating);
    if (imageUrl !== undefined) product.imageUrl = imageUrl ? String(imageUrl).trim() : null;

    product.updatedAt = Date.now();
    return product;
  });

  if (!updated) return res.status(404).json({ error: "Товар не найден" });
  if (!Number.isFinite(updated.price) || updated.price < 0) {
    return res.status(400).json({ error: "Некорректная цена" });
  }
  if (!Number.isFinite(updated.stock) || updated.stock < 0) {
    return res.status(400).json({ error: "Некорректное количество" });
  }

  return res.json({ product: updated });
});

/**
 * @openapi
 * /api/products/{id}:
 *   delete:
 *     tags: [Products]
 *     summary: Удалить товар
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
  const deleted = await withDb(async (db) => {
    const idx = db.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) return null;
    const [removed] = db.products.splice(idx, 1);
    return removed;
  });

  if (!deleted) return res.status(404).json({ error: "Товар не найден" });
  return res.json({ ok: true });
});

module.exports = { productsRouter: router };

