# syntax=docker/dockerfile:1
# ==============================================================================
# Revenue Recovery Brain — production image
#
# Multi-stage build on Next.js standalone output: only the traced server,
# node_modules and static assets ship in the final layer. The SQLite file
# lives at DATABASE_PATH (/data by default) — mount a persistent volume there.
# ==============================================================================

FROM node:24-slim AS base
ENV NEXT_TELEMETRY_DISABLED=1

# --- dependencies -----------------------------------------------------------
FROM base AS deps
WORKDIR /app
# better-sqlite3 compiles from source when the prebuilt binary isn't usable;
# node-gyp needs a C toolchain. Only the build stage installs this — the
# final image below stays slim.
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci

# --- build ------------------------------------------------------------------
FROM base AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build-time only; never a real secret. Runtime values come from the platform.
ENV SESSION_SECRET=docker-build-session-secret-0123456789abcdef0123456789
ENV EMAIL_PROVIDER=console
ENV ALLOW_INSECURE_WEBHOOKS=false

RUN npm run build

# --- runtime ----------------------------------------------------------------
FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
# Persistent-disk default: Railway mounts a volume at /data. Locally, the
# directory is created inside the container if no volume is attached.
ENV DATABASE_PATH=/data/recovery-brain.sqlite
# The public demo ships with the seeded founder account + TEST sandbox data.
ENV SEED_DEMO_DATA=true

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs \
  && mkdir -p /data \
  && chown nextjs:nodejs /data

COPY --from=build --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=build --chown=nextjs:nodejs /app/.next/static ./.next/static
# Drizzle SQL migrations are read from cwd at boot (auto-migrate on start).
COPY --from=build --chown=nextjs:nodejs /app/drizzle ./drizzle

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]

CMD ["node", "server.js"]
