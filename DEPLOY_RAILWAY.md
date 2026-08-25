# Despliegue en Railway

Guia para publicar RStore con un servicio Node/Express y una base de datos PostgreSQL.

## 1. Preparar el proyecto

Antes de crear los servicios en Railway, aplica estos ajustes en `servidor/index.ts`:

```ts
const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, "0.0.0.0", (): void => {
    console.log(`Servidor ejecutandose en el puerto ${PORT}`);
});
```

Despues recompila el servidor para actualizar `servidor/index.js`:

```powershell
cd servidor
npm install
npx tsc
cd ..
```

### Importante sobre los archivos estaticos

El `Dockerfile` actual usa `servidor` como contexto y por eso no copia `index.html`, `styles.css` ni `script.js`. La opcion mas sencilla es crear un `Dockerfile` en la raiz del repositorio con este contenido:

```dockerfile
FROM node:24-alpine

WORKDIR /app

COPY servidor/package*.json ./servidor/
RUN cd servidor && npm install --omit=dev

COPY servidor/index.js ./servidor/index.js
COPY index.html styles.css script.js ./
COPY db ./db

ENV STATIC_PATH=/app
EXPOSE 3000

CMD ["node", "servidor/index.js"]
```

En Railway selecciona este `Dockerfile` de la raiz. Si Railway no lo detecta automaticamente, configura el Dockerfile path como `Dockerfile`.

## 2. Subir el codigo a GitHub

Confirma que el repositorio incluya estos archivos:

- `Dockerfile` en la raiz
- `index.html`, `styles.css` y `script.js`
- `db/schema.sql` y `db/seed.sql`
- `servidor/index.js`, `servidor/package.json` y `servidor/tsconfig.json`

No subas un archivo `.env` con contrasenas. Usa las variables de Railway.

## 3. Crear el proyecto en Railway

