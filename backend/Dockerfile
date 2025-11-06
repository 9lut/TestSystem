FROM node:20-alpine

# ติดตั้ง OpenSSL สำหรับ Prisma
RUN apk add --no-cache openssl

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY prisma ./prisma
RUN npx prisma generate

COPY src ./src
COPY .env ./.env

EXPOSE 3001
CMD ["sh","-lc","npx prisma migrate deploy && node src/index.js"]
