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

## 📋 Deployment Requirements & Feature Dependencies

### IP Allowlist (`Access Control`) Prerequisites

Mafl's built-in IP Allowlist works out of the box with zero extra dependencies for **direct connections**, and supports **reverse proxies** when configured properly:

1. **Trusted Proxy & Real-IP Header Resolution**
   - When `accessControl.trustProxy: true` (default), Mafl only trusts forwarded IP headers if the immediate TCP connection comes from a **loopback or private network** (`127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, `::1`, `fc00::/7`, `fe80::/10`). Public direct requests cannot spoof these headers.
   - Header precedence: `X-Real-IP` → `CF-Connecting-IP` → `X-Forwarded-For` (first valid IP).
   - **Behind Cloudflare (orange cloud / `cloudflared`) + Nginx**: Do **not** set `proxy_set_header X-Real-IP $remote_addr;` in Nginx unless Nginx restores the real client IP via `set_real_ip_from`, because `$remote_addr` will be Cloudflare's edge IP and `X-Real-IP` takes precedence over `CF-Connecting-IP`. Omit `X-Real-IP` so Mafl reads `CF-Connecting-IP` directly, or configure `ngx_http_realip_module`.
   - **Port binding behind a reverse proxy**: Change `ports` in `docker-compose.yml` from `'3000:3000'` to `'127.0.0.1:3000:3000'` so visitors cannot bypass your reverse proxy.
2. **Block Action (`drop` vs `403` / `404`) by Deployment Type**
   - **Direct access (no reverse proxy)**: `drop` destroys the TCP socket directly — no extra setup needed.
   - **Nginx reverse proxy**: When Mafl detects a proxied request, `drop` returns `HTTP 444`. You **must** add `proxy_intercept_errors on; error_page 444 = @mafl_drop;` (see Nginx example below) for a true silent connection drop; otherwise browsers receive an empty `444` response.
   - **Caddy / Traefik / Nginx Proxy Manager / Cloudflare Tunnel**: Non-Nginx proxies do not support Nginx's native `return 444` silent drop and may surface `444` or `502`. Choose **`403`** or **`404`** as the block action (or enforce IP rules at the proxy/WAF layer).
3. **Pre-Activation Check (Docker NAT Warning)**
   - In some Docker bridge environments (e.g., `userland-proxy`, IPv6-to-IPv4 port mapping, or Docker Desktop without a reverse proxy), the container may see the bridge gateway (`172.17.0.1`) instead of your real client IP.
   - **Before enabling IP Allowlist**, open `/admin → Access Control` and verify that **"Your Current Client IP"** shows your real public/LAN IP (not `172.x.x.1` or a CDN edge IP).
   - Loopback (`127.0.0.1` / `::1`) is always allowed, so Docker's built-in `HEALTHCHECK` (`/api/health`) stays healthy even when IP Allowlist is enabled.

### External Network & Feature Dependencies

Core features run **100% offline**. Optional online features require outbound access from the container as listed below:

| Feature | Required Outbound Access / Condition | Behavior When Offline / Blocked |
| :--- | :--- | :--- |
| **Homepage, `/admin`, Local Icon Upload, Solid Background** | None (fully offline) | Works normally |
| **IP Allowlist — Static IP / CIDR** | None (Nginx `error_page 444` only needed for `action: drop`) | Works normally |
| **IP Allowlist — DDNS Hostnames** | Container DNS (`A` / `AAAA`) resolution | Keeps last cached IPs; cannot resolve new hostnames |
| **Bing Daily Wallpaper** | `www.bing.com` | Falls back to the latest locally cached wallpaper |
| **Open-Meteo Weather & City Search** | `api.open-meteo.com`, `geocoding-api.open-meteo.com` | Weather widget hides gracefully; homepage unaffected |
| **Multi-Source Logo Search** | Libraries: `cdn.jsdelivr.net`; Web Search: `duckduckgo.com` / `search.brave.com`; Vectors: `api.iconify.design` | Local Upload, Saved Library, and URL/Emoji still work |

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

## 🤖 Deploy & Verify with an AI Agent (Ready-to-Use Prompt)

If you use an AI coding/ops agent (such as Claude Code, Codex, Cursor, or Antigravity) to deploy Mafl Admin Edition onto your server, paste the prompt below and replace the `<PLACEHOLDERS>`:

```text
Please deploy and fully verify https://github.com/bighammer-link/mafl on this server.

Deployment parameters:
- Install directory: /opt/mafl-app (data directory: /opt/mafl-data)
- Admin password (MAFL_ADMIN_PASSWORD): <YOUR_STRONG_PASSWORD>
- Admin username (optional, default admin): admin
- Access mode: <Choose ONE: "Nginx HTTPS reverse proxy for domain <YOUR_DOMAIN>" OR "Direct port 3000 on LAN">
- IP Allowlist: <Choose ONE: "Keep disabled for now" OR "Enable after verifying real client IP, allow: <YOUR_IP_OR_CIDR_OR_DDNS>">
- Default language / theme: en / light

Step-by-step requirements:
1. Check prerequisites (Docker, Docker Compose; plus Nginx & Certbot if using Nginx HTTPS).
2. Clone the repo into the install directory, initialize <data_dir>/config.yml from .example/config.yml, and configure docker-compose.yml:
   - Mount <data_dir>:/app/data and set MAFL_ADMIN_PASSWORD.
   - If using a reverse proxy on the same host, bind ports to 127.0.0.1:3000:3000; otherwise bind 3000:3000.
3. Build and start the container (`docker compose up -d --build`) and wait until `/api/health` returns HTTP 200 and container status is healthy.
4. If using Nginx HTTPS reverse proxy:
   - Obtain/configure TLS certificate for <YOUR_DOMAIN>.
   - Configure Nginx following README.md: keepalive upstream to 127.0.0.1:3000, WebSocket Upgrade headers, Gzip (and Brotli if available), `X-Real-IP` & `X-Forwarded-For`, plus `proxy_intercept_errors on; error_page 444 = @mafl_drop;` for silent IP allowlist drops.
   - Note: If behind Cloudflare Proxy/Tunnel, do NOT overwrite X-Real-IP with Cloudflare's `$remote_addr` (let Mafl read CF-Connecting-IP or configure set_real_ip_from).
   - If using Caddy/Traefik/Cloudflare Tunnel instead of Nginx, keep `accessControl.action` set to `403` or `404` instead of `drop`.
   - Validate config (`nginx -t`) and reload cleanly.
5. Run automated end-to-end verification tests:
   - Verify HTTP 200 on `/` (homepage SSR), `/api/health`, and `/api/settings`.
   - Test `/admin` authentication via `POST /api/admin/auth/login` (do not echo the password in final output) and query `GET /api/admin/access-control/status` to confirm `clientIp` resolves to the real visitor IP (NOT `172.x.x.1` or a CDN edge IP).
   - Test outbound feature connectivity from inside the container (`www.bing.com`, `api.open-meteo.com`, `cdn.jsdelivr.net`, `api.iconify.design`) and report any blocked endpoints.
   - If IP Allowlist was requested, verify my IP is allowed and simulate/confirm non-allowlisted traffic is blocked according to the chosen action without locking me out.
6. Provide a concise final report with: Homepage URL, `/admin` URL, container & proxy status, test results, and emergency recovery commands (without printing passwords).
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
