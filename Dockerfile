#FROM node:24-alpine AS builder

#WORKDIR /app

# Copiar y instalar dependencias
#COPY package*.json ./
#RUN npm install

# Copiar todo el proyecto
#COPY . .

# Compilar TypeScript
#RUN npx tsc

# Exponer puerto
#EXPOSE 3000

# Iniciar servidor
#CMD ["node", "index.js"]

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
