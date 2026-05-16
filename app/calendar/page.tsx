'use client'

import { useState, useEffect, useCallback } from 'react'
import { Booking } from '@/lib/kv'

const SLOTS = [
  '09:00','09:30','10:00','10:30','11:00','11:30',
  '12:00','12:30','13:00','13:30','14:00','14:30',
  '15:00','15:30','16:00','16:30','17:00','17:30','18:00',
]

const MONTHS = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月']
const WEEKDAYS = ['日','月','火','水','木','金','土']

function dateKey(y: number, m: number, d: number) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

type TabType = 'calendar' | 'list' | 'line'

export default function CalendarPage() {
  const today = new Date()
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth())
  const [selectedDate, setSelectedDate] = useState(dateKey(today.getFullYear(), today.getMonth(), today.getDate()))
  const [bookings, setBookings] = useState<Record<string, Booking[]>>({})
  const [tab, setTab] = useState<TabType>('calendar')
  const [modal, setModal] = useState<{ date: string; time: string } | null>(null)
  const [form, setForm] = useState({ name: '', menu: '', source: 'line' as 'line' | 'hotpepper' })
  const [lineText, setLineText] = useState('')
  const [lineDate, setLineDate] = useState(selectedDate)
  const [linePreview, setLinePreview] = useState<Array<{ time: string; available: boolean }>>([])
  const [toast, setToast] = useState('')
  const [loading, setLoading] = useState(false)

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2500)
  }

  const fetchMonth = useCallback(async (y: number, m: number) => {
    const daysInMonth = new Date(y, m + 1, 0).getDate()
    const dates = Array.from({ length: daysInMonth }, (_, i) => dateKey(y, m, i + 1))
    const results = await Promise.all(
      dates.map(d => fetch(`/api/bookings?date=${d}`).then(r => r.json()))
    )
    const map: Record<string, Booking[]> = {}
    dates.forEach((d, i) => { map[d] = results[i] })
    setBookings(prev => ({ ...prev, ...map }))
  }, [])

  useEffect(() => { fetchMonth(year, month) }, [year, month, fetchMonth])

  const changeMonth = (dir: number) => {
    let m = month + dir
    let y = year
    if (m < 0) { m = 11; y-- }
    if (m > 11) { m = 0; y++ }
    setMonth(m); setYear(y)
  }

  const saveBooking = async () => {
    if (!modal || !form.name.trim()) return showToast('お客様名を入力してください')
    setLoading(true)
    const booking: Omit<Booking, 'id' | 'reminded' | 'createdAt'> = {
      date: modal.date, time: modal.time,
      name: form.name.trim(), menu: form.menu.trim(), source: form.source,
    }
    await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(booking),
    })
    await fetchMonth(year, month)
    setModal(null)
    setForm({ name: '', menu: '', source: 'line' })
    showToast(`${modal.time} に予約を追加しました`)
    setLoading(false)
  }

  const deleteBooking = async (date: string, id: string) => {
    if (!confirm('この予約を削除しますか？')) return
    await fetch(`/api/bookings?date=${date}&id=${id}`, { method: 'DELETE' })
    await fetchMonth(year, month)
    showToast('予約を削除しました')
  }

  const sendRemind = async (booking: Booking) => {
    const res = await fetch('/api/bookings/remind', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: booking.date, id: booking.id }),
    })
    const data = await res.json()
    if (data.ok) {
      await fetchMonth(year, month)
      showToast('リマインドを送信しました')
    } else {
      showToast(data.error ?? 'エラーが発生しました')
    }
  }

  const importLine = () => {
    const results: Array<{ time: string; available: boolean }> = []
    lineText.split('\n').forEach(line => {
      const m = line.match(/(\d{1,2}:\d{2})\s*[：:]\s*(空きあり|空きなし|○|×|◯)/)
      if (m) results.push({ time: m[1].padStart(5, '0'), available: ['空きあり','○','◯'].includes(m[2]) })
    })
    setLinePreview(results)
    if (!results.length) showToast('認識できる行がありませんでした')
    else showToast(`${results.length}件のスロットを認識しました`)
  }

  // カレンダー描画
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const prevDays = new Date(year, month, 0).getDate()
  const cells: Array<{ y: number; m: number; d: number; current: boolean }> = []
  for (let i = 0; i < firstDay; i++) {
    const [py, pm] = month === 0 ? [year - 1, 11] : [year, month - 1]
    cells.push({ y: py, m: pm, d: prevDays - firstDay + 1 + i, current: false })
  }
  for (let d = 1; d <= daysInMonth; d++) cells.push({ y: year, m: month, d, current: true })
  const remaining = 42 - cells.length
  for (let d = 1; d <= remaining; d++) {
    const [ny, nm] = month === 11 ? [year + 1, 0] : [year, month + 1]
    cells.push({ y: ny, m: nm, d, current: false })
  }

  const allBookings = Object.values(bookings).flat().sort((a, b) =>
    a.date.localeCompare(b.date) || a.time.localeCompare(b.time)
  )
  const selectedBookings = bookings[selectedDate] ?? []

  return (
    <div className="min-h-screen bg-[#f8f7f4]">
      <div className="max-w-4xl mx-auto px-4 py-6">

        {/* ヘッダー */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-medium text-gray-800">✂️ サロン予約管理</h1>
          <div className="flex items-center gap-3">
            <button onClick={() => changeMonth(-1)} className="px-3 py-1.5 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-100 text-sm">←</button>
            <span className="text-sm font-medium min-w-[90px] text-center">{year}年 {MONTHS[month]}</span>
            <button onClick={() => changeMonth(1)} className="px-3 py-1.5 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-100 text-sm">→</button>
          </div>
        </div>

        {/* タブ */}
        <div className="flex gap-2 mb-5">
          {([['calendar','カレンダー'],['list','予約一覧'],['line','LINE取込']] as const).map(([key, label]) => (
            <button key={key} onClick={() => setTab(key)}
              className={`px-4 py-1.5 rounded-full text-sm border transition-colors ${tab === key ? 'bg-[#EAF3DE] text-[#3B6D11] border-[#C0DD97] font-medium' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
              {label}
            </button>
          ))}
        </div>

        {/* カレンダータブ */}
        {tab === 'calendar' && (
          <>
            {/* 凡例 */}
            <div className="flex gap-4 mb-3 text-xs text-gray-500">
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#FAC775] inline-block"></span>HotPepper</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#C0DD97] inline-block"></span>LINE予約</span>
            </div>

            {/* グリッド */}
            <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden mb-5 shadow-sm">
              <div className="grid grid-cols-7 border-b border-gray-100">
                {WEEKDAYS.map(d => (
                  <div key={d} className="text-center py-2 text-xs font-medium text-gray-400">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {cells.map((cell, idx) => {
                  const key = dateKey(cell.y, cell.m, cell.d)
                  const bks = bookings[key] ?? []
                  const isToday = cell.current && cell.y === today.getFullYear() && cell.m === today.getMonth() && cell.d === today.getDate()
                  const isSel = key === selectedDate
                  return (
                    <div key={idx}
                      onClick={() => { setSelectedDate(key); if (!cell.current) { setYear(cell.y); setMonth(cell.m) } }}
                      className={`min-h-[72px] p-1.5 border-b border-r border-gray-50 cursor-pointer transition-colors
                        ${!cell.current ? 'bg-gray-50' : 'hover:bg-[#f5faf0]'}
                        ${isSel ? 'bg-[#EAF3DE]' : ''}`}>
                      <div className={`text-xs font-medium mb-1 w-6 h-6 flex items-center justify-center rounded-full
                        ${isToday ? 'bg-[#3B6D11] text-white' : cell.current ? 'text-gray-700' : 'text-gray-300'}`}>
                        {cell.d}
                      </div>
                      {bks.slice(0, 2).map((b, i) => (
                        <div key={i} className={`text-[10px] px-1 py-0.5 rounded mb-0.5 truncate
                          ${b.source === 'hotpepper' ? 'bg-[#FAEEDA] text-[#854F0B]' : 'bg-[#EAF3DE] text-[#3B6D11]'}`}>
                          {b.time} {b.name}
                        </div>
                      ))}
                      {bks.length > 2 && <div className="text-[10px] text-gray-400">+{bks.length - 2}</div>}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* 選択日のスロット詳細 */}
            <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
              <h2 className="text-sm font-medium text-gray-700 mb-4">
                {selectedDate.replace(/-/g, '/')} のスケジュール
              </h2>
              <div className="grid grid-cols-4 gap-2">
                {SLOTS.map(time => {
                  const bk = selectedBookings.find(b => b.time === time)
                  if (bk) {
                    return (
                      <div key={time}
                        className={`p-2 rounded-xl border text-center group relative
                          ${bk.source === 'hotpepper'
                            ? 'bg-[#FAEEDA] border-[#FAC775] text-[#854F0B]'
                            : 'bg-[#EAF3DE] border-[#C0DD97] text-[#3B6D11]'}`}>
                        <div className="text-[11px] font-medium">{time}</div>
                        <div className="text-[10px] truncate">{bk.name}</div>
                        <div className="text-[9px] opacity-70">{bk.menu}</div>
                        <button onClick={() => deleteBooking(bk.date, bk.id)}
                          className="absolute top-0.5 right-0.5 hidden group-hover:block text-xs opacity-60 hover:opacity-100">×</button>
                      </div>
                    )
                  }
                  return (
                    <button key={time}
                      onClick={() => setModal({ date: selectedDate, time })}
                      className="p-2 rounded-xl border border-gray-100 text-center hover:border-[#C0DD97] hover:bg-[#f5faf0] transition-colors">
                      <div className="text-[11px] font-medium text-gray-600">{time}</div>
                      <div className="text-[10px] text-gray-300">空き</div>
                    </button>
                  )
                })}
              </div>
            </div>
          </>
        )}

        {/* 予約一覧タブ */}
        {tab === 'list' && (
          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
            <h2 className="text-sm font-medium text-gray-700 mb-4">全予約 — リマインド管理</h2>
            {allBookings.length === 0 && <p className="text-sm text-gray-400">予約がありません</p>}
            <div className="divide-y divide-gray-50">
              {allBookings.map(b => (
                <div key={b.id} className="flex items-center justify-between py-3">
                  <div>
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-sm font-medium text-gray-800">{b.name}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full ${b.source === 'hotpepper' ? 'bg-[#FAEEDA] text-[#854F0B]' : 'bg-[#EAF3DE] text-[#3B6D11]'}`}>
                        {b.source === 'hotpepper' ? 'HotPepper' : 'LINE'}
                      </span>
                    </div>
                    <div className="text-xs text-gray-400">{b.date} {b.time} · {b.menu}</div>
                  </div>
                  {b.source === 'line' ? (
                    <button onClick={() => sendRemind(b)}
                      className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${b.reminded
                        ? 'bg-[#EAF3DE] text-[#3B6D11] border-[#C0DD97]'
                        : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
                      {b.reminded ? '✓ 送信済' : '🔔 リマインド'}
                    </button>
                  ) : (
                    <span className="text-xs text-gray-300">HP管理</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* LINE取込タブ */}
        {tab === 'line' && (
          <div className="space-y-4">
            <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
              <h2 className="text-sm font-medium text-gray-700 mb-3">LINEの空き状況テキストを取込</h2>
              <div className="mb-3">
                <label className="text-xs text-gray-500 mb-1 block">対象日</label>
                <input type="date" value={lineDate} onChange={e => setLineDate(e.target.value)}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm w-full" />
              </div>
              <textarea value={lineText} onChange={e => setLineText(e.target.value)}
                placeholder={'例：\n10:00 : 空きあり\n10:30 : 空きあり\n11:00 : 空きなし\n11:30：空きあり'}
                className="w-full h-32 border border-gray-200 rounded-xl p-3 text-sm font-mono resize-none mb-3" />
              <button onClick={importLine}
                className="bg-[#EAF3DE] text-[#3B6D11] border border-[#C0DD97] px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#C0DD97] transition-colors">
                解析する
              </button>
            </div>

            {linePreview.length > 0 && (
              <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                <h2 className="text-sm font-medium text-gray-700 mb-3">解析結果 — {lineDate}</h2>
                <div className="grid grid-cols-3 gap-2">
                  {linePreview.map(({ time, available }) => (
                    <div key={time}
                      className={`p-2 rounded-lg border text-center text-xs font-medium
                        ${available ? 'bg-[#EAF3DE] border-[#C0DD97] text-[#3B6D11]' : 'bg-gray-50 border-gray-100 text-gray-400 line-through'}`}>
                      {time} {available ? '空き' : '埋まり'}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 予約追加モーダル */}
      {modal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={() => setModal(null)}>
          <div className="bg-white rounded-2xl p-6 w-80 shadow-xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-base font-medium mb-4">{modal.date} {modal.time} — 予約追加</h3>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="お客様名" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm mb-3" />
            <input value={form.menu} onChange={e => setForm(f => ({ ...f, menu: e.target.value }))}
              placeholder="メニュー（例：カット・カラー）" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm mb-3" />
            <select value={form.source} onChange={e => setForm(f => ({ ...f, source: e.target.value as 'line' | 'hotpepper' }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm mb-4">
              <option value="line">LINE予約</option>
              <option value="hotpepper">HotPepper</option>
            </select>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setModal(null)} className="px-4 py-2 text-sm border border-gray-200 rounded-lg text-gray-500">キャンセル</button>
              <button onClick={saveBooking} disabled={loading}
                className="px-4 py-2 text-sm bg-[#EAF3DE] text-[#3B6D11] border border-[#C0DD97] rounded-lg font-medium hover:bg-[#C0DD97] disabled:opacity-50">
                {loading ? '保存中...' : '保存'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* トースト */}
      {toast && (
        <div className="fixed bottom-6 right-6 bg-[#3B6D11] text-white text-sm px-4 py-2.5 rounded-xl shadow-lg z-50 transition-opacity">
          {toast}
        </div>
      )}
    </div>
  )
}
