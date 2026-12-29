import { formatDate } from './dates.ts'
import {
  coinsFor, DRINKS, labels, LUNCHES, SETS, SNACKS,
  type DrinkKey, type LunchKey, type SetKey, type SnackKey,
} from './options.ts'

export type Booking = {
  id: string
  email: string
  name: string
  wash_date: string
  sets: SetKey[]
  own_coins: boolean
  own_detergent: boolean
  snacks: SnackKey[]
  lunch: LunchKey | null
  drinks: DrinkKey[]
}

export type EmailKind = 'confirmation' | 'owner_copy' | 'day_before' | 'same_day' | 'owner_cancel'

/** What was booked, as label/value rows. Shared by the emails and the page. */
export function bookingRows(b: Omit<Booking, 'id' | 'email' | 'name'>): [string, string][] {
  const { coins, amount } = coinsFor(b.sets.length)
  return [
    ['Date', formatDate(b.wash_date)],
    ['Machines', `${labels(SETS, b.sets)} (washer and dryer${b.sets.length > 1 ? ' each' : ''})`],
    ['Coins', `${coins} × 50 cents (${amount}), ${b.own_coins ? 'bringing own' : 'provided by the host'}`],
    ['Detergent', b.own_detergent ? 'Bringing own' : 'Complimentary'],
    ['Snacks', labels(SNACKS, b.snacks) || 'None'],
    ['Lunch', b.lunch ? LUNCHES[b.lunch] : 'None'],
    ['Drinks', labels(DRINKS, b.drinks) || 'None'],
  ]
}

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export function emailContent(kind: EmailKind, b: Booking, siteUrl: string) {
  const date = formatDate(b.wash_date)
  const copy = {
    confirmation: {
      subject: `Booked: laundry on ${date}`,
      intro: `Hi ${b.name}, ${date} is yours. We’ll remind you the day before and on the day.`,
    },
    owner_copy: {
      subject: `${b.name} booked ${date}`,
      intro: `${b.name} (${b.email}) booked the machines.`,
    },
    day_before: {
      subject: `Tomorrow: laundry on ${date}`,
      intro: `Hi ${b.name}, your laundry day is tomorrow.`,
    },
    same_day: {
      subject: `Today: laundry on ${date}`,
      intro: `Hi ${b.name}, today is your laundry day.`,
    },
    owner_cancel: {
      subject: `${b.name} cancelled ${date}`,
      intro: `${b.name} (${b.email}) cancelled this booking. The day is open again.`,
    },
  }[kind]

  const rows = bookingRows(b)
  const footer = kind.startsWith('owner_') ? '' : 'Plans changed? Cancel here so someone else can have the day:'
  const text = [copy.intro, '', ...rows.map(([k, v]) => `${k}: ${v}`), ...(footer ? ['', footer, siteUrl] : [])].join('\n')
  const html = `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#14213d;max-width:520px">
<p>${escape(copy.intro)}</p>
<table style="border-collapse:collapse;width:100%">${rows
    .map(([k, v]) => `<tr><td style="padding:8px 16px 8px 0;border-top:1px solid #d5dfeb;color:#52627a;vertical-align:top">${k}</td><td style="padding:8px 0;border-top:1px solid #d5dfeb">${escape(v)}</td></tr>`)
    .join('')}</table>
${footer ? `<p>${footer} <a href="${escape(siteUrl)}">${escape(siteUrl)}</a></p>` : ''}
</div>`
  return { subject: copy.subject, text, html }
}
