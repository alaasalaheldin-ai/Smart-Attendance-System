import { mockCourses } from '../Pages/Courses/mockCourses'
import { dayName, normDay, toISO, toMinutes } from './dates'

// النسخة القديمة: جدول واحد للتطبيق كله. بنقراه مرة واحدة ونرحّله لجدول الترم
const KEY = 'attendance.schedule'
// جدول لكل ترم: { [termId]: { sessions, holidays, cancelled } }
const KEY_BY_TERM = 'attendance.schedule.v2'

export class LocalDataError extends Error {}

const empty = () => ({ sessions: [], holidays: [], cancelled: [] })

// الجدول الابتدائي: مواعيد الجدول (Excel) من mockCourses
export function seedSchedule() {
  const sessions = mockCourses.flatMap((c) =>
    c.sessions.map((s, i) => ({
      id: `${c.code}-${i}`, code: c.code, name: c.name, type: s.type, instructor: s.instructor,
      day: normDay(s.day), from: s.from, to: s.to, room: s.room, year: '', major: '',
    })),
  )
  return { sessions, holidays: [], cancelled: [] }
}

const valid = (d) =>
  !!d && Array.isArray(d.sessions) && Array.isArray(d.holidays) && Array.isArray(d.cancelled)

// الجدول القديم بيتقرا مرة واحدة بس، ولو الداتا بايظة بنرمي LocalDataError
let legacy
function readLegacy() {
  if (legacy !== undefined) return legacy
  const raw = localStorage.getItem(KEY)
  if (raw === null) return (legacy = null)
  let data
  try { data = JSON.parse(raw) } catch { throw new LocalDataError('corrupt schedule data') }
  if (!valid(data)) throw new LocalDataError('invalid schedule data')
  return (legacy = data)
}

export function loadSchedules() {
  const raw = localStorage.getItem(KEY_BY_TERM)
  if (raw === null) return {}
  let all
  try { all = JSON.parse(raw) } catch { throw new LocalDataError('corrupt schedule data') }
  if (!all || typeof all !== 'object' || Array.isArray(all)) throw new LocalDataError('invalid schedule data')
  return all
}

export function saveSchedules(all) {
  localStorage.setItem(KEY_BY_TERM, JSON.stringify(all))
}

// جدول ترم معين. أول ترم في التطبيق بياخد جدول الـ Excel، والترمات الجديدة بتبدأ فاضية
export function scheduleOf(all, termId) {
  if (termId && valid(all[termId])) return all[termId]
  if (Object.keys(all).length) return empty()
  return readLegacy() ?? seedSchedule()
}

// أول تحميل: لو لسه مفيش جدول لكل ترم بنرحّل الجدول القديم للترم الحالي
export function loadSchedulesFor(termId) {
  const all = loadSchedules()
  if (!termId || Object.keys(all).length) return all
  const next = { [termId]: scheduleOf(all, termId) }
  saveSchedules(next)
  return next
}

export const holidayOn = (data, iso) => data.holidays.find((h) => h.from <= iso && iso <= h.to) ?? null

// جلسات يوم معين: مرتبة بالوقت، من غير الإجازات والجلسات الملغية
export function sessionsOn(data, date) {
  const iso = toISO(date)
  if (holidayOn(data, iso)) return []
  const day = dayName(date)
  return data.sessions
    .filter((s) => normDay(s.day) === day)
    .filter((s) => !data.cancelled.some((c) => c.sessionId === s.id && c.date === iso))
    .sort((a, b) => toMinutes(a.from) - toMinutes(b.from))
}

// أول موعد بيتعارض مع الموعد ده في نفس اليوم (ignoreId لوقت التعديل)
export function findConflict(data, { day, from, to }, ignoreId = null) {
  return data.sessions.find((s) =>
    s.id !== ignoreId && normDay(s.day) === day &&
    toMinutes(from) < toMinutes(s.to) && toMinutes(s.from) < toMinutes(to),
  ) ?? null
}
