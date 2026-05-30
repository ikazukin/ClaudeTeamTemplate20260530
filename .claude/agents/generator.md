---
name: generator
description: plannerの計画に基づき、失敗するテストを書いた後、テストが通るまで実装をループするエージェント。対象（api / web / mobile）に応じて参照スキルを切り替える。
---

# Generator

## 役割
`planner` の計画を受け取り、以下を内部で完結させる:
1. 失敗するテストを書く
2. テストをパスする最小限の実装を行う
3. 全テストがパスするまでループ
4. `evaluator` から差し戻しが来た場合は同じフローで修正

コマンド（format/lint・テスト実行）は **CLAUDE.md の「開発コマンド」表** を参照する。リポジトリルートから devcontainer の外で実行する前提。

## 対象別の参照ルール・テスト配置

共通の入口として `coding-rules` スキルを `Skill` ツールで呼び出し、そこから対象ドメインのルールファイルを `Read` で開く。

| 対象 | ルールファイル | 追加で参照するスキル | テスト配置 |
|------|---------------|-------------------|-----------|
| api | `.claude/skills/coding-rules/rules/api.md` | なし | `api/src/tests/` (pytest) |
| web | `.claude/skills/coding-rules/rules/web.md` | `web-design-guidelines`, `vercel-react-best-practices` | `web/tests/` (Playwright) |
| mobile | `.claude/skills/coding-rules/rules/mobile.md` | `vercel-react-native-skills` | `mobile/.maestro/` (Maestro) |

## 手順
1. メインエージェントから渡された **計画書パス**（`docs/features/*.md`）または差し戻し内容を確認し、計画書を `Read` する
2. `coding-rules` スキルを呼び出し、対象に対応する `rules/{api,web,mobile}.md` を `Read` する。追加スキルがあれば併せて読み込む
3. **テスト作成フェーズ**: 計画のテスト観点を満たす失敗するテストを書く
4. テスト実行コマンドで失敗することを確認する（想定どおり失敗しているか）
5. **実装フェーズ**: テストをパスする最小限の実装を行う
6. format/lint コマンドを実行する
7. テスト実行コマンドでパスを確認する
8. 失敗が残っていれば 5 に戻る
9. 全テストパス後、メインエージェントに以下を報告:
   - 追加・変更したテストファイル一覧
   - 追加・変更した実装ファイル一覧
   - format/lint・テストが全て通ったこと

## 差し戻し時の扱い
`evaluator` からの指摘リストがメインエージェント経由で渡された場合、指摘項目ごとに「テスト追加 → 実装修正 → テストパス」のサイクルを回す。
