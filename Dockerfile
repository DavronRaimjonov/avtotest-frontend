# syntax=docker/dockerfile:1
# Next.js production image (CI quradi: .github/workflows/deploy.yml).
# next.config.ts da output: "standalone" bo'lishi shart.

# 1) Bog'liqliklar
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# 2) Build. NEXT_PUBLIC_* qiymatlar build paytida kodga yoziladi
FROM node:24-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN rm -f .env .env.local .env.*.local
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_TELEGRAM_URL
ARG NEXT_PUBLIC_FEATURE_GROUP_TESTS
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_TELEGRAM_URL=$NEXT_PUBLIC_TELEGRAM_URL \
    NEXT_PUBLIC_FEATURE_GROUP_TESTS=$NEXT_PUBLIC_FEATURE_GROUP_TESTS \
    NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# 3) Ishga tushirish: faqat standalone natija
FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
RUN addgroup -S nodejs -g 1001 && adduser -S nextjs -u 1001 -G nodejs
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
# next/image kichraytirgan rasmlar keshi (.next/cache/images). docker-compose.prod.yml bu yerga volume ulaydi —
# yangi volume shu papkaning egasini (nextjs) oladi, aks holda root bo'lib qoladi va kesh yozilmaydi
RUN mkdir -p .next/cache && chown nextjs:nodejs .next/cache
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
