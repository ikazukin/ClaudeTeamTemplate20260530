---
name: rest-design
description:
  このプロジェクトの REST API 設計ルール。
  エンドポイントのパス・HTTP メソッド・クエリパラメータ・ステータスコードの命名と構造を定める。
  API を新規追加・変更・レビューするときに必ず参照する。対象ドメインは主に api（Hono）だが、web / mobile が API を叩く側としても参照する。
---

# REST API 設計ルール

URI 設計・HTTP メソッド・ステータスコードのルール集。レイヤー構成・実装規約は `coding-rules/rules/api.md` を併読。

**適用範囲**: `/auth/*` を除く全エンドポイント（`/auth/*` は Better Auth 準拠 → §5）。

---

## 0. 大原則

| # | 原則 | 一言 |
|---|------|------|
| 1 | **基本フラット** | すべて `/resources/{id}` ベース |
| 2 | **必要な時だけ従属パスを追加** | 絞り込み一覧 or singleton |
| 3 | URI はリソース（名詞） | 動詞は HTTP メソッド |
| 4 | ネストは最大 4 階層 | 超えるならクエリへ |
| 5 | `me` を URI に入れない | 認可はサーバー側 |

---

## 1. リソース操作パターン

### 1-0. 設計の優先順位

```mermaid
flowchart TD
    A[新規エンドポイント] --> T{種別は?}
    T -- CRUD --> B{親に対して 0 or 1 件?}
    T -- ワンショット操作 --> AC["POST /resources/&#123;id&#125;/action §1-5"]
    B -- Yes --> S["singleton §1-3<br/>/parents/&#123;id&#125;/resource"]
    B -- No --> F[基本フラット §1-1]
    F --> L{一覧の絞り込み?}
    L -- Yes --> L1["クエリで絞る §1-2<br/>/resources?user_id=xxx"]
    L -- No --> DONE[完了]
```

**パスに親 ID が現れるのは singleton と action だけ**。それ以外は必ずフラット + クエリ。

### 1-1. 基本形（全リソース共通・フラット）

**すべて `/resources/{id}` をベースに**。親・所有者は URI ではなく **body** または **認証コンテキスト** で表す。

| 操作 | URI パターン | 例 |
|------|-------------|-----|
| 作成 | `POST /resources` | `POST /posts`, `POST /comments`（親は body） |
| 一覧 | `GET /resources` | `GET /posts`, `GET /shops` |
| 取得 | `GET /resources/{id}` | `GET /posts/{post_id}` |
| 更新 | `PATCH /resources/{id}` | `PATCH /posts/{post_id}` |
| 全置換 | `PUT /resources/{id}` | `PUT /posts/{post_id}` |
| 削除 | `DELETE /resources/{id}` | `DELETE /comments/{comment_id}` |

**作成時の親指定（body 例）**:

```http
POST /comments
Content-Type: application/json

{ "post_id": "abc123", "body": "美味しかった" }
```

> ID が決まれば所有者は復元できるので URI に入れない。所有権チェックはサーバー側（§3）。

### 1-2. 一覧の絞り込みはクエリで統一

**一覧の絞り込みはすべてクエリパラメータ**。従属パス（`/users/{id}/posts` のような入れ子）は使わない。迷いを消すためにルール化する。

| 良い | 悪い |
|------|------|
| `GET /posts?user_id=xxx` | `GET /users/{user_id}/posts` |
| `GET /comments?post_id=xxx` | `GET /posts/{post_id}/comments` |
| `GET /posts?shop_id=xxx&status=published` | `GET /shops/{shop_id}/posts?status=published` |

**理由**:
- **常に同じ形状**（`/resources?filter=value`）で複合条件も素直に書ける
- ネスト階層が深くなる問題（§2-2）を根本回避
- 「従属かフィルタか」の判断が不要（§1-0 フロー参照）

### 1-3. singleton（親の持ち物として操作）

**判定**: 親に対して **0 or 1 件しか存在しない** リソース。

singleton は **ID で識別せず**、親の持ち物として直接操作する（`/parents/{id}/resource` を URI の終端にする）。

