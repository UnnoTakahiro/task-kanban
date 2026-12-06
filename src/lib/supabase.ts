import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/database.types'

// 存在しないテーブルを問い合わせた際に PostgREST が返すエラーコード。
// このコードが返ってくれば、API キーが受け付けられ DB のスキーマまで到達できている。
const tableNotFoundCode = 'PGRST205'
const connectionCheckTable = '__connection_check__'

// ブラウザ向けにビルド時に埋め込まれるよう、process.env.NEXT_PUBLIC_* はそのまま参照する
function readSupabaseEnv(): { url: string; key: string } {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      'NEXT_PUBLIC_SUPABASE_URL と NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY を .env.local に設定してください',
    )
  }

  return { url: supabaseUrl, key: supabaseKey }
}

export function createSupabaseClient(): SupabaseClient<Database> {
  const { url, key } = readSupabaseEnv()
  return createClient<Database>(url, key)
}

export type ConnectionResult = { ok: true } | { ok: false; message: string }

export async function checkSupabaseConnection(): Promise<ConnectionResult> {
  try {
    // 型定義にない存在しないテーブルを問い合わせるため、型なしのクライアントを使う
    const { url, key } = readSupabaseEnv()
    const supabase = createClient(url, key)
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
