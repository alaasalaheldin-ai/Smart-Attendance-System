import { mockCourses } from '../Pages/Courses/mockCourses'
import { dayName, normDay, toISO, toMinutes } from './dates'

const KEY = 'attendance.schedule'

export class LocalDataError extends Error {}

// الجدول الابتدائي: مواعيد الجدول (Excel) من mockCourses
function seed() {
  const sessions = mockCourses.flatMap((c) =>
    c.sessions.map((s, i) => ({
      id: `${c.code}-${i}`, code: c.code, name: c.name, type: s.type, instructor: s.instructor,
      day: normDay(s.day), from: s.from, to: s.to, room: s.room, year: '', major: '',
    })),
  )
  return { sessions, holidays: [], cancelled: [] }
}

// لو الداتا المحلية بايظة بنرمي LocalDataError وصفحة الخطأ هي اللي بتظهر
export function loadSchedule() {
  const raw = localStorage.getItem(KEY)
  if (raw === null) return seed()
  let data
  try { data = JSON.parse(raw) } catch { throw new LocalDataError('corrupt schedule data') }
  if (!data || !Array.isArray(data.sessions) || !Array.isArray(data.holidays) || !Array.isArray(data.cancelled)) {
    throw new LocalDataError('invalid schedule data')
  }
  return data
}

export function saveSchedule(data) {
  localStorage.setItem(KEY, JSON.stringify(data))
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
