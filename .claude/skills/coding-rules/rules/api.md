# API コーディングルール（Hono / TypeScript）

## アーキテクチャ

```
Routes層 → Usecase層 → Infrastructure層（Prisma / Storage）
```

シンプルなレイヤー構成。Repository Interface パターンは**使わない**。

## ディレクトリ構成

```
api/src/
├── index.ts              # エントリポイント（Hono app, cors, ルート登録）
├── routes/               # Routes層: HTTPハンドラ
│   ├── auth/index.ts     # 認証ルート（Better Auth）
│   └── {resource}/index.ts
├── lib/
│   ├── auth.ts           # Better Auth 設定
│   ├── prisma.ts         # Prisma Client インスタンス
│   ├── storage.ts        # MinIO / S3 操作
│   ├── utils.ts          # ユーティリティ
│   └── usecases/         # Usecase層: ビジネスロジック
│       └── {resource}/
│           └── {action}.ts
├── middleware/
│   └── auth.ts           # 認証ミドルウェア（Better Auth session 検証）
└── generated/            # Prisma 自動生成（編集禁止）
```

## Routes層 (`src/routes/`)

- `Hono` インスタンスをリソース単位で作成し、`export` する
- ルーターはリクエストの受け取り・バリデーション・レスポンス返却のみ担当
- **ビジネスロジックは Usecase に委譲する**
- 認証が必要なルートには `authMiddleware` を適用
- `c.get("user")` でセッションユーザーを取得

## Usecase層 (`src/lib/usecases/`)

- 関数ベース（クラスは使わない）
- ファイル名: `{kebab-case-action}.ts`（例: `get-images.ts`）
- 関数名: `{camelCaseAction}Usecase`（例: `getImagesUsecase`）
- Input/Output は `interface` で定義し、同ファイル内に置く
- **Usecase から別の Usecase を呼び出してはならない**
- Prisma Client や Storage を直接使ってよい

## Middleware (`src/middleware/`)

- `createMiddleware` (hono/factory) で型安全に作成
- `Variables` 型を export し、ルーターの型引数に渡す

## 命名規約

- ファイル名: ケバブケース（`get-images.ts`）
- 変数・関数: キャメルケース（`getImagesUsecase`）
- 型・インターフェース: パスカルケース（`GetImagesInput`）
- 定数: UPPER_SNAKE_CASE
- ルーター変数: `{resource}Router`（例: `imagesRouter`）

## 認証

- `/api/auth/*` は Better Auth が処理する（独自実装しない）
- それ以外の認証付きルートは `authMiddleware` を使う
- ユーザー情報は `c.get("user")` / `c.get("session")` で取得

## コード品質コマンド

CLAUDE.md の「開発コマンド」表を参照（`npm run check:api` / `npm run build:api`）。

---

## レビューチェックリスト

### Routes層
- [ ] ルーターがビジネスロジックを直接実装していないか（Usecase に委譲しているか）
- [ ] Prisma Client を直接使っていないか
- [ ] 認証が必要なルートに `authMiddleware` が適用されているか
- [ ] リクエストバリデーションが行われているか
- [ ] 適切な HTTP ステータスコードを返しているか

### Usecase層
- [ ] Input/Output が `interface` で定義されているか
- [ ] 別の Usecase を呼び出していないか
- [ ] 関数名が `{action}Usecase` のパターンに従っているか

### Middleware
- [ ] `createMiddleware` で作成されているか
- [ ] `Variables` 型が export されているか

### 共通
- [ ] 命名規則に従っているか（ファイル: ケバブケース、関数: キャメルケース、型: パスカルケース）
- [ ] `generated/` 配下のファイルを手動編集していないか
- [ ] 不要なコメント・デバッグコードが残っていないか
- [ ] 環境変数は `getEnv()` 経由で取得しているか
