import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// 存在しないテーブルを問い合わせた際に PostgREST が返すエラーコード。
// このコードが返ってくれば、API キーが受け付けられ DB のスキーマまで到達できている。
const tableNotFoundCode = 'PGRST205'
const connectionCheckTable = '__connection_check__'

export function createSupabaseClient(): SupabaseClient {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      'NEXT_PUBLIC_SUPABASE_URL と NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY を .env.local に設定してください',
    )
  }

  return createClient(supabaseUrl, supabaseKey)
}

export type ConnectionResult = { ok: true } | { ok: false; message: string }

export async function checkSupabaseConnection(): Promise<ConnectionResult> {
  try {
    const supabase = createSupabaseClient()
    const { error } = await supabase
      .from(connectionCheckTable)
      .select('*')
      .limit(1)

    if (!error || error.code === tableNotFoundCode) {
      return { ok: true }
    }
    return { ok: false, message: error.message }
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : String(e) }
  }
}
