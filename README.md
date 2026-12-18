# RStore

RStore is an electronics storefront portfolio project. The React storefront, Express API, and PostgreSQL database support browsing a searchable catalog, managing a persistent cart, and placing multi-product orders with stock updates saved atomically.

## Live Demo

Try the [live RStore storefront](https://r-store-jewz.onrender.com/). It runs on a free plan, so the first visit after a period of inactivity may take up to a minute to wake up; once awake, it responds normally. Sign up, place a test order, and view your order history under **“Mis pedidos”**.

## Features

- Spanish storefront with product catalog, text search, category, price, and stock filters, and sorting.
- Product detail pages with description, price, and available stock.
- Shopping cart with editable quantities, stock limits, subtotal, and total; cart contents persist in `localStorage`.
- Guest or signed-in checkout for multi-product orders, with order confirmation and stock-conflict feedback.
- Product and order APIs with validation and transactional stock updates.
- User registration and login with scrypt password hashes and seven-day, httpOnly sessions.
- Per-user order history and a role-protected administration panel for products and order status.
- Multi-stage Docker build that serves the production frontend and API on one port.

Admin APIs require an authenticated administrator. Checkout remains available to guests, and existing catalog and checkout routes remain public.

## Technology

- Frontend: React, TypeScript, React Router, Tailwind CSS, and Vite.
- Server: Node.js, Express, and TypeScript.
- Database: PostgreSQL.
- Containers: Docker and Docker Compose.

## Architecture

In production, Express serves the Vite-built React single-page app and JSON API from the same origin and port. In development, Vite serves the frontend on port `5173` and proxies API requests to Express on port `3000`. Express reads and writes data in PostgreSQL using parameterized queries. Order creation locks the selected product rows and records the order and stock changes in one database transaction. Session cookies are httpOnly and Secure in production.

## Requirements

- Docker Desktop (or Docker Engine with the Compose plugin) for the containerized setup.
- Node.js 24 and npm for running the server without Docker.
- A PostgreSQL instance for running the server without Docker.

## Environment variables

Copy `.env.example` to `.env` for local development. Keep `.env` untracked and do not put production credentials or connection strings in source control.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string; takes precedence over `DB_*` when present. |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Individual PostgreSQL connection settings, primarily for local development. |
| `DB_HOST_PORT` | Host port published for PostgreSQL by Compose. |
| `PORT` | HTTP port; the deployment platform supplies this value. |
| `APP_PORT` | Host port exposed by Compose. |

Compose has local-development defaults, so `.env` is optional for a quick local start. Use the platform's PostgreSQL connection reference for deployment; do not copy credentials into tracked files.

## Run with Docker Compose

From the repository root:

```sh
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000) for the complete storefront and [http://localhost:3000/health](http://localhost:3000/health) for the server and database health status. Compose builds the frontend and TypeScript server, then runs the API and serves the production frontend on port `3000`. PostgreSQL is published on `127.0.0.1:5433` by default (configurable with `DB_HOST_PORT`) and is reachable only from the local machine. The app connects to the container on port `5432`. On startup, the server applies pending numbered migrations in individual transactions and tracks them in `schema_migrations`. A completely new database also loads the examples from `db/seed.sql` during its initial migration.

The seed is idempotent and can also be applied manually after the server has started:

```sh
docker compose exec -T db psql -U rstore -d rstore < db/seed.sql
```

For a local PostgreSQL instance, the server applies the seed on the first startup against a new database. You can also apply `db/seed.sql` manually with `psql` after migrations.

To stop the services, press `Ctrl+C`, then run:

```sh
docker compose down
```

Initialization scripts are not rerun for an existing PostgreSQL volume. To reset the **local development database and delete its data**, run:

```sh
docker compose down -v
docker compose up --build
```

## Run without Docker

1. Copy `.env.example` to `.env`, configure a local PostgreSQL connection, install and start PostgreSQL, then create the matching database and user. `DATABASE_URL` can be used instead of the individual `DB_*` settings.
2. Install server dependencies and start the server; it applies pending migrations automatically:

   ```sh
   npm --prefix servidor ci
   npm --prefix servidor start
   ```

3. Optionally, in another terminal, load sample data:

   ```sh
   psql -U rstore -d rstore -f db/seed.sql
   ```

4. Run the server tests (which compile TypeScript) with:

   ```sh
   npm --prefix servidor test
   ```

5. In another terminal, install and start the frontend development server:

   ```sh
   npm --prefix frontend ci
   npm --prefix frontend run dev
   ```

6. Open [http://localhost:5173](http://localhost:5173). Vite proxies API requests to the Express server on port `3000`.

## Frontend screens

### Catalog (`/` and `/catalogo`)

![Catalog page](docs/screenshots/catalog.png)

*The searchable, filterable, and sortable product catalog.*

### Product detail (`/producto/:id`)

![Product detail page](docs/screenshots/product-detail.png)

*Product details with price, stock, and add-to-cart controls.*

### Cart (`/carrito`)

![Shopping cart page](docs/screenshots/cart.png)

*The cart with editable quantities, item removal, and order totals.*

### Checkout (`/checkout`)

![Checkout page](docs/screenshots/checkout.png)

*Order review and confirmation for guest or signed-in customers.*

### Login (`/login`)

![Login page](docs/screenshots/login.png)

*The account sign-in form.*

### Registration (`/registro`)

![Registration page](docs/screenshots/register.png)

*The new account registration form.*

### My orders (`/mis-pedidos`)

![My orders page](docs/screenshots/my-orders.png)

*The signed-in customer's order history.*

### Admin dashboard (`/admin`)

![Admin dashboard](docs/screenshots/admin-dashboard.png)

*The protected dashboard for store administrators.*

### Admin products (`/admin/productos`)

![Admin products page](docs/screenshots/admin-products.png)

*The administrator's product management screen.*

### Admin orders (`/admin/pedidos`)

![Admin orders page](docs/screenshots/admin-orders.png)

*The administrator's order management screen.*

### Not found

![Not-found page](docs/screenshots/not-found.png)

*The page displayed for unknown routes.*

## Database migrations

Versioned SQL migrations live in `db/migrations/` and are applied in numeric order at server startup. Each pending migration runs in its own transaction and is recorded in `schema_migrations`, so applied migrations are not repeated. The initial migration creates the store schema and safely supports an existing store schema; a new database also loads example products from `db/seed.sql`.

## API

All endpoints return JSON.

### `GET /health`

Checks that the server can reach PostgreSQL. It returns HTTP `200` with `{"status":"ok","database":"connected"}` when healthy, or HTTP `503` with a generic unavailable state. It does not expose connection details.

```sh
curl http://localhost:3000/health
```

### Authentication

- `POST /auth/registro`: accepts `nombre`, `email`, and `password` (at least 8 characters); new accounts always receive the `cliente` role. Returns `201`; a duplicate email returns `409`.
- `POST /auth/login`: accepts `email` and `password`. Successful login sets an httpOnly, SameSite=Lax session cookie that expires in seven days. The cookie is Secure in production. Invalid credentials return the same generic `401` response.
- `GET /auth/me`: returns the current user as `{ "user": ... }`, or `401` without a valid session.
- `POST /auth/logout`: deletes the current session, clears the cookie, and returns `204`.

Only a SHA-256 hash of the random session token is stored in PostgreSQL. Passwords are salted and hashed with scrypt. Registration does not accept a role from the request body.

### User order history

- `GET /mis-pedidos`: requires a session and returns only the signed-in user's orders, newest first, with their item details. Without a session it returns `401`.
- `POST /pedidos` and the backward-compatible `POST /pedido`: accept guest orders using the submitted email. With a valid session, the server associates the order with the current user and uses the account email instead.

### Administration

The admin panel is available at `/admin` to users with the `admin` role. Admin API routes require a session and admin role; unauthenticated requests receive `401`, and customer accounts receive `403`.

- `POST /admin/productos`, `PUT /admin/productos/:id`, and `DELETE /admin/productos/:id`: create, update, and delete products. Products with order history cannot be deleted and return `409`.
- `GET /admin/pedidos`: returns orders, customer details, and item details.
- `PATCH /admin/pedidos/:id/estado`: updates an order to `confirmado`, `enviado`, `entregado`, or `cancelado`.

### `GET /productos`

Returns the catalog, ordered by product ID.

```sh
curl http://localhost:3000/productos
```

Optional query parameters:

- `q`: case-insensitive substring search in the product name.
- `categoria`: exact category.
- `precioMin` and `precioMax`: inclusive price bounds.
- `conStock`: `true` for products with stock, `false` for out-of-stock products.
- `orden`: `precio-asc`, `precio-desc`, or `nombre`.

For example:

```sh
curl "http://localhost:3000/productos?q=mouse&categoria=Accesorios&precioMin=10&precioMax=50&conStock=true&orden=precio-asc"
```

Invalid, repeated, or unknown filter parameters return `400 Bad Request`.

Example response (`200 OK`):

```json
[
  {
    "id_producto": 1,
    "nombre": "Laptop HP Pavilion",
    "precio": "899.99",
    "stock": 15,
    "categoria": "Computadoras",
    "descripcion": "Laptop versátil para trabajar, estudiar y disfrutar de contenido.",
    "imagen_url": "https://placehold.co/600x400?text=Laptop+HP+Pavilion"
  }
]
```

### `GET /productos/:id`

Returns one product with its metadata. A missing product returns `404 Not Found`; a malformed ID returns `400 Bad Request`.

```sh
curl http://localhost:3000/productos/1
```

### `POST /pedidos`

Creates an order containing one or more products. Guests must provide an email; authenticated users are linked to their account and the account email is used. Repeated product IDs are combined before stock is checked. The server locks product rows in ID order, computes the total from database prices, records the order header and detail, and decrements all stock in one transaction.

```sh
curl -X POST http://localhost:3000/pedidos \
  -H "Content-Type: application/json" \
  -d '{"email":"buyer@example.com","items":[{"productId":1,"quantity":2},{"productId":2,"quantity":3}]}'
```

Example response (`201 Created`):

```json
{
  "message": "Pedido creado correctamente.",
  "order": {
    "id_pedido": 8,
    "email": "buyer@example.com",
    "total": "1936.48",
    "created_at": "2026-12-13T12:00:00.000Z",
    "items": [
      {
        "id_detalle": 12,
        "id_producto": 1,
        "cantidad": 2,
        "precio_unitario": "899.99"
      },
      {
        "id_detalle": 13,
        "id_producto": 2,
        "cantidad": 3,
        "precio_unitario": "45.50"
      }
    ]
  }
}
```

Invalid fields return `400 Bad Request`, a missing product returns `404 Not Found`, and insufficient stock returns `409 Conflict` with the failing product ID, name, available stock, and requested quantity. Database errors return a generic `500` response.

### `POST /pedido` (backward compatible)

Accepts the original single-product request and response shape. It stores the order in the new header/detail tables.

```sh
curl -X POST http://localhost:3000/pedido \
  -H "Content-Type: application/json" \
  -d '{"email":"buyer@example.com","productId":1,"quantity":2}'
```

Returns `201 Created` with the created order. Invalid input returns `400`, an unknown product returns `404`, and insufficient stock returns `409`.

## End-to-end tests

Run the Playwright suite with:

```sh
npm --prefix frontend run test:e2e
```

The command builds the application and starts a dedicated, ephemeral Docker Compose project with its own PostgreSQL database; it never uses the development database. The suite covers catalog search, guest checkout, registration and signed-in order history, and stock-conflict handling with the cart preserved. The runner removes its containers, network, and database volume when finished. CI runs the same suite and uploads the Playwright report and test artifacts if it fails.

## Deployment

The live storefront is deployed on Render with Neon PostgreSQL. The server applies migrations at startup and reads the platform-provided `PORT`. See the [deployment guide](./DEPLOY_RAILWAY.md) for Render setup and Railway as an alternative.

- Live storefront: [https://r-store-jewz.onrender.com/](https://r-store-jewz.onrender.com/).

## Screenshots

<!-- Replace these placeholders with current screenshots after deployment. -->

| Screen | Updated capture |
| --- | --- |
| Storefront and catalog | _Screenshot pending_ |
| Cart and checkout | _Screenshot pending_ |
| Admin dashboard | _Screenshot pending_ |

## Project structure

```text
.
├── .github/
│   └── workflows/
│       └── ci.yml
├── db/
│   ├── migrations/
│   │   ├── 001_initial_schema.sql
│   │   ├── 002_users_sessions.sql
│   │   └── 003_order_user_history.sql
│   └── seed.sql
├── frontend/
│   ├── e2e/
│   ├── playwright.config.ts
│   ├── src/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package-lock.json
│   ├── package.json
│   └── vite.config.ts
├── servidor/
│   ├── index.ts
│   ├── validation.ts
│   ├── validation.test.js
│   ├── package.json
│   └── tsconfig.json
├── complements/          # Local-only notes and verification artifacts (git-ignored)
├── Dockerfile
├── docker-compose.yml
├── docker-compose.e2e.yml
├── .dockerignore
└── DEPLOY_RAILWAY.md
```
