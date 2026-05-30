# AGENTS.md

このファイルは、Claude Code (claude.ai/code) がこのリポジトリで作業する際のガイダンスを提供します。

---

## リポジトリ概要

Next.js + Hono + Prisma + Better Auth + PostgreSQL + MinIO (RustFS) + TypeScript のフルスタックテンプレート。
フロントエンド（Next.js App Router）とバックエンド（Hono API）を分離した構成の**モノレポ**です。

```
/
├── web/           # Next.js フロントエンド
├── api/           # Hono API バックエンド (Prisma + Better Auth)
├── mobile/        # React Native モバイルアプリ
├── python/        # バッチ処理
├── infrastructure/ # Docker Compose, setup scripts
├── docs/
│   └── features/  # 計画書（Planner作成・Generator/Evaluator参照）
└── .devcontainer/ # Docker開発環境 (app + postgres + rustfs)
```

### インフラ構成
- **認証**: Better Auth — `api/src/lib/auth.ts`
- **DB**: PostgreSQL (Prisma ORM)
- **ストレージ**: MinIO / RustFS（S3互換）

---

## 開発フロー全体像

メインエージェントはユーザーの要求を受けたら、以下のステップで進める。

```
[メインエージェント]
    │
    ▼ STEP 1. 要求内容を判定
    │   要求が曖昧 → `interview` スキルで要件を固める
    │   要求が明確 → そのまま STEP 2 へ
    │
    ▼ STEP 2. モード判定
    │   修正規模・影響範囲から「通常モード」か「PGE モード」かを決定し、
    │   1 行で理由とともにユーザーに伝えて確認を取る
    │
    ▼ STEP 3. 実行（モード別 — 詳細は下記）
    │   - 通常モード   → メインが直接実装
    │   - PGE モード   → planner → generator → evaluator
    │
    ▼ STEP 4. 完了報告
```

---

## STEP 1: 要求内容を判定

以下いずれかに当てはまる場合は `interview` スキルを起動してユーザーに質問し、要件を固めてから STEP 2 に進む。

- 対象ドメイン（api / web / mobile）が不明
- 機能の入出力・受け入れ条件が曖昧
- UI / UX の挙動が決まっていない
- 既存機能との関係・影響範囲が不明
- 非機能要件（権限・性能・セキュリティ）に判断が必要

要求が明確であれば、そのまま STEP 2 に進む。

---

## STEP 2: モード判定

修正規模・影響範囲から判定する。デフォルトは **通常モード**。迷ったら通常モード。

### 該当例

| | 通常モード（デフォルト） | PGE モード |
|---|---|---|
| **規模** | 単一ファイル〜数ファイル | 複数ファイル・複数レイヤー |
| **対象ドメイン** | 単一（api / web / mobile のどれか 1 つ） | 複数横断（例: api + web + mobile） |
| **典型例** | • リネーム・タイポ修正<br>• 既存パターンに沿ったフィールド追加<br>• 特定の dead code 削除<br>• 既存 API への 1 パラメータ追加<br>• ドキュメント / コメント更新<br>• 原因が明確な既知バグの修正<br>• フロントの API 追従（機械的な書き換え） | • 新機能の追加（仕様策定が必要）<br>• 設計判断・受け入れ基準の整理が必要<br>• 影響範囲が広く要件漏れリスクが高い<br>• 認可方針・非機能要件の決定を含む<br>• 複数の usecase / レイヤーを同時に変更 |

### 判定の伝え方

「**判定したモード**」と「**理由**」を 1 行で伝え、最後に **「このまま進めて OK ですか？」** と確認する。

**例 1**:
> シンプルな型追加 1 ファイルなので **通常モード** で進めます。OK ですか？（PGE が良ければ言ってください）

**例 2**:
> 3 レイヤー（api / mobile / web）にまたがる新機能なので **PGE モード** で進めます。OK ですか？（通常モードが良ければ言ってください）

### ユーザーの応答パターン

| 応答 | 動作 |
|------|------|
| 「OK」「はい」「そのまま」「進めて」 | 判定したモードで進む |
| 「通常で」「普通で」 | 通常モードに切替 |
| 「PGE で」「ちゃんと計画立てて」 | PGE モードに切替 |

