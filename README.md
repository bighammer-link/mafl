<div align="center">

# Mafl Admin Edition

**A blazing-fast, self-hosted minimalist homepage built on [Mafl](https://github.com/hywax/mafl) — supercharged with a full visual Admin Panel, Multi-Source Logo Search, Bing Daily Wallpaper, Open-Meteo Weather, and built-in IP Allowlist.**

<p>
  <img src="https://img.shields.io/badge/Nuxt-3-00DC82?style=flat-square&logo=nuxt.js&logoColor=white" alt="Nuxt 3" />
  <img src="https://img.shields.io/badge/Vue-3-4FC08D?style=flat-square&logo=vue.js&logoColor=white" alt="Vue 3" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Docker-Ready-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker Ready" />
  <img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="MIT License" />
</p>

<p>
  <strong>English</strong> | <a href="./README.zh-CN.md">简体中文</a>
</p>

<br />

<img src="./screenshots/home-wallpaper.jpg" alt="Mafl Admin Edition Homepage with Bing Daily Wallpaper" width="100%" />

</div>

---

## ✨ Key Features

### 🎨 Visual Admin Panel (`/admin`)
- **Zero-YAML daily management**: Create, edit, duplicate, delete, drag-and-drop reorder services across groups, and manage 17-color tags with instant live preview and `Ctrl+S` save.
- **Per-card visibility toggle**: Hide or restore any card with a single capsule switch; hidden cards automatically sink into a clean **Hidden** section at the bottom of each group and are excluded from homepage rendering and status pings.
- **Unsaved changes guard**: Built-in `beforeunload`, route-leave, and logout confirmations prevent accidental loss of edits.
- **Full multi-language support**: Preserves all **11 homepage locales** from upstream Mafl (`en`, `zh`, `ru`, `de`, `fr`, `es`, `pl`, `nl`, `hi`, `ar`, `gr`) with localized clock/weather formatting, plus a one-click **English / 简体中文** switcher across the entire `/admin` UI.
- **Single-volume persistence**: Stores `config.yml`, local icons (`icons/`), Bing wallpapers (`wallpapers/`), and encrypted admin credentials (`admin-auth.json`) inside one `/app/data` volume.

### 🔍 Multi-Source Logo Search & Auto-Compression
- **5-in-1 icon sources**: Curated self-hosted libraries (`selfh.st/icons` & `homarr-labs/dashboard-icons`), web logo search (DuckDuckGo / Brave), Iconify vector icons, local upload / saved library, and direct URL / Emoji.
- **One-click localization & auto-compression**: Remote logos can be downloaded directly to `/app/data/icons/` with SSRF protection and strict magic-byte validation; uploaded bitmaps are automatically resized (up to `192×192` retina) and converted to lightweight WebP in the browser.
- **Safe deletion**: Saved icons in use are labeled **"In Use"** with a confirmation warning before removal.

### 🌄 Modern Aesthetics & Optional Widgets
- **Background modes**: Switch seamlessly between **Solid Color**, **Bing Daily Wallpaper** (auto-cached daily at `00:15 UTC+8` with 7-day rotation & graceful fallback), or **Custom Wallpaper URL**, complete with live blur and dark overlay sliders.
- **Adaptive glassmorphism**: Cards and section headers automatically switch to frosted glass when a wallpaper is active, and use crisp elevated icon tiles in solid mode.
- **Open-Meteo real-time weather**: Free, API-keyless weather pill in the bottom-right corner with built-in city search, 15-minute server caching, and expandable details (feels-like, high/low, humidity, wind).
- **Optional minimalist clock & filter bar**: Toggleable top clock/date/greeting, top group & tag quick-filter bar (off by default), and **Mobile 2-Column Compact Layout** for phones (`<640px`).

### 🛡️ Built-in Security & Access Control
- **IP Allowlist (`Access Control`)**: Powered by Node's native `net.BlockList`, supporting single IPv4/IPv6, CIDR subnets, and **DDNS hostnames** (auto-refreshed every 5 minutes with stale-cache fallback).
- **Silent drop (`444`) & self-lockout protection**: Supports silent connection drop (`444` behind Nginx or socket destroy), `403`, or `404`; prevents saving a rule that would lock out your current IP; optional in-memory **Recent Blocked Logs** (off by default) with one-click allowlisting.
- **Account & password management**: Change admin username and/or password directly in `/admin` with `scrypt` salted hashing and automatic session invalidation across other devices.

### ⚡ Engineered for Speed
- **SSR-first cards**: Static service cards render directly on the server (no `<ClientOnly>` skeleton flash), allowing browsers to paint cards and fetch icons immediately on first HTML arrival.
- **Ultra-slim bundle**: Pruned Tailwind safelist cuts inline CSS by **>95%**; local icons and dated Bing wallpapers ship with `immutable` browser caching; single shared WebSocket watcher connects lazily after first paint.

---

## 📸 Screenshots

<table>
  <tr>
    <td width="50%">
      <strong>Homepage — Clean Solid Light Mode</strong><br />
      <img src="./screenshots/home-light.png" alt="Homepage Light Mode" />
    </td>
    <td width="50%">
      <strong>Admin — Services, Capsule Toggles &amp; Auto-Bottom Hidden Section</strong><br />
      <img src="./screenshots/admin-services.png" alt="Admin Services Management" />
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Admin — 5-Tab Multi-Source Logo Picker</strong><br />
      <img src="./screenshots/admin-logo-picker.png" alt="Logo Picker Modal" />
    </td>
    <td width="50%">
      <strong>Admin — Bing Daily Wallpaper, Weather &amp; Clock Settings</strong><br />
      <img src="./screenshots/admin-settings.png" alt="Wallpaper and Weather Settings" />
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <strong>Admin — IP Allowlist, DDNS Resolution &amp; Blocked Access Logs</strong><br />
      <img src="./screenshots/admin-access.png" alt="IP Access Control Panel" width="75%" />
    </td>
  </tr>
</table>

---

## 🚀 Quick Start

### Option 1: Docker Compose (Recommended)

1. Clone this repository and initialize the data directory:

```bash
git clone https://github.com/bighammer-link/mafl.git
cd mafl
mkdir -p data
cp .example/config.yml data/config.yml
```

2. Edit `docker-compose.yml` and set a strong `MAFL_ADMIN_PASSWORD`:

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
      # Optional initial username (default: admin)
      # - MAFL_ADMIN_USERNAME=admin
    volumes:
      - ./data:/app/data
```

3. Build and start:

```bash
docker compose up -d --build
```

4. Open in your browser:
   - **Homepage**: `http://localhost:3000`
   - **Admin Panel**: `http://localhost:3000/admin` (default username: `admin`, password: `MAFL_ADMIN_PASSWORD`)

### Option 2: `docker run`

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

## ⚙️ Configuration Reference

### Environment Variables

| Variable | Default | Description |
| :--- | :--- | :--- |
| `MAFL_ADMIN_PASSWORD` | *(empty — disabled)* | Enables `/admin` and sets the initial admin password. Leave unset to disable the admin UI completely. |
| `MAFL_ADMIN_USERNAME` | `admin` | Optional initial admin username (overridden once changed in `/admin -> Account Security`). |
| `MAFL_ADMIN_SECRET` | *(auto-derived)* | Optional extra salt for HMAC-SHA256 session cookie signing. |
| `MAFL_ACCESS_CONTROL_BYPASS` | `false` | Emergency escape hatch: set to `true` to temporarily bypass IP allowlist rules. |
| `MAFL_ADMIN_RESET` | `false` | Emergency escape hatch: set to `true` to ignore `admin-auth.json` and fall back to env credentials. |

### `config.yml` Highlights

Most settings can be edited directly via `/admin`. See [`.example/config.yml`](./.example/config.yml) for a full working template:

```yaml
title: My Home Page
lang: en
theme: light
checkUpdates: false

appearance:
  background:
    mode: bing           # solid | bing | custom
    blur: 2              # 0 - 24 px
    overlayOpacity: 35   # 0 - 85 %
  clock:
    enabled: true
    showSeconds: false
    showDate: true
    showGreeting: true
  mobileCompact: false   # 2-column compact cards on <640px phones
  groupFilterBar: false  # Top group & tag quick filter bar

weather:
  enabled: true
  locationName: Tokyo
  latitude: 35.6895
  longitude: 139.6917
  timezone: Asia/Tokyo
  unit: celsius          # celsius | fahrenheit

accessControl:
  enabled: false
  trustProxy: true       # Only trusts X-Real-IP / X-Forwarded-For from loopback or private networks
  action: drop           # drop | 403 | 404
  recordBlocked: false   # In-memory ring buffer (max 50 IPs)
  allowlist:
    - value: 192.168.1.0/24
      note: Home LAN
    - value: home.example.com
      note: Home DDNS
```

---

## 🌐 Recommended Nginx Reverse Proxy (Silent `444` Drop + Brotli + WebSocket)

When deploying behind Nginx with IP Allowlist (`action: drop`), map upstream `444` responses to Nginx's native connection close and enable Brotli/Gzip compression:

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

    # Optional Brotli (if libnginx-mod-http-brotli-filter is installed)
    # brotli on;
    # brotli_comp_level 5;
    # brotli_types text/plain text/css text/javascript application/javascript application/json image/svg+xml;

    gzip on;
    gzip_vary on;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types text/plain text/css text/javascript application/javascript application/json image/svg+xml;

    client_max_body_size 10m;

    # Translate Mafl's 444 into a silent TCP drop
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

## 🔐 Emergency Recovery

- **Forgot admin username or password?**
  Delete `./data/admin-auth.json` on the host. Mafl immediately falls back to `MAFL_ADMIN_USERNAME` (default `admin`) and `MAFL_ADMIN_PASSWORD` **without restarting the container**.
- **Locked out by IP Allowlist after your IP changed?**
  Either set `accessControl.enabled: false` in `./data/config.yml` (hot-reloads automatically) or restart the container with `-e MAFL_ACCESS_CONTROL_BYPASS=true`.

---

## 🛠️ Local Development

Requires **Node.js 20+** and **Yarn**:

```bash
yarn install
mkdir -p data && cp .example/config.yml data/config.yml
MAFL_ADMIN_PASSWORD=dev-password yarn dev
```

Build for production:

```bash
yarn build
```

---

## 🙏 Credits & License

- Built upon the awesome upstream project [hywax/mafl](https://github.com/hywax/mafl)
- Logo search workflow inspired by [ellite/Wallos](https://github.com/ellite/Wallos)
- Icon catalogs powered by [selfh.st/icons](https://selfh.st/icons), [homarr-labs/dashboard-icons](https://github.com/homarr-labs/dashboard-icons), and [Iconify](https://iconify.design/)
- Weather data powered by [Open-Meteo](https://open-meteo.com/)

Released under the [MIT License](./LICENSE).
