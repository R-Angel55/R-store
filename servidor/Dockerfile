# servidor/Dockerfile
 
# === ETAPA 1: BUILD ===
#FROM node:24-alpine AS builder

#Establecer directorio de trabajo
#WORKDIR /app

# Copiar archivos de dependencias
#COPY package*.json ./

# Instalar dependencias
#RUN npm ci

# Copiar código fuente
#COPY . .

# Compilar TypeScript a JavaScript
#RUN npm run build

# === ETAPA 2: PRODUCCIÓN ===
#FROM node:24-alpine

# Establecer directorio de trabajo
#WORKDIR /app

# Copiar package.json y package-lock.json
#COPY package*.json ./

# Instalar solo dependencias de producción
#RUN npm ci --only=production


#COPY --from=builder /app/dist ./dist
#COPY --from=builder /app/index.js ./index.js

# puerto
#EXPOSE 3000

# Variables de entorn
#ENV DB_HOST=db
#ENV DB_PORT=5432
#ENV DB_NAME=tienda_db
#ENV DB_USER=postgres
#ENV DB_PASSWORD=postgres

# iniciar la aplicación

#CMD ["node", "index.ts"]

FROM node:24-alpine AS builder

WORKDIR /app

# Copiar y instalar dependencias
COPY package*.json ./
RUN npm install

# Copiar todo el proyecto
COPY . .

# Compilar TypeScript
RUN npx tsc

# Exponer puerto
EXPOSE 3000

# Iniciar servidor
CMD ["node", "index.js"]