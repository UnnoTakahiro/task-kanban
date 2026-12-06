# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## 言語設定

- ユーザーとの会話（回答、質問、作業の説明、完了報告、エラーの解説）は、すべて日本語で行う。
- 計画やTodoリストも日本語で書く。
- コードのコメントとコミットメッセージは日本語で書く。
- 変数名、関数名、ファイル名は英語にする。
- コマンドやエラーメッセージの原文は翻訳せず、必要に応じて日本語で解説を添える。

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
│   ├── app/               # App Router のルート
│   │   ├── layout.tsx     # ルートレイアウト
│   │   ├── page.tsx       # トップページ
│   │   ├── globals.css    # グローバルスタイル（Tailwind v4 のテーマ変数）
│   │   └── favicon.ico
│   ├── components/        # クライアントコンポーネント
│   │   ├── TaskBoard.tsx  # カンバン本体（一覧取得・追加・更新・削除と状態管理）
│   │   ├── TaskCard.tsx   # タスク1件の表示と編集モード切り替え
│   │   ├── TaskForm.tsx   # 追加・編集共通のフォーム（入力チェック付き）
│   │   └── ConfirmDialog.tsx # 削除前の確認ダイアログ（role="alertdialog"）
│   ├── lib/
│   │   ├── supabase.ts    # Supabase クライアント生成と接続チェック
│   │   ├── database.types.ts # Supabase MCP で生成した DB の型（手で編集しない）
│   │   └── tasks.ts       # タスクの型・ステータス定義・入力チェック・CRUD 関数
│   └── instrumentation.ts # サーバー起動時フック（Supabase 接続チェック）
├── __tests__/             # Vitest のテスト（例: page.test.tsx, TaskBoard.test.tsx）
│   └── helpers/fakeSupabase.ts # テスト用のインメモリ Supabase（tasks テーブルのみ）
├── public/                # 静的ファイル（画像・SVG など）
├── .env.example           # 環境変数のテンプレート（コミット対象）
├── .mcp.json              # MCP サーバー設定（Supabase MCP）
├── next.config.ts         # Next.js 設定
├── vitest.config.mts      # Vitest 設定
├── eslint.config.mjs      # ESLint 設定（flat config）
├── tsconfig.json          # TypeScript 設定（パスエイリアス `@/*` → `./src/*`）
├── AGENTS.md              # エージェント向け注意事項（next dev が自動生成）
└── CLAUDE.md
```

## Supabase 接続設定

### 環境変数
`.env.example` を `.env.local` にコピーして値を設定する（`.env*` は `.gitignore` 対象で、`.env.example` のみ例外としてコミットする）。

| 変数名 | 内容 |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | プロジェクトの API URL（`https://<project-ref>.supabase.co`） |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable キー（`sb_publishable_...`）。旧 anon キーではなくこちらを使う |

- `NEXT_PUBLIC_` 付きの変数はブラウザに公開される。secret キー（`sb_secret_...`）や service_role キーは絶対にこの名前で置かない。
- 値は Supabase MCP の `get_project_url` / `get_publishable_keys` で確認できる。
- Vercel にデプロイする際は、同じ2つの変数を Vercel の環境変数にも設定する。

### クライアント（`src/lib/supabase.ts`）
- Supabase クライアントは `createSupabaseClient()` で生成する。`createClient` を各所で直接呼ばない。
- 戻り値は `SupabaseClient<Database>` で、テーブル名やカラムが型チェックされる。
- 環境変数が未設定の場合は例外を投げる（エラーメッセージで設定方法を案内）。
- 使用パッケージは `@supabase/supabase-js` のみ（`@supabase/ssr` は未導入）。Cookie ベースの認証などが必要になったら導入を検討する。

### 起動時の接続チェック（`src/instrumentation.ts`）
- Next.js の `register()` フックで、サーバー起動時（Node.js ランタイムのみ）に `checkSupabaseConnection()` を1回実行する。
- 失敗時のみ `console.error` で `[Supabase] 接続に失敗しました: ...` を出力する。`npm run dev` のログにこれが出たら `.env.local` の値を確認する。
- 接続チェックは存在しないテーブル `__connection_check__` を問い合わせ、PostgREST のエラーコード `PGRST205`（テーブル未存在）が返れば「キーが有効で DB まで到達できた」とみなして成功扱いにする。テーブルが1つもない段階でも検証できるようにするための仕組み。

### tasks テーブル
| カラム | 型 | 備考 |
| --- | --- | --- |
| `id` | uuid | 主キー。`gen_random_uuid()` |
| `title` | text | 必須。前後の空白を除いて1〜100文字（CHECK 制約） |
| `description` | text | 既定値 `''`。1000文字以内（CHECK 制約） |
| `status` | text | `todo` / `in_progress` / `done`（CHECK 制約）。既定値 `todo` |
| `created_at` | timestamptz | 既定値 `now()`。一覧はこの昇順で表示する |
| `updated_at` | timestamptz | トリガー `tasks_set_updated_at` で更新時に自動設定 |

- 文字数の上限は `src/lib/tasks.ts` の `titleMaxLength` / `descriptionMaxLength` と DB の CHECK 制約で二重に持っている。変えるときは両方を合わせる。
- RLS は有効だが、認証がまだないため anon / authenticated に select・insert・update・delete をすべて許可している（ユーザー承認済みの暫定措置）。publishable キーを知っていれば誰でも書き換えられるので、認証を入れたらポリシーを絞る。
- このプロジェクトでは public スキーマに作ったテーブルに API ロール（anon / authenticated）の権限が自動で付かない。新しいテーブルを作ったら RLS ポリシーとは別に `grant select, insert, update, delete on table ... to anon, authenticated;` が必要（付け忘れると `permission denied for table` になる）。
- スキーマを変えたら `generate_typescript_types` で型を作り直し、`src/lib/database.types.ts` を上書きする。

### 画面の構成
- トップページ（Server Component）がクライアントコンポーネント `TaskBoard` を描画し、`TaskBoard` がブラウザから supabase-js で直接 CRUD を行う（Server Actions は使っていない）。
- 操作が成功したら、再取得せずローカルの state を更新して一覧に反映する。失敗時は `role="alert"` でエラーを表示し、一覧は変えない。

### テスト
- 画面のテスト（`page.test.tsx` / `TaskBoard.test.tsx`）では、`createClient` の戻り値を `__tests__/helpers/fakeSupabase.ts` の `createFakeSupabase()` に差し替える。`makeTaskRow()` で初期データを作り、`failOn('insert', ...)` などで失敗を再現し、`rows` で保存後の状態を確認する。tasks.ts で新しいクエリの書き方（メソッドチェーン）を使ったら、偽物側にも同じチェーンを追加する。
- `__tests__/supabase.test.ts` では外部依存である `@supabase/supabase-js` の `createClient` を `vi.mock` でモックし、環境変数は `vi.stubEnv` で設定する（`afterEach` で `vi.unstubAllEnvs()` / `vi.resetAllMocks()` を呼んで状態を戻す）。
- テストから実際の Supabase プロジェクトには接続しない。

### Supabase MCP
- `.mcp.json` に Supabase MCP（`https://mcp.supabase.com/mcp`）を設定済み。テーブル確認（`list_tables`）、マイグレーション適用（`apply_migration`）、型生成（`generate_typescript_types`）などに使う。
- スキーマ変更前は既存テーブルを確認し、変更はマイグレーションとして適用する。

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
