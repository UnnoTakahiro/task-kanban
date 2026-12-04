# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## 概要
タスク管理カンバン。タスクの追加・編集・削除・一覧表示とステータス管理（Todo / In Progress / Done）ができる。
Next.js + Supabaseで構築し、Vercelにデプロイする。

## 技術スタック
- Next.js (App Router)
- TypeScript
- Supabase (データベース)
- Vitest + Testing Library (テスト)
- Vercel (デプロイ)

## ディレクトリ構成

```
task-kanban/
├── src/
│   └── app/               # App Router のルート
│       ├── layout.tsx     # ルートレイアウト
│       ├── page.tsx       # トップページ
│       ├── globals.css    # グローバルスタイル（Tailwind v4 のテーマ変数）
│       └── favicon.ico
├── __tests__/             # Vitest のテスト（例: page.test.tsx）
├── public/                # 静的ファイル（画像・SVG など）
├── next.config.ts         # Next.js 設定
├── vitest.config.mts      # Vitest 設定
├── eslint.config.mjs      # ESLint 設定（flat config）
├── tsconfig.json          # TypeScript 設定（パスエイリアス `@/*` → `./src/*`）
├── AGENTS.md              # エージェント向け注意事項（next dev が自動生成）
└── CLAUDE.md
```

## 開発コマンド

```bash
npm run dev        # 開発サーバー（http://localhost:3000）
npm run build      # 本番ビルド
npm run lint       # ESLint（flat config: eslint.config.mjs）
npx tsc --noEmit   # 型チェック（専用スクリプトなし）

npm test           # Vitest（watch モード）
npm run test:run   # Vitest を1回だけ実行（CI 向け）
npx vitest run __tests__/page.test.tsx      # 単一ファイル
npx vitest run -t "見出しが表示される"       # テスト名で絞り込み
```

## コーディングルール
- 変更後は必ず'npm test'でテストが通ることを確認してください
- 変更は1つの関心事に絞り、小さい単位で行ってください
- 指示された範囲以外のコードを変更しないでください

## コーディング規約
- コンポーネントは関数コンポーネントで記述してください
- 変数名・関数名はキャメルケースで書いてください
- コミットメッセージは日本語で書いてください

## テストルール
- 網羅性: 正常系・異常系・境界値を検討してください
- 可読性: テスト名に条件と期待する結果を明示してください
- 保守性: 実装の内部構造ではなくユーザーから見た振る舞いをテストしてください
- 独立性: テスト間で状態を共有しないでください
- 状態遷移: 画面遷移の順方向・逆方向を検証してください
- モック方針: 外部依存のみモック化してください

## 禁止事項
- console.logを本番コードに残さないでください
- 既存のテストを削除しないでください
- any型を使用しないでください

## MCP活用ルール
- Next.js・Supabase・vitestなどの最新仕様はContext7を使って公式ドキュメントを確認してください
