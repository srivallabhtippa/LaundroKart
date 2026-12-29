import 'server-only'

export function env(name: string) {
  const value = process.env[name]?.trim()
  if (!value) throw new Error(`Missing environment variable ${name}. See .env.example.`)
  return value
}

export const timeZone = () => process.env.TIME_ZONE?.trim() || 'Europe/Berlin'
