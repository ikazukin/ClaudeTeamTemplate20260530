#!/bin/bash
# VPS 初回セットアップスクリプト。
# git clone 後にこのスクリプトを実行するだけで、ドメイン設定・push・コンテナ起動・SSL 化まで完了する。
#
# 使い方:
#   bash infrastructure/setup.sh

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
INFRA_DIR="$ROOT_DIR/infrastructure"
COMPOSE="docker compose -f $INFRA_DIR/docker-compose.yml"

echo "=== セットアップ ==="
echo ""

# ─── 入力 ──────────────────────────────────────────────────────────────────────
read -rp "ドメインを入力してください (例: example.com): " DOMAIN
DOMAIN="${DOMAIN// /}"
if [ -z "$DOMAIN" ]; then
  echo "エラー: ドメインが入力されていません"
  exit 1
fi

echo ""
read -rp "Let's Encrypt に登録するメールアドレスを入力してください: " EMAIL
EMAIL="${EMAIL// /}"
if [ -z "$EMAIL" ]; then
  echo "エラー: メールアドレスが入力されていません"
  exit 1
fi

echo ""

# ─── プレースホルダー置換 ──────────────────────────────────────────────────────
echo "設定ファイルを更新中..."

TARGET_FILES=(
  "$INFRA_DIR/nginx/conf.d/default.conf"
  "$INFRA_DIR/nginx/templates/default.ssl.conf"
)

for FILE in "${TARGET_FILES[@]}"; do
  if [ -f "$FILE" ]; then
    sed -i "s/{your-domain}/$DOMAIN/g" "$FILE"
  fi
done

echo "  ✓ ドメイン ($DOMAIN) を設定しました"
echo ""

# ─── git commit & push ─────────────────────────────────────────────────────────
echo "コミット・push 中..."
cd "$ROOT_DIR"

git add \
  "infrastructure/nginx/conf.d/default.conf" \
  "infrastructure/nginx/templates/default.ssl.conf"

git commit -m "chore: configure domain ($DOMAIN)"
git push origin "$(git rev-parse --abbrev-ref HEAD)"

echo "  ✓ push 完了"
echo ""

# ─── コンテナ起動 ──────────────────────────────────────────────────────────────
echo "コンテナを起動中..."
$COMPOSE up -d --build
echo "  ✓ 起動完了"
echo ""

# ─── certbot インストール ──────────────────────────────────────────────────────
if ! command -v certbot &>/dev/null; then
  echo "certbot をインストール中..."
  apt-get update -qq
  apt-get install -y -qq certbot
  echo "  ✓ インストール完了"
  echo ""
fi

# ─── SSL 証明書取得 ────────────────────────────────────────────────────────────
CERTS_DIR="$INFRA_DIR/nginx/certs"

echo "証明書を取得中（nginx を一時停止します）..."
$COMPOSE stop nginx

certbot certonly \
  --standalone \
  --non-interactive \
  --agree-tos \
  --email "$EMAIL" \
  --config-dir "$CERTS_DIR" \
  --work-dir /tmp/certbot \
  --logs-dir /tmp/certbot/logs \
  -d "$DOMAIN" \
  -d "api.$DOMAIN" \
  -d "s3.$DOMAIN" \
  -d "console.s3.$DOMAIN"

echo "  ✓ 証明書取得完了"
echo ""

# ─── Nginx を SSL 設定に切り替え ──────────────────────────────────────────────
echo "Nginx を SSL 設定に切り替え中..."
cp "$INFRA_DIR/nginx/templates/default.ssl.conf" \
   "$INFRA_DIR/nginx/conf.d/default.conf"

git -C "$ROOT_DIR" update-index --skip-worktree \
  "infrastructure/nginx/conf.d/default.conf"

$COMPOSE up -d nginx
echo "  ✓ Nginx (HTTPS) 起動完了"
echo ""

# ─── 証明書自動更新（cron）────────────────────────────────────────────────────
echo "証明書の自動更新を設定中..."
CERTBOT_RENEW="certbot renew --quiet --config-dir $CERTS_DIR --work-dir /tmp/certbot --logs-dir /tmp/certbot/logs"
CRON_JOB="0 3 * * * $CERTBOT_RENEW && $COMPOSE restart nginx"
(crontab -l 2>/dev/null | grep -v "certbot renew"; echo "$CRON_JOB") | crontab -
echo "  ✓ 毎日 03:00 に自動更新（cron 設定済み）"
echo ""

# ─── 完了 ─────────────────────────────────────────────────────────────────────
echo "=== セットアップ完了 ==="
echo ""
echo "  https://$DOMAIN"
echo "  https://api.$DOMAIN"
echo "  https://s3.$DOMAIN"
echo "  https://console.s3.$DOMAIN"
