# syntax=docker/dockerfile:1

# Frontend OVERSITE (Next.js 16, salida "standalone").
# Etapas: deps (dependencias) -> builder (next build) -> runner (imagen final mínima).
# El orden de las capas aprovecha la caché: si solo cambia el código, no se reinstalan dependencias.

ARG NODE_VERSION=24.16.0

# ---------- Base común ----------
FROM node:${NODE_VERSION}-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ---------- 1. Dependencias ----------
# Solo package*.json: esta capa se reutiliza mientras no cambien las dependencias.
FROM base AS deps
# libc6-compat: compatibilidad de binarios nativos (p. ej. sharp) con musl de Alpine
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci

# ---------- 2. Build ----------
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---------- 3. Imagen final ----------
# Solo lo necesario para ejecutar: server.js + dependencias trazadas + estáticos.
FROM base AS runner
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# Usuario sin privilegios (viene en la imagen oficial de Node)
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
USER node

EXPOSE 3000

# wget viene con busybox en Alpine; /login es pública y no requiere backend
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO /dev/null http://127.0.0.1:3000/login || exit 1

CMD ["node", "server.js"]
