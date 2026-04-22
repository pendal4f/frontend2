## Практические занятия (Фронтенд и бэкенд разработка)

Этот репозиторий собирает реализацию заданий из практик №1–17 (часть 2/2):

- `apps/shop-server` — Express API: товары/пользователи, JWT + refresh, роли, Swagger.
- `apps/shop-client` — фронтенд на React (весь интерфейс на русском).
- `apps/pwa-notes` — PWA (заметки/задачи): офлайн, manifest, App Shell, HTTPS, WebSocket + push, напоминания.

### Быстрый старт

1) Установить зависимости из корня:

```bash
npm install
```

2) Запуск API магазина:

```bash
npm run dev:shop-server
```

3) Запуск фронтенда магазина:

```bash
npm run dev:shop-client
```

4) Запуск PWA (HTTPS, порт 3001):

```bash
npm run dev:pwa
```

### Порты

- Магазин API: `http://localhost:3005`
- Магазин фронтенд (Vite): `http://localhost:5174`
- PWA: `https://localhost:3001`

### Тестовые аккаунты (shop-server)

- Администратор: `admin@example.com` / `admin123`
- Продавец: `seller@example.com` / `seller123`
- Пользователь: `user@example.com` / `user123`
