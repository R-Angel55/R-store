FROM node:24-alpine AS build

WORKDIR /app
COPY servidor/package*.json ./servidor/
RUN cd servidor && npm ci
COPY servidor ./servidor
RUN cd servidor && npm run build

FROM node:24-alpine

WORKDIR /app
ENV NODE_ENV=production
ENV STATIC_PATH=/app/public

COPY servidor/package*.json ./servidor/
RUN cd servidor && npm ci --omit=dev
COPY --from=build /app/servidor/dist ./servidor/dist
COPY index.html script.js styles.css ./public/

EXPOSE 3000
CMD ["node", "servidor/dist/index.js"]
