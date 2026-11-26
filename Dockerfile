FROM node:22.22.0

WORKDIR /app
COPY package*.json ./
RUN npm ci --include=dev
COPY . .
RUN npx prisma generate --schema=prisma/schema.prisma

CMD ["sh", "-c", "npx prisma db push --config=prisma7.config.ts && npm start"]