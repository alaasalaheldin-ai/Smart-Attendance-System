import { read } from './db'

export const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] // ترتيب getDay()
export const WEEK_ORDER = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu']
export const DAY_LABEL = {
  sat: 'السبت', sun: 'الأحد', mon: 'الإثنين', tue: 'الثلاثاء', wed: 'الأربعاء', thu: 'الخميس', fri: 'الجمعة',
}
export const TYPE_LABEL = { lecture: 'محاضرة', section: 'سكشن', lab: 'معمل' }

const pad = (n) => String(n).padStart(2, '0')
// التاريخ بتوقيت الجهاز 
export const toISODate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}
const dayKeyOf = (date) => DAY_KEYS[new Date(date + 'T00:00:00').getDay()]
const parseId = (id) => {
  const i = id.lastIndexOf('_')
  return { slotId: id.slice(0, i), date: id.slice(i + 1) }
}

function load() {
  return {
    courses: new Map(read('courses').map((c) => [c.id, c])),
    slots: read('slots'),
    students: read('students'),
    enrollments: read('enrollments'),
    sessions: read('sessions'),
    attendance: read('attendance'),
    holidays: read('holidays'),
    cancelled: read('cancelled'),
  }
}

const holidayOn = (ctx, date) => ctx.holidays.find((h) => h.from <= date && date <= h.to) ?? null


function studentsOf(ctx, slot) {
  const source = new Map(
    ctx.enrollments.filter((e) => e.courseId === slot.courseId).map((e) => [e.studentId, e.source]),
  )
  return ctx.students.filter((st) => {
    const src = source.get(st.id)
    if (!src) return false
    return src === 'manual' || (st.year === slot.year && (slot.majors.length === 0 || slot.majors.includes(st.major)))
  })
}

function buildSession(ctx, slot, date) {
  const id = `${slot.id}_${date}`
  const rec = ctx.sessions.find((s) => s.id === id)
  const status = rec?.status ?? 'scheduled'
  const opened = status === 'open' || status === 'closed'
  const rows = opened ? ctx.attendance.filter((a) => a.sessionId === id) : []
  const n = (st) => rows.filter((a) => a.status === st).length
  const total = opened ? rows.length : studentsOf(ctx, slot).length

  return {
    id, slotId: slot.id, courseId: slot.courseId, courseName: ctx.courses.get(slot.courseId)?.name ?? '',
    type: slot.type, year: slot.year, majors: slot.majors, room: slot.room, from: slot.from, to: slot.to,
    date, status,
    lateAfterMinutes: rec?.lateAfterMinutes ?? 15,
    startedAt: rec?.startedAt ?? null,
    counts: opened
      ? { total, present: n('present'), late: n('late'), absent: n('absent'), pending: n('pending') }
      : { total, present: 0, late: 0, absent: 0, pending: total },
  }
}

function sessionsOn(ctx, term, date) {
  if (date < term.startDate || date > term.endDate || holidayOn(ctx, date)) return []
  const key = dayKeyOf(date)
  return ctx.slots
    .filter((s) => s.day === key && ctx.courses.get(s.courseId)?.termId === term.id)
    .filter((s) => !ctx.cancelled.some((c) => c.sessionId === s.id && c.date === date))
    .map((s) => buildSession(ctx, s, date))
    .sort((a, b) => a.from.localeCompare(b.from))
}

// الأسبوع بيبدأ السبت
function weekOf(ctx, term, today) {
  const start = new Date(today + 'T00:00:00')
  start.setDate(start.getDate() - ((start.getDay() + 1) % 7))
  return WEEK_ORDER.map((key, i) => {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    const date = toISODate(d)
    return { key, label: DAY_LABEL[key], date, holiday: holidayOn(ctx, date), sessions: sessionsOn(ctx, term, date) }
  })
}


export async function getDashboard(term, todayOverride) {
  const now = new Date()
  const today = /^\d{4}-\d{2}-\d{2}$/.test(todayOverride ?? '') ? todayOverride : toISODate(now)
  const ctx = load()

  const openRec = ctx.sessions.find((r) => {
    if (r.status !== 'open') return false
    const slot = ctx.slots.find((s) => s.id === parseId(r.id).slotId)
    return slot && ctx.courses.get(slot.courseId)?.termId === term.id
  })
  let openSession = null
  if (openRec) {
    const { slotId, date } = parseId(openRec.id)
    openSession = buildSession(ctx, ctx.slots.find((s) => s.id === slotId), date)
  }

  return {
    today,
    nowMinutes: now.getHours() * 60 + now.getMinutes(),
    holiday: holidayOn(ctx, today),
    week: weekOf(ctx, term, today),
    todaySessions: sessionsOn(ctx, term, today),
    openSession,
  }
}