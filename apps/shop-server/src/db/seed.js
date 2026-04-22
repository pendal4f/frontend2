const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");

function seedProducts() {
  return [
    {
      id: uuidv4(),
      title: "Ноутбук Aurora 14",
      category: "Электроника",
      description: "Компактный ноутбук для учёбы и работы.",
      price: 79990,
      stock: 7,
      rating: 4.6,
      imageUrl: "https://picsum.photos/seed/aurora14/640/480",
    },
    {
      id: uuidv4(),
      title: "Наушники Pulse",
      category: "Электроника",
      description: "Беспроводные наушники с шумоподавлением.",
      price: 12990,
      stock: 22,
      rating: 4.4,
      imageUrl: "https://picsum.photos/seed/pulse/640/480",
    },
    {
      id: uuidv4(),
      title: "Рюкзак CityPack",
      category: "Аксессуары",
      description: "Удобный городской рюкзак на каждый день.",
      price: 4590,
      stock: 15,
      rating: 4.7,
      imageUrl: "https://picsum.photos/seed/citypack/640/480",
    },
    {
      id: uuidv4(),
      title: "Кофемолка BeanPro",
      category: "Дом",
      description: "Равномерный помол для отличного кофе.",
      price: 3890,
      stock: 10,
      rating: 4.3,
      imageUrl: "https://picsum.photos/seed/beanpro/640/480",
    },
    {
      id: uuidv4(),
      title: "Настольная лампа Nord",
      category: "Дом",
      description: "Тёплый свет и регулировка яркости.",
      price: 2790,
      stock: 18,
      rating: 4.5,
      imageUrl: "https://picsum.photos/seed/nordlamp/640/480",
    },
    {
      id: uuidv4(),
      title: "Футболка Basic",
      category: "Одежда",
      description: "Хлопок, прямой крой, базовый цвет.",
      price: 1290,
      stock: 40,
      rating: 4.2,
      imageUrl: "https://picsum.photos/seed/basictee/640/480",
    },
    {
      id: uuidv4(),
      title: "Кеды Street",
      category: "Одежда",
      description: "Лёгкая обувь для города и прогулок.",
      price: 5490,
      stock: 12,
      rating: 4.1,
      imageUrl: "https://picsum.photos/seed/street/640/480",
    },
    {
      id: uuidv4(),
      title: "Бутылка Aqua 1L",
      category: "Спорт",
      description: "Ударопрочная бутылка с мерной шкалой.",
      price: 990,
      stock: 50,
      rating: 4.8,
      imageUrl: "https://picsum.photos/seed/aqua1l/640/480",
    },
    {
      id: uuidv4(),
      title: "Коврик YogaSoft",
      category: "Спорт",
      description: "Мягкий нескользящий коврик для тренировок.",
      price: 2390,
      stock: 14,
      rating: 4.6,
      imageUrl: "https://picsum.photos/seed/yogasoft/640/480",
    },
    {
      id: uuidv4(),
      title: "Книга «JavaScript: практика»",
      category: "Книги",
      description: "Сборник задач и практических примеров.",
      price: 1590,
      stock: 9,
      rating: 4.0,
      imageUrl: "https://picsum.photos/seed/jspractice/640/480",
    },
  ];
}

async function seedUsers() {
  const adminPasswordHash = await bcrypt.hash("admin123", 10);
  const sellerPasswordHash = await bcrypt.hash("seller123", 10);
  const userPasswordHash = await bcrypt.hash("user123", 10);

  return [
    {
      id: uuidv4(),
      email: "admin@example.com",
      first_name: "Админ",
      last_name: "Системы",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
      blockedAt: null,
      createdAt: Date.now(),
    },
    {
      id: uuidv4(),
      email: "seller@example.com",
      first_name: "Продавец",
      last_name: "Магазина",
      passwordHash: sellerPasswordHash,
      role: "SELLER",
      blockedAt: null,
      createdAt: Date.now(),
    },
    {
      id: uuidv4(),
      email: "user@example.com",
      first_name: "Пользователь",
      last_name: "Тестовый",
      passwordHash: userPasswordHash,
      role: "USER",
      blockedAt: null,
      createdAt: Date.now(),
    },
  ];
}

async function createSeedDb() {
  const users = await seedUsers();
  const products = seedProducts();

  return {
    meta: { createdAt: Date.now(), version: 1 },
    users,
    products,
    refreshTokens: [],
  };
}

module.exports = { createSeedDb };

