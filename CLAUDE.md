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
Next.js + Supabaseで構築し、Vercelにデプロイしている。

- 本番 URL：https://task-kanban-ashen.vercel.app/ （GitHub の `master` へのプッシュで Vercel が自動デプロイする想定）
- 本番とローカルは同じ Supabase プロジェクト（`task-kanban`）を使っている。本番で動作確認するときに作ったタスクは、確認後に必ず削除する

## 技術スタック
- Next.js 16 (App Router, Turbopack) / React 19
- TypeScript
- Tailwind CSS v4
- shadcn/ui（CLI v4、ベースは Radix、プリセットは nova）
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
│   │   ├── globals.css    # グローバルスタイル（Tailwind v4 と shadcn/ui のテーマ変数）
│   │   └── favicon.ico
│   ├── components/        # クライアントコンポーネント
│   │   ├── TaskBoard.tsx  # カンバン本体（一覧取得・追加・更新・削除と状態管理）
│   │   ├── TaskCard.tsx   # タスク1件の表示と編集モード切り替え
│   │   ├── TaskForm.tsx   # 追加・編集共通のフォーム（入力チェック付き）
│   │   ├── ConfirmDialog.tsx # 削除前の確認ダイアログ（role="alertdialog"）
│   │   └── ui/            # shadcn/ui の CLI で追加したコンポーネント（`npx shadcn@latest add` で生成）
│   ├── lib/
│   │   ├── utils.ts       # shadcn/ui の `cn`（`cn` パッケージの再エクスポート）
│   │   ├── supabase.ts    # Supabase クライアント生成と接続チェック
│   │   ├── database.types.ts # Supabase MCP で生成した DB の型（手で編集しない）
│   │   └── tasks.ts       # タスクの型・ステータス定義・入力チェック・CRUD 関数
│   └── instrumentation.ts # サーバー起動時フック（Supabase 接続チェック）
├── __tests__/             # Vitest のテスト（例: page.test.tsx, TaskBoard.test.tsx）
│   └── helpers/fakeSupabase.ts # テスト用のインメモリ Supabase（tasks テーブルのみ）
├── public/                # 静的ファイル（画像・SVG など）
├── .env.example           # 環境変数のテンプレート（コミット対象）
├── components.json        # shadcn/ui の設定（CSS の場所・エイリアス・アイコンなど）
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
- 対象プロジェクトは `task-kanban`（project_id: `kkpzqztqxuelofczlyed`）。
- スキーマ変更前は既存テーブルを確認し、変更はマイグレーションとして適用する。DDL は `apply_migration`、データ確認は `execute_sql` を使う。
- マイグレーションの SQL はリポジトリに保存しておらず、Supabase 側にだけ記録されている（`list_migrations` で確認）。適用済みのマイグレーション：
  1. `create_tasks_table`：tasks テーブル、CHECK 制約、`set_updated_at()` 関数とトリガー、RLS とポリシー4本
  2. `grant_tasks_privileges`：anon / authenticated への GRANT

### スキーマ変更の手順
1. `list_tables`（verbose）で今の構造を確認する
2. `apply_migration` で変更する（新しいテーブルなら RLS・ポリシー・GRANT もまとめて入れる）
3. `get_advisors`（security）で警告がないか確認する
4. anon ロールで実際に操作できるかを `execute_sql` で確認する。`begin; set local role anon; ...; rollback;` の形にすると、データを残さずに RLS と GRANT を検証できる（ただしトランザクション内では `now()` が変わらないので、`updated_at` のトリガーは別々の呼び出しで確認する）
5. `generate_typescript_types` で型を作り直し `src/lib/database.types.ts` を上書きする
6. `src/lib/tasks.ts`（定数・型・CRUD）、画面、`__tests__/helpers/fakeSupabase.ts` を合わせて直す

例：ステータスを増やす場合は、DB の `status` の CHECK 制約、`tasks.ts` の `taskStatuses` と `taskStatusLabels` を変える。画面の列とフォームの選択肢は `taskStatuses` から自動で作られる。

## 実装メモ

### Next.js の設定
- `next.config.ts` で `cacheComponents` と `partialPrefetching` が有効になっている。Server Component でデータを取得する場合は、取得する部分を `<Suspense>` で囲むか `'use cache'` を使わないと、dev overlay に blocking-route の警告が出る（`node_modules/next/dist/docs/app/getting-started/caching.md`）。今はクライアントコンポーネントで取得しているので、この影響を受けない。
- 環境変数は `process.env.NEXT_PUBLIC_...` のように直接書く。`process.env[varName]` や `const env = process.env` を経由すると、ブラウザ向けのビルドに値が埋め込まれない（`node_modules/next/dist/docs/app/guides/environment-variables.md`）。

