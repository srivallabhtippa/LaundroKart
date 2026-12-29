import { timingSafeEqual } from 'node:crypto'
import { addDays, todayIn } from '../../../../lib/dates.ts'
import type { Booking, EmailKind } from '../../../../lib/email-content.ts'
import { env, timeZone } from '../../../../lib/env.ts'
import { sendOnce } from '../../../../lib/mail.ts'
import { db } from '../../../../lib/supabase.ts'

export const maxDuration = 60

/** Vercel calls this every morning. Safe to call again: emails already sent are skipped. */
export async function GET(request: Request) {
  const given = Buffer.from(request.headers.get('authorization') ?? '')
  const expected = Buffer.from(`Bearer ${env('CRON_SECRET')}`)
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return new Response('Unauthorized', { status: 401 })
  }

  const today = todayIn(timeZone())
  const tomorrow = addDays(today, 1)
  const { data, error } = await db()
    .from('bookings')
    .select('*')
    .gte('wash_date', today)
    .order('wash_date')
  if (error) {
    console.error('Could not read bookings:', error.message)
    return Response.json({ error: 'Could not read bookings' }, { status: 500 })
  }

  let sent = 0
  let failed = 0
  for (const row of data as (Booking & Record<string, unknown>)[]) {
    // Confirmations and cancellation notices are only still due if they failed earlier.
    const due: EmailKind[] = row.cancelled_at ? ['owner_cancel'] : ['confirmation', 'owner_copy']
    if (!row.cancelled_at && row.wash_date === tomorrow) due.push('day_before')
    if (!row.cancelled_at && row.wash_date === today) due.push('same_day')
    for (const kind of due) {
      if (row[`${kind}_sent_at`]) continue
      if (await sendOnce(kind, row)) sent++
      else failed++
    }
  }
  return Response.json({ today, sent, failed }, { status: failed ? 500 : 200 })
}
