const { verifyAccessToken } = require("../auth/tokens");
const { readDbFile } = require("../db/fileDb");

function getBearerToken(req) {
  const header = req.headers.authorization || "";
  const [type, value] = header.split(" ");
  if (type === "Bearer" && value) return value;
  return null;
}

async function requireAuth(req, res, next) {
  const token = getBearerToken(req);
  if (!token) return res.status(401).json({ error: "Требуется авторизация" });

  try {
    const payload = verifyAccessToken(token);
    const db = await readDbFile();
    const user = db.users.find((u) => u.id === payload.sub);
    if (!user) return res.status(401).json({ error: "Пользователь не найден" });
    if (user.blockedAt) return res.status(403).json({ error: "Пользователь заблокирован" });
    req.user = { id: user.id, role: user.role };
    next();
  } catch {
    return res.status(401).json({ error: "Неверный или просроченный токен" });
  }
}

module.exports = { requireAuth, getBearerToken };

