import type { Metadata, Viewport } from 'next'
import { Familjen_Grotesk } from 'next/font/google'
import type { ReactNode } from 'react'
import './globals.css'

const font = Familjen_Grotesk({ subsets: ['latin'], display: 'swap' })

export const metadata: Metadata = {
  title: 'LaundroKart',
  description: 'Book a laundry day with friends.',
  robots: { index: false },
}

export const viewport: Viewport = { themeColor: '#14213d', viewportFit: 'cover' }

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={font.className}>
      <body>{children}</body>
    </html>
  )
}
