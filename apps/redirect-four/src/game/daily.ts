import { mulberry32 } from "./ai"

const STREAK_KEY = "redirect-four-daily"

export type DailyRecord = {
  lastWinDate: string | null
  streak: number
  best: number
}

export function todayStamp(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function dailySeed(stamp = todayStamp()): number {
  let hash = 2166136261
  for (const char of stamp) {
    hash ^= char.charCodeAt(0)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function dailyMoveLimit(stamp = todayStamp()): number {
  const rng = mulberry32(dailySeed(stamp))
  return 12 + Math.floor(rng() * 6)
}

export function loadDailyRecord(): DailyRecord {
  try {
    const raw = localStorage.getItem(STREAK_KEY)
    if (!raw) return { lastWinDate: null, streak: 0, best: 0 }
    return JSON.parse(raw) as DailyRecord
  } catch {
    return { lastWinDate: null, streak: 0, best: 0 }
  }
}

export function recordDailyWin(stamp = todayStamp()): DailyRecord {
  const current = loadDailyRecord()
  if (current.lastWinDate === stamp) return current
  const yesterday = new Date(`${stamp}T12:00:00`)
  yesterday.setDate(yesterday.getDate() - 1)
  const continued = current.lastWinDate === todayStamp(yesterday)
  const streak = continued ? current.streak + 1 : 1
  const next = { lastWinDate: stamp, streak, best: Math.max(current.best, streak) }
  localStorage.setItem(STREAK_KEY, JSON.stringify(next))
  return next
}

export function dailyAlreadyWon(stamp = todayStamp()): boolean {
  return loadDailyRecord().lastWinDate === stamp
}
