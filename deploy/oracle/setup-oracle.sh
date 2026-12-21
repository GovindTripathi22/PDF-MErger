#!/usr/bin/env bash
# One-shot setup for Ubuntu 22.04 / 24.04 on Oracle Cloud Always Free (A1 ARM or E2.1.Micro)
# Usage: DOMAIN=yourdomain.com sudo bash deploy/oracle/setup-oracle.sh
set -euo pipefail

DOMAIN="${DOMAIN:-}"
REPO_URL="${REPO_URL:-https://github.com/GovindTripathi22/PDF-MErger.git}"
APP_DIR="/var/www/pdfzen"

if [ -z "$DOMAIN" ]; then
  echo "Usage: DOMAIN=yourdomain.com sudo bash $0"
  exit 1
fi

echo "==> Opening HTTP (80) & HTTPS (443) in Oracle Ubuntu iptables..."
apt-get update -y
apt-get install -y git curl caddy iptables-persistent ca-certificates
iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT || true
iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT || true
netfilter-persistent save || true

if ! command -v node >/dev/null 2>&1; then
  echo "==> Installing Node.js 22 LTS..."
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi

if [ ! -d "$APP_DIR/.git" ]; then
  rm -rf "$APP_DIR"
  git clone "$REPO_URL" "$APP_DIR"
else
  git -C "$APP_DIR" pull --ff-only
fi

echo "==> Installing dependencies and building CSS + static SEO dist..."
cd "$APP_DIR"
npm ci
SITE_URL="https://${DOMAIN}" npm run build

cat > /etc/caddy/Caddyfile <<EOF
${DOMAIN}, www.${DOMAIN} {
	root * ${APP_DIR}/dist
	encode zstd gzip
	header {
		Strict-Transport-Security "max-age=31536000; includeSubDomains; preload"
		X-Content-Type-Options "nosniff"
		Referrer-Policy "strict-origin-when-cross-origin"
	}
	@static path /assets/* /css/* /js/* /vendor/* /docx-preview.min.js /favicon.ico
	header @static Cache-Control "public, max-age=86400, stale-while-revalidate=604800"
	file_server
	try_files {path} {path}.html {path}/index.html
	handle_errors {
		@404 expression {err.status_code} == 404
		rewrite @404 /404.html
		file_server
	}
}
EOF

systemctl enable --now caddy
systemctl reload caddy
echo "==> Deployed cleanly! Visit https://${DOMAIN}/ and verify https://${DOMAIN}/sitemap.xml"
