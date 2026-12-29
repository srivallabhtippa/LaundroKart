import { addDays, isDate } from './dates.ts'
import {
  DRINKS, LUNCHES, MAX_DAYS_AHEAD, MIN_DAYS_AHEAD, SETS, SNACKS,
  type DrinkKey, type LunchKey, type SetKey, type SnackKey,
} from './options.ts'

export type BookingInput = {
  name: string
  wash_date: string
  sets: SetKey[]
  own_coins: boolean
  own_detergent: boolean
  snacks: SnackKey[]
  lunch: LunchKey | null
  drinks: DrinkKey[]
  of_age: boolean
}

type Result = { ok: true; value: BookingInput } | { ok: false; message: string }

function pick<K extends string>(map: Record<K, string>, value: unknown): K[] | null {
  if (!Array.isArray(value)) return null
  if (!value.every((v) => typeof v === 'string' && Object.hasOwn(map, v))) return null
  return (Object.keys(map) as K[]).filter((k) => value.includes(k))
}

/** Checks everything again on the server; the browser's version can't be trusted. */
export function validateBooking(raw: unknown, today: string): Result {
  const fail = (message: string): Result => ({ ok: false, message })
  if (typeof raw !== 'object' || raw === null) return fail('Something went wrong. Reload the page and try again.')
  const r = raw as Record<string, unknown>

  const name = typeof r.name === 'string' ? r.name.replace(/\s+/g, ' ').trim() : ''
  if (!name) return fail('Add your name.')
  if (name.length > 60) return fail('Use a name of 60 characters or fewer.')

  if (!isDate(r.wash_date)) return fail('Pick a date.')
  if (r.wash_date < addDays(today, MIN_DAYS_AHEAD)) return fail(`Pick a date at least ${MIN_DAYS_AHEAD} days from today.`)
  if (r.wash_date > addDays(today, MAX_DAYS_AHEAD)) return fail('Pick a date within the next 8 weeks.')

  const sets = pick(SETS, r.sets)
  if (!sets?.length) return fail('Pick Alpha, Beta or both.')

  if (typeof r.own_coins !== 'boolean') return fail('Say whether you’ll bring your own coins.')
  if (typeof r.own_detergent !== 'boolean') return fail('Say whether you’ll bring your own detergent.')

  const snacks = pick(SNACKS, r.snacks)
  const drinks = pick(DRINKS, r.drinks)
  if (!snacks || !drinks) return fail('Pick snacks and drinks from the list.')

  const lunch = r.lunch ?? null
  if (lunch !== null && !(typeof lunch === 'string' && Object.hasOwn(LUNCHES, lunch))) {
    return fail('Pick veg or non-veg for lunch.')
  }
  if (drinks.length && r.of_age !== true) return fail('Confirm you’re of legal drinking age, or remove the drinks.')

  return {
    ok: true,
    value: {
      name, wash_date: r.wash_date, sets, own_coins: r.own_coins, own_detergent: r.own_detergent,
      snacks, lunch: lunch as LunchKey | null, drinks, of_age: drinks.length > 0,
    },
  }
}
