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
