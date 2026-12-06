import { useState } from 'react'
import Button from '../../Components/common/Button/Button'
import ConfirmDialog from '../../Components/common/ConfirmDialog/ConfirmDialog'
import DataTable from '../../Components/common/DataTable/DataTable'
import Modal from '../../Components/common/Modal/Modal'
import { useSchedule } from '../../Context/useSchedule'
import { useTerms } from '../../Context/useTerms'
import { MONTHS, WEEK_DAYS, dayName, fromISO, longDate, toISO } from '../../Utils/dates'
import { findConflict } from '../../Services/scheduleService'
import { termLabel } from '../../Utils/terms'
import './Schedule.css'

const TYPES = ['محاضرة', 'سكشن', 'معمل']
const EMPTY_FORM = { name: '', code: '', type: 'محاضرة', year: '', major: '', day: 'السبت', from: '10:00', to: '12:00', room: '' }

function SessionsTab() {
  const { data, addSession, updateSession, removeSession } = useSchedule()
  const [form, setForm] = useState(EMPTY_FORM)
  const [editing, setEditing] = useState(null) // null: مقفول، {}: موعد جديد
  const [deleting, setDeleting] = useState(null)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const badTime = form.from >= form.to
  const conflict = badTime ? null : findConflict(data.sessions, form, editing?.id)
  const canSave = form.name.trim() && form.room.trim() && !badTime && !conflict

  function save(e) {
    e.preventDefault()
    if (!canSave) return
    const values = { ...form, name: form.name.trim(), room: form.room.trim() }
    if (editing?.id) updateSession(editing.id, values)
    else addSession(values)
    close()
  }
  function close() { setForm(EMPTY_FORM); setEditing(null) }
  function openNew() { setForm(EMPTY_FORM); setEditing({}) }
  function edit(s) { setForm({ ...EMPTY_FORM, ...s }); setEditing(s) }

  const rows = [...data.sessions].sort((a, b) => WEEK_DAYS.indexOf(a.day) - WEEK_DAYS.indexOf(b.day) || a.from.localeCompare(b.from))
  const columns = [
    { key: 'name', header: 'المادة' },
    { key: 'type', header: 'النوع' },
    { key: 'instructor', header: 'الدكتور / المعيد' },
    { key: 'time', header: 'اليوم والوقت', render: (s) => `${s.day} ${s.from}–${s.to}` },
    { key: 'room', header: 'القاعة' },
  ]

  return (
    <>
      <section className="sch-card">
        <div className="sch-head">
          <h2>المواعيد الحالية</h2>
          <Button onClick={openNew}><i className="bi bi-plus-lg" aria-hidden="true" />إضافة موعد</Button>
        </div>
        <DataTable
          caption="المواعيد الحالية"
          columns={columns}
          data={rows}
          emptyMessage="مفيش مواعيد لسه"
          rowActions={(s) => (
            <>
              <Button variant="outline" size="small" onClick={() => edit(s)} aria-label={`تعديل ${s.name}`}>تعديل</Button>
              <Button variant="danger" size="small" onClick={() => setDeleting(s)} aria-label={`حذف ${s.name}`}>حذف</Button>
            </>
          )}
        />
      </section>

      <Modal
        open={editing !== null}
        title={editing?.id ? 'تعديل موعد' : 'إضافة موعد'}
        onClose={close}
        footer={
          <>
            <Button variant="outline" onClick={close}>إلغاء</Button>
            <Button type="submit" form="session-form" disabled={!canSave}>حفظ الموعد</Button>
          </>
        }
      >
        <form id="session-form" onSubmit={save}>
          <div className="sch-grid">
            <label>المادة<input className="form-control" value={form.name} onChange={set('name')} data-autofocus /></label>
            <label>كود المادة (اختياري)<input className="form-control" value={form.code} onChange={set('code')} /></label>
            <label>النوع
              <select className="form-select" value={form.type} onChange={set('type')}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select>
            </label>
            <label>الفرقة (اختياري)<input className="form-control" value={form.year} onChange={set('year')} /></label>
            <label>التخصص (اختياري، لو فاضي يبقى كل التخصصات)<input className="form-control" value={form.major} onChange={set('major')} /></label>
            <label>اليوم
              <select className="form-select" value={form.day} onChange={set('day')}>{WEEK_DAYS.map((d) => <option key={d}>{d}</option>)}</select>
            </label>
            <label>من<input type="time" className="form-control" value={form.from} onChange={set('from')} /></label>
            <label>إلى<input type="time" className="form-control" value={form.to} onChange={set('to')} /></label>
            <label>القاعة<input className="form-control" value={form.room} onChange={set('room')} /></label>
          </div>
          {badTime && <div className="sch-alert" role="alert">وقت النهاية لازم يكون بعد وقت البداية.</div>}
          {conflict && form.name.trim() && (
            <div className="sch-alert" role="alert">
              عندك موعد تاني يوم {conflict.day} {conflict.from}–{conflict.to} ({conflict.name}). غيّر الوقت.
            </div>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title="حذف موعد"
        message={`متأكد إنك عايز تحذف موعد ${deleting?.name ?? ''} (${deleting?.day ?? ''} ${deleting?.from ?? ''})؟`}
        confirmLabel="حذف"
        onConfirm={() => { removeSession(deleting.id); setDeleting(null) }}
        onCancel={() => setDeleting(null)}
      />
    </>
  )
}

function Calendar({ data }) {
  const today = new Date()
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1))
  const first = (month.getDay() + 1) % 7 // الأسبوع بيبدأ من السبت
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells = [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)]
  const move = (n) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1))
  const iso = (d) => toISO(new Date(month.getFullYear(), month.getMonth(), d))

  return (
    <div className="sch-cal">
      <div className="sch-cal__head">
        <button onClick={() => move(1)} aria-label="الشهر اللي بعده"><i className="bi bi-chevron-double-right" /></button>
        <strong>{MONTHS[month.getMonth()]} {month.getFullYear()}</strong>
        <button onClick={() => move(-1)} aria-label="الشهر اللي قبله"><i className="bi bi-chevron-double-left" /></button>
      </div>
      <div className="sch-cal__grid">
        {['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'].map((d) => <b key={d}>{d}</b>)}
        {cells.map((d, i) => {
          const off = d && data.holidays.some((h) => h.from <= iso(d) && iso(d) <= h.to)
          const isToday = d && iso(d) === toISO(today)
          return <span key={i} className={(off ? 'is-off ' : '') + (isToday ? 'is-today' : '')}>{d}</span>
        })}
      </div>
    </div>
  )
}

