import { addDays, todayIn } from '../lib/dates.ts'
import { bookingRows, type Booking } from '../lib/email-content.ts'
import { timeZone } from '../lib/env.ts'
import { MAX_DAYS_AHEAD } from '../lib/options.ts'
import { currentUser, db } from '../lib/supabase.ts'
import { signOut } from './actions.ts'
import { BookingForm } from './booking-form.tsx'
import { CancelButton } from './cancel-button.tsx'
import { SignIn } from './sign-in.tsx'

export const dynamic = 'force-dynamic'

export default async function Page() {
  const user = await currentUser()
  if (!user) {
    return (
      <main className="welcome">
        <div className="drums" aria-hidden="true"><i className="drum" /><i className="drum beta" /></div>
        <h1>LaundroKart</h1>
        <p className="lede">Two washers, two dryers, one friend a day. Sign in to book yours.</p>
        <SignIn />
      </main>
    )
  }

  const today = todayIn(timeZone())
  const { data, error } = await db()
    .from('bookings')
    .select('*')
    .is('cancelled_at', null)
    .gte('wash_date', today)
    .lte('wash_date', addDays(today, MAX_DAYS_AHEAD))
    .order('wash_date')
  if (error) throw new Error(`Could not read bookings: ${error.message}`)

  const all = data as (Booking & { user_id: string })[]
  const mine = all.filter((b) => b.user_id === user.id)

  return (
    <>
      <header>
        <strong>LaundroKart</strong>
        <form action={signOut}><span>{user.email}</span><button className="link">Sign out</button></form>
      </header>
      <main>
        {mine.length > 0 && (
          <section className="mine">
            <h2>Your bookings</h2>
            {mine.map((b) => {
              const [[, date], ...rest] = bookingRows(b)
              return (
                <article key={b.id}>
                  <h3>{date}</h3>
                  <dl>{rest.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
                  <CancelButton id={b.id} date={date} />
                </article>
              )
            })}
          </section>
        )}
        <BookingForm today={today} taken={all.map((b) => b.wash_date)} lastName={mine.at(-1)?.name ?? ''} />
      </main>
    </>
  )
}
