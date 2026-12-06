import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createClient } from '@supabase/supabase-js'
import Page from '@/app/page'
import { createFakeSupabase } from './helpers/fakeSupabase'

// 外部依存の Supabase だけをインメモリの偽物に置き換える
vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(),
}))

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co')
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test')
  vi.mocked(createClient).mockReturnValue(
    createFakeSupabase().client as unknown as ReturnType<typeof createClient>,
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
  vi.resetAllMocks()
})

test('トップページに見出し「タスク管理カンバン」が表示される', () => {
  render(<Page />)
  expect(
    screen.getByRole('heading', { level: 1, name: 'タスク管理カンバン' }),
  ).toBeDefined()
})

test('トップページに Todo・In Progress・Done の3つの列が表示される', async () => {
  render(<Page />)
  for (const name of ['Todo', 'In Progress', 'Done']) {
    expect(await screen.findByRole('region', { name })).toBeDefined()
  }
})
