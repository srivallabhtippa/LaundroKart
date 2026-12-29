import 'server-only'
import nodemailer from 'nodemailer'
import { emailContent, type Booking, type EmailKind } from './email-content.ts'
import { env } from './env.ts'
import { db } from './supabase.ts'

function transport() {
  const timeouts = { connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000 }
  if (process.env.SMTP_HOST) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT), secure: false, ...timeouts,
    })
  }
  return nodemailer.createTransport({
    host: 'smtp.gmail.com', port: 465, secure: true, ...timeouts,
    auth: { user: env('GMAIL_USER'), pass: env('GMAIL_APP_PASSWORD').replace(/\s/g, '') },
  })
}

/**
 * Sends one email at most once. The timestamp is claimed first, so two runs
 * can't both send it, and is cleared again on failure so the next run retries.
 */
export async function sendOnce(kind: EmailKind, booking: Booking): Promise<boolean> {
  const column = `${kind}_sent_at`
  const claim = db()
    .from('bookings')
    .update({ [column]: new Date().toISOString() })
    .eq('id', booking.id)
    .is(column, null)
  // Cancellation notices are only for cancelled bookings, everything else only for live ones.
  const { data, error } = await (
    kind === 'owner_cancel' ? claim.not('cancelled_at', 'is', null) : claim.is('cancelled_at', null)
  ).select('id')
  if (error) {
    console.error(`Could not claim ${kind} for ${booking.id}:`, error.message)
    return false
  }
  if (!data.length) return true

  try {
    await transport().sendMail({
      from: { name: 'LaundroKart', address: env('GMAIL_USER') },
      to: kind.startsWith('owner_') ? env('OWNER_EMAIL') : booking.email,
      ...emailContent(kind, booking, env('SITE_URL')),
    })
    return true
  } catch (e) {
    console.error(`Could not send ${kind} for ${booking.id}:`, e instanceof Error ? e.message : e)
    const { error: undo } = await db().from('bookings').update({ [column]: null }).eq('id', booking.id)
    if (undo) console.error(`Could not mark ${kind} for retry on ${booking.id}:`, undo.message)
    return false
  }
}