| 操作 | URI パターン | 例 |
|------|-------------|-----|
| 作成 | `POST /parents/{id}/resource` | `POST /posts/{post_id}/settings` |
| 取得 | `GET /parents/{id}/resource` | `GET /posts/{post_id}/like`（200 or 404） |
| 全置換・冪等 upsert | `PUT /parents/{id}/resource` | `PUT /posts/{post_id}/like` |
| 更新 | `PATCH /parents/{id}/resource` | `PATCH /posts/{post_id}/settings` |
| 削除 | `DELETE /parents/{id}/resource` | `DELETE /posts/{post_id}/like` |

**典型例**:

| 親 | singleton 名 | 用途 |
|----|-------------|------|
| `posts/{id}` | `like` / `bookmark` | 自分の like / bookmark |
| `users/{id}` | `follow` / `profile` | 自分の follow / プロフィール |
| `repositories/{id}` | `readme` / `avatar` / `settings` | 付属情報 |

**ポイント**:
- toggle 系（like, follow）は **PUT + DELETE** で冪等に揃える（POST は冪等でない）
- URI に `me` も `{user_id}` も出さない（認証コンテキストから一意）

### 1-4. 一覧 + singleton の共存例（like）

同じ親に対して **一覧（クエリ）** と **singleton** は別リソースとして共存できる。

| URI | 意味 | 分類 |
|-----|------|------|
| `GET /likes?post_id=xxx` | 投稿についた全 like 一覧 | 一覧（§1-2） |
| `GET /posts/{post_id}/like` | 自分が like しているか | singleton（§1-3） |
| `PUT /posts/{post_id}/like` | 自分の like を存在させる | singleton |
| `DELETE /posts/{post_id}/like` | 自分の like を外す | singleton |

> 一覧はクエリ、singleton はパスで綺麗に分かれる。

### 1-5. アクション（CRUD に収まらないワンショット操作）

**リソース化しづらいワンショット操作** は `POST /resources/{id}/action` で表す。action 部分は動詞 OK。

| URI パターン | 用途 | 例 |
|-------------|------|-----|
| `POST /resources/{id}/action` | 特定 item に対する操作 | `POST /posts/{id}/publish`, `POST /users/{id}/activate`, `POST /contributions/{id}/run` |
| `POST /resources/action` | コレクション全体への操作 | `POST /posts/import`, `POST /users/invite` |

**使うのはこんな時**:

| ケース | 例 |
|--------|----|
| 状態遷移（PATCH で表現しづらい） | `POST /posts/{id}/publish`, `POST /orders/{id}/cancel` |
| 副作用を伴う操作 | `POST /notifications/{id}/resend`, `POST /jobs/{id}/retry` |
| リソース化してもクエリ価値がない | `POST /users/{id}/verify-email` |

**迷ったら CRUD 優先**:

| 判断 | 選択 |
|------|------|
| 状態を PATCH body で表せる | `PATCH /notifications/{id}` body `{read:true}` |
| 実行履歴として後で参照したい | リソース化: `POST /runs` body `{contribution_id:...}` |
| 上記に該当しない | アクション: `POST /resources/{id}/action` |

**ルール**:
- メソッドは基本 **POST**（冪等でないことが多い）。冪等なら `PUT` も可
- action 部分は **ケバブケース**（`verify-email`, `force-refresh`）
- 返り値は操作後のリソース（200）、または `204 No Content`

---

## 2. URI の書式

### 2-1. 名詞・動詞

| ルール | 例 |
|--------|-----|
| URI は名詞、動詞は HTTP メソッド | `POST /contributions/update` → `PATCH /contributions/{id}` |
| ワンショット操作はアクション（§1-5）| `POST /contributions/{id}/run` |
| 検索・ビュー切替はクエリ | `GET /shops/search?q=` → `GET /shops?q=` |
| 状態遷移は PATCH + ボディ（不可ならアクション）| `PATCH /notifications/{id}/read` → `PATCH /notifications/{id}` body `{read:true}` |

### 2-2. ネスト階層（最大 4）

```
/shops/{shop_id}/posts                                    OK（3）
/users/{user_id}/comments                                 OK（3）
/users/{user_id}/preferences/{shop_id}/{preference_type}  NG（5）
```

**5 階層以上になる時の回避**:

| 手段 | 例 |
|------|----|
| クエリ化 | `/preferences?shop_id=xxx&type=favorite` |
| ID 化してフラット | `/preferences/{preference_id}` |

### 2-3. 文字種・末尾

