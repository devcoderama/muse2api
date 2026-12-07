#!/usr/bin/env bash
# install-muse2api.sh — instalasi otomatis muse2api di VPS Ubuntu/Debian (tanpa Docker)
# Pemakaian:  sudo bash install-muse2api.sh
# Opsional:   MUSE2API_KEY=keylu MUSE2API_PORT=18610 sudo -E bash install-muse2api.sh
# Domain+SSL: DOMAIN=muse2api.example.com sudo -E bash install-muse2api.sh  (Caddy + Let's Encrypt otomatis)
set -euo pipefail

REPO_URL="https://github.com/devcoderama/muse2api.git"
INSTALL_DIR="${MUSE2API_HOME:-/opt/muse2api}"
PORT="${MUSE2API_PORT:-18610}"
CDP_PORT="${MUSE2API_CDP_PORT:-19210}"
# Service jalan sebagai user khusus muse2api dengan home di /opt/muse2api,
# bukan root dan bukan home user lain.
SERVICE_USER="${MUSE2API_USER:-muse2api}"
SERVICE_HOME="$INSTALL_DIR"

if [ "$(id -u)" -ne 0 ]; then
  echo "Jalankan dengan sudo: sudo bash install-muse2api.sh" >&2
  exit 1
fi

echo "==> [1/7] Install dependency sistem"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y git curl ca-certificates python3 python3-venv python3-pip \
  fonts-liberation libnss3 libatk-bridge2.0-0 libgtk-3-0 libgbm1 libasound2t64 2>/dev/null \
  || apt-get install -y git curl ca-certificates python3 python3-venv python3-pip \
  fonts-liberation libnss3 libatk-bridge2.0-0 libgtk-3-0 libgbm1 libasound2

echo "==> [2/7] Install browser Chromium/Chrome"
CHROMIUM_BIN=""
for candidate in google-chrome google-chrome-stable chromium chromium-browser; do
  if command -v "$candidate" >/dev/null 2>&1; then CHROMIUM_BIN="$(command -v "$candidate")"; break; fi
done
if [ -z "$CHROMIUM_BIN" ]; then
  if apt-get install -y chromium 2>/dev/null && command -v chromium >/dev/null 2>&1; then
    CHROMIUM_BIN="$(command -v chromium)"
  else
    # Ubuntu: paket chromium adalah snap, pakai Google Chrome .deb resmi
    tmpdeb="$(mktemp --suffix=.deb)"
    curl -fsSL -o "$tmpdeb" https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb
    apt-get install -y "$tmpdeb"
    rm -f "$tmpdeb"
    CHROMIUM_BIN="$(command -v google-chrome || command -v google-chrome-stable)"
  fi
fi
echo "    Browser: $CHROMIUM_BIN"

echo "==> [3/7] Clone / update muse2api ke $INSTALL_DIR"
if ! id "$SERVICE_USER" >/dev/null 2>&1; then
  useradd --system --home-dir "$INSTALL_DIR" --shell /usr/sbin/nologin "$SERVICE_USER"
fi
if [ -d "$INSTALL_DIR/.git" ]; then
  git -C "$INSTALL_DIR" pull --ff-only
else
  git clone "$REPO_URL" "$INSTALL_DIR"
fi

echo "==> [4/7] Python venv + requirements"
python3 -m venv "$INSTALL_DIR/venv"
"$INSTALL_DIR/venv/bin/pip" install --upgrade pip
"$INSTALL_DIR/venv/bin/pip" install -r "$INSTALL_DIR/requirements.txt"

echo "==> [5/7] Konfigurasi .env"
if [ ! -f "$INSTALL_DIR/.env" ]; then
  KEY="${MUSE2API_KEY:-$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')}"
  cat > "$INSTALL_DIR/.env" <<EOF
MUSE2API_KEY=$KEY
MUSE2API_PORT=$PORT
MUSE2API_CDP_PORT=$CDP_PORT
MUSE2API_CHROMIUM=$CHROMIUM_BIN
EOF
  chmod 600 "$INSTALL_DIR/.env"
  echo "    .env dibuat, key tersimpan di $INSTALL_DIR/.env"
else
  echo "    .env sudah ada, tidak ditimpa"
fi
mkdir -p "$INSTALL_DIR/data"
chown -R "$SERVICE_USER":"$SERVICE_USER" "$INSTALL_DIR"

echo "==> [6/7] systemd service"
cat > /etc/systemd/system/muse2api.service <<EOF
[Unit]
Description=muse2api - Muse(muse.ai) web quota reverse proxy
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=$SERVICE_USER
Group=$SERVICE_USER
WorkingDirectory=$INSTALL_DIR
Environment=HOME=$SERVICE_HOME
Environment=PATH=/usr/local/bin:/usr/bin:/bin
Environment=MUSE2API_HOME=$INSTALL_DIR
Environment=MUSE2API_HOME_DIR=$SERVICE_HOME
EnvironmentFile=-$INSTALL_DIR/.env
ExecStart=$INSTALL_DIR/venv/bin/python -m uvicorn app:app --host 0.0.0.0 --port $PORT
Restart=always
RestartSec=2
NoNewPrivileges=true
LimitNOFILE=65535

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable muse2api
systemctl restart muse2api

echo "==> Menunggu service naik di port $PORT ..."
for i in $(seq 1 30); do
  if curl -fsS "http://127.0.0.1:$PORT/" >/dev/null 2>&1 || curl -sS "http://127.0.0.1:$PORT/admin" >/dev/null 2>&1; then
    break
  fi
  sleep 2
done
systemctl --no-pager --lines=5 status muse2api || true


echo "==> [7/7] Domain + SSL (Caddy)"
DOMAIN="${DOMAIN:-}"
if [ -n "$DOMAIN" ]; then
  if ! command -v caddy >/dev/null 2>&1; then
    apt-get install -y debian-keyring debian-archive-keyring apt-transport-https gnupg
    curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
    curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
    apt-get update -y
    apt-get install -y caddy
  fi
  cat > /etc/caddy/Caddyfile <<EOF
$DOMAIN {
    reverse_proxy 127.0.0.1:$PORT {
        flush_interval -1
    }
    request_body {
        max_size 200MB
    }
}
EOF
  systemctl enable caddy
  systemctl restart caddy
  echo "    https://$DOMAIN -> 127.0.0.1:$PORT (SSL Let's Encrypt otomatis via Caddy)"
else
  echo "    DOMAIN tidak diisi, lewati. Set DOMAIN=domainlu buat SSL otomatis."
fi

IP="$(curl -fsS https://api.ipify.org 2>/dev/null || hostname -I | awk '{print $1}')"
echo
echo "=================================================="
echo " muse2api terinstall."
echo " Admin : http://$IP:$PORT/admin"
[ -n "${DOMAIN:-}" ] && echo " HTTPS : https://$DOMAIN/admin"
echo " Key   : lihat $INSTALL_DIR/.env (MUSE2API_KEY)"
echo " Log   : journalctl -u muse2api -f"
echo "=================================================="
echo "Catatan: buka port $PORT di firewall/security group VPS kalau admin belum bisa diakses."
