# Food Product — магазин на PostgreSQL

Веб-система продуктового магазина: витрина для покупателей и админ-панель.
Стек: Node.js, Express, PostgreSQL 18 (библиотека `pg`).

## Установка с нуля
1. Установите Node.js и PostgreSQL.
2. Создайте базу и загрузите данные:
   ```
   createdb -U postgres -p 5433 food_products
   psql -U postgres -p 5433 -d food_products -f database/food_products.sql
   ```
   (или в pgAdmin: создать базу `food_products` → Query Tool → открыть и выполнить `database/food_products.sql`)
3. Скопируйте `.env.example` в `.env` и впишите пароль PostgreSQL.
4. Установите зависимости и запустите:
   ```
   npm install
   npm start
   ```
- Магазин: http://localhost:3000
- Админ-панель: http://localhost:3000/admin

При первом входе в админ-панель нужно придумать логин и пароль администратора.

## Что есть
**Магазин** — каталог с категориями, поиском и сортировкой, корзина, оформление заказа
(клиент находится по телефону или создаётся новый), проверка статуса заказа.

**Админ-панель** — статистика, заказы (оформление, оплата, статусы; при отмене товар
возвращается на склад), отчёты с графиком продаж и дохода за период, все таблицы
с поиском, сортировкой и редактированием, выгрузка в Excel, фото товаров, пользователи админки.

## База данных
8 таблиц: `categories`, `suppliers`, `employees`, `customers`, `products`, `orders`,
`order_items`, `payments`. При запуске сервер добавляет (если их ещё нет):
- таблицу `app_users` — логины админки (пароли хранятся только в виде хэша);
- столбец `products.image_url` — путь к фото товара.

## Файлы
- `server.js` — сервер, API админки, отчёты
- `shop.js` — API магазина
- `auth.js` — вход в админ-панель
- `public/` — магазин, `public/admin/` — админ-панель, `public/uploads/` — фото товаров
- `database/food_products.sql` — структура и данные базы
- `.env.example` — образец настроек подключения

## Размещение на Vercel
Vercel не видит базу на вашем компьютере, поэтому база должна быть в облаке (например, Neon):
1. Vercel → проект → **Storage** → **Create Database** → **Neon** (Postgres) → подключить к проекту.
   Vercel сам добавит переменную `DATABASE_URL`.
2. Загрузите в облачную базу `database/food_products.sql`
   (Neon → SQL Editor, или `psql "<DATABASE_URL>" -f database/food_products.sql`).
3. Vercel → **Settings → Environment Variables**: добавьте `SESSION_SECRET` (любая длинная случайная строка).
4. **Deployments → Redeploy**.

На Vercel нельзя сохранять загруженные файлы: фото товаров там добавляются только ссылкой.
