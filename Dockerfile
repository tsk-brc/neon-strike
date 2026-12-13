# ============================================================
# Stage 1: テスト + ビルド
#   - vitest をカバレッジ閾値 100% 付きで実行。
#     カバレッジが 100% 未満ならビルドは失敗する。
# ============================================================
# CIでテストするNodeとメジャーを揃える
FROM node:26-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .
RUN npm run test:coverage
RUN npm run build

# ============================================================
# Stage 2: 配信 (nginx)
# ============================================================
FROM nginx:1.31-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s \
  CMD wget -qO /dev/null http://localhost/ || exit 1
