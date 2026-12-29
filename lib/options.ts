export const SETS = { alpha: 'Alpha', beta: 'Beta' } as const
export const SNACKS = { yogurt: 'Yogurt', bananas: 'Bananas', diet_coke: 'Diet Coke' } as const
export const LUNCHES = { veg: 'Veg', non_veg: 'Non-veg' } as const
export const DRINKS = {
  whisky: 'Whisky (Chivas)',
  vodka: 'Vodka (Absolut)',
  gin: 'Dry gin (Bombay)',
} as const

export type SetKey = keyof typeof SETS
export type SnackKey = keyof typeof SNACKS
export type LunchKey = keyof typeof LUNCHES
export type DrinkKey = keyof typeof DRINKS

export const WASHER_COINS = 3
export const DRYER_COINS = 2
export const COIN_CENTS = 50

export const MIN_DAYS_AHEAD = 2
export const MAX_DAYS_AHEAD = 56

export function coinsFor(setCount: number) {
  const coins = setCount * (WASHER_COINS + DRYER_COINS)
  return { coins, amount: ((coins * COIN_CENTS) / 100).toFixed(2) }
}

export function labels<K extends string>(map: Record<K, string>, keys: readonly K[]) {
  return keys.map((k) => map[k]).join(', ')
}
