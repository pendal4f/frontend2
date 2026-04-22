const express = require("express");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

/**
 * @openapi
 * /api/external/weather:
 *   get:
 *     tags: [External]
 *     summary: Пример запроса к внешнему API (Open-Meteo)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: lat
 *         schema: { type: number, default: 55.7558 }
 *       - in: query
 *         name: lon
 *         schema: { type: number, default: 37.6173 }
 *     responses:
 *       200: { description: OK }
 */
router.get("/weather", requireAuth, async (req, res) => {
  const lat = Number(req.query.lat ?? 55.7558);
  const lon = Number(req.query.lon ?? 37.6173);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return res.status(400).json({ error: "Некорректные координаты" });
  }

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(
    lon
  )}&current=temperature_2m,wind_speed_10m`;
  try {
    const resp = await fetch(url);
    const data = await resp.json();
    return res.json({ source: "open-meteo", data });
  } catch {
    return res.status(502).json({ error: "Не удалось получить данные погоды" });
  }
});

module.exports = { externalRouter: router };

