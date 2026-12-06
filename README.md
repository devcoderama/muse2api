# MUSE2API

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.10%2B-blue?logo=python" alt="Python Version" />
  <img src="https://img.shields.io/badge/FastAPI-0.115%2B-009688?logo=fastapi" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Docker-Ready-2496ED?logo=docker" alt="Docker" />
  <img src="https://img.shields.io/badge/API-OpenAI%20Compatible-green" alt="OpenAI API Compatible" />
  <img src="https://img.shields.io/badge/License-MIT-orange" alt="License" />
</p>

Reverse-engineers the cutting-edge multimodal capabilities of the **[muse.ai](https://muse.ai/)** web client into a standard **OpenAI-compatible RESTful API**. Via headless-browser CDP penetration, warm standby WebSocket tunnel reuse and dynamic session management, it natively supports text chat (2–3 second streaming first-token latency), text-to-image, image-to-image editing, text-to-video and first-frame image-to-video, plus a multi-account pool with affinity rotation, fully automatic 48-hour session renewal, cloud VM wake-up keepalive, and a companion one-click Chrome extension for importing accounts.

---

## 🎬 Recommended: COOL AI — AI video & image studio for e-commerce

Upload one product photo and get talking-head sales videos, story-style ad shorts and a complete product detail-page image set.

- **Talking-head sales videos**: scripts, shots and lines written automatically — generate a real-person talking-head sales video in one click
- **Story sales videos**: twist shorts, dialogue shorts and product-placement stories, with automatic scripting, storyboarding and production
- **E-commerce detail images**: from one white-background photo, generate the full set in one click — hero, lifestyle, selling-point, detail and comparison images
- **AI images & tools**: product retouching, GIF animations, digital humans, subtitle removal, quality enhancement

👉 Try it now: [www.coolai.mov](https://www.coolai.mov/?utm_source=github&utm_medium=readme&utm_campaign=muse2api)


---


## v1.6.12 upgrade notes

- **Generated images are back to full size (#62)**: since 2026-11-19, muse.ai chat only shows a ~498px thumbnail; the original is only loaded when you open the image viewer. Image tasks now automatically open the viewer to fetch the original (measured 1344x1792 in practice); if it can't be fetched, the thumbnail is still returned and a note is written to the service log. Just update the service — the extension does not need an upgrade.


## v1.6.11 upgrade notes

- **The extension must be manually upgraded to 1.0.3**: update the service first, download this instance's extension package from the admin page, replace the original extension directory, then reload it on the browser's extension management page; upgrade each browser profile separately. When using Incognito/InPrivate, allow the extension to run in incognito windows. Importing only means the login state was saved — please continue testing the account.
- **Update checks never change code or restart automatically**: the panel shows the real installed version and remote status, and an admin confirms the upgrade manually; upgrades are refused while tasks are queued or running. Image deployments can set MUSE2API_MANAGED_DEPLOYMENT=1 to update by rebuilding the image.
- **Queuing and generation are timed separately**: the admin page can set an independent queue timeout, default 3600 seconds, 0 means unlimited; long image tasks are still best submitted through the async task API.
- **The video library uses thumbnails**: source deployments need FFmpeg installed; Docker users should rebuild the image. Updating only the Python source will not install system dependencies into an old container.


## 🌟 Core Features

- 💬 **Standard chat API (Chat Completions, Responses & Anthropic Messages API)**
  - Compatible with `/v1/chat/completions`, the newer `/v1/responses` used by default by Codex, and Anthropic `/v1/messages` (plain-text chat, supports `x-api-key` auth; no structured tool calls).
  - Native SSE streaming typewriter output (`stream=True`) and synchronous full responses, with warm tabs and Noise WebSocket tunnel affinity reuse — **first-token latency for consecutive chats is just 2–3 seconds**.
  - Supports multi-turn context and System Prompt settings.
  - Built-in smart model alias mapping: common model names such as `gpt-4o`, `gpt-5`, `claude-sonnet-4` and `deepseek-chat` are routed automatically.
- 🎨 **High-quality image generation & editing (Images Generations & Edits)**
  - Fully compatible with the `/v1/images/generations` (text-to-image) and `/v1/images/edits` (image-to-image / reference-image editing) APIs.
  - Supports multiple aspect ratios (`1:1`, `16:9`, `9:16`, `4:3`, `3:4`, etc.), single or multiple reference images uploaded directly, and clean watermark-free output.
  - Supports both `url` links and `b64_json` return formats, with built-in second-level fast detection of plain-text refusals to eliminate queue deadlocks.
  - Image-to-image returns only the newly generated media from this run: upload previews and history attachments are excluded, and downloads are bound to the selected result; if a reference image upload or prompt send is not confirmed, it errors explicitly instead of silently returning the original image.
- 🎬 **Text-to-video / image-to-video (Videos)**
  - Natively wired to Muse's top-tier video generation model, accepting duration requests of 5 / 6 / 8 / 10 seconds (the actual finished length follows Muse's upstream output) and `9:16` portrait / `16:9` landscape video generation.
  - Supports uploading a single first-frame reference image, or multiple content and style reference images via the `images` array; in multi-image mode the first image is the main starting frame.
  - Async task architecture (`/v1/videos` to create a task + `/v1/videos/{task_id}` status polling).
  - Built-in media service `/v1/media/{filename}` that automatically persists generated MP4 / WebP assets.
- ⚡ **True multi-account parallel concurrency (Multi-Account Parallel Execution)**
  - Based on Chromium's native `Target.createBrowserContext` incognito isolation containers, multiple tasks run concurrently in separate sandboxes.
  - Multiple accounts generating images, videos and streaming chats at the same time never block each other; cookies and sessions are 100% isolated with no cross-talk.
  - Built-in smart account-conflict scheduler: the same account is automatically mutually exclusive to prevent trampling, while multiple accounts automatically run in parallel at full capacity.
  - Raise the concurrency cap freely to match machine performance via `MUSE2API_CONCURRENCY` (default 2 concurrent).
- 🔄 **Multi-account pool & warm-connection affinity scheduling**
  - Import an unlimited matrix of Muse accounts.
  - Smart dispatch based on warm-connection affinity (Warm-Tab Affinity) and LRU strategy, balancing 2-second-level fast responses with even consumption across accounts.
  - When one account's quota is exhausted or its session breaks, it is automatically flagged and fails over to a healthy backup account in 0 seconds, seamlessly.
- 🛡️ **Session status detection & cloud VM keepalive**
  - A background request checks the session at `/api/session` and calls `/api/hatch/vm/wake` to wake the workspace when needed; with an account proxy configured, these requests use the same egress as the browser.
  - Only the cookies and expiry actually returned by upstream are saved — a successful check never inflates the validity period. If upstream does not renew, the session is revoked or the account is restricted, confirm on the official site and re-import.
- 🌐 **Per-account independent HTTP / SOCKS5 proxy**
  - Each account can be configured with a different HTTP or SOCKS5 proxy and credentials; concurrent tasks' browser contexts and session requests are isolated per account; a proxy failure never silently falls back to a direct connection.
- 🧩 **Companion one-click Chrome extension for importing accounts**
  - No manual F12 packet capture needed — click the extension icon once and the current browser's login state (including the `HttpOnly` core cookie and real expiry) is extracted and securely pushed to the account pool.
- 🖥️ **Modern dark ops panel (Web Console) & real-time online hot upgrades**
  - A built-in out-of-the-box Web UI for live service health, account pool quota and status, one-click keepalive for the whole pool, task progress replay, media library management and online API debugging.
  - The media library's video list only lazy-loads JPEG thumbnails; a video is only loaded when you click its cover or "Open", and closing the preview releases the player. Thumbnails are generated on demand by FFmpeg and cached in `data/thumbnails/`; deleting media cleans them up in sync; old videos don't need to be regenerated. The Docker image already includes FFmpeg; manual deployments need to install `ffmpeg`; when the dependency is missing or a video is corrupt, a playback placeholder is shown instead of falling back to preloading the original video.
  - **Real-time update broadcast & one-click upgrade across all nodes**: when the official GitHub repo publishes a new version or fix, an update notification banner automatically pops up at the top of the admin panel on every deployed node; clicking **"⚡ One-click online upgrade & restart"** automatically pulls the latest code and restarts smoothly (local `.env` config and account data are preserved automatically).

---

## 🚀 Quick Deploy

### Option 1: Docker Compose (recommended, one command out of the box)

1. **Clone the code and enter the directory**:
   ```bash
   git clone https://github.com/czg86389-hub/muse2api.git
   cd muse2api
   ```

2. **Configure environment variables (optional)**:
   ```bash
   cp .env.example .env
   # Edit .env as needed; it's recommended to change MUSE2API_KEY to your own admin key
   ```

   Docker Compose reads `MUSE2API_KEY` from `.env` and will not be overridden by the example value in the Compose file.

3. **Start the container**:
   ```bash
   docker compose up -d
   ```

4. **Open the admin panel**:
   Open your browser and visit: `http://<your-server-IP>:18610/admin?key=<your-MUSE2API_KEY>`

---

### Option 2: Bare-metal / VPS deployment (Ubuntu / Debian)

1. **Install system dependencies and Chromium**:
   ```bash
   sudo apt-get update
   sudo apt-get install -y chromium ffmpeg fonts-wqy-zenhei python3 python3-pip python3-venv
   ```

2. **Set up the Python virtual environment**:
   ```bash
   cd /opt/muse2api
   python3 -m venv venv
   source venv/bin/activate
   pip install -r requirements.txt
   ```

3. **Configure the systemd service**:
   ```bash
   sudo cp deploy/muse2api.service /etc/systemd/system/
   sudo systemctl daemon-reload
   sudo systemctl enable --now muse2api
   ```

4. **Nginx reverse proxy config (important: prevents 502 timeouts and streaming stalls)**:
   If you use Nginx / BT Panel / 1Panel as a reverse proxy, be sure to raise `proxy_read_timeout` to `600s` and turn off `proxy_buffering` (see `deploy/nginx.example.conf`):
   ```nginx
   location / {
       proxy_pass http://127.0.0.1:18610;
       proxy_read_timeout 600s;      # Prevents Nginx from returning 502 Bad Gateway when image/video generation takes a while
       proxy_send_timeout 600s;
       proxy_buffering off;          # Keeps SSE chat streaming typing out with 0 delay
       client_max_body_size 200M;    # Supports large reference assets such as video/audio uploads
       proxy_set_header Host $host;
       proxy_set_header X-Real-IP $remote_addr;
       proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
   }
   ```

### Small VPS / front-gateway deployment notes (Small VPS & front-key notes)

The following comes from real-world testing on a 2 vCPU / 2 GB RAM VPS (v1.6.12, bare-metal systemd deployment).

- **The service only listens on `127.0.0.1`, with a separate front key in front of it.** The admin API and `/v1` share `MUSE2API_KEY`, so handing it to downstream clients is handing over admin rights. The reverse proxy checks the downstream front key, then swaps it for the internal key when forwarding; only `/v1/*` is exposed, generated media under `/v1/media/*` is key-free, and everything else returns 404. Caddy example (both keys are read from environment variables, no secrets in the file):
  ```caddyfile
  api.example.com {
    @media {
      method GET HEAD
      path /v1/media/*
    }
    handle @media {
      reverse_proxy 127.0.0.1:18610
    }
    @authed {
      path /v1/*
      header Authorization "Bearer {$MUSE_FRONT_KEY}"
    }
    handle @authed {
      reverse_proxy 127.0.0.1:18610 {
        header_up Authorization "Bearer {$MUSE2API_KEY}"
        flush_interval -1
        transport http {
          read_timeout 720s
        }
      }
    }
    handle {
      respond 404
    }
  }
  ```
  Access the admin page over an SSH tunnel: `ssh -L 18610:127.0.0.1:18610 <server>`, then open `http://127.0.0.1:18610/admin`.
- **Don't open the admin page with `?key=`.** Open `/admin` directly and paste the key into the page's API Key input (saved in your local browser). A URL with `?key=` is written verbatim into the uvicorn access log (journald / `docker logs`), reverse proxy logs and browser history.
- **When a reference image is media generated by this service, pass it as a data URL.** Reference image URLs must be public (SSRF protection), so passing `http://127.0.0.1:18610/v1/media/xxx.webp` or an intranet address as `image_url` to `/v1/videos` is rejected. Download it first and convert it to `data:image/webp;base64,...` before sending; only trusted single-user deployments should consider `MUSE2API_REF_IMAGE_PRIVATE_FETCH=1`.
- **`POST /v1/images/tasks` returning HTTP 202 means accepted normally** — poll as described in the "v1.5.2" section below; `POST /v1/videos` returns 200 with `status: queued`, and likewise poll `GET /v1/videos/{id}`.
- **Set concurrency based on account count and memory.** When `MUSE2API_CONCURRENCY` is not set, the default in `config.py` is 8 (`.env.example` writes 2). Each chat or generation occupies one account exclusively, so with only one account any concurrency setting is still serial — raising it only costs more memory. On a 2 GB machine the service (including Chromium) idles at about 600 MB, and one round of chat + image + text-to-video peaks at about 870 MB: set it to `1`, add swap, and set `OOMScoreAdjust=600` and `MemoryHigh=` in systemd (so memory pressure reclaims first and kills this service first when necessary, rather than critical processes like sshd).
- **For pinned-version deployments, set `MUSE2API_MANAGED_DEPLOYMENT=1`**: the admin page's one-click upgrade will refuse to run (409); upgrades become manual `git checkout <commit>`, reading the diff, then restarting.
- **`usage` is always 0**: the muse.ai web client returns no token counts. To meter usage, count requests at the gateway, or periodically read the weekly quota percentage from `POST /admin/accounts/{id}/quota` (about 8 seconds, and it holds the generation lock — don't call it often).

> English summary: bind to 127.0.0.1 and put a reverse proxy in front that checks a separate front key and swaps it for `MUSE2API_KEY` (the admin key); open `/admin` without `?key=` (it lands in access logs) and paste the key into the page; pass self-hosted reference images as data URLs (private/loopback URLs are rejected by design); `202` from `/v1/images/tasks` means accepted, poll it; with one account, concurrency > 1 only costs memory (code default is 8 when unset); set `MUSE2API_MANAGED_DEPLOYMENT=1` for pinned deployments; `usage` is always 0, meter elsewhere.

---

## 🧩 Account Import (Chrome Extension / Tampermonkey Script)

> **v1.6.6 users must manually upgrade the extension: Chrome/Edge extension minimum 1.0.2, Tampermonkey script minimum 1.1.2.**
> Server updates do not automatically replace an already-loaded extension. Download this release's ZIP, overwrite the original extension directory files, and click "Reload" in chrome://extensions / edge://extensions; upgrade each profile separately. **v1.0.2** should appear next to the popup title.
> [Download extension 1.0.2](https://github.com/czg86389-hub/muse2api/releases/download/v1.6.6/muse2api-chrome-extension-v1.6.6.zip). Only hatch_sess is required for import; missing hatch_vml and hatch_gw does not by itself mean you're not logged in. After re-importing, click "Test" on the account again.
>
> **Manual extension upgrade required:** extension 1.0.2+ / userscript 1.1.2+. A server update does not upgrade unpacked extensions. Replace files in the original folder and click Reload, separately for every browser profile.


### Option A: Chrome / Edge extension
The project includes a dedicated Chrome account-import extension (in the `extension/` directory), so you can say goodbye to complicated F12 cookie extraction:

1. Open Chrome / Edge, visit `chrome://extensions`, and turn on **"Developer mode"** in the top right.
2. Click **"Load unpacked"**, and select the `extension` directory in this project.
3. In that browser, log in to [muse.ai](https://muse.ai/) until you reach the main chat interface.
4. Click the extension icon in the top right of the browser and fill in your service address (e.g. `http://1.2.3.4:18610`) and `MUSE2API_KEY`.
5. Click **"Read & Import"** — synced into the pool in seconds!

### Option B: Tampermonkey script (cross-browser, no extension install needed)
For users who don't want to enable developer mode, or who use Firefox / Safari, the Tampermonkey script is the recommended one-click install:

👉 **[⚡ One-click install of the Tampermonkey script (Raw UserJS)](https://raw.githubusercontent.com/czg86389-hub/muse2api/main/tools/muse2api_cookie_importer.user.js)**

1. Install the [Tampermonkey](https://www.tampermonkey.net/) extension in your browser.
2. Click the **"⚡ One-click install of the Tampermonkey script"** link above; Tampermonkey will pop up an install window — click "Install" (no manual copy-pasting of code needed).
3. Open the [muse.ai](https://muse.ai/) website; a **"⚡"** floating icon will appear at the bottom right. Click it to open the config panel and push to the pool in one click (with an auto-copy-to-clipboard fallback).

---

## 📖 API Usage Examples

### Per-account proxy

In the account pool, click **Proxy** next to an account:

1. Select **Use a proxy**, and paste the full URL directly, e.g. `socks5://your-user:your-password@proxy.example.com:1080`. The username and password are parsed automatically; you can also expand the optional manual auth fields and fill them in separately.
2. Click **Test connection** immediately — no need to save or reopen the window first. The result shows proxy connectivity, egress IP and Muse session status separately; testing a different unsaved configuration does not change the account's saved proxy, health status or proxy test record; testing content identical to the saved proxy updates that proxy's test record. Click **Save** to confirm, and it takes effect on the next request.
3. Keep using the account's **Test** button to confirm the browser can load the chat input box. A successful session check does not guarantee upstream will allow a given image or video generation.

HTTP proxy endpoints (optional Basic auth) and SOCKS5 proxy endpoints (optional username/password auth) are supported, e.g. `http://proxy.example.com:8080`, `socks5://proxy.example.com:1080` or `socks5h://proxy.example.com:1080`. With SOCKS5, the target hostname is resolved by the proxy; HTTPS sites work as usual. **HTTPS proxy endpoints, VLESS, VMess and subscription links are not supported for direct entry**; when using tools like Clash/Mihomo, fill in the HTTP or SOCKS5 proxy entry reachable from the deployment server. `127.0.0.1:7890` refers to the deployment server itself, not the computer that imported the cookie. Old accounts with no proxy configured keep their existing network behavior.

Chat, image generation, video, browser downloads, account checks, quota queries, session renewal and VM wake-up use the account proxy. A proxy outage, auth failure or browser context creation failure reports an error and **never silently falls back to a direct connection**. Switching accounts also switches proxies. External reference images are prefetched before an account is selected under the existing security policy, continuing public-address, redirect and DNS-rebinding protection — there is no promise that any reference image URL will go through the account proxy.

Changing the proxy while the account is busy returns HTTP 409 — wait for the current task to finish. After a change, the next request rebuilds the connection and does not reuse the old node. Proxy connectivity and account session are different states: HTTP 407 and connection timeouts do not directly mark the cookie as invalid; a proxy test also does not overwrite the account's existing auth result.

Auth info in a full URL takes precedence over the manual auth fields; special characters such as `@`, `#` and `/` in the username or password should be URL percent-encoded. After saving, the address is normalized to a form without auth info, and reopening it will not show the password again.

The proxy password is stored on this machine in `data/accounts.json` together with the cookies — protect this directory and its backups. APIs, logs and pages never echo the password. When editing, if the address and username are unchanged, leaving the password blank keeps it; if the address or username changes, re-enter the auth password. Select **Default network** or **Remove proxy** to clear the config and restore the default network.

Admin API example (auth required):

```http
PATCH /admin/accounts/{account_id}
Content-Type: application/json
Authorization: Bearer <MUSE2API_KEY>

{
  "proxy": {
    "server": "http://proxy.example.com:8080",
    "username": "your-proxy-user",
    "password": "your-proxy-password"
  }
}
```

Omitting `proxy` leaves the setting unchanged; submitting `{"proxy": null}` removes the proxy. `POST /admin/accounts` accepts the same `proxy` object, including setting the same proxy for a bulk import. The response only includes the server, username and `has_password` — never the password.

```http
POST /admin/accounts/{account_id}/proxy/test
Authorization: Bearer <MUSE2API_KEY>
```

With no request body, it tests the saved proxy. To test a proxy that hasn't been saved yet, send `Content-Type: application/json` with `{"proxy":{"server":"socks5://your-user:your-password@proxy.example.com:1080"}}`; `server` also accepts full HTTP/SOCKS5h URLs, and the older split-field auth is still compatible. A response of `tested_saved_proxy=false` means the tested content differs from the currently saved proxy, and the account's saved content is unchanged; when `true`, the current proxy's test record is updated.

After upgrading from 1.6.8, accounts that previously had no saved test result need to click "Test connection" once more. An empty record shows "Proxy not tested"; only after an actual test does it show "Proxy reachable" or "Proxy failed" — an unknown state is never automatically marked as success.

When you test before saving, the server may reuse a live test record from the last 5 minutes in the current process; it must be the same account, same node and auth, and same login cookie. After a config change, cookie change, expiry or service restart, the old success is not reused. Only actual results are reused — a failed test is never turned into a success; this does not mean the account's browser or generation capability has been verified.

The test visits a cookie-free HTTPS egress check through the selected proxy, then verifies the Muse session; the returned `proxy_reachable`, `exit_ip`, `session_ok` and `workspace_status` each describe a different layer. It returns 400 when there is neither a temporary config nor a saved proxy, and 409 while the account is busy. This operation generates no content and consumes no image/video generation quota.

**English:** Each account can use its own HTTP proxy with optional Basic authentication or a SOCKS5 proxy with optional username/password authentication. Select **Use a proxy**, paste a full URL such as `socks5://your-user:your-password@proxy.example.com:1080`, and click **Test connection** immediately. Saving and reopening are not required. Tests of a different unsaved route leave the saved route, account health and saved test status unchanged. Testing the exact saved configuration updates its connectivity record; click **Save** separately to apply the route. Manual credential fields remain optional. Credentials in the URL take precedence; percent-encode special characters. Both `socks5://` and `socks5h://` proxy origins are accepted, and target hostnames are resolved by the proxy. HTTPS sites are supported; HTTPS proxy endpoints, VLESS/VMess and subscription URLs are not supported directly. The proxy address must be reachable from the deployment server. A proxy failure never falls back to direct access. Unconfigured accounts retain their existing network behavior. Active accounts cannot change proxies (HTTP 409); the next request recreates the context after a saved change. Keep the password blank only to preserve it with an unchanged server and username. Neither API responses nor logs expose it. Saving the exact configuration may adopt a server-observed result from the last five minutes in the same process, bound to the account, route, credentials and cookies. Changed/expired inputs never inherit success, and failed results remain failed. The test API accepts an optional `{"proxy":{"server":"socks5://your-user:your-password@proxy.example.com:1080"}}` body for a draft test; an empty body retains saved-proxy testing. The proxy test reports connectivity, egress IP and Muse session status separately; it does not prove generation capability or replace the account's browser test.

---

All protected endpoints require this header:
```http
Authorization: Bearer <your-MUSE2API_KEY>
```
The `x-api-key: <your-MUSE2API_KEY>` header commonly used by Anthropic-protocol clients is also supported.

### 1. Chat Completions

```bash
curl -X POST "http://localhost:18610/v1/chat/completions" \
  -H "Authorization: Bearer m2a_your_secret_key" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "muse-spark",
    "messages": [
      {"role": "user", "content": "Write a seven-character quatrain about cyberpunk and neon night rain"}
    ],
    "stream": false
  }'
```

### 1.1 Anthropic Messages API (`/v1/messages`)

Provides an Anthropic `/v1/messages`-compatible endpoint supporting streaming (SSE) and non-streaming responses, with auth via the `x-api-key` or `Authorization: Bearer` header.

> **Capability limits**: like `/v1/responses`, `/v1/messages` **only supports plain-text chat — no structured tool calls**. Historical `tool_use` / `tool_result` content blocks in a request are only flattened into plain-text context; `tools` definitions are not processed, and output always returns plain-text blocks (`text` / `text_delta`) with `stop_reason: "end_turn"`. It is therefore **not suitable for agent scenarios that depend on a structured `tool_use` loop** (such as Claude Code / Cursor Agent tool execution flows) — only for plain-text chat scenarios.

```bash
curl -X POST "http://localhost:18610/v1/messages" \
  -H "x-api-key: m2a_your_secret_key" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "claude-sonnet-4",
    "max_tokens": 1024,
    "messages": [
      {"role": "user", "content": "Introduce FastAPI in three sentences"}
    ],
    "stream": false
  }'
```

Offline regression check (no real account or network needed):

```bash
python tests/test_anthropic_messages.py
```

### 2. Text-to-Image (Image Generation)

```bash
curl -X POST "http://localhost:18610/v1/images/generations" \
  -H "Authorization: Bearer m2a_your_secret_key" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "muse-image",
    "prompt": "A robotic Shiba Inu in an anti-gravity spacesuit, cinematic lighting, 8k resolution",
    "size": "16:9",
    "response_format": "url"
  }'
```

**Example response**:
```json
{
  "created": 1790148495,
  "data": [
    {
      "revised_prompt": "A robotic Shiba Inu in an anti-gravity spacesuit, cinematic lighting, 8k resolution",
      "url": "http://localhost:18610/v1/media/img_abc123.webp",
      "kind": "image",
      "bytes": 54210
    }
  ]
}
```

Use the `images` array for multiple references (up to 10 assets; each no larger than 40 MiB, 100 MiB total — see "Reference Assets" below); the service uploads them in array order and only sends the prompt after every attachment is confirmed on the page. `images` cannot be mixed with legacy single-image fields such as `image` / `reference_image`:

```bash
curl -X POST "http://localhost:18610/v1/images/generations" \
  -H "Authorization: Bearer m2a_your_secret_key" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "muse-image",
    "prompt": "Combine the subject of the first image with the color scheme of the second image to generate a poster",
    "images": [
      {"url": "https://example.com/subject.png"},
      {"url": "https://example.com/style.png"}
    ],
    "response_format": "url"
  }'
```

A multipart request to `/v1/images/edits` can submit the `image` field repeatedly with the same name:

```bash
curl -X POST "http://localhost:18610/v1/images/edits" \
  -H "Authorization: Bearer m2a_your_secret_key" \
  -F "prompt=Generate a new image combining the two reference images" \
  -F "image=@subject.png" \
  -F "image=@style.png"
```

### 3. Text-to-Video / Image-to-Video (Videos)

- **Step 1: Create a generation task**
  ```bash
  curl -X POST "http://localhost:18610/v1/videos" \
    -H "Authorization: Bearer m2a_your_secret_key" \
    -H "Content-Type: application/json" \
    -d '{
      "prompt": "Golden maple leaves drift lightly in a gentle breeze, sunlight filtering through the treetops",
      "duration": 5,
      "size": "16:9"
    }'
  ```
  Returns the task ID: `{"id": "task_xyz789", "status": "queued"}`

  Multi-reference videos use an ordered `images` array in the same request; this supports multiple images as video references — uploading a video file as a reference is not supported:
  ```bash
  curl -X POST "http://localhost:18610/v1/videos" \
    -H "Authorization: Bearer m2a_your_secret_key" \
    -H "Content-Type: application/json" \
    -d '{
      "prompt": "Make the subject of the first image move within the scene and color scheme of the second image",
      "images": [
        {"url": "https://example.com/start.png"},
        {"url": "https://example.com/style.png"}
      ],
      "duration": 6,
      "size": "16:9"
    }'
  ```

- **Step 2: Poll task progress**
  ```bash
  curl "http://localhost:18610/v1/videos/task_xyz789" \
    -H "Authorization: Bearer m2a_your_secret_key"
  ```
  Returns on completion:
  ```json
  {
    "id": "task_xyz789",
    "status": "succeeded",
    "progress": 100,
    "result": {
      "url": "http://localhost:18610/v1/media/vid_xyz789.mp4"
    }
  }
  ```

- **Step 3: Retrieve the finished video (OpenAI Videos compatible)**
  ```bash
  curl -L "http://localhost:18610/v1/videos/task_xyz789/content" \
    -H "Authorization: Bearer m2a_your_secret_key" -o out.mp4
  ```
  Returns a `video/mp4` file stream, supporting `HEAD` and `Range` (stream while downloading). OpenAI Videos clients and gateways such as New API / One API fall back to requesting this address when they can't get a direct upstream link; with this route, the gateway can proxy the finished video directly instead of writing the result address as its own `/content` (which would create a proxy loop where fetching the video always returns `410 Artifact content is no longer available`).

---

## 🎞️ Reference Assets: Images / Videos / Audio / Documents

Image generation, image editing, image tasks and video endpoints can all take reference assets, with the same limits as the muse.ai web client:

| Item | Limit |
|---|---|
| Count | Up to 10 per request (all fields combined) |
| Single size | 40 MiB; 100 MiB total |
| Images | jpg / png / gif / webp / heic / heif / avif |
| Videos | mp4 / mov / webm / 3gp, no longer than 120 seconds (mp4/mov are pre-validated) |
| Audio | mp3 / wav / m4a / ogg / flac / aac / opus |
| Documents | pdf / doc / docx |

- JSON fields: `images` (any asset type may be mixed in), `videos`, `audios`, `files`, uploaded in that order; each item can be a URL, data URL, Base64, or an object such as `{"url": ...}` / `{"video_url": ...}` / `{"audio_url": ...}`.
- The type comes from the data URL / response header / multipart-declared MIME; when the declaration is empty or `application/octet-stream`, the file header is used to identify it.
- Multipart requests to `/v1/images/edits` can submit `image`, `video`, `audio` and `file` fields repeatedly.
- For a video task, if the first asset is an image it becomes the main starting frame; the finished video is never the uploaded asset itself (excluded by content hash).

```bash
curl -X POST "http://localhost:18610/v1/videos"   -H "Authorization: Bearer m2a_your_secret_key"   -H "Content-Type: application/json"   -d '{
    "prompt": "Generate a new city nightscape following the camera rhythm of the reference video and the mood of the audio",
    "videos": [{"url": "https://example.com/ref.mp4"}],
    "audios": [{"url": "https://example.com/bgm.mp3"}],
    "duration": 8,
    "size": "16:9"
  }'
```

When using an Nginx reverse proxy, raise `client_max_body_size` to around 200M, or large assets will be rejected with 413.

---

## ⚙️ Environment Variables Overview

| Variable | Default | Purpose |
|---|---|---|
| `MUSE2API_KEY` | Auto-generated | Admin console and API auth key (starts with `m2a_`) |
| `MUSE2API_HOST` | `127.0.0.1` | Listen IP (`0.0.0.0` recommended inside Docker) |
| `MUSE2API_PORT` | `18610` | Service port |
| `MUSE2API_PUBLIC_BASE` | `Empty` | Full public URL prefix; when empty, the frontend auto-detects the access origin |
| `MUSE2API_CHROMIUM` | `chromium` | Full path to the browser executable |
| `MUSE2API_CDP_PORT` | `19210` | Internal CDP debugging port |
| `MUSE2API_CONCURRENCY` | `2` | Maximum concurrent generation tasks (raise freely to match server resources, default 2) |
| `MUSE2API_IMAGE_TIMEOUT` | `240` | Image generation timeout cap (seconds) |
| `MUSE2API_VIDEO_TIMEOUT` | `600` | Video generation timeout cap (seconds) |
| `MUSE2API_CHAT_TIMEOUT` | `300` | Chat generation timeout cap (seconds) |
| `MUSE2API_BUSY_RETRIES` | `3` | Extra retries when muse.ai replies "video/image service overloaded, 503, temporarily unavailable" (0 = no retry); refusals, unsupported regions and insufficient quota are not retried |
| `MUSE2API_BUSY_RETRY_DELAY` | `20` | Seconds to wait before the above retries |
| `MUSE2API_BUSY_RETRY_MIN_REMAINING` | `180` | Stop retrying and fail directly when the remaining generation budget is below this many seconds (plus the wait time) |
| `MUSE2API_VIDEO_HEDGE` | `1` | When muse.ai has recently replied "overloaded/503", generate a video on 2 idle accounts at once — first finished video wins, the other is cancelled immediately; set to `0` to disable. Video only, and requires at least 2 idle accounts and 1 free concurrency slot |
| `MUSE2API_VIDEO_HEDGE_WINDOW` | `1200` | How many seconds after the last overload reply to stay in parallel mode (restored from recent task records after a restart) |
| `MUSE2API_VIDEO_HEDGE_LEASE_TIMEOUT` | `5` | Maximum seconds the second attempt waits for an idle account; if none appears, only one attempt runs |
| `MUSE2API_REF_IMAGE_LOCAL_FILES` | `0` | Reading server-local paths is forbidden by default; only trusted single-user deployments should explicitly set this to `1` to restore it |
| `MUSE2API_REF_IMAGE_PRIVATE_FETCH` | `0` | Only public URLs are allowed by default, with per-hop DNS/redirect checks, pinned checked IPs and no environment proxy; explicitly set to `1` to allow private-network/localhost URLs |
| `MUSE2API_ESTIMATE_USAGE` | `0` | Chat APIs (chat / responses / messages) report `usage` as all zeros by default (the muse.ai web client provides no token counts); set to `1` to estimate roughly by character count (1 per CJK character, 1 per 4 other characters) and add the response header `X-Muse2api-Usage: estimated`. This is only an estimate, not upstream metering |

Both switches default to `0`: all image generation, image editing, image tasks and video endpoints forbid server-local paths and private-network/localhost URLs. Data URLs, valid Base64 and public URLs work normally. Only set them explicitly to `1` to restore the corresponding legacy capability when you are sure the caller is trusted and genuinely needs it.
Policy rejections, download failures, or non-compliant MIME/size all return HTTP 400 before a task is submitted — no background task is created that only fails later.

Reference image safety regression check (simulated DNS and HTTP, no real network or accounts):

```bash
python tests/test_ref_image_safety.py
```

The admin frontend source lives in the `web/` directory (zero Node dependencies). After modifying admin pages, rebuild the single-file `admin.html` with the standard-library script and verify consistency:

```bash
python3 tools/build_admin.py
python3 tools/build_admin.py --check
```

---

## 🔒 Security & Privacy

- **Zero data leakage**: all of this software's data (including account credentials, task queues and media files) is persisted locally in the `data/` directory, with no third-party telemetry or external relay services.
- **Open-source compliance**: this project is for technical exchange, system automation operations research and automated testing only. Do not use it for anything that violates Meta's platform terms of service or the laws of any country.

---

## 👥 Contributors

Thanks to the following developers for their code contributions and feature improvements to MUSE2API (in PR merge order):

- 🌟 **[@cpt-kenvie](https://github.com/cpt-kenvie)** (PR [#2](https://github.com/czg86389-hub/muse2api/pull/2)) —— Fixed Docker Compose reading `.env` variables and the example-config override problem
- 🌟 **[@djs-91](https://github.com/djs-91)** (PR [#9](https://github.com/czg86389-hub/muse2api/pull/9)) —— Fixed the Base URL collapsing and admin page address parsing failure when `MUSE2API_PUBLIC_BASE` was not configured
- 🌟 **[@toby-bridges](https://github.com/toby-bridges)** (PR [#8](https://github.com/czg86389-hub/muse2api/pull/8)) —— Adapted to the live muse.ai Chinese UI, fixed attachment upload confirmation and Stop-state misjudgment, strengthened video result and cover anti-mis-selection
- 🌟 **[@LF2023](https://github.com/LF2023)** (PR [#18](https://github.com/czg86389-hub/muse2api/pull/18)) —— Fixed video generation matching a cover still frame by tid alone; standardized expected matching and anti-mis-selection
- 🌟 **[@wuliaolaozi](https://github.com/wuliaolaozi)** (PR [#27](https://github.com/czg86389-hub/muse2api/pull/27)) —— Adapted quota queries to Chinese and English, fixed quota reading and admin page error messages
- 🌟 **[@CarloCPP](https://github.com/CarloCPP)** (PR [#6](https://github.com/czg86389-hub/muse2api/pull/6), [#26](https://github.com/czg86389-hub/muse2api/pull/26)) —— Contributed the Tampermonkey one-click account-import script, relaxed the required-cookie check to session credentials, and one-click install
- 🌟 **[@gr219](https://github.com/gr219)** (PR [#31](https://github.com/czg86389-hub/muse2api/pull/31)) —— Bilingual Chinese/English i18n dynamic switching support for the admin panel and Chrome extension
- 🌟 **[@Yeadon8888](https://github.com/Yeadon8888)** (PR [#32](https://github.com/czg86389-hub/muse2api/pull/32)) —— Added ordered multi-reference image generation, editing and image-to-video support
- 🌟 **[@pandalaohe](https://github.com/pandalaohe)** (PR [#24](https://github.com/czg86389-hub/muse2api/pull/24)) —— Provided the reference-image local-file and private-URL safety policy, redirect re-checks and DNS rebinding protection
- 🌟 **[@QuartzWarrior](https://github.com/QuartzWarrior)** (PR [#25](https://github.com/czg86389-hub/muse2api/pull/25)) —— Contributed per-account independent HTTP proxy basics, auth pass-through, config UI and isolation regression tests
- 🌟 **[@Roins-hub](https://github.com/Roins-hub)** (PR [#40](https://github.com/czg86389-hub/muse2api/pull/40)) —— New Muse input-area compatibility, video/audio/document reference asset support
- 🌟 **[@WXJJ0520](https://github.com/WXJJ0520)** (PR [#48](https://github.com/czg86389-hub/muse2api/pull/48)) —— Scoped the send button to the current input area, fixed sidebar history mis-matching, and added real Chromium regression tests
- 🌟 **[@Yeadon8888](https://github.com/Yeadon8888)** (PR [#60](https://github.com/czg86389-hub/muse2api/pull/60)) —— Kept cookie rotation in unassigned session responses, avoiding continued use of stale expired values
- 🌟 **[@ALight777](https://github.com/ALight777)** (PR [#51](https://github.com/czg86389-hub/muse2api/pull/51), [#55](https://github.com/czg86389-hub/muse2api/pull/55), [#57](https://github.com/czg86389-hub/muse2api/pull/57), [#58](https://github.com/czg86389-hub/muse2api/pull/58)) —— Current-window cookie storage isolation, independent queue budgets, real version reporting and read-only update checks, video thumbnails
- 🌟 **[@Aster110](https://github.com/Aster110)** (PR [#66](https://github.com/czg86389-hub/muse2api/pull/66), [#67](https://github.com/czg86389-hub/muse2api/pull/67)) —— Added small-VPS and front dual-key gateway deployment notes, plus optional chat usage estimation (`MUSE2API_ESTIMATE_USAGE`) and offline unit tests
- 🌟 **[@hikenshi](https://github.com/hikenshi)** (Issue [#68](https://github.com/czg86389-hub/muse2api/issues/68)) —— Investigated and located the Docker-environment Chromium / `chrome_crashpad` zombie process accumulation problem and provided the root-cause fix
- 🌟 **[@The-Roundtable-king](https://github.com/The-Roundtable-king)** (PR [#65](https://github.com/czg86389-hub/muse2api/pull/65)) —— Added the Anthropic `/v1/messages` plain-text chat compatible endpoint, `x-api-key` auth and offline regression tests
- 🌟 **[@mianfeikejiwl](https://github.com/mianfeikejiwl)** (PR [#72](https://github.com/czg86389-hub/muse2api/pull/72)) —— Added the OpenAI Videos-compatible `GET`/`HEAD /v1/videos/{task_id}/content` media-fetch route, fixing the gateway proxy-loop 410 problem
- 🌟 **[@camelys624](https://github.com/camelys624)** (PR [#74](https://github.com/czg86389-hub/muse2api/pull/74)) —— Refactored the admin panel information architecture and UI/UX (sidebar navigation, system settings page, task & media library filter/pagination, account toggles and collapsible action menus), and introduced the zero-dependency `web/` modular build script

Everyone is welcome to submit PRs and Issues — let's polish this project together!

---

## 📄 Open Source License

This project is released open source under the [MIT License](LICENSE).


## Media Selection Regression Tests

Fixes for uploaded reference images being mistaken for generated results, and downloads being overwritten by other media on the page.
Tests use an isolated temporary Chromium profile and locally synthesized DOM — they don't visit Muse, read accounts, or consume generation quota.
After installing the project dependencies and Chromium, run from the repo root:

```bash
python tests/test_media_selection.py
```

If the browser is not on PATH, set `MUSE2API_CHROMIUM` to the executable path.
Covers upload-preview exclusion, result deduplication, history-attachment exclusion, exact-source downloads, video-source preservation,
forbidding global download fallback, and aborting when a reference image fails to load. Final image-editing quality still needs to be verified through the real API.


## v1.5.2: Long-Running Image Generation Behind a Reverse Proxy / CDN

The synchronous OpenAI image API remains compatible, but a CDN/client may cut off a long request before generation finishes.
Production clients should use short submit + polling instead of extending the HTTP timeout and regenerating:

1. `POST /v1/images/tasks`: same JSON as `/v1/images/generations`; pass a single reference image with `reference_image`, or multiple reference images with the `images` array; adding a stable `Idempotency-Key` header is recommended.
2. Receive HTTP 202 and an `id`, then call `GET /v1/images/tasks/{id}` every 3 seconds.
3. When `status=completed`, read `url` or `data[0]`; when `status=failed`, show `error`. If a query fails, only retry the query — don't POST the image generation again.
4. The same idempotency key with the same input returns the original task; the same key with different input returns 409; a full queue returns 429. One process shares one browser and accepts at most 8 unfinished image tasks.

The original `/v1/images/generations` JSON and `/v1/images/edits` JSON/multipart can also pass `async=true` to switch to the same async handling. Default sync behavior is unchanged.
`timeout` is the queuing and generation wait budget (1–600 seconds); browser initialization and fetching have their own timeouts; clients should keep polling until the task reaches a final state.
Task metadata is persisted; on process restart, unfinished image tasks are marked failed and are not silently regenerated.
The admin page's image API test has also been changed to task polling.

Regression checks (consume no real generation quota):

```bash
python tests/test_async_images.py
python tests/test_vm_wait.py engine.py --assert
```

Fixed a race where shared-browser exception handling reset other tasks after unlocking; leftover
`Connecting...` / `Still sending` text in the page sidebar is no longer treated as evidence that the current image generation failed within 16 seconds.


## v1.5.3: Abnormal Account Status & Self-Hosted Instance Troubleshooting

Keepalive requests come from **the deployment server's egress**, not from the browser that exported the cookie. The author's server working does not prove another server's network, region, proxy config or the same account's session is also fine.

- `/api/session HTTP 401`: upstream rejected authentication. First confirm the account can log in on the muse.ai website, then re-import the cookie.
- `HTTP 403`: access denied, possibly involving account permissions, server egress or region/access restrictions; **not the same as an expired cookie**. Check the full error and deployment network — don't blindly re-import over and over.
- `HTTP 429`, `5xx`, timeouts, non-JSON, or no `assigned` returned: this keepalive was not confirmed — it no longer falsely reports success or overwrites the last confirmed account status; the note shows the diagnosis. An original status of "not checked" or "abnormal" is also not forcibly changed to "available".
- A browser page-load timeout is also no longer treated directly as an auth failure; only a confirmed auth failure marks an account abnormal.
- "Available" is the most recent confirmed result and does not guarantee the network is reachable right now; "remaining validity" is a cookie time/estimate, not proof the server-side session is valid. A successful check no longer extends validity by 48 hours out of thin air — renewal follows the cookie actually returned.

After updating to v1.5.3 and restarting the service, click "Test" on the account to re-confirm. Abnormal statuses already written by the old version are not unconditionally washed back to normal. Hover over the note to see the full error; when reporting, provide the HTTP status, version and deployment environment, and **do not publish cookies, API keys or admin page links containing a key**.

Bare-metal Git deployment: `git pull --ff-only`, then restart the service; Docker Compose: `git pull --ff-only && docker compose up -d --build`. Save any local custom changes first, and keep `.env` and `data/`.

Regression tests that use no real account and consume no generation quota:

```bash
python tests/test_session_health.py
```
# MUSE2API 1.6.1

## Release Notes (2026-10-13)

- Fixed multi-account quota queries reading the wrong account: quota queries are bound to the corresponding account's browser page, so different accounts no longer show the wrong balance and usage.
- When a quota read fails or returns no valid data, the old cache is kept and the failure is reported explicitly, so invalid results are not treated as live quota.
- Fixed false keepalive success reports: a wake request being accepted is distinguished from the VM actually running — wake success is only reported once the re-checked status is RUNNING.
- The admin page shows quota query times and expiry notices; account tests report session validity and quota-read status separately.
- Added offline regression tests covering account quota isolation and VM wake status confirmation.

Reference asset validation notes: a video must contain parsable duration info of no more than 120 seconds (MP4/MOV/3GP/WebM);
missing or corrupt duration info is rejected. PDF page counts, document parsing and account permissions are still checked by Muse upstream;
this project's attachment confirmation only means the file entered the input area — it does not guarantee upstream can read every file type.
Chromium and the service must be able to access the same asset file; temporary assets live in the browser profile directory and are cleaned up after the task ends.
