import { readList, write } from './db'
import { toMinutes } from '../Utils/dates'
import { rebuildAutoEnrollments } from './studentsService'

// الجدول (المواد + المواعيد + الإجازات + الجلسات الملغية) في نفس المخزن اللي الرئيسية
// وصفحة الحضور بيقروا منه. الشكل المتخزن بمفاتيح إنجليزي، وصفحة الجدول بتشتغل بالعربي،
// فالملف ده هو الترجمة الوحيدة بين الاتنين.
export const DAY_AR = { sat: 'السبت', sun: 'الأحد', mon: 'الاثنين', tue: 'الثلاثاء', wed: 'الأربعاء', thu: 'الخميس', fri: 'الجمعة' }
export const DAY_KEY = { ...Object.fromEntries(Object.entries(DAY_AR).map(([key, label]) => [label, key])), 'الإثنين': 'mon' }
export const TYPE_AR = { lecture: 'محاضرة', section: 'سكشن', lab: 'معمل' }
export const TYPE_KEY = Object.fromEntries(Object.entries(TYPE_AR).map(([key, label]) => [label, key]))

const uid = (prefix) => prefix + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36)
const splitMajors = (value) => String(value ?? '').split(/[،,]/).map((item) => item.trim()).filter(Boolean)
const toYear = (value) => (String(value ?? '').trim() === '' ? '' : Number(value))
const normDay = (day) => (day === 'الإثنين' ? 'الاثنين' : day)

export const allCourses = () => readList('courses')
export const allSlots = () => readList('slots')

export const coursesOfTerm = (termId) => allCourses().filter((course) => course.termId === termId)
export const slotsOfTerm = (termId) => {
  const ids = new Set(coursesOfTerm(termId).map((course) => course.id))
  return allSlots().filter((slot) => ids.has(slot.courseId))
}

// الشكل اللي صفحة الجدول وصفحة الفصل بيقراه
export function slotView(slot, course) {
  return {
    id: slot.id,
    code: course?.code ?? '',
    name: course?.name ?? '',
    type: TYPE_AR[slot.type] ?? slot.type,
    instructor: slot.instructor ?? '',
    day: DAY_AR[slot.day] ?? slot.day,
    from: slot.from,
    to: slot.to,
    room: slot.room,
    year: String(slot.year ?? ''),
    major: (slot.majors ?? []).join('، '),
  }
}

export function loadView(termId) {
  if (!termId) return { sessions: [], holidays: [], cancelled: [] }
  const courses = new Map(coursesOfTerm(termId).map((course) => [course.id, course]))
  const sessions = allSlots()
    .filter((slot) => courses.has(slot.courseId))
    .map((slot) => slotView(slot, courses.get(slot.courseId)))
  const ids = new Set(sessions.map((session) => session.id))
  return {
    sessions,
    holidays: readList('holidays'),
    cancelled: readList('cancelled').filter((item) => ids.has(item.sessionId)),
  }
}

// مواد الترم ومواعيدها بصيغة صفحة المواد
export function coursesWithSessions(termId) {
  const courses = coursesOfTerm(termId)
  const slots = allSlots()
  return courses.map((course) => ({
    id: course.id,
    name: course.name,
    code: course.code ?? '',
    sessions: slots
      .filter((slot) => slot.courseId === course.id)
      .map((slot) => ({
        id: slot.id,
        type: TYPE_AR[slot.type] ?? slot.type,
        instructor: slot.instructor ?? '',
        day: DAY_AR[slot.day] ?? slot.day,
        from: slot.from,
        to: slot.to,
        room: slot.room,
      })),
  }))
}

export function findConflict(sessions, { day, from, to }, ignoreId = null) {
  const key = normDay(day)
  return sessions.find((session) => (
    session.id !== ignoreId &&
    normDay(session.day) === key &&
    toMinutes(from) < toMinutes(session.to) && toMinutes(session.from) < toMinutes(to)
  )) ?? null
}

// موعد واحد بالشكل المتخزن
function toSlot(termId, values, id) {
  return {
    id,
    courseId: courseFor(termId, values),
    type: TYPE_KEY[values.type] ?? values.type ?? 'lecture',
    year: toYear(values.year),
    majors: Array.isArray(values.majors) ? values.majors : splitMajors(values.major),
    day: DAY_KEY[values.day] ?? values.day,
    from: values.from,
    to: values.to,
    room: values.room,
    instructor: values.instructor ?? '',
  }
}

// المادة بتتطابق بالاسم جوه الترم، والكود بيتحدّث لو اتغيّر
function courseFor(termId, values) {
  const courses = allCourses()
  const name = String(values.name ?? '').trim()
  const code = String(values.code ?? '').trim()
  const found = courses.find((course) => course.termId === termId && course.name === name)
  if (found) {
    if (code && found.code !== code) {
      write('courses', courses.map((course) => (course.id === found.id ? { ...course, code } : course)))
    }
    return found.id
  }
  const id = `${termId}:${uid('c')}`
  write('courses', [...courses, { id, termId, name, code }])
  return id
}

