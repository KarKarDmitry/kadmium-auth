# ---------- build stage ----------
FROM node:20-alpine AS builder

WORKDIR /kadmium/auth

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# ---------- production stage ----------
FROM node:20-alpine AS runtime

WORKDIR /kadmium/auth

RUN apk add --no-cache wget

COPY package*.json ./
COPY drizzle/ ./drizzle
RUN npm ci --omit=dev

COPY --from=builder /kadmium/auth/build ./build

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:4000/auth/health || exit 1

CMD ["node", "build/index.js"]