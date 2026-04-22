function sanitizeUser(user) {
  return {
    id: user.id,
    email: user.email,
    first_name: user.first_name,
    last_name: user.last_name,
    role: user.role,
    blockedAt: user.blockedAt,
    createdAt: user.createdAt,
  };
}

module.exports = { sanitizeUser };

