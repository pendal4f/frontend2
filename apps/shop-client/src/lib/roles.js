export const ROLE_LABELS = {
  USER: "Пользователь",
  SELLER: "Продавец",
  ADMIN: "Администратор",
};

export function canManageProducts(role) {
  return role === "SELLER" || role === "ADMIN";
}

export function canDeleteProduct(role) {
  return role === "ADMIN";
}

export function canManageUsers(role) {
  return role === "ADMIN";
}