### shadcn/ui
- `npx shadcn@latest init --base radix --preset nova` で導入した。設定は `components.json`（style `radix-nova`、`rsc: true`、baseColor `neutral`、CSS 変数を使う、アイコンは lucide）
- コンポーネントは `npx shadcn@latest add <名前>` で `src/components/ui/` に追加する。生成されたファイルは自分のコードとして編集してよい
- import はエイリアスを使う（例：`import { Button } from "@/components/ui/button"`）
- `cn` は `clsx` + `tailwind-merge` ではなく、公式の `cn` パッケージを使う（2026年9月からの方式）。`src/lib/utils.ts` は `export { cn } from "cn"` だけ。`clsx` / `tailwind-merge` は入れない
- テーマの色は `globals.css` の CSS 変数（`--background` / `--primary` など）で管理する。ダークモードは `.dark` クラスで切り替える（`@custom-variant dark`）
- フォント：`globals.css` の `--font-sans` は `var(--font-geist-sans)`（`layout.tsx` の Geist の変数）を参照する。init は `var(--font-sans)` という自分自身を参照する値を書いたので、手で直した。init を再実行したら、ここを確認する
- 画面のコンポーネントはすべて shadcn/ui で組んでいる（追加済み：button / card / input / textarea / label / native-select / alert-dialog / alert / badge / field / separator）。生成されたファイルは `cn` を `@/lib/utils` ではなく `"cn"` から直接 import している
  - TaskForm のステータスは Radix の `Select` ではなく `NativeSelect`（中身はネイティブの `<select>`）を使う。テストが `fireEvent.change` で選択するため
  - ConfirmDialog は `AlertDialog` を `open` 固定で描画し、閉じる操作（キャンセル・Escape）を `onOpenChange` で `onCancel` に流す。初期フォーカスがキャンセル側になるのは Radix の既定の動き
  - モーダル表示中は Radix が背景を `aria-hidden` にするので、テストでダイアログ表示中に背景の要素を role で探すときは `{ hidden: true }` を付ける
  - 入力エラーは `FieldError`、通信エラーは `Alert` が `role="alert"` を付ける（自前で重ねて付けない）
  - ステータスごとの色（列見出しのドット）は `TaskBoard.tsx` の `statusDotClasses` で持つ。ステータスを増やしたらここも足す
- 変更するときも、下の「画面・アクセシビリティの約束事」にあるラベルと role は変えない
- CLI のオプションやコンポーネントの API は変わりやすいので、Context7（`/websites/ui_shadcn`）で最新のドキュメントを確認してから使う

### デザインルール
画面を足したり直したりするときは、今のデザインに合わせて次のルールを守る。

**部品の選び方**
- 素の `<button>` / `<input>` / `<textarea>` / `<select>` は書かず、`src/components/ui/` の Button / Input / Textarea / NativeSelect を使う。必要な部品がなければ `npx shadcn@latest add` で足す（自前で似た部品を作らない）
- フォームの1項目は `Field` + `FieldLabel` + 入力欄 + `FieldError`（+ 補足があれば `FieldDescription`）の形にする。エラー時は `Field` に `data-invalid`、入力欄に `aria-invalid` を付ける
- まとまった入力や表示の枠は `Card`（`CardHeader` / `CardTitle` / `CardContent`）を使う。タスクカードのように小さいものは `size="sm"`
- 件数などの小さなラベルは `Badge variant="secondary"`、画面全体のエラーは `Alert variant="destructive"` + lucide のアイコン
- 破壊的な操作の確認は `AlertDialog`。確定ボタンは `variant="destructive"`、`AlertDialogMedia` にアイコン（削除なら `Trash2`）を置く

**色**
- 色はテーマの CSS 変数から作られたクラス（`bg-background` / `bg-card` / `bg-muted` / `text-foreground` / `text-muted-foreground` / `text-destructive` / `border-border` / `ring-foreground/10` など）を使う。`zinc-*` / `red-*` / `white` / `black` のような固定の色は書かない（ダークモードが自動で効かなくなるため）
- 例外は意味のある色分けだけ。今はステータスのドット（Todo=`slate-400`、In Progress=`blue-500`、Done=`emerald-500`）のみで、`TaskBoard.tsx` の `statusDotClasses` にまとめている。新しくアクセント色を使うときも、同じように1か所の定数にまとめる
- 削除など破壊的な操作は destructive 系の色（`text-destructive`、`bg-destructive/10`）で示す
- `dark:` を個別に書く必要があるデザインは避ける。変数で足りないときだけ使う

**レイアウトと余白**
- ページは `max-w-6xl` の中央寄せ、余白は `px-4 py-8 sm:py-12`。セクション同士の間隔は `gap-6`、フォーム項目の間は `gap-4`、カード同士は `gap-2`
- カンバンの列は `md:grid-cols-3` で、スマホ幅では縦に並ぶ。列の背景は `bg-muted/60` + `rounded-xl` + `ring-1 ring-foreground/5`
- フォームは `@container` を使い、置かれた場所の幅で並びを変える（広いときはタイトルとステータスを横並び、列の中では縦並び）。画面幅（`md:`）ではなくコンテナの幅（`@lg:`）で判定する
- 空の状態は、破線の枠（`border-dashed`）で中央寄せの `text-muted-foreground` の文言を出す
- 角丸は shadcn の既定（Card は `rounded-xl`、ボタンや入力欄は `rounded-lg`）に合わせ、独自の値を足さない

