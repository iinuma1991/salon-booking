import { NextRequest, NextResponse } from 'next/server'
import { getBookingsByDate, saveBooking, deleteBooking, Booking } from '@/lib/kv'
import { randomUUID } from 'crypto'

export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get('date')
  if (!date) return NextResponse.json({ error: 'date required' }, { status: 400 })
  const bookings = await getBookingsByDate(date)
  return NextResponse.json(bookings)
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const booking: Booking = {
    id: randomUUID(),
    date: body.date,
    time: body.time,
    name: body.name,
    menu: body.menu ?? '',
    source: body.source ?? 'line',
    lineUserId: body.lineUserId,
    reminded: false,
    createdAt: new Date().toISOString(),
  }
  await saveBooking(booking)
  return NextResponse.json({ ok: true, booking })
}

export async function DELETE(req: NextRequest) {
  const date = req.nextUrl.searchParams.get('date')
  const id = req.nextUrl.searchParams.get('id')
  if (!date || !id) return NextResponse.json({ error: 'date and id required' }, { status: 400 })
  await deleteBooking(date, id)
  return NextResponse.json({ ok: true })
}
