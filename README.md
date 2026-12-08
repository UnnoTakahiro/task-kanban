# タスク管理カンバン

タスクを **Todo / In Progress / Done** の3つの列で管理するカンバンアプリです。
Next.js（App Router）と Supabase で作り、画面は shadcn/ui で組んでいます。

**公開サイト**：https://task-kanban-ashen.vercel.app/

## できること

- タスクの追加・編集・削除（削除の前に確認ダイアログを表示）
- ステータスごとの列で一覧表示（列ごとの件数つき）
- 編集フォームでステータスを変えると、別の列に移動する
- 入力チェック（タイトルは必須で100文字まで、説明は1000文字まで）
- スマートフォンの幅とダークモードに対応

## 使っている技術

| 分類 | 技術 |
| --- | --- |
| フレームワーク | Next.js 16（App Router / Turbopack）、React 19 |
| 言語 | TypeScript |
| スタイル | Tailwind CSS v4、shadcn/ui（Radix ベース、プリセット nova）、lucide-react |
| データベース | Supabase（`@supabase/supabase-js`） |
| テスト | Vitest、Testing Library |
| デプロイ | Vercel |

## はじめかた

### 1. 必要なもの

- Node.js
- Supabase のプロジェクト（無料プランで動きます）

### 2. 依存パッケージを入れる

```bash
npm install
```

### 3. Supabase に tasks テーブルを作る

Supabase のダッシュボードの **SQL Editor** で、次の SQL を実行します。

```sql
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 100),
  description text not null default '' check (char_length(description) <= 1000),
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- updated_at を更新時に自動で現在時刻にする
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger tasks_set_updated_at
before update on public.tasks
for each row execute function public.set_updated_at();

-- 認証を入れるまでは、anon にもすべての操作を許可する（下の「注意」を参照）
alter table public.tasks enable row level security;

create policy "tasks_select_all" on public.tasks for select to anon, authenticated using (true);
create policy "tasks_insert_all" on public.tasks for insert to anon, authenticated with check (true);
create policy "tasks_update_all" on public.tasks for update to anon, authenticated using (true) with check (true);
create policy "tasks_delete_all" on public.tasks for delete to anon, authenticated using (true);

-- プロジェクトの設定によっては API ロールに権限が自動で付かないため、明示的に付ける
grant select, insert, update, delete on table public.tasks to anon, authenticated;
```

### 4. 環境変数を設定する

`.env.example` を `.env.local` にコピーして、値を入れます。

```bash
cp .env.example .env.local
```

| 変数名 | 内容 |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | プロジェクトの API URL（`https://<project-ref>.supabase.co`） |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable キー（`sb_publishable_...`） |

どちらも Supabase のダッシュボードの **Project Settings → API Keys** などで確認できます。

> [!WARNING]
> `NEXT_PUBLIC_` で始まる変数はブラウザに公開されます。secret キー（`sb_secret_...`）や service_role キーは絶対に入れないでください。

### 5. 開発サーバーを起動する

```bash
npm run dev
```

ブラウザで http://localhost:3000 を開きます。
Supabase につながらないときは、ターミナルに `[Supabase] 接続に失敗しました: ...` と表示されるので、`.env.local` の値を確認してください。

## コマンド一覧

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発サーバーを起動する |
| `npm run build` | 本番用にビルドする |
| `npm start` | ビルドしたものを起動する |
| `npm run lint` | ESLint でチェックする |
| `npx tsc --noEmit` | 型チェックをする |
| `npm test` | テストを watch モードで実行する |
| `npm run test:run` | テストを1回だけ実行する |

テストは、Supabase の代わりにメモリ上の偽物（`__tests__/helpers/fakeSupabase.ts`）を使うので、実際のデータベースにはつながりません。

## ディレクトリ構成

```
src/
├── app/                 # ページ（page.tsx）とレイアウト、globals.css（テーマの色）
├── components/
│   ├── TaskBoard.tsx    # カンバン本体（一覧の取得・追加・更新・削除）
│   ├── TaskCard.tsx     # タスク1件の表示と編集モード
│   ├── TaskForm.tsx     # 追加・編集で共通のフォーム
│   ├── ConfirmDialog.tsx # 削除の確認ダイアログ
│   └── ui/              # shadcn/ui のコンポーネント
├── lib/
│   ├── supabase.ts      # Supabase クライアントの作成と接続チェック
│   ├── tasks.ts         # タスクの型・入力チェック・CRUD
│   └── database.types.ts # DB の型（Supabase から生成）
└── instrumentation.ts   # サーバー起動時に Supabase への接続を確認する
__tests__/               # Vitest のテスト
```

## Vercel へのデプロイ

1. このリポジトリを Vercel にインポートする
2. Vercel の環境変数に `NEXT_PUBLIC_SUPABASE_URL` と `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` を設定する
3. デプロイする

## 注意

> [!CAUTION]
> 今は認証がないため、RLS で anon ロールにもすべての操作を許可しています。
> 公開した URL を知っている人なら、誰でもタスクを追加・編集・削除できます。
> 大事なデータを入れる場合は、先に認証を入れてポリシーを絞ってください。

## 今後の予定

- 認証（Supabase Auth）を入れて、自分のタスクだけを見られるようにする
- ドラッグ＆ドロップで列を移動する
- リアルタイム同期（別のタブや端末の変更をすぐ反映する）
- 列の中の並び順を変えられるようにする
