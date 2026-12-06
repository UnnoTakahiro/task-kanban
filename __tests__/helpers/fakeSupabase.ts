import type { Database } from '@/lib/database.types'

// テスト用に @supabase/supabase-js の createClient が返すクライアントを置き換える、
// tasks テーブルだけを扱うインメモリの偽物。

export type TaskRow = Database['public']['Tables']['tasks']['Row']
type TaskInsert = Database['public']['Tables']['tasks']['Insert']
type TaskUpdate = Database['public']['Tables']['tasks']['Update']

type Operation = 'select' | 'insert' | 'update' | 'delete'
type QueryError = { code: string; message: string }
type Result<T> = { data: T | null; error: QueryError | null }

let rowSequence = 0

// テストデータを作る。created_at は作成順に並ぶようにずらす
export function makeTaskRow(overrides: Partial<TaskRow> = {}): TaskRow {
  rowSequence += 1
  const timestamp = new Date(Date.UTC(2026, 0, 1, 0, 0, rowSequence)).toISOString()
  return {
    id: `task-${rowSequence}`,
    title: `タスク${rowSequence}`,
    description: '',
    status: 'todo',
    created_at: timestamp,
    updated_at: timestamp,
    ...overrides,
  }
}

export function createFakeSupabase(initialRows: TaskRow[] = []) {
  let rows: TaskRow[] = initialRows.map((row) => ({ ...row }))
  const failures = new Map<Operation, string>()

  // 実際の通信と同じく非同期で結果を返す
  async function respond<T>(operation: Operation, run: () => T): Promise<Result<T>> {
    await Promise.resolve()
    const failure = failures.get(operation)
    if (failure) {
      return { data: null, error: { code: '500', message: failure } }
    }
    return { data: run(), error: null }
  }

  function findRow(id: string): TaskRow {
    const row = rows.find((r) => r.id === id)
    if (!row) throw new Error(`row not found: ${id}`)
    return row
  }

  const tasksTable = {
    select: () => ({
      order: (column: keyof TaskRow, options: { ascending: boolean }) =>
        respond('select', () => {
          const sorted = [...rows]
            .sort((a, b) => String(a[column]).localeCompare(String(b[column])))
            .map((row) => ({ ...row }))
          return options.ascending ? sorted : sorted.reverse()
        }),
    }),
    insert: (values: TaskInsert) => ({
      select: () => ({
        single: () =>
          respond('insert', () => {
            const row = makeTaskRow({
              title: values.title,
              description: values.description ?? '',
              status: values.status ?? 'todo',
            })
            rows = [...rows, row]
            return { ...row }
          }),
      }),
    }),
    update: (values: TaskUpdate) => ({
      eq: (_column: 'id', id: string) => ({
        select: () => ({
          single: () =>
            respond('update', () => {
              const updated = { ...findRow(id), ...values }
              rows = rows.map((r) => (r.id === id ? updated : r))
              return { ...updated }
            }),
        }),
      }),
    }),
    delete: () => ({
      eq: (_column: 'id', id: string) =>
        respond('delete', () => {
          rows = rows.filter((r) => r.id !== id)
          return null
        }),
    }),
  }

  return {
    client: {
      from: (table: string) => {
        if (table !== 'tasks') throw new Error(`unexpected table: ${table}`)
        return tasksTable
      },
    },
    // DB に保存されている行（テストからの確認用）
    get rows(): TaskRow[] {
      return rows.map((row) => ({ ...row }))
    },
    // 指定した操作をエラーにする
    failOn(operation: Operation, message: string) {
      failures.set(operation, message)
    },
  }
}

export type FakeSupabase = ReturnType<typeof createFakeSupabase>
