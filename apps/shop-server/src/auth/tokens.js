const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");
const {
  JWT_ACCESS_SECRET,
  JWT_REFRESH_SECRET,
  ACCESS_TOKEN_TTL,
  REFRESH_TOKEN_TTL,
} = require("../config");

function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
    },
    JWT_ACCESS_SECRET,
    { expiresIn: ACCESS_TOKEN_TTL }
  );
}

function signRefreshToken(user, tokenId) {
  return jwt.sign(
    {
      sub: user.id,
      tid: tokenId,
    },
    JWT_REFRESH_SECRET,
    { expiresIn: REFRESH_TOKEN_TTL }
  );
}

function createTokenPair(user) {
  const refreshTokenId = uuidv4();
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user, refreshTokenId);
  return { accessToken, refreshToken, refreshTokenId };
}

function verifyAccessToken(token) {
  return jwt.verify(token, JWT_ACCESS_SECRET);
}

function verifyRefreshToken(token) {
  return jwt.verify(token, JWT_REFRESH_SECRET);
}

module.exports = {
  createTokenPair,
  verifyAccessToken,
  verifyRefreshToken,
};

