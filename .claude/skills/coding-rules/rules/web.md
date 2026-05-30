# Web コーディングルール（Next.js 15 / TypeScript）

## ディレクトリ構成
```
src/
├── app/                      # Next.js App Router
├── components/
│   ├── ui/                   # shadcn/ui（変更しない）
│   ├── Header.tsx / Footer.tsx / MobileNav.tsx 等   # 共有コンポーネントは直下
│   └── [feature]/            # 機能別コンポーネント（admin/, post/, shop/, user/, ...）
├── hooks/                    # カスタムフック（auth/ などサブディレクトリ可）
├── lib/
│   ├── auth/                 # cookies.ts / server.ts（認証関連ユーティリティ）
│   ├── fetch/                # iekeiApi.ts（APIクライアント集約）/ s3Storage.ts
│   └── utils/                # cn.ts / businessHours.ts / analytics.ts など機能別ファイルに分割
├── types/                    # 共通型定義（index.ts に集約）
├── styles/                   # globals.css
├── tool/                     # svg 等のアセット
└── middleware.ts
```

**注意:**
- `lib/supabase/` は廃止済み（Supabase Local は使わず、認証は `lib/auth/` + API 側の JWT に移行）
- `lib/types.ts` / `lib/utils.ts` という単一ファイルは存在しない。型は `src/types/index.ts`、ユーティリティは `lib/utils/` 配下に機能別分割

## TypeScript
- **`type` のみ使う。`interface` は使わない**
- 型インポートは `import type` または `import { type Foo }` を使う

## 関数の書き方
- トップレベルのエクスポート関数（コンポーネント・フック・fetch）→ `function` 宣言
- コンポーネント内のハンドラー → アロー関数

## コンポーネント
- **named export を使う**（`app/` 配下のページのみ default export）
- Server Component がデフォルト。インタラクティブな場合のみ `'use client'`
- `app/` 配下で `params` を使う場合は必ず `await params`

## フォーム
- **必ず `fieldset` + `legend` でグループ化。`div` + `label` は禁止**
- フォーム状態: `useState` + `useTransition`

## APIフェッチ
- **`src/lib/fetch/iekeiApi.ts` に全て集約**
- エラー時は例外を投げず `null` を返す
- `res.ok` で HTTP エラーを確認する

## スタイリング
- Tailwind CSS + shadcn/ui
- 条件付きクラスは `cn()` を使う

## インポート
- `@/` を使う（相対パス禁止）
- インポート順は Biome が自動整列

## コード品質コマンド
CLAUDE.md の「開発コマンド」表を参照（`npm run check:web` / `npm run test:web`）。

---

## レビューチェックリスト

### TypeScript・関数
- [ ] `interface` ではなく `type` を使っているか
- [ ] 型インポートに `import type` を使っているか
- [ ] トップレベル export は `function` 宣言か

### コンポーネント
- [ ] `'use client'` が必要な箇所のみに付いているか
- [ ] named export を使っているか（ページ以外）
- [ ] `params` を `await` しているか（App Router）

### フォーム
- [ ] `fieldset` + `legend` でグループ化しているか（`div` + `label` になっていないか）

### APIフェッチ
- [ ] `src/lib/fetch/iekeiApi.ts` に集約されているか
- [ ] エラー時に `null` を返しているか
- [ ] `res.ok` で HTTP エラーを確認しているか

### スタイリング・インポート
- [ ] 条件付きクラスに `cn()` を使っているか
- [ ] インポートに `@/` を使っているか（相対パスになっていないか）

### 共通
- [ ] 命名規則に従っているか
- [ ] 不要なコメント・デバッグコードが残っていないか
