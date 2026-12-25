<div align="center">

# Mafl Admin Edition

**基于 [Mafl](https://github.com/hywax/mafl) 深度增强的极简高速个人导航页 — 内置可视化后台管理、Wallos 风格图标检索、Bing 每日壁纸、Open-Meteo 实时天气与 IP 白名单访问控制。**

<p>
  <img src="https://img.shields.io/badge/Nuxt-3-00DC82?style=flat-square&logo=nuxt.js&logoColor=white" alt="Nuxt 3" />
  <img src="https://img.shields.io/badge/Vue-3-4FC08D?style=flat-square&logo=vue.js&logoColor=white" alt="Vue 3" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Docker-Ready-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker Ready" />
  <img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="MIT License" />
</p>

<p>
  <a href="./README.md">English</a> | <strong>简体中文</strong>
</p>

<br />

<img src="./screenshots/home-wallpaper.jpg" alt="Mafl Admin Edition Bing 每日壁纸首页" width="100%" />

</div>

---

## ✨ 核心特性

### 🎨 可视化后台管理（`/admin`）
- **告别手改 YAML**：支持可视化新增、编辑、复制、删除、拖拽排序与跨组移动服务卡片，管理 17 色全局标签，编辑弹窗提供首页卡片实时预览与 `Ctrl+S` 快捷保存。
- **单卡显隐胶囊滑块**：每张卡片一键控制是否在首页显示；隐藏后的卡片自动归类沉底至分组底部「已隐藏」区，且首页不会展示、后端也不会对其执行状态检测。
- **防误操作保护**：支持浏览器关闭、路由跳转与退出登录时的未保存修改二次提醒。
- **完整多语言支持**：保留原项目 Mafl 全部 **11 种首页语言**（`en`、`zh`、`ru`、`de`、`fr`、`es`、`pl`、`nl`、`hi`、`ar`、`gr`），时钟与天气自动随语言本地化，同时 `/admin` 后台支持右上角一键切换 **English / 简体中文**。
- **单卷极简持久化**：`config.yml`、本地图标（`icons/`）、Bing 壁纸缓存（`wallpapers/`）与加密凭证（`admin-auth.json`）统一持久化在 `/app/data`。

### 🔍 Wallos 风格图标检索与自动压缩
- **5 合 1 图标来源**：聚合开源自托管图标库（`selfh.st/icons`、`homarr-labs/dashboard-icons`）、全网搜 Logo（DuckDuckGo / Brave）、Iconify 矢量图标、本地上传/已存图标库以及直链/Emoji。
- **一键本地化 + 浏览器端自动瘦身**：远程图标支持自动下载保存至 `/app/data/icons/`（内置 SSRF 防护与严格图片魔数校验）；本地上传位图自动在浏览器端按比例缩放到 `192×192`（3× 视网膜清晰度）并转为轻量 WebP。
- **防误删保护**：本地图标库自动标注绿色 **「使用中」** 角标，删除前弹窗二次确认。

### 🌄 现代视觉与可选小组件
- **三种首页背景模式**：支持 **纯色背景**、**Bing 每日壁纸**（服务端每天东八区 `00:15` 自动定时拉取并本地缓存，保留近 7 天自动清理，异常自动降级缓存）以及 **自定义壁纸 URL**，实时调节背景模糊度与暗色遮罩。
- **自适应毛玻璃质感**：启用壁纸时服务卡片与分组标题自动切换轻毛玻璃风格，保证任意壁纸下文字清晰；纯色模式下呈现通透的纯白微浮雕图标底板与悬停上浮微交互。
- **右下角 Open-Meteo 实时天气**：完全免费、无需 API Key，后台内置中英文城市搜索自动填坐标，服务端缓存 15 分钟，首页右下角异步加载不阻塞首屏，悬停或点击展开体感温度、温差、湿度与风速详情。
- **可选极简布局组件**：支持按需开启 **首页顶部极简时钟/日期/问候语**、**顶部分组与标签快速切换栏**（默认关闭）以及 **移动端双列紧凑布局**（`<640px` 手机小屏双列展示）。

### 🛡️ 内置安全与访问控制
- **IP 白名单（访问控制）**：基于 Node 原生 `net.BlockList`，支持单个 IPv4/IPv6、CIDR 网段与 **DDNS 动态域名**（每 5 分钟自动刷新解析，DNS 波动时保留上次解析结果防锁死）。
- **静默断连（`444`）与防自锁**：支持静默断连（配合 Nginx 返回 `444` 彻底打不开）、`403` 或 `404`；开启保存前自动检测当前管理员 IP 防止自锁；支持可选的纯内存 **最近拦截记录**（默认关闭，按 IP 合并计数）与一键放行。
- **后台在线修改账号与密码**：支持在 `/admin` 内单独或同时修改管理员账号与密码，采用 `scrypt` 随机加盐哈希独立落盘，改密后自动使其他设备旧会话失效。

### ⚡ 极致轻量与秒开体验
- **普通卡片 SSR 服务端直出**：移除静态卡片不必要的 `<ClientOnly>` 骨架屏阻塞，浏览器收到首个 HTML 即可直接呈现卡片并并行提前拉取图标。
- **极致瘦身**：精准收窄 Tailwind CSS 体积减少 **95%+**；本地图标与当日 Bing 壁纸携带 `immutable` 强缓存；全局单例 WebSocket 延迟 2 秒建立，不抢首屏带宽。

---

## 📸 界面预览

<table>
  <tr>
    <td width="50%">
      <strong>首页 — 清爽浅色纯色主题</strong><br />
      <img src="./screenshots/home-light.png" alt="首页浅色模式" />
    </td>
    <td width="50%">
      <strong>后台 — 服务管理、显隐胶囊与自动沉底隐藏区</strong><br />
      <img src="./screenshots/admin-services.png" alt="后台服务与分组管理" />
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>后台 — Wallos 风格 5 标签图标选择器</strong><br />
      <img src="./screenshots/admin-logo-picker.png" alt="图标选择器" />
    </td>
    <td width="50%">
      <strong>后台 — Bing 每日壁纸、实时天气与极简时钟设置</strong><br />
      <img src="./screenshots/admin-settings.png" alt="壁纸与天气设置" />
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <strong>后台 — IP 白名单、DDNS 动态解析与拦截日志</strong><br />
      <img src="./screenshots/admin-access.png" alt="访问控制面板" width="75%" />
    </td>
  </tr>
</table>

---

## 🚀 快速部署

### 方式一：Docker Compose（推荐）

1. 克隆仓库并初始化配置目录：

```bash
git clone https://github.com/bighammer-link/mafl.git
cd mafl
mkdir -p data
cp .example/config.yml data/config.yml
```

2. 修改 `docker-compose.yml`，设置强密码 `MAFL_ADMIN_PASSWORD`：

```yaml
services:
  mafl:
    container_name: mafl
    build: .
    image: mafl-admin:latest
    restart: unless-stopped
    ports:
      - '3000:3000'
    environment:
      - MAFL_ADMIN_PASSWORD=your-strong-password
      # 可选：自定义初始管理员账号（默认 admin）
      # - MAFL_ADMIN_USERNAME=admin
    volumes:
      - ./data:/app/data
```

3. 构建并启动：

```bash
docker compose up -d --build
```

4. 浏览器访问：
   - **导航首页**：`http://localhost:3000`
   - **后台管理**：`http://localhost:3000/admin`（默认账号 `admin`，密码为 `MAFL_ADMIN_PASSWORD`）

### 方式二：`docker run` 一键启动

```bash
docker build -t mafl-admin:latest .

mkdir -p ./data && cp .example/config.yml ./data/config.yml

docker run -d \
  --name mafl \
  --restart unless-stopped \
  -p 3000:3000 \
  -e MAFL_ADMIN_PASSWORD=your-strong-password \
  -v "$(pwd)/data:/app/data" \
  mafl-admin:latest
```

---

## ⚙️ 配置说明

### 环境变量

| 变量名 | 默认值 | 说明 |
| :--- | :--- | :--- |
| `MAFL_ADMIN_PASSWORD` | *(留空则关闭后台)* | 设置后启用 `/admin` 后台管理，并作为初始管理员密码。 |
| `MAFL_ADMIN_USERNAME` | `admin` | 可选初始管理员账号（在后台「账号安全」修改后以 `admin-auth.json` 为准）。 |
| `MAFL_ADMIN_SECRET` | *(自动派生)* | 可选额外签名盐，用于 HMAC-SHA256 会话 Cookie 签名。 |
| `MAFL_ACCESS_CONTROL_BYPASS` | `false` | 应急开关：设为 `true` 可临时绕过全部 IP 白名单拦截。 |
| `MAFL_ADMIN_RESET` | `false` | 应急开关：设为 `true` 忽略 `admin-auth.json` 并回退环境变量凭证。 |

### `config.yml` 配置示例

绝大部分选项均可直接在 `/admin` 网页中点选保存，完整模板参见 [`.example/config.yml`](./.example/config.yml)：

```yaml
title: My Home Page
lang: zh
theme: light
checkUpdates: false

appearance:
  background:
    mode: bing           # solid（纯色）| bing（每日壁纸）| custom（自定义 URL）
    blur: 2              # 背景模糊度 0 - 24 px
    overlayOpacity: 35   # 暗色遮罩强度 0 - 85 %
  clock:
    enabled: true
    showSeconds: false
    showDate: true
    showGreeting: true
  mobileCompact: false   # 手机小屏（<640px）双列紧凑布局
  groupFilterBar: false  # 首页顶部分组与标签切换栏

weather:
  enabled: true
  locationName: Tokyo
  latitude: 35.6895
  longitude: 139.6917
  timezone: Asia/Tokyo
  unit: celsius          # celsius | fahrenheit

accessControl:
  enabled: false
  trustProxy: true       # 仅信任来自本机/内网反代的 X-Real-IP / X-Forwarded-For
  action: drop           # drop（静默断连）| 403 | 404
  recordBlocked: false   # 是否在内存中记录最近 50 个被拦截 IP
  allowlist:
    - value: 192.168.1.0/24
      note: 局域网
    - value: home.example.com
      note: 家里 DDNS
```

---

## 🌐 推荐 Nginx 反向代理配置（444 静默断连 + Brotli + WebSocket）

配合 Mafl 的 IP 白名单（`action: drop`）部署在 Nginx 后方时，可将上游返回的 `444` 映射为 Nginx 原生断连，并开启 Brotli / Gzip 压缩：

```nginx
map $http_upgrade $mafl_connection_upgrade {
    default upgrade;
    ''      '';
}

upstream mafl_backend {
    server 127.0.0.1:3000;
    keepalive 32;
}

server {
    listen 443 ssl http2;
    server_name home.example.com;

    ssl_certificate     /path/to/fullchain.pem;
    ssl_certificate_key /path/to/privkey.pem;

    # 可选：如已安装 libnginx-mod-http-brotli-filter 可取消下方注释开启 Brotli
    # brotli on;
    # brotli_comp_level 5;
    # brotli_types text/plain text/css text/javascript application/javascript application/json image/svg+xml;

    gzip on;
    gzip_vary on;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types text/plain text/css text/javascript application/javascript application/json image/svg+xml;

    client_max_body_size 10m;

    # 将 Mafl 返回的 444 映射为 Nginx 原生静默断连
    location @mafl_drop {
        return 444;
    }

    location / {
        proxy_pass http://mafl_backend;
        proxy_http_version 1.1;

        proxy_intercept_errors on;
        error_page 444 = @mafl_drop;

        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $mafl_connection_upgrade;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 86400;
    }
}
```

---

## 🔐 应急解锁说明

- **忘记后台修改过的账号或密码**：直接删除宿主机上的 `./data/admin-auth.json`，系统会**免重启立即恢复**使用环境变量 `MAFL_ADMIN_USERNAME`（默认 `admin`）和 `MAFL_ADMIN_PASSWORD`。
- **换网络后不慎被 IP 白名单拦截**：修改宿主机 `./data/config.yml` 中的 `accessControl.enabled: false`（自动热重载），或给容器添加环境变量 `MAFL_ACCESS_CONTROL_BYPASS=true` 重启即可临时放行。

---

## 🛠️ 本地开发

需要 **Node.js 20+** 与 **Yarn**：

```bash
yarn install
mkdir -p data && cp .example/config.yml data/config.yml
MAFL_ADMIN_PASSWORD=dev-password yarn dev
```

生产构建：

```bash
yarn build
```

---

## 🙏 致谢与开源协议

- 基于优秀的开源项目 [hywax/mafl](https://github.com/hywax/mafl) 二次开发
- 图标搜索交互灵感来自 [ellite/Wallos](https://github.com/ellite/Wallos)
- 图标资源来自 [selfh.st/icons](https://selfh.st/icons)、[homarr-labs/dashboard-icons](https://github.com/homarr-labs/dashboard-icons) 与 [Iconify](https://iconify.design/)
- 天气数据由 [Open-Meteo](https://open-meteo.com/) 免费开放接口提供

本项目基于 [MIT License](./LICENSE) 开源。
