# RStore frontend

The storefront UI uses React, TypeScript, React Router, Vite, and Tailwind CSS. Its development server proxies `/productos` and `/pedidos` to the Express API on port `3000`.

## Development

From the repository root, start the API and PostgreSQL:

```sh
docker compose up --build
```

In another terminal, install the frontend dependencies and start Vite:

```sh
npm --prefix frontend ci
npm --prefix frontend run dev
```

Open the local URL printed by Vite (by default, `http://localhost:5173`).

## Production build

```sh
npm --prefix frontend run build
```