| 場所 | ルール | 例 |
|------|--------|-----|
| URL 全体 | 小文字のみ | `/Users` NG |
| 複合語パス | ケバブケース | `/password-reset-requests`, `/presigned-urls` |
| パスパラメータ / クエリキー | スネークケース | `{shop_id}`, `?sort_by=` |
| JSON キー | キャメルケース | レスポンス JSON に合わせる |
| 末尾スラッシュ | なし | `/posts/` NG |
| 拡張子 | なし | `/shops.geojson` NG → `?format=geojson` |

---

## 3. 認可（`me` を使わない）

URI に `/users/me`, `/me/*`, `.../likes/me` などの「自分」を**一切入れない**。すべて `{user_id}` or singleton（§1-3）。

**理由**: `me` は可変文脈（認証主体）を URI に混ぜる = 同じリソースに 2 つの URI ができる。

### 3-1. 認可のレイヤー分担

```mermaid
flowchart LR
    R[Request] --> P["Routes<br/>authMiddleware"]
    P -- "セッション無効" --> E401[401]
    P -- "OK: user/session" --> U["Usecase<br/>owner == user.id?"]
    U -- No --> E403[403]
    U -- Yes --> OK[処理実行]
```

| レイヤー | 責務 | NG |
|---------|------|-----|
| Routes | 認証（`authMiddleware` でセッション検証） → 401 | — |
| Usecase | 所有権・操作権限 → 403 | Router に `if user.id !== ownerId` を書く |
| Client | セッションから自分の user_id を取得して URL を組む | — |

### 3-2. パターン別の認可

| 種別 | パス例 | 認可 |
|------|--------|------|
| 公開一覧（他人の情報も見られる） | `GET /posts?user_id=xxx`, `GET /posts` | 認証不要 or 認証のみ |
| 個別操作（フラット） | `PATCH /posts/{id}`, `DELETE /comments/{id}` | owner 照合で 403 |
| singleton | `PUT /posts/{id}/like` | 認証主体で一意 |

---

## 4. HTTP メソッド

| メソッド | 用途 | 冪等 | 安全 | 代表ステータス |
|---------|------|------|------|----------------|
| `GET` | 取得 | ◯ | ◯ | 200 / 404 |
| `POST` | 新規作成／リソース化しづらい操作 | × | × | 201 / 202 / 200 |
| `PUT` | 完全置換／冪等 upsert | ◯ | × | 200 / 204 |
| `PATCH` | 部分更新 | △ | × | 200 / 204 |
| `DELETE` | 削除 | ◯ | × | 204 / 200 |

**使い分け**:

```mermaid
flowchart TD
    A[操作] --> B{何をする?}
    B -- 読み取り --> GET
    B -- 作成 --> C{ID は誰が決める?}
    B -- 更新 --> D{送るのは?}
    B -- 削除 --> DELETE
    B -- singleton トグル --> E[PUT / DELETE §1-3]
    C -- サーバー --> POST[POST /resources]
    C -- クライアント --> PUT[PUT /resources/&#123;id&#125;]
    D -- 変更分のみ --> PATCH
    D -- 全体置換 --> PUT2[PUT]
```

---

## 5. クエリパラメータ

### 5-1. 用途

| 目的 | 例 |
|------|----|
| フィルタ | `?shop_id=xxx`, `?status=published` |
| 検索 | `?q=...` |
| ビュー切替 | `?feed=timeline`, `?feed=popular` |
| 並び替え | `?sort=created_at&order=desc` or `?sort=-created_at` |
| ページング（オフセット） | `?page=1&limit=20` |
| ページング（カーソル） | `?cursor=abc&limit=20` |
| 射影／展開 | `?fields=id,name`, `?include=user,shop` |

### 5-2. 命名

| 種別 | ルール | 例 |
|------|--------|-----|
| キー | スネークケース | `?shop_id=`, `?created_after=` |
| 真偽値 | `true` / `false` | `?is_published=true` |
| 日付 | ISO 8601 | `?created_after=2026-04-22T00:00:00Z` |
| 複数値 | カンマ区切り | `?tags=ramen,tsukemen` |

### 5-3. ガードレール

| 観点 | ルール |
|------|--------|
| `limit` | デフォルト・最大を必ず定義（例: default 20 / max 100） |
| 未知のクエリ | 無視（400 にしない） |
| 必須クエリ欠落 | 400 ValidationError |

