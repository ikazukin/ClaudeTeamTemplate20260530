---
name: gh-cli
description: >
  GitHub CLI (gh) を使ったブランチ作成・PR作成・PRレビュー・CI確認などの
  Git ワークフロー全般の手順。「ブランチ作って」「PRを作って」「レビューして」
  「CIの結果確認して」と言われたときに使う。
user-invocable: true
---

# GitHub CLI (gh) ワークフロー

## ブランチ作成

```bash
# フィーチャーブランチ作成
git checkout -b feature/<feature-name>

# 命名規則
# feature/<機能名>     新機能
# fix/<バグ名>         バグ修正
# chore/<作業名>       設定・依存関係等
```

## コミット & プッシュ

```bash
git add <files>
git commit -m "<type>: <summary>"
git push -u origin <branch-name>
```

コミットメッセージの type: `feat` / `fix` / `chore` / `docs` / `refactor` / `test`

## PR 作成

```bash
gh pr create \
  --title "<簡潔なタイトル（70文字以内）>" \
  --body "$(cat <<'EOF'
## 概要
- 変更点を箇条書きで

## テスト方法
- [ ] 確認手順1
- [ ] 確認手順2
EOF
)"
```

## PR 確認・レビュー

```bash
# PR一覧
gh pr list

# PR詳細
gh pr view <pr-number>

# レビューコメント一覧
gh pr view <pr-number> --comments

# レビュー承認
gh pr review <pr-number> --approve

# レビューコメント（変更要求）
gh pr review <pr-number> --request-changes --body "<コメント>"
```

## CI / Checks 確認

```bash
# PR の checks 一覧
gh pr checks <pr-number>

# 最新の workflow 実行確認
gh run list --limit 5

# 特定の run の詳細
gh run view <run-id>

# ログ確認
gh run view <run-id> --log
```

## マージ

```bash
# Squash merge（推奨）
gh pr merge <pr-number> --squash --delete-branch

# Merge commit
gh pr merge <pr-number> --merge --delete-branch
```

## よくある失敗（Gotchas）

- **`gh` が認証切れ**: `gh auth status` で確認。切れていたら `gh auth login`
- **fork リポジトリへの push**: `git remote -v` で origin を確認
- **PR 作成前に push 忘れ**: `gh pr create` 前に必ず `git push` する
- **draft PR**: レビュー依頼前は `--draft` フラグを付ける

## 禁止パターン

- `git push --force` を main/master ブランチに対して実行する
- `--no-verify` でフックをスキップする（明示的な指示がない限り）
