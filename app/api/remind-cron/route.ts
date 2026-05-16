import { NextRequest, NextResponse } from 'next/server'
import { getTomorrowBookings, markReminded } from '@/lib/kv'
import { sendReminder, buildReminderMessage } from '@/lib/line'

// Vercel Cron: 毎日午前10時JST（01:00 UTC）に実行
export async function GET(req: NextRequest) {
  // Cronの認証チェック
  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const bookings = await getTomorrowBookings()
  const lineBookings = bookings.filter(b => b.source === 'line' && !b.reminded && b.lineUserId)

  const results = await Promise.allSettled(
    lineBookings.map(async b => {
      const message = buildReminderMessage(b)
      await sendReminder(b.lineUserId!, message)
      await markReminded(b.date, b.id)
      return b.name
    })
  )

  const sent = results.filter(r => r.status === 'fulfilled').length
  const failed = results.filter(r => r.status === 'rejected').length

  console.log(`[Cron] リマインド送信: ${sent}件成功, ${failed}件失敗`)
  return NextResponse.json({ ok: true, sent, failed })
}