function HolidaysTab() {
  const { data, addHoliday, removeHoliday, cancelSession, restoreSession } = useSchedule()
  const { currentTerm } = useTerms()
  const [h, setH] = useState({ from: currentTerm?.startDate ?? '', to: currentTerm?.startDate ?? '', reason: '' })
  const [c, setC] = useState({ sessionId: '', date: '', reason: '' })

  const badRange = !h.from || !h.to || h.to < h.from
  // التواريخ اللي ممكن تتلغي فيها الجلسة: الـ 8 أسابيع الجاية على نفس يوم الجلسة
  const session = data.sessions.find((s) => s.id === c.sessionId)
  const dates = []
  if (session) {
    const d = new Date()
    for (let i = 0; i < 56; i++, d.setDate(d.getDate() + 1)) if (dayName(d) === session.day) dates.push(new Date(d))
  }

  return (
    <div className="sch-two">
      <div>
        <section className="sch-card">
          <h2>إضافة إجازة</h2>
          <div className="sch-grid sch-grid--2">
            <label>من تاريخ<input type="date" className="form-control" value={h.from} onChange={(e) => setH({ ...h, from: e.target.value })} /></label>
            <label>إلى تاريخ<input type="date" className="form-control" value={h.to} onChange={(e) => setH({ ...h, to: e.target.value })} /></label>
          </div>
          <label className="d-block mt-2">السبب<input className="form-control" value={h.reason} onChange={(e) => setH({ ...h, reason: e.target.value })} /></label>
          <div className="sch-info"><i className="bi bi-info-circle-fill" /> مفيش جلسات هتتولّد في الأيام دي</div>
          {badRange && <div className="sch-alert" role="alert">اختار تاريخ بداية ونهاية صح (النهاية بعد البداية).</div>}
          <Button disabled={badRange} onClick={() => { addHoliday({ ...h, reason: h.reason.trim() }); setH({ ...h, reason: '' }) }}>حفظ الإجازة</Button>
        </section>

        <section className="sch-card">
          <h2>إلغاء جلسة ليوم واحد</h2>
          <label className="d-block">المادة
            <select className="form-select" value={c.sessionId} onChange={(e) => setC({ ...c, sessionId: e.target.value, date: '' })}>
              <option value="">اختار الجلسة</option>
              {data.sessions.map((s) => <option key={s.id} value={s.id}>{s.name} • {s.type} • {s.day} {s.from}</option>)}
            </select>
          </label>
          <label className="d-block mt-2">التاريخ
            <select className="form-select" value={c.date} onChange={(e) => setC({ ...c, date: e.target.value })} disabled={!session}>
              <option value="">اختار التاريخ</option>
              {dates.map((d) => <option key={toISO(d)} value={toISO(d)}>{longDate(d)}</option>)}
            </select>
          </label>
          <label className="d-block mt-2">السبب<input className="form-control" value={c.reason} onChange={(e) => setC({ ...c, reason: e.target.value })} /></label>
          <Button className="mt-3" variant="danger" disabled={!session || !c.date} onClick={() => { cancelSession({ ...c, reason: c.reason.trim() }); setC({ sessionId: '', date: '', reason: '' }) }}>إلغاء الجلسة</Button>
        </section>
      </div>

      <div>
        <section className="sch-card">
          <h2>الإجازات المسجّلة</h2>
          <ul className="sch-list">
            {data.holidays.map((x) => (
              <li key={x.id}>
                <span>{x.reason || 'إجازة'} • {x.from === x.to ? longDate(fromISO(x.from)) : `${x.from} → ${x.to}`}</span>
                <Button size="small" variant="danger" onClick={() => removeHoliday(x.id)}>حذف</Button>
              </li>
            ))}
            {data.cancelled.map((x) => {
              const s = data.sessions.find((y) => y.id === x.sessionId)
              return (
                <li key={x.id}>
                  <span>جلسة ملغية • {s?.name ?? '—'} • {longDate(fromISO(x.date))}{x.reason && ` • ${x.reason}`}</span>
                  <Button size="small" variant="outline" onClick={() => restoreSession(x.id)}>استرجاع</Button>
                </li>
              )
            })}
            {data.holidays.length + data.cancelled.length === 0 && <li className="text-muted">مفيش إجازات مسجلة.</li>}
          </ul>
        </section>
        <Calendar data={data} />
      </div>
    </div>
  )
}

export default function Schedule() {
  const { error, reset } = useSchedule()
  const { currentTerm } = useTerms()
  const [tab, setTab] = useState('sessions')

  if (error) {
    return (
      <div className="sch-card text-center" role="alert">
        <h2>الجدول المحلي بايظ</h2>
        <p>مش قادرين نقرأ بيانات الجدول المخزنة على الجهاز. نسخة من البيانات البايظة اتحفظت، وتقدري تمسحيها وتكملي.</p>
        <Button variant="danger" onClick={reset}>امسح الجدول البايظ</Button>
      </div>
    )
  }

  return (
    <div className="schedule">
      <div className="page-title">
        <h1 className="h2">الجدول والإجازات</h1>
        <p>{currentTerm ? termLabel(currentTerm) : ''} • مواعيدك أنت بس</p>
      </div>
      <div className="sch-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'sessions'} className={tab === 'sessions' ? 'on' : ''} onClick={() => setTab('sessions')}>المواعيد</button>
        <button role="tab" aria-selected={tab === 'holidays'} className={tab === 'holidays' ? 'on' : ''} onClick={() => setTab('holidays')}>الإجازات</button>
      </div>
      {tab === 'sessions' ? <SessionsTab /> : <HolidaysTab />}
    </div>
  )
}
