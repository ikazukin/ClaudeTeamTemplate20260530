# Mobile コーディングルール（React Native / Expo）

## 技術スタック
- React Native ^0.83, Expo ^55
- Expo Router（ファイルベースルーティング）
- NativeWind（Tailwind CSS for React Native）
- TypeScript

## ディレクトリ構成
```
mobile/
├── app/              # Expo Routerのページ（ファイル = ルート）
├── components/
│   ├── ui/           # 汎用UIコンポーネント
│   ├── layout/       # Header, MobileNav, PageLayout
│   └── [page-name]/  # ページ固有コンポーネント
├── types/            # 共通型定義
├── lib/
│   ├── fetch/        # API呼び出し関数
│   └── utils/
├── hooks/            # カスタムフック
└── constants/
```

## 命名規則
- コンポーネント・ファイル名: PascalCase（例: `LoadingSpinner.tsx`）
- 関数・変数: camelCase
- 型・インターフェース: PascalCase
- 定数: UPPER_SNAKE_CASE

## コンポーネント規則
- スタイリングは **NativeWind (className)** を使用。`StyleSheet` は原則使わない
- 汎用コンポーネント → `components/ui/`
- ページ固有 → `components/[page-name]/`
- レイアウト → `components/layout/`

## API呼び出し
- fetch関数は `lib/fetch/` に配置
- 型は `types/` ディレクトリに定義
- API URL は環境変数 `EXPO_PUBLIC_IEKEI_API_URL` から取得

## ルーティング
- 画面遷移は `expo-router` の `Link` / `router.push` を使用
- レイアウトは `_layout.tsx` で定義

---

## レビューチェックリスト

### コンポーネント
- [ ] `StyleSheet` ではなく NativeWind（`className`）を使っているか
- [ ] コンポーネントの配置場所が正しいか（`ui/` / `layout/` / `[page-name]/`）
- [ ] コンポーネント名・ファイル名が PascalCase か

### API・型
- [ ] API呼び出しが `lib/fetch/` に配置されているか
- [ ] 型が `types/` ディレクトリに定義されているか
- [ ] API URL を直書きしていないか（`EXPO_PUBLIC_IEKEI_API_URL` を使っているか）

### ルーティング
- [ ] 画面遷移に `expo-router` を使っているか

### 共通
- [ ] 命名規則に従っているか（関数・変数: camelCase、定数: UPPER_SNAKE_CASE）
- [ ] 不要なコメント・デバッグコードが残っていないか
