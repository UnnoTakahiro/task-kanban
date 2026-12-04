// Next.js サーバー起動時に一度だけ呼ばれる
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return

  const { checkSupabaseConnection } = await import('@/lib/supabase')
  const result = await checkSupabaseConnection()

  if (!result.ok) {
    console.error(`[Supabase] 接続に失敗しました: ${result.message}`)
  }
}
