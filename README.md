# 车友驾驶路线指南

用 Nuxt 写的路线指南网站。每个出发地区一份指南，首页列出全部指南。
build 时会把每份指南预先生成成静态 HTML，所以分享链接到 WhatsApp / Facebook 会显示该指南的标题和介绍。

```
guides/               ← 平时只需要改这里
  skudai.yml          Skudai & Kangkar Pulai 指南（网址 /skudai）
  _common.yml         所有指南共用的安全须知和出车检查
  _template.yml       新指南模板
app/                  页面与组件（不用改）
  components/LucideIcon.vue   指南里可用的图标列表
public/               原样发布的文件（favicon、分享封面图）
Dockerfile            先用 Node build，再交给 nginx 发布
.github/workflows/    GitHub Actions：自动 build 并推送镜像
deploy/docker-compose.yml   服务器用：拉 GitHub 上的镜像
docker-compose.yml    本机用：从源码 build
nginx/default.conf
```

## 部署流程

```
改 guides/*.yml → git push → GitHub Actions 自动 build → ghcr.io/isaactan98/route-guide:latest → 服务器 pull
```

### GitHub Actions

`.github/workflows/docker.yml`：push 到 `main` 就 build 网站，推送镜像到
`ghcr.io/isaactan98/route-guide`（`latest` 和每个 commit 的短 hash 两种 tag，amd64 和 arm64 都有）。
Pull request 只检查能不能 build，不会推送。

要让分享链接带完整网址：repo → Settings → Secrets and variables → Actions → Variables，新增 `SITE_URL`（例如 `https://route.example.com`）。

### 服务器

**第一次换成新版**：先删掉旧的容器（占用 8086 的那个，和旧的 Tunnel 容器）和旧网络，否则新的启动不了：

```bash
docker ps -aq --filter publish=8086 | xargs -r docker rm -f; docker rm -f route-guide route-guide-tunnel 2>/dev/null; docker network rm route-guide-net 2>/dev/null; true
```

服务器只需要 Docker，不用源码、不用 Node。把 [deploy/docker-compose.yml](deploy/docker-compose.yml) 放到服务器任一文件夹（要改端口或用 Tunnel 的话，旁边再放一个 `.env`，格式见 `.env.example`）：

```bash
docker compose up -d
```

网站在 `http://服务器IP:8086`。之后每次 push 完、Actions 跑完，在服务器更新：

```bash
docker compose pull && docker compose up -d
```

连同 Cloudflare Tunnel：`docker compose --profile tunnel up -d`。

### 在本机用源码 build（不经过 GitHub）

```bash
docker compose up -d --build
```

## 新增一份指南

1. 复制 `guides/_template.yml`，改名，例如 `kluang.yml`（文件名就是网址 `/kluang`）。
2. 填好标题、介绍和路线。
3. commit 并 push，等 Actions 跑完，在服务器 `docker compose pull && docker compose up -d`。首页就会多一张卡片。

如果文件格式写错（缩进不对、少了坐标），Actions 会失败（GitHub 上显示红叉），日志里写出是哪个文件哪里错，不会推送新镜像，服务器上的旧版继续运行。

## 修改已有路线

改 `guides/<名字>.yml`，然后 push。路线坐标改了以后，地图会自动重新规划。

## 在自己电脑上预览

需要 Node 22 以上：

```bash
npm install
npm run dev
```

打开 http://localhost:8086，改 `guides/` 里的文件会自动刷新。

## 旧网址

以前的 `guide.html?g=skudai` 会自动跳转到 `/skudai`。