---

## 6. ステータスコード

### 6-1. 成功

| コード | 用途 |
|--------|------|
| `200 OK` | GET / PATCH / PUT / DELETE（ボディあり） |
| `201 Created` | POST で新規作成。`Location` ヘッダー推奨 |
| `202 Accepted` | 非同期ジョブ受付 |
| `204 No Content` | DELETE やボディ不要な更新 |

### 6-2. 失敗

| コード | 用途 |
|--------|------|
| `400 Bad Request` | 構文・型エラー |
| `401 Unauthorized` | 未認証 |
| `403 Forbidden` | 認証済み・権限なし |
| `404 Not Found` | リソース不在 |
| `409 Conflict` | 一意制約違反・状態遷移衝突 |
| `422 Unprocessable Entity` | 業務ルール違反（`ValidationError`） |
| `500 Internal Server Error` | 想定外 |

### 6-3. 選択フロー

```mermaid
flowchart TD
    A[エラー] --> B{認証OK?}
    B -- No --> E401[401]
    B -- Yes --> C{権限OK?}
    C -- No --> E403[403]
    C -- Yes --> D{リソース存在?}
    D -- No --> E404[404]
    D -- Yes --> E{入力 valid?}
    E -- 型/構文 NG --> E400[400]
    E -- 業務ルール NG --> E422[422]
    E -- 一意制約/状態衝突 --> E409[409]
    E -- OK --> OK[処理続行]
```

### 6-4. エラーボディ

| 観点 | ルール |
|------|--------|
| `detail` の言語 | 開発者向け英文 |
| UI 文言 | フロントで解釈 |
| スタックトレース | 返さない（500 はサーバーログに記録） |

---

## 7. 認証系（適用外）

| 範囲 | ルール |
|------|--------|
| `/auth/*` | [Better Auth](https://www.better-auth.com/) 仕様に準拠。本ルール適用外 |
| 既存 | `/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/google`, `/auth/password/update`, `/auth/password/reset/request`, `/auth/password/reset/confirm` 等を維持 |
| 新設 | Better Auth のパス命名に従う（動詞・単数形可） |
| `/auth` 以外 | 本ルール必須 |

---

## 8. レビューチェックリスト

| カテゴリ | チェック項目 |
|----------|-------------|
| **基本形** | [ ] 個別操作（作成/取得/更新/削除）が `/resources/{id}` フラットになっているか |
| | [ ] 親・所有者が URI ではなく body / 認証コンテキストで表されているか |
| **一覧** | [ ] 絞り込みが **クエリ** で表現されているか（従属パスを使っていないか §1-2） |
| **singleton** | [ ] 0 or 1 件のリソースが **親の持ち物として** `/parents/{id}/resource` になっているか（§1-3） |
| | [ ] トグル系が PUT + DELETE で冪等か |
| **アクション** | [ ] CRUD で表せない場合のみ `POST /resources/{id}/action` を使っているか（§1-5） |
| | [ ] action 部分がケバブケースか |
| **パス** | [ ] 動詞が含まれていないか（`search`, `update`, `run`, `read` など） |
| | [ ] ネストが 4 階層以内か |
| | [ ] `me` / `/users/me` を使っていないか（§3） |
| | [ ] 小文字 + ケバブ／スネークの使い分けが正しいか |
| | [ ] 末尾スラッシュ・拡張子が無いか |
| **メソッド** | [ ] 取得=GET / 部分更新=PATCH / 全置換=PUT / 削除=DELETE / 作成=POST |
| **認可** | [ ] 認証（セッション検証）が `authMiddleware` で行われ 401 を返すか |
| | [ ] 所有権判定が Usecase で行われ 403 か |
| | [ ] Router に所有権ロジックが漏れていないか |
| **クエリ** | [ ] フィルタ・検索・ビュー切替がクエリで表現されているか |
| | [ ] `limit` のデフォルト・上限が定義されているか |
| | [ ] 命名がスネークケースか |
| **ステータス** | [ ] 作成=201 / 削除=204 / 取得=200 を返すか |
| | [ ] 業務ルール違反=422 / 一意制約違反=409 で分かれているか |
| | [ ] 500 時に内部詳細をレスポンスに載せていないか |
| **一貫性** | [ ] 既存エンドポイントの命名パターンと整合しているか |
