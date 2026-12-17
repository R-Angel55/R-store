FROM node:24-bookworm-slim AS frontend-build

WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM node:24-bookworm-slim AS server-build

WORKDIR /app/servidor
COPY servidor/package*.json ./
RUN npm ci
COPY servidor/ ./
RUN npm run build

FROM node:24-bookworm-slim AS runtime

WORKDIR /app
ENV NODE_ENV=production
ENV STATIC_PATH=/app/public

COPY servidor/package*.json ./servidor/
RUN cd servidor && npm ci --omit=dev
COPY --from=server-build /app/servidor/dist ./servidor/dist
COPY --from=frontend-build /app/frontend/dist ./public/
COPY db/migrations ./db/migrations
COPY db/seed.sql ./db/seed.sql

EXPOSE 3000
CMD ["node", "servidor/dist/index.js"]
