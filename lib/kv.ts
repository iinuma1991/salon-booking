import { kv } from '@vercel/kv'

export type BookingSource = 'hotpepper' | 'line'

export interface Booking {
  id: string
  date: string      // YYYY-MM-DD
  time: string      // HH:MM
  name: string
  menu: string
  source: BookingSource
  lineUserId?: string  // LINEユーザーID（リマインド送信用）
  reminded: boolean
  createdAt: string
}

// 日付キー例: bookings:2024-06-15
function dayKey(date: string) {
  return `bookings:${date}`
}

export async function getBookingsByDate(date: string): Promise<Booking[]> {
  const data = await kv.get<Booking[]>(dayKey(date))
  return data ?? []
}

export async function getAllBookingKeys(): Promise<string[]> {
  const keys = await kv.keys('bookings:*')
  return keys.sort()
}

export async function saveBooking(booking: Booking): Promise<void> {
  const existing = await getBookingsByDate(booking.date)
  const updated = [...existing.filter(b => b.id !== booking.id), booking]
  updated.sort((a, b) => a.time.localeCompare(b.time))
  await kv.set(dayKey(booking.date), updated)
}

export async function deleteBooking(date: string, id: string): Promise<void> {
  const existing = await getBookingsByDate(date)
  await kv.set(dayKey(date), existing.filter(b => b.id !== id))
}

export async function markReminded(date: string, id: string): Promise<void> {
  const existing = await getBookingsByDate(date)
  const updated = existing.map(b => b.id === id ? { ...b, reminded: true } : b)
  await kv.set(dayKey(date), updated)
}

// 翌日の予約を全部取得
export async function getTomorrowBookings(): Promise<Booking[]> {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const dateStr = tomorrow.toISOString().slice(0, 10)
  return getBookingsByDate(dateStr)
}
