# ===============================================
# Dockerfile for Jawib Wa El'ab Game Server
# Multi-stage build for optimal image size & security
# ===============================================

FROM node:20-alpine AS builder

WORKDIR /app

# Copy root configurations
COPY package.json package-lock.json tsconfig.json ./

# Copy packages and apps sources
COPY packages ./packages
COPY apps/server ./apps/server

# Install dependencies and build all packages
RUN npm ci
RUN npm run build --workspace=@jawib/shared
RUN npm run build --workspace=@jawib/game-engine
RUN npm run build --workspace=@jawib/server

# -----------------------------------------------
# Production Runner Image
# -----------------------------------------------
FROM node:20-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=4000

# Copy built artifacts and production dependencies
COPY package.json package-lock.json ./
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=builder /app/packages/game-engine/dist ./packages/game-engine/dist
COPY --from=builder /app/packages/game-engine/package.json ./packages/game-engine/package.json
COPY --from=builder /app/apps/server/dist ./apps/server/dist
COPY --from=builder /app/apps/server/package.json ./apps/server/package.json

# Install only production dependencies
RUN npm ci --omit=dev

EXPOSE 4000

CMD ["node", "apps/server/dist/server.js"]
