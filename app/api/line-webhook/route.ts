import { NextRequest, NextResponse } from 'next/server'
import * as line from '@line/bot-sdk'
import { saveBooking } from '@/lib/kv'
import { lineClient, parseLineAvailability } from '@/lib/line'
import { randomUUID } from 'crypto'

const middlewareConfig: line.MiddlewareConfig = {
  channelSecret: process.env.LINE_CHANNEL_SECRET!,
}

// LINE Webhookの署名検証
async function validateSignature(req: NextRequest): Promise<boolean> {
  const signature = req.headers.get('x-line-signature')
  if (!signature) return false
  const body = await req.text()
  return line.validateSignature(body, process.env.LINE_CHANNEL_SECRET!, signature)
}

export async function POST(req: NextRequest) {
  const bodyText = await req.text()
  const signature = req.headers.get('x-line-signature') ?? ''

  if (!line.validateSignature(bodyText, process.env.LINE_CHANNEL_SECRET!, signature)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 403 })
  }

  const body = JSON.parse(bodyText) as line.WebhookRequestBody

  for (const event of body.events) {
    if (event.type !== 'message' || event.message.type !== 'text') continue

    const text = event.message.text
    const userId = event.source.userId ?? ''
    const replyToken = event.replyToken

    // 予約コマンド解析: "予約 2024-06-15 10:00 田中 カット"
    const bookingMatch = text.match(/予約\s+(\d{4}-\d{2}-\d{2})\s+(\d{1,2}:\d{2})\s+(.+?)\s+(.+)/)
    if (bookingMatch) {
      const [, date, time, name, menu] = bookingMatch
      await saveBooking({
        id: randomUUID(),
        date, time,
        name: name + ' 様',
        menu,
        source: 'line',
        lineUserId: userId,
        reminded: false,
        createdAt: new Date().toISOString(),
      })
      await lineClient.replyMessage({
        replyToken,
        messages: [{
          type: 'text',
          text: `✅ ご予約を受け付けました！\n\n📅 ${date}\n🕐 ${time}\n✂️ ${menu}\n\nご来店をお待ちしております。`
        }]
      })
      continue
    }

    // 空き状況テキストの取込（管理者から送信）
    const availability = parseLineAvailability(text)
    if (availability.length > 3) {
      // 複数スロット検出 → 管理者への確認メッセージ
      await lineClient.replyMessage({
        replyToken,
        messages: [{
          type: 'text',
          text: `📋 空き状況を${availability.length}件認識しました。\nカレンダーアプリから取込んでください。`
        }]
      })
    }
  }

  return NextResponse.json({ ok: true })
}
