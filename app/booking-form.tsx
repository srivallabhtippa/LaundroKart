'use client'
import { useState, useTransition, type FormEvent, type ReactNode } from 'react'
import { addDays, formatDate, weekday } from '../lib/dates.ts'
import {
  coinsFor, DRINKS, DRYER_COINS, labels, LUNCHES, MAX_DAYS_AHEAD, MIN_DAYS_AHEAD, SETS, SNACKS, WASHER_COINS,
  type DrinkKey, type LunchKey, type SetKey, type SnackKey,
} from '../lib/options.ts'
import { createBooking, type Reply } from './actions.ts'

function Choice({ type, name, checked, onChange, children, className = 'choice' }: {
  type: 'radio' | 'checkbox'; name: string; checked: boolean; onChange: () => void; children: ReactNode; className?: string
}) {
  return (
    <label className={className}>
      <input type={type} name={name} checked={checked} onChange={onChange} />
      <span>{children}</span>
    </label>
  )
}

const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item])
const keys = <K extends string>(map: Record<K, string>) => Object.keys(map) as K[]

/** Phones show four weeks first; the rest is one tap away. */
const PHONE_DAYS = 28

export function BookingForm({ today, taken, lastName }: { today: string; taken: string[]; lastName: string }) {
  const [name, setName] = useState(lastName)
  const [date, setDate] = useState('')
  const [sets, setSets] = useState<SetKey[]>(['alpha'])
  const [ownCoins, setOwnCoins] = useState<boolean | null>(null)
  const [ownDetergent, setOwnDetergent] = useState<boolean | null>(null)
  const [snacks, setSnacks] = useState<SnackKey[]>([])
  const [lunch, setLunch] = useState<LunchKey | null>(null)
  const [drinks, setDrinks] = useState<DrinkKey[]>([])
  const [ofAge, setOfAge] = useState(false)
  const [reply, setReply] = useState<(Reply & { date: string }) | null>(null)
  const [allDays, setAllDays] = useState(false)
  const [pending, start] = useTransition()

  const first = addDays(today, MIN_DAYS_AHEAD)
  const last = addDays(today, MAX_DAYS_AHEAD)
  const gridStart = addDays(first, -weekday(first))
  const days: string[] = []
  for (let d = gridStart; d <= last; d = addDays(d, 1)) days.push(d)

  // Once that booking is cancelled, "You're booked" no longer applies.
  const shown = reply?.ok && !taken.includes(reply.date) ? null : reply

  const { coins, amount } = coinsFor(sets.length)

  function submit(e: FormEvent) {
    e.preventDefault()
    start(async () => {
      const r = await createBooking({
        name, wash_date: date, sets, own_coins: ownCoins, own_detergent: ownDetergent, snacks, lunch, drinks, of_age: ofAge,
      })
      setReply({ ...r, date })
      if (r.ok) {
        setDate(''); setOwnCoins(null); setOwnDetergent(null); setSnacks([]); setLunch(null); setDrinks([]); setOfAge(false)
      }
    })
  }

  return (
    <form className="booking" onSubmit={submit} noValidate>
      <div className="steps">
        <h1>Book a laundry day</h1>

        <fieldset>
          <legend>Pick a day</legend>
          <p className="hint">Book at least {MIN_DAYS_AHEAD} days ahead. Crossed-out days are taken.</p>
          <div className={allDays ? 'calendar all' : 'calendar'}>
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <b key={d} aria-hidden="true">{d}</b>)}
            {days.map((d, i) => {
              const isTaken = taken.includes(d)
              const later = i >= PHONE_DAYS ? ' later' : ''
              const showMonth = i === 0 || d.endsWith('-01')
              return (
                <label key={d} className={(isTaken ? 'day taken' : 'day') + later}>
                  <input type="radio" name="date" checked={date === d} disabled={isTaken || d < first}
                    onChange={() => setDate(d)} aria-label={formatDate(d) + (isTaken ? ', taken' : '')} />
                  <span>{Number(d.slice(8))}{showMonth && <small>{formatDate(d, { month: 'short' })}</small>}</span>
                </label>
              )
            })}
          </div>
          {!allDays && <button type="button" className="link more" onClick={() => setAllDays(true)}>Show later days</button>}
        </fieldset>

        <fieldset>
          <legend>Pick your machines</legend>
          <p className="hint">Each set is one washer and one dryer. The day is yours either way.</p>
          <div className="row machines">
            {keys(SETS).map((k) => (
              <Choice key={k} type="checkbox" name="sets" className={`choice machine ${k}`}
                checked={sets.includes(k)} onChange={() => setSets(toggle(sets, k))}>
                <i className={`drum ${k}`} aria-hidden="true" /> {SETS[k]}
              </Choice>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>Coins</legend>
          <p className="hint">A washer takes {WASHER_COINS} × 50 cents and a dryer {DRYER_COINS} × 50 cents.</p>
          <div className="row">
            <Choice type="radio" name="coins" checked={ownCoins === true} onChange={() => setOwnCoins(true)}>I’ll bring my own</Choice>
            <Choice type="radio" name="coins" checked={ownCoins === false} onChange={() => setOwnCoins(false)}>I need coins</Choice>
          </div>
        </fieldset>

        <fieldset>
          <legend>Detergent</legend>
          <div className="row">
            <Choice type="radio" name="detergent" checked={ownDetergent === true} onChange={() => setOwnDetergent(true)}>I’ll bring my own</Choice>
            <Choice type="radio" name="detergent" checked={ownDetergent === false} onChange={() => setOwnDetergent(false)}>Use yours (complimentary)</Choice>
          </div>
        </fieldset>

        <fieldset>
          <legend>Snacks <small>Optional</small></legend>
          <div className="row">
            {keys(SNACKS).map((k) => (
              <Choice key={k} type="checkbox" name="snacks" checked={snacks.includes(k)} onChange={() => setSnacks(toggle(snacks, k))}>{SNACKS[k]}</Choice>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>Lunch <small>Optional</small></legend>
          <div className="row">
            <Choice type="radio" name="lunch" checked={lunch === null} onChange={() => setLunch(null)}>No lunch</Choice>
            {keys(LUNCHES).map((k) => (
              <Choice key={k} type="radio" name="lunch" checked={lunch === k} onChange={() => setLunch(k)}>{LUNCHES[k]}</Choice>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>Drinks <small>Optional</small></legend>
          <div className="row">
            {keys(DRINKS).map((k) => (
              <Choice key={k} type="checkbox" name="drinks" checked={drinks.includes(k)} onChange={() => setDrinks(toggle(drinks, k))}>{DRINKS[k]}</Choice>
            ))}
          </div>
          {drinks.length > 0 && (
            <label className="check">
              <input type="checkbox" checked={ofAge} onChange={() => setOfAge(!ofAge)} /> I’m of legal drinking age
            </label>
          )}
        </fieldset>

        <label className="field">Your name
          <input autoComplete="name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
      </div>

      <aside className="ticket">
        <div className="summary">
        <h2>{date ? formatDate(date) : 'No day picked yet'}</h2>
        <dl>
          <div><dt>Machines</dt><dd>{labels(SETS, keys(SETS).filter((k) => sets.includes(k))) || 'None picked'}</dd></div>
          <div>
            <dt>Coins</dt>
            <dd>
              {coins > 0 && <span className="coins" aria-hidden="true">{Array.from({ length: coins }, (_, i) => <i key={i}>50</i>)}</span>}
              {coins} × 50 cents ({amount}){ownCoins !== null && (ownCoins ? ', bring your own' : ', we’ll have them ready')}
            </dd>
          </div>
          <div><dt>Detergent</dt><dd>{ownDetergent === null ? 'Not chosen' : ownDetergent ? 'Bring your own' : 'Complimentary'}</dd></div>
          <div><dt>Snacks</dt><dd>{labels(SNACKS, snacks) || 'None'}</dd></div>
          <div><dt>Lunch</dt><dd>{lunch ? LUNCHES[lunch] : 'None'}</dd></div>
          <div><dt>Drinks</dt><dd>{labels(DRINKS, drinks) || 'None'}</dd></div>
        </dl>
        </div>
        <div className="action">
        {shown && <p className={shown.ok ? 'note' : 'error'} role={shown.ok ? 'status' : 'alert'}>{shown.message}</p>}
        <p className="picked" aria-hidden="true">
          <strong>{date ? formatDate(date, { weekday: 'short', day: 'numeric', month: 'short' }) : 'No day picked'}</strong>
          <span>{coins} coins</span>
        </p>
        <button className="primary" disabled={pending}>{pending ? 'Booking…' : 'Book this day'}</button>
        </div>
      </aside>
    </form>
  )
}
