'use client'
import { useState, useTransition } from 'react'
import { cancelBooking } from './actions.ts'

export function CancelButton({ id, date }: { id: string; date: string }) {
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState('')
  const [pending, start] = useTransition()

  if (!asking) return <button className="link" onClick={() => setAsking(true)}>Cancel booking</button>
  return (
    <div className="confirm">
      <p>Cancel {date}? The day opens up for someone else.</p>
      <button className="danger" disabled={pending} onClick={() => start(async () => {
        const reply = await cancelBooking(id)
        if (!reply.ok) setError(reply.message)
      })}>{pending ? 'Cancelling…' : 'Yes, cancel it'}</button>
      <button className="link" disabled={pending} onClick={() => setAsking(false)}>Keep it</button>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  )
}
