---
name: dotenv
description: >
  web / api / python に環境変数を追加・削除する際の統一手順。
  .env.local.template / GitHub Actions の deploy workflow を同時に更新し、
  最後にユーザーへ GitHub Environments Secrets への登録を促す。
  「env 追加」「環境変数追加」「secret 追加」「.env に足して」などと言われたら使う。
---

# 環境変数の追加・削除フロー

環境変数を触るときに修正が必要な箇所は分散している（ローカル用テンプレート、deploy workflow × 2）。
ズレが出ると本番だけ落ちる・secret がビルドに届かない等の事故になるので、**必ずこの手順でまとめて更新する**。

秘匿の実値を Claude がリポジトリ内ファイルに書き込むことはしない。値は最後にユーザーに GitHub Environments へ登録してもらう。

---

## 1. ヒアリング（不足情報があれば先に確認）

- **対象ドメイン**: `api` / `web` / `python` のどれか
- **変数名**: `UPPER_SNAKE_CASE`
- **用途**: 何に使うか（ログ出力やドキュメント用）
- **ローカルのデフォルト値**: `.env.local.template` に入れる値（空でも可）

---

## 2. 編集対象と手順

### api

| ファイル | 何をする |
|---|---|
| `api/.env.local.template` | `{NAME}=` を追加（値は空またはローカル用デフォルト） |
| `.github/workflows/deploy-production.yml` | `deploy-api` ジョブの `Create api/.env` ステップの heredoc に追加 |
| `.github/workflows/deploy-staging.yml` | 同上 |

#### api workflow の編集箇所

`deploy-api` ジョブの `Create api/.env` ステップの heredoc に行を追加する:

```yaml
- name: Create api/.env
  run: |
    cat <<EOF > api.env
    DATABASE_URL=${{ secrets.DATABASE_URL }}
    ...
    NEW_VAR=${{ secrets.NEW_VAR }}              # <- ここに追加
    EOF
    sed -i 's/^[[:space:]]*//' api.env
```

**production / staging 両方のファイルに同じ変更を入れる。**

### web

| ファイル | 何をする |
|---|---|
| `web/.env.local.template` | `{NAME}=` を追加（値は空またはローカル用デフォルト） |
| `.github/workflows/deploy-production.yml` | `deploy-web` ジョブの `Create web/.env` ステップの heredoc に追加 |
| `.github/workflows/deploy-staging.yml` | 同上 |

#### web workflow の編集箇所

`deploy-web` ジョブの `Create web/.env` ステップの heredoc に行を追加する:

```yaml
- name: Create web/.env
  run: |
    cat <<EOF > web.env
    NEXT_PUBLIC_API_BASE_URL=${{ secrets.NEXT_PUBLIC_API_BASE_URL }}
    API_BASE_URL=${{ secrets.API_BASE_URL }}
    NEW_VAR=${{ secrets.NEW_VAR }}              # <- ここに追加
    EOF
    sed -i 's/^[[:space:]]*//' web.env
```

**production / staging 両方のファイルに同じ変更を入れる。**

### python

| ファイル | 何をする |
|---|---|
| `.github/workflows/deploy-production.yml` | `deploy-python` ジョブの `Create python/.env` ステップの heredoc に追加 |
| `.github/workflows/deploy-staging.yml` | 同上 |

python にはローカル用テンプレートがないため、workflow の更新のみ。

---

## 3. ユーザーへの依頼メッセージ（必須）

Claude は GitHub Secrets を自動登録しない。ファイル編集が終わったら**必ず**以下を提示してユーザーにアクションを促す:

```
ファイル更新が完了しました。次は GitHub 側で secret 登録をお願いします:

  リポジトリ Settings -> Environments ->
    - {domain}-production の Secrets に `{NAME}` を追加
    - {domain}-staging    の Secrets に `{NAME}` を追加

両方登録しないと該当環境の deploy workflow が落ちます。
登録後、次の push（または workflow_dispatch）で deploy に反映されます。
```

- `{domain}` は `api` / `web` / `python`
- staging と production は **同じ変数名・別の値** を登録する

---

## 4. 削除する場合

追加の逆順で対応する:

1. `*.env.local.template` から該当行を削除
2. `deploy-production.yml` / `deploy-staging.yml` の heredoc から該当行を削除
3. ユーザーに以下を依頼:

   ```
   GitHub 側の secret も削除をお願いします:

     リポジトリ Settings -> Environments ->
       - {domain}-production の Secrets から `{NAME}` を削除
       - {domain}-staging    の Secrets から `{NAME}` を削除
   ```

---

## 5. 最後のセルフチェック

提出前に以下を確認:

- [ ] `.env.local.template` を更新した（対象ドメインにテンプレートがある場合）
- [ ] production / staging の **両方** の workflow を更新した
- [ ] 秘匿の実値をリポジトリ内ファイルに書き込んでいない（`.env.local.template` は空 or ローカル用デフォルトのみ）
- [ ] ユーザーに GitHub Environments Secrets 登録の依頼メッセージを出した

---

## 6. GitHub の構成（参考）

### Repository secrets（インフラ・SSH）

| シークレット名 | 用途 |
|---|---|
| `PROD_REMOTE_HOST` | 本番サーバーホスト |
| `PROD_REMOTE_USER` | 本番サーバーユーザー |
| `PROD_SSH_PRIVATE_KEY` | 本番 SSH 秘密鍵 |
| `STAGING_REMOTE_HOST` | ステージングサーバーホスト |
| `STAGING_REMOTE_USER` | ステージングサーバーユーザー |
| `STAGING_SSH_PRIVATE_KEY` | ステージング SSH 秘密鍵 |

### GitHub Environments（アプリ環境変数）

| Environment 名 | 現在の secrets |
|---|---|
| `api-production` | `DATABASE_URL`, `S3_STORAGE_URL`, `S3_PUBLIC_URL`, `S3_REGION`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `TRUSTED_ORIGINS`, `PORT` |
| `api-staging` | 同上 |
| `web-production` | `NEXT_PUBLIC_API_BASE_URL`, `API_BASE_URL` |
| `web-staging` | 同上 |
| `python-production` | `DATABASE_URL` |
| `python-staging` | `DATABASE_URL` |

---

## 7. 関連ファイル

| ファイル | 役割 |
|---------|------|
| `api/.env.local.template` | api ローカル開発テンプレート |
| `web/.env.local.template` | web ローカル開発テンプレート |
| `.github/workflows/deploy-production.yml` | 本番デプロイ（.env 生成 + SCP + deploy） |
| `.github/workflows/deploy-staging.yml` | ステージングデプロイ（同上） |
| `infrastructure/docker-compose.yml` | docker-compose（`env_file: ../{domain}/.env`） |
| `.gitignore` | `.env` / `.env.prod` / `.env.staging` 等を除外 |