---

## STEP 3a: 通常モードの進め方

```
[メインエージェント]
    │
    ▼ メインが直接 Read / Edit / Write で実装
    │   （調査が必要なら `Explore` だけ呼んでよい）
    │
    ▼ lint / format / build を自分で実行
    │   （`npm run check:api` / `check:web` 等）
    │
    ▼ 完了報告（簡潔に）
```

### ルール
1. 計画書は作らない。
2. `planner` / `generator` / `evaluator` を **呼び出さない**。
3. 通常モードで進めている途中、影響範囲が想定より大きく PGE が妥当だと判明したら、その時点でユーザーに切替を提案してよい。

---

## STEP 3b: PGE モードの進め方

メインエージェントはオーケストレーターとして、以下3つのサブエージェントを順次起動する。各サブエージェントは対象（`api` / `web` / `mobile`）に応じて `.claude/skills/` の該当スキルを自分で読み込む。

| サブエージェント | 役割 |
|---|---|
| **planner**   | 仕様整理・実装計画・受け入れ基準の策定（コードは書かない） |
| **generator** | 失敗するテストを書く → テストが通るまで実装をループ（TDD を内部で完結） |
| **evaluator** | 要件漏れ確認・テスト実行・コーディングルール適合・セキュリティチェック |

```
[メインエージェント]
    │
    ▼ ① 対象（api/web/mobile）と確定した要求を渡して起動
[planner] ─── 計画書を `docs/features/{YYYY-MM-DD}-{target}-{feature}.md` に書き込み、パスを返す
    │
    ▼ ② 計画書パスを渡して起動
[generator] ─ 計画書を読む → テスト作成 → 実装 → lint/format → テスト実行ループ → 変更ファイル一覧を返す
    │
    ▼ ③ 計画書パス + 変更ファイル一覧を渡して起動
[evaluator] ─ 評価結果
    │
    ├─ 承認 → 完了
    │
    └─ 差し戻し（指摘リスト）
           │
           ▼ ④ 指摘リストを渡して [generator] 再起動 → 再度 [evaluator] へ
           │
           └─ 承認が出るまで ③〜④ を繰り返す
```

### ルール
1. メインエージェントはサブエージェント起動時に必ず**対象（`api` / `web` / `mobile`）**を明示する。
2. `planner` の出力は `docs/features/` 配下の Markdown ファイル。メインエージェントはそのパスを `generator` / `evaluator` への入力として渡す。計画変更が必要になった場合は `planner` に同ファイルを更新させる。
3. `evaluator` は自分で修正しない。差し戻しが来たら**メインエージェントが** `generator` を再起動する。
4. `evaluator` の承認が出るまでマージ・コミットの指示は出さない。

各エージェントの詳細は `.claude/agents/{planner,generator,evaluator}.md` を参照。

---

## 開発コマンド

ルートの `package.json` に主要コマンドをまとめている。コンテナ未起動の場合は自動で起動する。
**Claude Code は DevContainer の外で起動している。** コマンドはすべてルートの npm scripts 経由で実行すること。

### サーバー起動

| コマンド | 説明 |
|---------|------|
| `npm run server` | API + Web の開発サーバーを並行起動 |

### コード品質

| コマンド | 説明 |
|---------|------|
| `npm run lint:api` | API: Biome で lint |
| `npm run lint:web` | Web: Biome で lint |
| `npm run check:api` | API: Biome で lint + format（自動修正あり） |
| `npm run check:web` | Web: Biome で lint + format（自動修正あり） |
| `npm run build:api` | API: ビルド |
| `npm run build:web` | Web: Next.js のプロダクションビルド |

### データベース

| コマンド | 説明 |
|---------|------|
| `npm run db:migrate` | Prisma マイグレーション適用 |
| `npm run db:generate` | Prisma Client 生成 |

### Mobile（コンテナ外で直接実行）

```bash
cd mobile && npm run ios      # iOS シミュレーター
cd mobile && npm run android  # Android エミュレーター
```

---
