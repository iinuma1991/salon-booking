import { NextRequest, NextResponse } from 'next/server'
import { getBookingsByDate, markReminded } from '@/lib/kv'
import { sendReminder, buildReminderMessage } from '@/lib/line'

export async function POST(req: NextRequest) {
  const { date, id } = await req.json()
  if (!date || !id) return NextResponse.json({ error: 'date and id required' }, { status: 400 })

  const bookings = await getBookingsByDate(date)
  const booking = bookings.find(b => b.id === id)
  if (!booking) return NextResponse.json({ error: '予約が見つかりません' }, { status: 404 })
  if (booking.source !== 'line') return NextResponse.json({ error: 'LINE予約のみリマインド可能です' }, { status: 400 })
  if (!booking.lineUserId) {
    // lineUserIdがない場合はメッセージ生成のみ（管理者が手動送信）
    const message = buildReminderMessage(booking)
    return NextResponse.json({ ok: true, manual: true, message })
  }

  const message = buildReminderMessage(booking)
  await sendReminder(booking.lineUserId, message)
  await markReminded(date, id)
  return NextResponse.json({ ok: true, manual: false })
}