export function addSession(termId, values) {
  const slot = toSlot(termId, values, `${termId}:${uid('s')}`)
  write('slots', [...allSlots(), slot])
  rebuildAutoEnrollments()
  return slot.id
}

export function updateSession(termId, id, values) {
  const old = allSlots().find((slot) => slot.id === id)
  if (!old) return
  const next = toSlot(termId, { ...values, instructor: values.instructor ?? old.instructor ?? '' }, id)
  write('slots', allSlots().map((slot) => (slot.id === id ? next : slot)))
  rebuildAutoEnrollments()
}

export function removeSession(id) {
  write('slots', allSlots().filter((slot) => slot.id !== id))
  write('cancelled', readList('cancelled').filter((item) => item.sessionId !== id))
  rebuildAutoEnrollments()
}

export const addHoliday = (holiday) => write('holidays', [...readList('holidays'), { ...holiday, id: uid('h') }])
export const removeHoliday = (id) => write('holidays', readList('holidays').filter((item) => item.id !== id))
export const cancelSession = (item) => write('cancelled', [...readList('cancelled'), { ...item, id: uid('c') }])
export const restoreSession = (id) => write('cancelled', readList('cancelled').filter((item) => item.id !== id))

// استبدال جدول ترم كامل. الموعد اللي ليه نفس (المادة + النوع + اليوم) بياخد نفس الـ id
// عشان الجلسات والحضور اللي اتسجلوا عليه ما يضيعوش.
export function replaceSessionsFromSlots(termId, rows) {
  const oldCourses = coursesOfTerm(termId)
  const oldSlots = allSlots().filter((slot) => oldCourses.some((course) => course.id === slot.courseId))
  const courseIdByName = new Map(oldCourses.map((course) => [course.name, course.id]))
  const codeById = new Map()
  const created = []
  const nextSlots = []
  const usedIds = new Set()

  rows.forEach((row, index) => {
    const name = String(row.name ?? '').trim()
    if (!name) return
    let courseId = courseIdByName.get(name)
    if (!courseId) {
      courseId = `${termId}:${uid('c')}`
      courseIdByName.set(name, courseId)
      created.push({ id: courseId, termId, name, code: String(row.code ?? '').trim() })
    } else if (String(row.code ?? '').trim()) {
      codeById.set(courseId, String(row.code).trim())
    }
    const key = `${name}|${row.type}|${row.day}`
    const previous = oldSlots.find((slot) => {
      const course = oldCourses.find((item) => item.id === slot.courseId)
      return course && `${course.name}|${slot.type}|${slot.day}` === key && !usedIds.has(slot.id)
    })
    const id = previous?.id ?? `${termId}:s${Date.now().toString(36)}${index}`
    usedIds.add(id)
    nextSlots.push({
      id,
      courseId,
      type: row.type,
      year: toYear(row.year),
      majors: row.majors ?? [],
      day: row.day,
      from: row.from,
      to: row.to,
      room: row.room,
      instructor: row.instructor ?? previous?.instructor ?? '',
    })
  })

  // كل مادة مستخدمة في الجدول الجديد بتفضل موجودة (القديمة بنفس الـ id أو الجديدة)
  const createdById = new Map(created.map((course) => [course.id, course]))
  const usedCourses = [...new Set(nextSlots.map((slot) => slot.courseId))]
    .map((id) => createdById.get(id) ?? oldCourses.find((course) => course.id === id))
    .filter(Boolean)
    .map((course) => ({ ...course, code: codeById.get(course.id) ?? course.code ?? '' }))

  const otherCourses = allCourses().filter((course) => course.termId !== termId)
  write('courses', [...otherCourses, ...usedCourses])
  write('slots', [...allSlots().filter((slot) => !oldSlots.some((item) => item.id === slot.id)), ...nextSlots])
  rebuildAutoEnrollments()
}

// نفس الحكاية، بس بصفوف صفحة الفصل (عربي: النوع واليوم)
export function replaceSessionsFromView(termId, rows) {
  replaceSessionsFromSlots(termId, rows.map((row) => ({
    name: row.name,
    code: row.code,
    type: TYPE_KEY[row.type] ?? 'lecture',
    year: row.year,
    majors: splitMajors(row.major),
    day: DAY_KEY[normDay(row.day)] ?? 'sat',
    from: row.from,
    to: row.to,
    room: row.room,
    instructor: row.instructor ?? '',
  })))
}

// حذف جدول ترم: المواد والمواعيد والإجازات بس، الطلاب والحضور بيفضلوا
export function clearSchedule(termId) {
  const courseIds = new Set(coursesOfTerm(termId).map((course) => course.id))
  const slotIds = new Set(allSlots().filter((slot) => courseIds.has(slot.courseId)).map((slot) => slot.id))
  write('slots', allSlots().filter((slot) => !slotIds.has(slot.id)))
  write('courses', allCourses().filter((course) => course.termId !== termId))
  write('cancelled', readList('cancelled').filter((item) => !slotIds.has(item.sessionId)))
  write('enrollments', readList('enrollments').filter((row) => !courseIds.has(row.courseId)))
}
