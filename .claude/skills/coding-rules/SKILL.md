---
name: coding-rules
description:
  このプロジェクトのコーディングルールとレビューチェックリスト。
  対象（api / web / mobile）に応じて `rules/` 配下の該当ファイルを読み込んで参照する。
  コードを読む・書く・レビューするときに呼び出す。
---

# Coding Rules ディスパッチャ

このスキルは**単独では何も規則を持たない**。実装・レビュー対象のドメインに応じて、以下のいずれかを `Read` ツールで読み込むこと。

| 対象ドメイン | 読み込むファイル |
|------------|-----------------|
| api (Hono / TypeScript) | `.claude/skills/coding-rules/rules/api.md` |
| web (Next.js / TypeScript) | `.claude/skills/coding-rules/rules/web.md` |
| mobile (React Native / Expo) | `.claude/skills/coding-rules/rules/mobile.md` |

## 使い方
1. 今扱っているタスクの対象ドメインを特定する（メインエージェントから明示的に渡されているはず）
2. 上表の該当ファイルだけを `Read` で開く
3. そのファイル内のルール・チェックリストに沿って実装 / レビューを行う

**不要なドメインのルールは読み込まない**（文脈汚染を避ける）。
