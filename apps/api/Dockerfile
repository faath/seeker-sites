FROM node:20-alpine

WORKDIR /app

RUN npm install -g pnpm

COPY package.json pnpm-lock.yaml* ./
COPY apps/api/package.json ./apps/api/
COPY packages/shared/package.json ./packages/shared/

RUN pnpm install --frozen-lockfile 2>/dev/null || pnpm install

COPY . .

WORKDIR /app/apps/api

RUN pnpm db:generate

EXPOSE 3333

CMD ["pnpm", "dev"]