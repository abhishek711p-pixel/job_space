# Job Space production image (Next.js standalone).
#
# Build (the .env file is only mounted while building, never copied into the image):
#   docker build --secret id=dotenv,src=.env -t jobspace .
# Run (pass real values from AWS Secrets Manager / SSM, not a file):
#   docker run -p 3000:3000 --env-file .env.docker jobspace
# For local runs, use Docker-compatible KEY=value lines without surrounding quotes or spaces.
#
# Migrations are a separate step before each deploy, from CI:
#   npx prisma migrate deploy

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN --mount=type=secret,id=dotenv,target=/app/.env,required=true npx prisma generate
# Pages are prerendered at build time and read the database, so the build needs the env.
# Next standalone copies the loaded dotenv file; strip it in the same build layer.
RUN --mount=type=secret,id=dotenv,target=/app/.env,required=true npm run build \
    && rm -f .next/standalone/.env \
    && test ! -e .next/standalone/.env

FROM node:22-alpine AS run
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
RUN addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
COPY --from=build --chown=app:app /app/public ./public
USER app
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
CMD ["node", "server.js"]
