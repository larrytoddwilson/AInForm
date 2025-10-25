# Multi-stage build for production

# Stage 1: Build
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY turbo.json ./
COPY tsconfig.json ./

# Copy workspace packages
COPY apps/studio/package.json ./apps/studio/
COPY packages/core/package.json ./packages/core/
COPY packages/widget/package.json ./packages/widget/
COPY packages/sdk/package.json ./packages/sdk/

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Generate Prisma client
RUN cd apps/studio && npx prisma generate

# Build packages
RUN npm run build

# Stage 2: Production
FROM node:20-alpine AS runner

WORKDIR /app

# Install production dependencies only
COPY package*.json ./
COPY turbo.json ./
COPY tsconfig.json ./

COPY apps/studio/package.json ./apps/studio/
COPY packages/core/package.json ./packages/core/
COPY packages/widget/package.json ./packages/widget/
COPY packages/sdk/package.json ./packages/sdk/

RUN npm ci --only=production

# Copy built assets from builder
COPY --from=builder /app/apps/studio/.next ./apps/studio/.next
COPY --from=builder /app/apps/studio/public ./apps/studio/public
COPY --from=builder /app/packages/core/dist ./packages/core/dist
COPY --from=builder /app/packages/widget/dist ./packages/widget/dist
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma

# Copy necessary files
COPY apps/studio/next.config.js ./apps/studio/
COPY apps/studio/package.json ./apps/studio/
COPY prisma ./prisma

# Copy additional needed files
COPY apps/studio/lib ./apps/studio/lib
COPY apps/studio/app ./apps/studio/app

# Install prisma CLI for migrations
RUN npm install -g prisma

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s \
  CMD node -e "require('http').get('http://localhost:3000/api/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Set working directory to studio app
WORKDIR /app/apps/studio

# Start application
CMD ["npm", "start"]
