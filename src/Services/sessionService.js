import { readList, write } from './db'
import { allEnrollments, allStudents } from './studentsService'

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
  const [h, m] = String(hhmm ?? '0:0').split(':').map(Number)
  return h * 60 + m
}
const dayKeyOf = (date) => DAY_KEYS[new Date(date + 'T00:00:00').getDay()]
export const parseId = (id) => {
  const i = id.lastIndexOf('_')
  return { slotId: id.slice(0, i), date: id.slice(i + 1) }
}

function load() {
  return {
    courses: new Map(readList('courses').map((c) => [c.id, c])),
    slots: readList('slots'),
    students: allStudents(),
    enrollments: allEnrollments(),
    sessions: readList('sessions'),
    attendance: readList('attendance'),
    holidays: readList('holidays'),
    cancelled: readList('cancelled'),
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
    return src === 'manual' ||
      (Number(st.year) === Number(slot.year) && (slot.majors?.length === 0 || slot.majors?.includes(st.major)))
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
    type: slot.type, year: slot.year, majors: slot.majors ?? [], room: slot.room, from: slot.from, to: slot.to,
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

// كل جلسة مسجلة في الترم ده ومعاها بيانات موعدها (حتى لو الموعد اتشال)
function sessionsOfTerm(ctx, term) {
  return ctx.sessions.filter((rec) => {
    const slot = ctx.slots.find((s) => s.id === parseId(rec.id).slotId)
    return slot && ctx.courses.get(slot.courseId)?.termId === term.id
  })
}

export async function getDashboard(term, todayOverride, nowOverride) {
  const now = nowOverride instanceof Date ? nowOverride : new Date()
  const today = /^\d{4}-\d{2}-\d{2}$/.test(todayOverride ?? '') ? todayOverride : toISODate(now)
  const ctx = load()

  // الجلسة المفتوحة لازم تكون بتاعة النهارده، عشان جلسة قديمة منسيّة مفتوحة
  // ما تخطفش صفحة الحضور بعد كده
  const openRec = sessionsOfTerm(ctx, term).find((r) => r.status === 'open' && parseId(r.id).date === today)
  const staleOpen = sessionsOfTerm(ctx, term)
    .filter((r) => r.status === 'open' && parseId(r.id).date !== today)
    .map((r) => {
      const slot = ctx.slots.find((s) => s.id === parseId(r.id).slotId)
      return { id: r.id, date: parseId(r.id).date, courseName: ctx.courses.get(slot.courseId)?.name ?? '' }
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
    staleOpen,
  }
}

// جلسة "أخد الحضور": المفتوحة، وإلا أقرب جلسة لسه ما اتقفلتش، وإلا آخر جلسة في اليوم
export function pickAttendanceSession({ openSession, todaySessions, nowMinutes }) {
  if (openSession) return openSession
  const today = todaySessions ?? []
  if (!today.length) return null
  const notClosed = today.find((s) => s.status !== 'closed' && toMinutes(s.to) > nowMinutes)
  if (notClosed) return notClosed
  return [...today].sort((a, b) => toMinutes(b.from) - toMinutes(a.from))[0]
}

// بيانات صفحة الجلسة
function viewOf(id) {
  const { slotId, date } = parseId(id)
  const ctx = load()
  const slot = ctx.slots.find((s) => s.id === slotId)
  if (!slot) return null
  return {
    id,
    slot,
    date,
    course: ctx.courses.get(slot.courseId),
    rec: ctx.sessions.find((s) => s.id === id) ?? null,
    students: studentsOf(ctx, slot),
    attendance: ctx.attendance.filter((a) => a.sessionId === id),
  }
}

export function getSessionView(id) {
  return viewOf(String(id ?? ''))
}

// فتح الجلسة: كل طالب بيبدأ "لم يُحسم"
export function startSession(rawId, lateAfterMinutes = 15) {
  const id = String(rawId ?? '')
  const view = viewOf(id)
  if (!view) return { ok: false, message: 'الجلسة غير موجودة' }
  if (view.rec?.status === 'closed') return { ok: false, message: 'الجلسة دي اتقفلت خلاص' }

  const rows = readList('sessions')
  const old = rows.find((s) => s.id === id)
  const next = {
    id,
    slotId: view.slot.id,
    date: view.date,
    status: 'open',
    lateAfterMinutes: Number(lateAfterMinutes) || 0,
    startedAt: new Date().toISOString(),
  }
  write('sessions', [...rows.filter((s) => s.id !== id), { ...old, ...next }])
  write('attendance', [
    ...readList('attendance').filter((a) => a.sessionId !== id),
    ...view.students.map((st) => ({ id: `${id}|${st.id}`, sessionId: id, studentId: st.id, status: 'pending', scannedAt: null })),
  ])
  return { ok: true }
}

// مسح كود: بيشتغل بس والجلسة مفتوحة
export function scanStudent(rawId, rawCode) {
  const id = String(rawId ?? '')
  const value = String(rawCode ?? '').trim()
  if (!value) return { ok: false, message: 'اكتب الكود الأول' }

  const view = viewOf(id)
  if (!view) return { ok: false, message: 'الجلسة غير موجودة' }
  if (view.rec?.status !== 'open') return { ok: false, message: 'الجلسة مش مفتوحة، مفيش تسجيل حضور' }

  const student = view.students.find((st) => st.code === value || String(st.id) === value)
  if (!student) return { ok: false, message: 'الكود غير مسجل في هذه المادة' }

  const row = view.attendance.find((a) => a.studentId === student.id)
  if (!row) return { ok: false, message: 'الطالب غير مسجل في الجلسة' }
  if (row.status !== 'pending') return { ok: false, message: 'الطالب ده اتسجل حضوره قبل كده' }

  const started = new Date(view.rec.startedAt).getTime()
  const elapsed = Number.isFinite(started) ? (Date.now() - started) / 60000 : 0
  const status = elapsed > Number(view.rec.lateAfterMinutes ?? 15) ? 'late' : 'present'
  write('attendance', readList('attendance').map((a) => (
    a.id === row.id ? { ...a, status, scannedAt: new Date().toISOString() } : a
  )))
  return { ok: true, status, student }
}

// قفل الجلسة: كل اللي ما اتمسحش بيتسجل غايب
export function closeSession(rawId) {
  const id = String(rawId ?? '')
  const rows = readList('sessions')
  const rec = rows.find((s) => s.id === id)
  if (!rec) return { ok: false, message: 'الجلسة غير موجودة' }
  if (rec.status === 'closed') return { ok: false, message: 'الجلسة دي اتقفلت خلاص' }

  const closedAt = new Date().toISOString()
  let absent = 0
  write('attendance', readList('attendance').map((a) => {
    if (a.sessionId !== id || a.status !== 'pending') return a
    absent += 1
    return { ...a, status: 'absent', resolvedAt: closedAt }
  }))
  write('sessions', rows.map((s) => (s.id === id ? { ...s, status: 'closed', closedAt } : s)))
  return { ok: true, absent }
}

// تقرير الحضور لكل مادة في الترم: بيحسب من السجلات المحسومة (حاضر/متأخر/غائب)
export function getCourseReport(term) {
  const ctx = load()
  const courses = [...ctx.courses.values()].filter((course) => !term || course.termId === term.id)
  const slots = ctx.slots.filter((slot) => courses.some((course) => course.id === slot.courseId))
  const finished = ctx.sessions.filter((rec) => (
    (rec.status === 'open' || rec.status === 'closed') && slots.some((slot) => slot.id === rec.slotId)
  ))

  return courses.map((course) => {
    const slotIds = new Set(slots.filter((slot) => slot.courseId === course.id).map((slot) => slot.id))
    const sessionIds = new Set(finished.filter((rec) => slotIds.has(rec.slotId)).map((rec) => rec.id))
    const rows = ctx.attendance.filter((row) => sessionIds.has(row.sessionId))
    const count = (status) => rows.filter((row) => row.status === status).length
    const present = count('present')
    const late = count('late')
    const absent = count('absent')
    const decided = present + late + absent
    return {
      course,
      sessions: sessionIds.size,
      present,
      late,
      absent,
      decided,
      rate: decided ? Math.round(((present + late) / decided) * 100) : 0,
    }
  })
}
