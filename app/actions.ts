'use server'

import { timingSafeEqual } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { todayIn } from '../lib/dates.ts'
import type { Booking } from '../lib/email-content.ts'
import { env, timeZone } from '../lib/env.ts'
import { sendOnce } from '../lib/mail.ts'
import { authClient, currentUser, db } from '../lib/supabase.ts'
import { validateBooking } from '../lib/validate.ts'

export type Reply = { ok: boolean; message: string }

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

function inviteMatches(code: string) {
  const a = Buffer.from(code.toLowerCase())
  const b = Buffer.from(env('INVITE_CODE').toLowerCase())
  return a.length === b.length && timingSafeEqual(a, b)
}

export async function requestCode(rawEmail: string, rawInvite: string): Promise<Reply> {
  const email = text(rawEmail).toLowerCase()
  const invite = text(rawInvite)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, message: 'Enter a full email address.' }
  if (invite && !inviteMatches(invite)) return { ok: false, message: 'That invite code isn’t right. Check it with your host.' }

  const { error } = await (await authClient()).auth.signInWithOtp({
    email,
    options: { shouldCreateUser: Boolean(invite) },
  })
  if (!error) return { ok: true, message: `We sent a code to ${email}.` }
  if (error.code === 'otp_disabled' || error.code === 'signup_disabled' || error.code === 'user_not_found') {
    return { ok: false, message: 'This email is new here. Add your invite code to sign up.' }
  }
  if (error.status === 429) return { ok: false, message: 'Too many codes requested. Wait a minute and try again.' }
  console.error('Could not send sign-in code:', error.code, error.message)
  return { ok: false, message: 'We couldn’t send the code. Try again in a minute.' }
}

export async function verifyCode(rawEmail: string, rawCode: string): Promise<Reply> {
  const token = text(rawCode).replace(/\s/g, '')
  if (!/^\d{6,10}$/.test(token)) return { ok: false, message: 'Enter the code from the email.' }
  const { error } = await (await authClient()).auth.verifyOtp({
    email: text(rawEmail).toLowerCase(), token, type: 'email',
  })
  if (error) return { ok: false, message: 'That code is wrong or has expired. Check it or ask for a new one.' }
  revalidatePath('/')
  return { ok: true, message: '' }
}

export async function signOut() {
  await (await authClient()).auth.signOut({ scope: 'local' })
  revalidatePath('/')
}

export async function createBooking(raw: unknown): Promise<Reply> {
  const user = await currentUser()
  if (!user) return { ok: false, message: 'You’ve been signed out. Reload the page and sign in again.' }

  const checked = validateBooking(raw, todayIn(timeZone()))
  if (!checked.ok) return checked

  const { data, error } = await db()
    .from('bookings')
    .insert({ ...checked.value, user_id: user.id, email: user.email })
    .select('*')
    .single()
  if (error) {
    revalidatePath('/')
    // 23505: the database's one-booking-per-day rule
    if (error.code === '23505') return { ok: false, message: 'Someone just booked that day. Pick another one.' }
    console.error('Could not save booking:', error.message)
    return { ok: false, message: 'We couldn’t save your booking. Try again.' }
  }

  const booking = data as Booking
  const [confirmed] = await Promise.all([sendOnce('confirmation', booking), sendOnce('owner_copy', booking)])
  revalidatePath('/')
  return {
    ok: true,
    message: confirmed
      ? `You’re booked. We emailed the details to ${user.email}.`
      : 'You’re booked, but the confirmation email didn’t send. We’ll try again tomorrow morning.',
  }
}

export async function cancelBooking(id: string): Promise<Reply> {
  const user = await currentUser()
  if (!user) return { ok: false, message: 'You’ve been signed out. Reload the page and sign in again.' }
  const { data, error } = await db()
    .from('bookings')
    .update({ cancelled_at: new Date().toISOString() })
    .eq('id', String(id))
    .eq('user_id', user.id)
    .is('cancelled_at', null)
    .gte('wash_date', todayIn(timeZone()))
    .select('*')
  if (error || !data.length) {
    revalidatePath('/')
    return { ok: false, message: 'We couldn’t cancel that booking. Reload the page and try again.' }
  }
  await sendOnce('owner_cancel', data[0] as Booking)
  revalidatePath('/')
  return { ok: true, message: 'Booking cancelled.' }
}
