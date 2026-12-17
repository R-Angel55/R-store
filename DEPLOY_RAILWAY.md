# Deploying RStore

The live storefront runs on Render using the repository-root Dockerfile and Neon PostgreSQL. The server runs database migrations during startup; no manual schema or seed import is required.

## Live deployment: Render + Neon

The deployed service is a free Render web service in the **Ohio** region, built with Docker. Its health check path is `/health`.

To reproduce or update the deployment:

1. Push the intended branch to GitHub and create or update a Render **Web Service** from that repository.
2. Set the runtime to **Docker**, use the repository root as the root directory, and use the root `Dockerfile`.
3. Select the **Ohio** region and the **Free** instance plan. Leave the start command unset so the Docker image's `CMD` starts the server.
4. In Render's health check settings, set the path to `/health`.
5. Create or select a PostgreSQL project in Neon. In the Render service's **Environment** settings, add `DATABASE_URL` using Neon's connection string. Keep its value in Render's environment settings; do not put it in tracked files.
6. Deploy the service and wait for the health check to pass.

The root Dockerfile builds the React frontend, compiles the Express server, and packages both with the migration files and seed SQL. It sets `NODE_ENV=production`, which makes session cookies Secure. Render supplies `PORT`; the server listens on that port on `0.0.0.0`. Do not override `STATIC_PATH`; the image already points it to the built frontend.

At startup, the server applies pending migrations and records them in `schema_migrations`. A new Neon database receives the example products from `db/seed.sql` during its initial migration. Do not manually import a schema or seed file.

The live storefront is [https://r-store-jewz.onrender.com/](https://r-store-jewz.onrender.com/). Verify the deployment at [https://r-store-jewz.onrender.com/health](https://r-store-jewz.onrender.com/health); it should return HTTP `200` with `status` set to `ok` and `database` set to `connected`.

To promote your first account, register and sign in on the live storefront, then run this query in Neon's SQL Editor after replacing the email placeholder:

```sql
UPDATE usuarios
SET rol = 'admin'
WHERE email = LOWER('<registered-account-email>')
RETURNING id, nombre, email, rol;
```

Reload the app or sign in again to refresh the session's user data. Never put account passwords, database credentials, or session tokens in the query, repository, README, or CI.

## Railway alternative

The following Railway steps remain available as an alternative deployment.

### 1. Deploy the application service

1. Push the branch you want to deploy to GitHub.
2. In Railway, create a project and choose **Deploy from GitHub repo**.
3. Select this repository and the intended branch.
4. Open the application service's **Settings > Build**:
   - Set the root directory to the repository root.
   - Select the Dockerfile builder.
   - Set the Dockerfile path to `Dockerfile`.
   - Leave the start command unset so the image's `CMD` starts the server.
5. Do not set a fixed application port. Railway provides `PORT`; the server listens on that port on `0.0.0.0`.

The root Dockerfile builds the React frontend, compiles the Express server, and packages both with the migration files and seed SQL. The image sets `NODE_ENV=production`, which makes session cookies Secure. Do not override `STATIC_PATH`; the image already points it to the built frontend.

### 2. Add PostgreSQL and connect it

1. In the same Railway project, choose **Add Service > Database > PostgreSQL**.
2. Open the application service's **Variables**.
3. Add a reference to the PostgreSQL service's `DATABASE_URL`, naming the application variable `DATABASE_URL`. Use Railway's variable-reference control; do not copy credentials into source files or documentation.
4. Redeploy the application if Railway does not automatically trigger a deployment after the reference is added.

`DATABASE_URL` takes precedence over the local `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD` settings. No other database variables need to be configured for Railway.

### 3. Let migrations initialize the database

On startup, the server applies pending, numbered SQL migrations in transactions and records them in `schema_migrations`. On a new, empty PostgreSQL database, the initial migration creates the store schema and the server loads `db/seed.sql` for example products.

Do not manually run `db/schema.sql` or `db/seed.sql` on Railway. The schema is maintained in `db/migrations/`, and manual imports can conflict with the migration tracker. Existing orders and users are preserved by subsequent migrations.

Wait for the deployment logs to show that the server started. If the deployment fails during migration, inspect the Railway PostgreSQL service and application logs; do not paste connection strings or passwords into logs, issues, or chat.

### 4. Set the health check and public domain

1. In the application service's **Settings**, set its health check path to `/health`.
2. Under **Networking**, generate a public domain.
3. Wait until Railway reports the deployment as healthy.

The endpoint checks PostgreSQL with a lightweight query and returns only a generic state:

```json
{"status":"ok","database":"connected"}
```

If PostgreSQL is unavailable, it returns HTTP `503` and `{"status":"error","database":"unavailable"}`. It does not include connection details or exception messages.

### 5. Promote your first account to administrator

1. Open the deployed storefront and register your account at `/registro`.
2. Sign in once so the account is created in PostgreSQL.
3. Open the PostgreSQL service's query tool in Railway.
4. Replace the email placeholder below with the email used for your account, then run:

   ```sql
   UPDATE usuarios
   SET rol = 'admin'
   WHERE email = LOWER('<registered-account-email>')
   RETURNING id, nombre, email, rol;
   ```

5. Confirm the returned row has role `admin`, then sign out and sign in again (or reload the application) to refresh the session's user data.

This SQL changes only the selected account's role. Never place account passwords, database credentials, or session tokens in the query, repository, README, or CI.

### 6. Verify the deployment

Replace `YOUR_RAILWAY_DOMAIN` with the public domain generated by Railway:

```sh
curl -i "https://YOUR_RAILWAY_DOMAIN/health"
curl -i "https://YOUR_RAILWAY_DOMAIN/productos"
```

Expected results:

- `/health` returns HTTP `200` with `status` set to `ok` and `database` set to `connected`.
- `/productos` returns HTTP `200` and a JSON product array.
- The root URL loads the Spanish storefront.
- Registration and login work over HTTPS, and the session cookie is Secure.
- A signed-in customer can place an order and view it at `/mis-pedidos`.
- An administrator can open `/admin`; a customer cannot access the admin panel.

### Troubleshooting

- **Health check returns `503`:** verify that the application service references the PostgreSQL service's `DATABASE_URL`, then inspect service health and application logs.
- **The app cannot connect to PostgreSQL:** confirm the variable reference is attached to the application service and points to the PostgreSQL service in the same Railway project.
- **The storefront does not load:** confirm the application is built from the repository root using its `Dockerfile`, and that the start command has not been overridden.
- **Railway does not mark the service healthy:** confirm the server is listening on Railway's `PORT` and that the health check path is `/health`.
- **The account cannot open `/admin`:** confirm the SQL update matched the correct email and reload or sign in again.

### Deployment checklist

- [ ] The application service builds with the repository-root `Dockerfile`.
- [ ] A PostgreSQL service is attached through the `DATABASE_URL` reference.
- [ ] The application uses Railway's assigned `PORT`; no fixed production port is configured.
- [ ] The health check path is `/health` and returns HTTP `200`.
- [ ] Migrations complete and `GET /productos` returns JSON.
- [ ] The first administrator account was promoted with the SQL query above.
- [ ] No credentials or session tokens were added to tracked files or CI.
