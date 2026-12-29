import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addDays, isDate, todayIn, weekday } from '../lib/dates.ts'
import { emailContent, type Booking } from '../lib/email-content.ts'
import { coinsFor } from '../lib/options.ts'
import { validateBooking } from '../lib/validate.ts'

const today = '2026-12-29'
const good = {
  name: 'Sam', wash_date: '2026-12-31', sets: ['alpha'], own_coins: true, own_detergent: false,
  snacks: [], lunch: null, drinks: [], of_age: false,
}
const message = (change: object) => {
  const r = validateBooking({ ...good, ...change }, today)
  return r.ok ? 'ok' : r.message
}

test('today follows Berlin, not UTC', () => {
  assert.equal(todayIn('Europe/Berlin', new Date('2026-12-29T23:30:00Z')), '2026-12-30')
  assert.equal(todayIn('Europe/Berlin', new Date('2026-07-01T22:30:00Z')), '2026-07-02')
})

test('date maths crosses years and clock changes', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
  assert.equal(addDays('2027-03-27', 2), '2027-03-29')
  assert.equal(weekday('2026-12-28'), 0)
  assert.equal(isDate('2027-02-30'), false)
})

test('one set takes 5 coins, both take 10', () => {
  assert.deepEqual(coinsFor(1), { coins: 5, amount: '2.50' })
  assert.deepEqual(coinsFor(2), { coins: 10, amount: '5.00' })
})

test('bookings need two days notice', () => {
  assert.equal(message({}), 'ok')
  assert.match(message({ wash_date: '2026-12-30' }), /at least 2 days/)
  assert.match(message({ wash_date: '2027-02-24' }), /8 weeks/)
})

test('missing or invented choices are refused', () => {
  assert.match(message({ name: '  ' }), /name/)
  assert.match(message({ sets: [] }), /Alpha/)
  assert.match(message({ sets: ['gamma'] }), /Alpha/)
  assert.match(message({ own_coins: null }), /coins/)
  assert.match(message({ own_detergent: null }), /detergent/)
  assert.match(message({ lunch: 'toString' }), /veg/)
  assert.match(message({ snacks: ['caviar'] }), /list/)
})

test('drinks need the age confirmation', () => {
  assert.match(message({ drinks: ['gin'] }), /legal drinking age/)
  assert.equal(message({ drinks: ['gin'], of_age: true }), 'ok')
})

test('emails say complimentary detergent and escape names', () => {
  const b = { ...good, id: '1', email: 'a@b.co', name: '<b>Sam</b>' } as Booking
  const mail = emailContent('confirmation', b, 'https://x.test')
  assert.match(mail.text, /Detergent: Complimentary/)
  assert.ok(!mail.html.includes('<b>Sam'))
  const cancel = emailContent('owner_cancel', b, 'https://x.test')
  assert.match(cancel.subject, /cancelled Thursday 31 December/)
  assert.ok(!cancel.text.includes('Cancel here'))
  assert.match(emailContent('confirmation', { ...b, own_detergent: true }, 'https://x.test').text, /Detergent: Bringing own/)
})
