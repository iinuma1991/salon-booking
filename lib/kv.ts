import { Redis } from '@upstash/redis'

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
})

export type BookingSource = 'hotpepper' | 'line'

export interface Booking {
  id: string
  date: string
  time: string
  name: string
  menu: string
  source: BookingSource
  lineUserId?: string
  reminded: boolean
  createdAt: string
}

function dayKey(date: string) {
  return `bookings:${date}`
}

export async function getBookingsByDate(date: string): Promise<Booking[]> {
  const data = await redis.get<Booking[]>(dayKey(date))
  return data ?? []
}

export async function getAllBookingKeys(): Promise<string[]> {
  const keys = await redis.keys('bookings:*')
  return keys.sort()
}

export async function saveBooking(booking: Booking): Promise<void> {
  const existing = await getBookingsByDate(booking.date)
  const updated = [...existing.filter(b => b.id !== booking.id), booking]
  updated.sort((a, b) => a.time.localeCompare(b.time))
  await redis.set(dayKey(booking.date), updated)
}

export async function deleteBooking(date: string, id: string): Promise<void> {
  const existing = await getBookingsByDate(date)
  await redis.set(dayKey(date), existing.filter(b => b.id !== id))
}

export async function markReminded(date: string, id: string): Promise<void> {
  const existing = await getBookingsByDate(date)
  const updated = existing.map(b => b.id === id ? { ...b, reminded: true } : b)
  await redis.set(dayKey(date), updated)
}

export async function getTomorrowBookings(): Promise<Booking[]> {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const dateStr = tomorrow.toISOString().slice(0, 10)
  return getBookingsByDate(dateStr)
}