# RStore

RStore is a small electronics storefront built as a portfolio project. It serves a product catalog and lets customers submit orders for catalog products. Orders and stock updates are saved atomically in PostgreSQL.

## Features

- Browse products and available stock.
- Submit an order with an email address, a catalog product, and a quantity.
- Create products through the API.
- Validate order and product data and reject orders that exceed available stock.
- Start the web app and PostgreSQL together with Docker Compose.

Shopping carts, customer authentication, and an administration panel are not part of this phase.

## Technology

- Frontend: HTML, CSS, and browser JavaScript.
- Server: Node.js, Express, and TypeScript.
- Database: PostgreSQL.
- Containers: Docker and Docker Compose.

## Architecture

The browser loads static files from the Express server and calls its JSON API. Express reads and writes product and order data in PostgreSQL using parameterized queries. Order creation locks the selected product row and records the order and stock change in one database transaction.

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
| `PORT` | Server port | `3000` |
| `APP_PORT` | Host port exposed by Compose | `3000` |

Compose also has local-only defaults, so `.env` is optional for a quick local start. Set real credentials through an untracked `.env` for any shared or deployed environment.

## Run with Docker Compose

From the repository root:

```sh
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000). PostgreSQL runs on port `5432`; Compose waits for its health check before starting the app. The database initializes from `db/schema.sql` and `db/seed.sql` when its data volume is created for the first time.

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

1. Install and start PostgreSQL, then create the database and user matching `.env`.
2. Apply the schema and sample data from the repository root:

   ```sh
   psql -U rstore -d rstore -f db/schema.sql
   psql -U rstore -d rstore -f db/seed.sql
   ```

3. Copy `.env.example` to `.env`. Keep `DB_HOST=localhost` for a local PostgreSQL server and set the database credentials as needed.
4. Install dependencies, run the tests/build, and start the server:

   ```sh
   npm --prefix servidor ci
   npm --prefix servidor test
   npm --prefix servidor start
   ```

5. Open [http://localhost:3000](http://localhost:3000).

## API

All endpoints return JSON.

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

## Project structure

```text
.
├── db/
│   ├── schema.sql
│   └── seed.sql
├── servidor/
│   ├── index.ts
│   ├── validation.ts
│   ├── validation.test.js
│   ├── package.json
│   └── tsconfig.json
├── complements/          # Local-only notes and verification artifacts (git-ignored)
├── Dockerfile
├── docker-compose.yml
├── index.html
├── script.js
└── styles.css
```
