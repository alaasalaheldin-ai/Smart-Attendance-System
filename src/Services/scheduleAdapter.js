import { mockCourses } from '../Pages/Courses/mockCourses'
import { read, write } from './db'
import { toMinutes } from '../Utils/dates'

// صفحة الجدول بتتعامل مع مواعيد بالعربي (محاضرة / السبت). الداتا الأصلية في attendance.db
// (courses / slots / holidays / cancelled) بمفاتيح إنجليزي. الملف ده بيترجم بين الاتنين.
export class LocalDataError extends Error {}

const DAY_AR = { sat: 'السبت', sun: 'الأحد', mon: 'الاثنين', tue: 'الثلاثاء', wed: 'الأربعاء', thu: 'الخميس', fri: 'الجمعة' }
const DAY_KEY = { ...Object.fromEntries(Object.entries(DAY_AR).map(([k, v]) => [v, k])), 'الإثنين': 'mon' }
const TYPE_AR = { lecture: 'محاضرة', section: 'سكشن', lab: 'معمل' }
const TYPE_KEY = Object.fromEntries(Object.entries(TYPE_AR).map(([k, v]) => [v, k]))

// مواد الجدول الابتدائي كلها أكواد ر46x / ر47x، يعني الفرقة الرابعة
const SEED_YEAR = 4
const uid = (p) => p + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36)
const splitMajors = (s) => String(s ?? '').split(/[،,]/).map((x) => x.trim()).filter(Boolean)
const toYear = (y) => (String(y ?? '').trim() === '' ? '' : Number(y))

// الجدول الابتدائي من mockCourses، بيتحط مرة واحدة لو مفيش مواد متخزنة خالص
export function ensureSeed(term) {
  if (!term || localStorage.getItem('attendance.db.courses') !== null) return
  const courses = []
  const slots = []
  mockCourses.forEach((c, ci) => {
    const courseId = `${term.id}:${ci + 1}`
    courses.push({ id: courseId, termId: term.id, name: c.name, code: c.code })
    c.sessions.forEach((s, si) => slots.push({
      id: `${courseId}:seed${si + 1}`, courseId, type: TYPE_KEY[s.type], year: SEED_YEAR, majors: [],
      day: DAY_KEY[s.day], from: s.from, to: s.to, room: s.room, instructor: s.instructor,
    }))
  })
  write('courses', [...read('courses'), ...courses])
  write('slots', [...read('slots'), ...slots])
}

function checkArrays() {
  for (const name of ['courses', 'slots', 'holidays', 'cancelled']) {
    const raw = localStorage.getItem('attendance.db.' + name)
    if (raw === null) continue
    let v
    try { v = JSON.parse(raw) } catch { throw new LocalDataError('corrupt ' + name) }
    if (!Array.isArray(v)) throw new LocalDataError('invalid ' + name)
  }
}

// الشكل اللي صفحة الجدول بتقراه
export function loadView(term) {
  checkArrays()
  if (!term) return { sessions: [], holidays: [], cancelled: [] }
  ensureSeed(term)
  const courses = new Map(read('courses').filter((c) => c.termId === term.id).map((c) => [c.id, c]))
  const sessions = read('slots').filter((s) => courses.has(s.courseId)).map((s) => {
    const c = courses.get(s.courseId)
    return {
      id: s.id, code: c.code ?? '', name: c.name, type: TYPE_AR[s.type] ?? s.type, instructor: s.instructor ?? '',
      day: DAY_AR[s.day] ?? s.day, from: s.from, to: s.to, room: s.room,
      year: String(s.year ?? ''), major: (s.majors ?? []).join('، '),
    }
  })
  const ids = new Set(sessions.map((s) => s.id))
  return {
    sessions,
    holidays: read('holidays'),
    cancelled: read('cancelled').filter((x) => ids.has(x.sessionId)),
  }
}

// أول موعد بيتعارض مع الموعد ده في نفس اليوم (ignoreId لوقت التعديل)
export function findConflict(data, { day, from, to }, ignoreId = null) {
  const key = DAY_KEY[day]
  return data.sessions.find((s) =>
    s.id !== ignoreId && DAY_KEY[s.day] === key &&
    toMinutes(from) < toMinutes(s.to) && toMinutes(s.from) < toMinutes(to),
  ) ?? null
}

function courseFor(term, v) {
  const courses = read('courses')
  const name = v.name.trim()
  const code = (v.code ?? '').trim()
  const found = courses.find((c) => c.termId === term.id && c.name === name)
  if (found) {
    if (code && found.code !== code) write('courses', courses.map((c) => (c.id === found.id ? { ...c, code } : c)))
    return found.id
  }
  const id = `${term.id}:${uid('c')}`
  write('courses', [...courses, { id, termId: term.id, name, code }])
  return id
}

function toSlot(term, v, id) {
  const m = splitMajors(v.major)
  return {
    id, courseId: courseFor(term, v), type: TYPE_KEY[v.type] ?? 'lecture', year: toYear(v.year), majors: m,
    day: DAY_KEY[v.day], from: v.from, to: v.to, room: v.room, instructor: v.instructor ?? '',
  }
}

export function addSession(term, v) {
  write('slots', [...read('slots'), toSlot(term, v, `${term.id}:${uid('s')}`)])
}

export function updateSession(term, id, v) {
  const old = read('slots').find((s) => s.id === id)
  if (!old) return
  const inst = v.instructor ?? old.instructor ?? ''
  write('slots', read('slots').map((s) => (s.id === id ? toSlot(term, { ...v, instructor: inst }, id) : s)))
}

export function removeSession(id) {
  write('slots', read('slots').filter((s) => s.id !== id))
  write('cancelled', read('cancelled').filter((c) => c.sessionId !== id))
}

export const addHoliday = (h) => write('holidays', [...read('holidays'), { ...h, id: uid('h') }])
export const removeHoliday = (id) => write('holidays', read('holidays').filter((h) => h.id !== id))
export const cancelSession = (c) => write('cancelled', [...read('cancelled'), { ...c, id: uid('c') }])
export const restoreSession = (id) => write('cancelled', read('cancelled').filter((c) => c.id !== id))

// لو بيانات الجدول بايظة: بنمسح المواد والمواعيد والإجازات بس (الطلاب والحضور بيفضلوا)
export function resetSchedule() {
  for (const name of ['courses', 'slots', 'holidays', 'cancelled']) {
    try { localStorage.removeItem('attendance.db.' + name) } catch { /* ignore */ }
  }
}
