import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { env } from './env.ts'

/** Signs friends in and out. Session lives in cookies. */
export async function authClient() {
  const store = await cookies()
  return createServerClient(env('SUPABASE_URL'), env('SUPABASE_PUBLISHABLE_KEY'), {
    cookieOptions: { httpOnly: true, secure: env('SITE_URL').startsWith('https://') },
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options)
        } catch {
          // Pages can't write cookies; proxy.ts refreshes the session instead.
        }
      },
    },
  })
}

export async function currentUser() {
  const { data } = await (await authClient()).auth.getUser()
  return data.user?.email ? { id: data.user.id, email: data.user.email } : null
}

/** Full database access. Server only; always filter by user. */
export function db() {
  return createClient(env('SUPABASE_URL'), env('SUPABASE_SECRET_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
