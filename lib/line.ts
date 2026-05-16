import * as line from '@line/bot-sdk'

const config: line.ClientConfig = {
  channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN!,
}

export const lineClient = new line.messagingApi.MessagingApiClient(config)

export function buildReminderMessage(booking: {
  name: string
  date: string
  time: string
  menu: string
}): string {
  const [year, month, day] = booking.date.split('-')
  return [
    `【ご予約リマインド】`,
    ``,
    `${booking.name} 様`,
    `明日のご予約のご確認です。`,
    ``,
    `📅 ${year}年${month}月${day}日（明日）`,
    `🕐 ${booking.time}〜`,
    `✂️ ${booking.menu}`,
    ``,
    `ご来店をお待ちしております。`,
    `ご不明な点はこちらのLINEへご連絡ください。`,
  ].join('\n')
}

export async function sendReminder(lineUserId: string, message: string): Promise<void> {
  await lineClient.pushMessage({
    to: lineUserId,
    messages: [{ type: 'text', text: message }],
  })
}

// LINEのテキスト空き状況をパース
// "10:00 : 空きあり" → { time: "10:00", available: true }
export function parseLineAvailability(text: string): Array<{ time: string; available: boolean }> {
  const results: Array<{ time: string; available: boolean }> = []
  const lines = text.split('\n')
  for (const line of lines) {
    const match = line.match(/(\d{1,2}:\d{2})\s*[：:]\s*(空きあり|空きなし|○|×|◯)/)
    if (match) {
      results.push({
        time: match[1].padStart(5, '0'),
        available: ['空きあり', '○', '◯'].includes(match[2]),
      })
    }
  }
  return results
}
