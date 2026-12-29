'use client'
import { useState, useTransition, type FormEvent } from 'react'
import { requestCode, verifyCode, type Reply } from './actions.ts'

export function SignIn() {
  const [email, setEmail] = useState('')
  const [invite, setInvite] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [reply, setReply] = useState<Reply | null>(null)
  const [pending, start] = useTransition()

  function submit(e: FormEvent) {
    e.preventDefault()
    start(async () => {
      const r = sent ? await verifyCode(email, code) : await requestCode(email, invite)
      setReply(r)
      if (r.ok) setSent(true)
    })
  }

  return (
    <form className="signin" onSubmit={submit} noValidate>
      {!sent ? (
        <>
          <label>Email
            <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label>Invite code <small>First time only</small>
            <input autoComplete="off" value={invite} onChange={(e) => setInvite(e.target.value)} />
          </label>
        </>
      ) : (
        <label>Code from the email
          <input className="code" key="code" inputMode="numeric" autoComplete="one-time-code" autoFocus
            value={code} onChange={(e) => setCode(e.target.value)} />
        </label>
      )}
      {reply?.message && <p className={reply.ok ? 'note' : 'error'} role={reply.ok ? 'status' : 'alert'}>{reply.message}</p>}
      <button className="primary" disabled={pending}>
        {pending ? 'One moment…' : sent ? 'Sign in' : 'Email me a code'}
      </button>
      {sent && (
        <button type="button" className="link" onClick={() => { setSent(false); setCode(''); setReply(null) }}>
          Use another email or get a new code
        </button>
      )}
    </form>
  )
}
