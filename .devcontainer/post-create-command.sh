#!/bin/bash
set -e

# --- api ディレクトリのセットアップ ---
cd api

echo "Installing npm packages in api directory..."
pnpm install

# .env.localを読み込む
if [ -f ".env.local" ]; then
    set -a
    source .env.local
    set +a
fi

# データベースマイグレーションを適用
if [ -n "$DATABASE_URL" ]; then
    echo "Applying database migrations..."
    # Prisma Clientを生成
    pnpm db:generate

    # マイグレーションを適用（CIフラグはこのコマンドのみに限定）
    CI=true pnpm db:migrate:apply

    echo "Database migrations applied successfully"
else
    echo "DATABASE_URL is not set. Skipping migration."
fi

# Storageバケットを作成（AWS SDKを使用）
if [ -n "$S3_ACCESS_KEY" ] && [ -n "$S3_SECRET_KEY" ] && [ -n "$S3_REGION" ] && [ -n "$S3_STORAGE_URL" ]; then
    echo "Creating storage bucket 'service' using AWS SDK..."
    pnpm storage:create-service-bucket "$S3_ACCESS_KEY" "$S3_SECRET_KEY" "$S3_REGION" "$S3_STORAGE_URL"
else
    echo "S3_ACCESS_KEY, S3_SECRET_KEY, S3_REGION, or S3_STORAGE_URL is not set. Skipping bucket creation."
fi

cd ..

# --- web ディレクトリのセットアップ ---
cd web

echo "Installing npm packages in web directory..."
pnpm install

cd ..


echo ""
echo "=========================================="
echo "Post-createのセットアップが完了しました！"
echo "=========================================="