1. Entra en [railway.app](https://railway.app) y crea un proyecto nuevo.
2. Selecciona **Deploy from GitHub repo** y elige este repositorio.
3. Agrega PostgreSQL desde **Add Service > Database > PostgreSQL**.
4. Verifica que existan dos servicios: PostgreSQL y la aplicacion.
5. En el servicio de la aplicacion, abre **Settings > Networking** y genera un dominio publico con **Generate Domain**.

Railway construira la aplicacion usando el `Dockerfile` de la raiz.

## 4. Configurar las variables de entorno

El error `password authentication failed for user "postgre"` significa que la aplicacion esta usando una combinacion incorrecta de usuario y contrasena. No inventes estos valores ni uses los del `.env` local.

En **Application > Variables**, elimina cualquier valor manual antiguo de `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` y `DB_PASSWORD`. La opcion recomendada es crear una sola variable referenciada al servicio PostgreSQL:

```text
DATABASE_URL=${{Postgres.DATABASE_URL}}
STATIC_PATH=/app
```

El nombre `Postgres` debe coincidir exactamente con el nombre del servicio de base de datos. Railway resolvera automaticamente el usuario, la contrasena, el host, el puerto y la base de datos correctos.

Si prefieres usar variables separadas, configura referencias para todas ellas, sin mezclar valores del `.env` local:

```text
DB_HOST=<PGHOST del servicio PostgreSQL>
DB_PORT=<PGPORT del servicio PostgreSQL>
DB_NAME=<PGDATABASE del servicio PostgreSQL>
DB_USER=<PGUSER del servicio PostgreSQL>
DB_PASSWORD=<PGPASSWORD del servicio PostgreSQL>
STATIC_PATH=/app
```

No uses `localhost` para `DB_HOST`: dentro de Railway debe ser el host interno proporcionado por PostgreSQL. Tampoco uses `5432` a menos que `PGPORT` tenga exactamente ese valor.

```text
DB_HOST=${{Postgres.PGHOST}}
DB_PORT=${{Postgres.PGPORT}}
DB_NAME=${{Postgres.PGDATABASE}}
DB_USER=${{Postgres.PGUSER}}
DB_PASSWORD=${{Postgres.PGPASSWORD}}
```

El nombre `Postgres` debe coincidir con el nombre real del servicio de base de datos. Si cambias o regeneras la contrasena de PostgreSQL, actualiza las referencias y vuelve a desplegar la aplicacion.

Despues de guardar las variables:

1. Abre **Deployments** en la aplicacion.
2. Selecciona **Redeploy** o crea un nuevo deploy con un push.
3. En los logs, confirma que aparece `Conectado a PostgreSQL`.

## 5. Crear las tablas y cargar datos

El montaje `docker-compose.yml` solo inicializa PostgreSQL local; Railway no ejecuta automaticamente esos scripts. Ejecuta `schema.sql` y `seed.sql` una vez contra la base de datos de Railway.

Desde la consola del servicio PostgreSQL, o desde un equipo que tenga `psql` instalado:

```powershell
psql "postgresql://<PGUSER>:<PGPASSWORD>@<PGHOST>:<PGPORT>/<PGDATABASE>" -f db/schema.sql
psql "postgresql://<PGUSER>:<PGPASSWORD>@<PGHOST>:<PGPORT>/<PGDATABASE>" -f db/seed.sql
```

### Opcion recomendada: ejecutar SQL desde Railway

La consola **Shell** del servicio PostgreSQL no contiene los archivos de tu repositorio. Por eso no debes escribir `/schema.sql` ni intentar ejecutarlo como comando; puede producir `Permission denied`.

Abre el servicio PostgreSQL, entra en **Data** o **Query**, copia el contenido completo de `db/schema.sql`, pegalo y ejecutalo. Despues repite el proceso con `db/seed.sql`.

Si tu proyecto no muestra un editor SQL, ejecuta los comandos `psql` anteriores desde tu equipo. Debes reemplazar los valores entre `< >` por las variables reales del servicio PostgreSQL. La ruta correcta dentro del repositorio es `db/schema.sql`, no `/schema.sql`.

## 6. Desplegar y revisar logs

1. Guarda los cambios y haz push a GitHub.
2. En Railway abre **Deployments** y espera a que termine el build.
3. En **Logs**, confirma mensajes similares a:

```text
Servidor ejecutandose en el puerto <PORT>
Conectado a PostgreSQL
```

Errores frecuentes:

- `ECONNREFUSED`: `DB_HOST`, puerto o referencias a PostgreSQL incorrectos.
- `password authentication failed`: usuario, contrasena o base de datos incorrectos.
- `relation "productos" does not exist`: falta ejecutar `db/schema.sql`.
- La pagina devuelve 404: falta el `Dockerfile` de la raiz o `STATIC_PATH` no es `/app`.
- Railway marca el servicio como no saludable: el servidor no esta escuchando en `process.env.PORT` y `0.0.0.0`.

## 7. Pruebas finales

Reemplaza `<DOMINIO>` por el dominio publico generado por Railway:

```powershell
curl https://<DOMINIO>/
curl https://<DOMINIO>/productos
```

La segunda peticion debe devolver un arreglo JSON con los productos de `db/seed.sql`. Tambien prueba desde el navegador:

- La pagina principal carga los estilos y el JavaScript.
- Los productos aparecen en pantalla.
- La peticion `GET /productos` no devuelve error 500.
- El formulario funciona si existe un endpoint backend para la ruta que utiliza.

## Nota sobre el formulario

Actualmente `script.js` envia pedidos a `POST /pedido`, pero el servidor mostrado implementa `POST /productos`, no `POST /pedido`. El despliegue puede estar correcto y aun asi el formulario de pedidos fallara con 404 hasta que se agregue ese endpoint o se cambie la ruta del frontend.

## Checklist

- [ ] El codigo esta en GitHub y no contiene `.env`.
- [ ] Railway tiene servicios de aplicacion y PostgreSQL.
- [ ] La aplicacion usa `process.env.PORT` y escucha en `0.0.0.0`.
- [ ] La imagen incluye los archivos estaticos.
- [ ] Las variables `DB_*` apuntan al PostgreSQL de Railway.
- [ ] Se ejecutaron `schema.sql` y `seed.sql`.
- [ ] El dominio publico abre `/` y `/productos`.
- [ ] Los logs muestran conexion exitosa a PostgreSQL.
