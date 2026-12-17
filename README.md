# RStore

RStore is an electronics storefront portfolio project. The React storefront, Express API, and PostgreSQL database support browsing a searchable catalog, managing a persistent cart, and placing multi-product orders with stock updates saved atomically.

## Features

- Spanish storefront with product catalog, text search, category, price, and stock filters, and sorting.
- Product detail pages with description, price, and available stock.
- Shopping cart with editable quantities, stock limits, subtotal, and total; cart contents persist in `localStorage`.
- Email checkout for multi-product orders, with order confirmation and stock-conflict feedback.
- Product and order APIs with validation and transactional stock updates.
- User registration and login with scrypt password hashes and expiring, httpOnly sessions.
- Multi-stage Docker build that serves the production frontend and API on one port.

Authentication middleware and the admin-role middleware are available for later route protection; existing store routes remain public.

## Technology

- Frontend: React, TypeScript, React Router, Tailwind CSS, and Vite.
- Server: Node.js, Express, and TypeScript.
- Database: PostgreSQL.
- Containers: Docker and Docker Compose.

## Architecture

In production, Express serves the Vite-built React single-page app and JSON API from the same origin and port. In development, Vite serves the frontend on port `5173` and proxies `/productos` and `/pedidos` to Express on port `3000`. Express reads and writes product and order data in PostgreSQL using parameterized queries. Order creation locks the selected product rows and records the order and stock changes in one database transaction.

## Requirements

- Docker Desktop (or Docker Engine with the Compose plugin) for the containerized setup.
- Node.js 24 and npm for running the server without Docker.
- A PostgreSQL instance for running the server without Docker.

## Environment variables

Copy `.env.example` to `.env` for local development. The example values are for local use only; change them where appropriate and never commit `.env`.

| Variable | Purpose | Example |
| --- | --- | --- |
| `DB_HOST` | PostgreSQL hostname (overridden to `db` inside Compose) | `localhost` |
| `DB_PORT` | PostgreSQL port | `5432` |
| `DB_NAME` | Database name | `rstore` |
| `DB_USER` | Database user | `rstore` |
| `DB_PASSWORD` | Local database password | `rstore_local_only` |
| `DB_HOST_PORT` | Host port published for PostgreSQL by Compose | `5433` |
| `PORT` | Server port | `3000` |
| `APP_PORT` | Host port exposed by Compose | `3000` |

Compose also has local-only defaults, so `.env` is optional for a quick local start. Set real credentials through an untracked `.env` for any shared or deployed environment.

## Run with Docker Compose

From the repository root:

```sh
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000) for the complete storefront. Compose builds the frontend and TypeScript server, then runs the API and serves the production frontend on port `3000`. PostgreSQL is published on `127.0.0.1:5433` by default (configurable with `DB_HOST_PORT`) and is reachable only from the local machine. The separate host port avoids conflicts with a local PostgreSQL service; the app connects to the container on port `5432`. On startup, the server applies any pending numbered SQL files in `db/migrations/` in individual transactions and tracks them in `schema_migrations`. A completely new database also loads the examples from `db/seed.sql` during its initial migration.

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

1. Copy `.env.example` to `.env`, configure its database credentials, install and start PostgreSQL, then create the matching database and user.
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

- `/` and `/catalogo`: searchable, filterable, sortable catalog.
- `/producto/:id`: product description, price, stock, and add-to-cart control.
- `/carrito`: editable cart quantities, item removal, subtotal, and total.
- `/checkout`: email form, order summary, and order confirmation.
- Unknown routes show the not-found page.

## API

All endpoints return JSON.

### Authentication

- `POST /auth/registro`: accepts `nombre`, `email`, and `password` (at least 8 characters); new accounts always receive the `cliente` role. Returns `201`; a duplicate email returns `409`.
- `POST /auth/login`: accepts `email` and `password`. Successful login sets an httpOnly, SameSite=Lax session cookie that expires in seven days. The cookie is Secure in production. Invalid credentials return the same generic `401` response.
- `GET /auth/me`: returns the current user as `{ "user": ... }`, or `401` without a valid session.
- `POST /auth/logout`: deletes the current session, clears the cookie, and returns `204`.

Only a SHA-256 hash of the random session token is stored in PostgreSQL. Passwords are salted and hashed with scrypt. Registration does not accept a role from the request body.

Import [auth-postman-collection.json](./complements/auth-postman-collection.json) into Postman for an ordered API flow, and see [auth-verification.md](./complements/auth-verification.md) for the verification notes.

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

### `POST /productos`

Creates a product. `nombre` must be non-empty, `precio` must be greater than zero, and `stock` must be a non-negative integer.

```sh
curl -X POST http://localhost:3000/productos \
  -H "Content-Type: application/json" \
  -d '{"nombre":"USB-C Hub","precio":39.99,"stock":12}'
```

Example response (`201 Created`):

```json
{
  "id_producto": 6,
  "nombre": "USB-C Hub",
  "precio": "39.99",
  "stock": 12,
  "categoria": "General",
  "descripcion": "",
  "imagen_url": ""
}
```

Invalid input returns `400 Bad Request`; unexpected server/database errors return a generic `500` response without database details.

### `POST /pedidos`

Creates an order containing one or more products. Repeated product IDs are combined before stock is checked. The server locks product rows in ID order, computes the total from database prices, records the order header and detail, and decrements all stock in one transaction.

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

## Screenshots

<!-- TODO: Add screenshots of the catalog, product detail, cart, and checkout. -->

## Project structure

```text
.
├── .github/
│   └── workflows/
│       └── ci.yml
├── db/
│   ├── schema.sql
│   └── seed.sql
├── frontend/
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
├── .dockerignore
└── DEPLOY_RAILWAY.md
```
