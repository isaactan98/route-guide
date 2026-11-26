# 第一步：用 Node 把 Nuxt 网站 build 成静态 HTML
# 生成的是纯静态 HTML，跟 CPU 架构无关：只在 build 机器的原生架构跑一次（省掉 arm64 模拟的时间）
FROM --platform=$BUILDPLATFORM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund --ignore-scripts
COPY . .
# 网站完整网址（可留空），用于分享预览和 canonical 链接，由 docker-compose 从 .env 传入
ARG SITE_URL=""
ENV NUXT_PUBLIC_SITE_URL=$SITE_URL
RUN npm run generate

# 第二步：只把生成好的静态文件交给 nginx，最终镜像里没有 Node
FROM nginx:stable-alpine
COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/.output/public /usr/share/nginx/html
