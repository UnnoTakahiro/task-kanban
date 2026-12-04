import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createClient } from '@supabase/supabase-js'
import { checkSupabaseConnection } from '@/lib/supabase'

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(),
}))

type QueryError = { code: string; message: string } | null

function mockQueryResult(result: { error: QueryError } | Error) {
  const limit =
    result instanceof Error
      ? vi.fn().mockRejectedValue(result)
      : vi.fn().mockResolvedValue({ data: null, ...result })
  vi.mocked(createClient).mockReturnValue({
    from: () => ({ select: () => ({ limit }) }),
  } as unknown as ReturnType<typeof createClient>)
}

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co')
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test')
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetAllMocks()
})

test('クエリがエラーなく返ると接続成功を返す', async () => {
  mockQueryResult({ error: null })
  expect(await checkSupabaseConnection()).toEqual({ ok: true })
})

test('テーブル未作成エラー(PGRST205)が返ってもDBには到達できているため接続成功を返す', async () => {
  mockQueryResult({ error: { code: 'PGRST205', message: 'table not found' } })
  expect(await checkSupabaseConnection()).toEqual({ ok: true })
})

test('APIキー不正などのエラーが返ると接続失敗とエラーメッセージを返す', async () => {
  mockQueryResult({ error: { code: '401', message: 'Invalid API key' } })
  expect(await checkSupabaseConnection()).toEqual({
    ok: false,
    message: 'Invalid API key',
  })
})

test('ネットワークエラーで例外が発生すると接続失敗とエラーメッセージを返す', async () => {
  mockQueryResult(new Error('fetch failed'))
  expect(await checkSupabaseConnection()).toEqual({
    ok: false,
    message: 'fetch failed',
  })
})

test('URLが未設定の場合は接続を試みず接続失敗を返す', async () => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '')
  const result = await checkSupabaseConnection()
  expect(result.ok).toBe(false)
  expect(createClient).not.toHaveBeenCalled()
})

test('公開キーが未設定の場合は接続を試みず接続失敗を返す', async () => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', '')
  const result = await checkSupabaseConnection()
  expect(result.ok).toBe(false)
  expect(createClient).not.toHaveBeenCalled()
})