**文字**
- 見出しの大きさ：h1 は `text-2xl font-bold tracking-tight`、カードの見出しは `CardTitle`、列見出しは `text-sm font-semibold`、タスクのタイトルは `font-medium`
- 補足の文や件数は `text-sm` / `text-xs` + `text-muted-foreground`。数字が変わる箇所（件数・文字数）は `tabular-nums` を付ける
- 長いタイトルや説明は `break-words`、説明の改行は `whitespace-pre-wrap` で表示する

**アイコンと操作**
- アイコンは lucide-react を使う。飾りのアイコンには `aria-hidden="true"` を付ける（lucide は既定で付くが、自分で包む要素に付け忘れない）
- アイコンだけのボタンは `Button variant="ghost" size="icon-sm"` にし、必ず `aria-label`（読み上げ用）と `title`（マウス用のツールチップ）を付ける
- カードの操作ボタンは普段は控えめ（`opacity-60`）にし、hover と `focus-within` で `opacity-100` にする。キーボードでも見えなくならないようにする
- 主な操作は `Button`（default）、取り消しは `variant="outline"`。フォームのボタンは右寄せで「キャンセル → 確定」の順に並べる
- 読み込み中は `Loader2` に `animate-spin` を付けて文言と一緒に出す
- 動きは `transition-shadow` / `transition-opacity` 程度の控えめなものにする（hover でカードの影を強める、など）

**確認方法**
- 見た目を変えたら、Playwright MCP でデスクトップ幅（1280px）・スマホ幅（375px）・ダークモード（`document.documentElement.classList.add('dark')`）のスクリーンショットを撮って確認する。スクリーンショットは `.playwright-mcp/` に保存する（MCP の設定でこのフォルダとリポジトリ直下しか書き込めない）

### 画面・アクセシビリティの約束事（テストはこの名前で要素を探す）
- 列：`<section aria-label="Todo">` など（role `region`、名前はステータスの表示名）。見出しには件数（`2件`）を表示し、0件のときは `タスクはありません` を表示する
- フォーム：追加は `aria-label="タスクを追加"`、編集は `aria-label="タスクを編集"`。入力欄のラベルは `タイトル` / `説明` / `ステータス`。ボタンは `追加` / `保存` / `キャンセル`
- カードのボタン：`「<タイトル>」を編集` / `「<タイトル>」を削除`（aria-label）
- 削除確認：`role="alertdialog"`、名前は `タスクの削除`、ボタンは `削除する` / `キャンセル`。Escape キーで閉じる。初期フォーカスはキャンセル側にある
- エラー：入力エラーは各入力欄の下、通信エラーは画面上部に、どちらも `role="alert"` で表示する。読み込み中は `role="status"`
- これらの文言を変えるときは、テストも同時に直す

### テストの書き方
- `@testing-library/user-event` と `@testing-library/jest-dom` は未導入。操作は `fireEvent`、検証は `toBeDefined()` / `toBeNull()` / `textContent` / `value` で行う。非同期の反映は `findBy*` か `waitFor` で待つ
- `__tests__/helpers/` は `.test.` を含まないファイル名にしているので、テストとして実行されない
- 偽の Supabase は `await Promise.resolve()` を挟んで非同期で結果を返す。本物と同じく、「操作した直後はまだ反映されていない」状態になる

### 今後の課題（未実装）
- 認証（Supabase Auth）。入れたら tasks に `user_id` を追加し、RLS を本人の行だけに絞る。Cookie を使うなら `@supabase/ssr` を導入する
- ドラッグ＆ドロップでの列の移動（今は編集フォームの select でステータスを変える）
- リアルタイム同期（別タブや別端末の変更は、再読み込みするまで反映されない）
- 列の中の並び順の変更（今は `created_at` の昇順に固定）

### 開発環境の注意
- Windows 環境。git の `LF will be replaced by CRLF` という警告は改行コードの変換の案内で、問題はない
- メモリが足りなくなると、バックグラウンドで動かしている `npm run dev` を Claude Code が止めることがある。止まったら起動し直す

## 開発コマンド

```bash
npm run dev        # 開発サーバー（http://localhost:3000）
npm run build      # 本番ビルド
npm run lint       # ESLint（flat config: eslint.config.mjs）
npx tsc --noEmit   # 型チェック（専用スクリプトなし）
npx shadcn@latest add button   # shadcn/ui のコンポーネントを追加（src/components/ui/ に生成）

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
