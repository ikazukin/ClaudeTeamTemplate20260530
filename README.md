# Next.js Template

Next.js + Hono + Prisma + Better Auth + PostgreSQL + RustFS + TypeScript のテンプレートプロジェクトです。

## ローカルセットアップ手順

このリポジトリをテンプレートとして使用して、新しいプロジェクトを開始する手順です。

### 1. GitHub上でリポジトリを作成

1. このリポジトリのページで「Use this template」ボタンをクリック
2. 新しいリポジトリ名を入力して作成
3. 作成したリポジトリをローカルにクローン

### 2. Dev Containerで起動

1. VS Codeでプロジェクトを開く
2. 「Reopen in Container」を選択（または `.devcontainer/devcontainer.json` を開いて「Reopen in Container」をクリック）
3. Dev Containerが起動すると、自動的にローカル環境がセットアップされます
   - DBにはBetter Auth用のテーブル（`user`, `session`, `account`, `verification`）が作成されます
   - RustFSには`service`バケットが作成されます

### 3. 開発開始

セットアップが完了したら、開発を開始できます：

```bash
# API サーバー起動（api/）
pnpm dev  # port 3001

# Web サーバー起動（web/）
pnpm dev  # port 3000
```

- RustFS コンソール: http://localhost:9001（rustfsadmin / rustfsadmin）

## 本番環境セットアップ手順（VPS）

**前提条件（本番・ステージング共通）**

- Docker / Docker Compose がインストール済みであること
- ドメインの DNS が VPS の IP アドレスに向いていること

### 本番環境

```bash
git clone <your-repo-url> ~/app
cd ~/app
bash infrastructure/setup.sh --env prod
```

### ステージング環境

```bash
git clone <your-repo-url> ~/app
cd ~/app
bash infrastructure/setup.sh --env staging
```

ドメインとメールアドレスを入力すると、以下を自動で行います：

1. 設定ファイルのドメイン置換・`BETTER_AUTH_SECRET` 生成・コミット・push
2. Docker コンテナのビルド・起動
3. Let's Encrypt で SSL 証明書を取得し HTTPS に切り替え
4. 証明書の自動更新（cron）を設定

以降は各ブランチへの push で GitHub Actions が自動デプロイします（`main` → 本番、`staging` → ステージング）。

### GitHub Actions の設定

GitHub リポジトリの **Settings > Secrets and variables > Actions** に以下を登録してください。

| Secret 名 | 説明 |
|---|---|
| `PROD_REMOTE_HOST` | 本番 VPS の IP アドレスまたはホスト名 |
| `PROD_REMOTE_USER` | 本番 VPS の SSH ユーザー名 |
| `PROD_SSH_PRIVATE_KEY` | 本番 VPS への SSH 秘密鍵 |
| `STAGING_REMOTE_HOST` | ステージング VPS の IP アドレスまたはホスト名 |
| `STAGING_REMOTE_USER` | ステージング VPS の SSH ユーザー名 |
| `STAGING_SSH_PRIVATE_KEY` | ステージング VPS への SSH 秘密鍵 |

## 開発コマンド

```bash
# 開発サーバー起動
pnpm dev

# ビルド
pnpm build

# リンター
pnpm lint

# フォーマッター
pnpm format

# データベースマイグレーション作成
pnpm db:migrate:create --name migration_name

# データベースマイグレーション適用
pnpm db:migrate:apply

# Prisma Client生成
pnpm db:generate
```

## インフラ構成

詳細は [ARCHITECTURE.md](./docs/ARCHITECTURE.md) を参照してください。

## ライセンス

MIT
