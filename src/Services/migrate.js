import { readList, write } from './db'
import { makeStudentId, normalizeStudent, rebuildAutoEnrollments, studentCode } from './studentsService'
import { DAY_KEY, TYPE_KEY } from './scheduleService'
import { mockCourses } from '../Pages/Courses/mockCourses'
import { mockRegistry } from '../Pages/Courses/mockEnrollments'
import { readTerms } from './termsStore'

// ترحيل مرة واحدة: التطبيق كان بيخزن الطلاب والجدول في مكانين (attendance.db.*
// و attendance.students.v2 / attendance.schedule.v2). هنا بنجيب اللي في النسخة
// القديمة ونحطه في المخزن الواحد، وبنحفظ النسخة القديمة في attendance.archive.*
// عشان ما يضيعش حاجة، وبعدها مفيش حد بيقراها تاني.
const OLD_STUDENTS = 'attendance.students.v2'
const OLD_SCHEDULE = 'attendance.schedule.v2'
const OLDEST_SCHEDULE = 'attendance.schedule'
const ARCHIVE = 'attendance.archive.'

const normDay = (day) => (day === 'الإثنين' ? 'الاثنين' : day)
const splitMajors = (value) => String(value ?? '').split(/[،,]/).map((item) => item.trim()).filter(Boolean)
const stamp = Date.now().toString(36)

// البيانات التجريبية القديمة (الـ 12 طالب والجدول اللي في mockCourses) بنعرفها
// من محتواها بالظبط، وبنرميها بدل ما تتحط في المخزن الواحد.
const DEMO_STUDENTS = new Set(
  mockRegistry.map((s) => [s.id, s.name, s.code, String(s.year), s.major].join('|')),
)
const DEMO_SESSIONS = new Set(
  mockCourses.flatMap((c) => c.sessions.map((s) => [c.code, c.name, s.type, normDay(s.day), s.from, s.to, s.room, s.instructor].join('|'))),
)

const isDemoStudent = (student) => DEMO_STUDENTS.has(
  [student?.id, student?.name, student?.code ?? student?.universityCode, String(student?.year), student?.major].join('|'),
)
const isDemoSession = (session) => DEMO_SESSIONS.has(
  [session?.code, session?.name, session?.type, normDay(session?.day), session?.from, session?.to, session?.room, session?.instructor].join('|'),
)

function readJson(key) {
  try {
    const raw = localStorage.getItem(key)
    return raw === null || raw === '' ? null : JSON.parse(raw)
  } catch { return null }
}

// النسخة القديمة بتتحفظ في archive وبعدها بتتشال من مكانها القديم
function archive(key) {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return
    localStorage.setItem(ARCHIVE + key.replace('attendance.', ''), raw)
    localStorage.removeItem(key)
  } catch { /* ignore */ }
}

const validBucket = (data) => !!data && typeof data === 'object' && Array.isArray(data.sessions)

// ---- الجدول ----

function migrateSchedule(terms, currentId) {
  const v2 = readJson(OLD_SCHEDULE)
  const oldest = readJson(OLDEST_SCHEDULE)
  const source = new Map()

  if (v2 && typeof v2 === 'object' && !Array.isArray(v2)) {
    Object.entries(v2).forEach(([termId, data]) => { if (validBucket(data)) source.set(termId, data) })
  } else if (validBucket(oldest) && currentId) {
    // النسخة الأقدم: جدول واحد للتطبيق كله، بيتبع الترم الحالي
    source.set(currentId, oldest)
  }

  let touched = false
  source.forEach((bucket, termId) => {
    if (!termId || !terms.some((term) => term.id === termId)) return
    touched = migrateScheduleForTerm(termId, bucket) || touched
  })
  return touched
}

function migrateScheduleForTerm(termId, bucket) {
  const courses = readList('courses').filter((course) => course.termId === termId)
  const slots = readList('slots').filter((slot) => courses.some((course) => course.id === slot.courseId))
  const sessionRows = readList('sessions')
  const attendanceRows = readList('attendance')
  const withRecords = new Set([
    ...sessionRows.map((row) => row.slotId ?? String(row.id).slice(0, String(row.id).lastIndexOf('_'))),
    ...attendanceRows.map((row) => String(row.sessionId).slice(0, String(row.sessionId).lastIndexOf('_'))),
  ])

  const realSessions = (bucket.sessions ?? []).filter((session) => session && session.name && !isDemoSession(session))
  const realHolidays = (bucket.holidays ?? []).filter((holiday) => holiday && holiday.from)
  const realCancelled = (bucket.cancelled ?? []).filter((item) => item && item.sessionId && item.date)

  // مفيش حاجة حقيقية في النسخة القديمة: بنشيل بس بذرة العرض التجريبي من المخزن الواحد
  if (!realSessions.length && !realHolidays.length && !realCancelled.length) {
    const seeds = slots.filter((slot) => String(slot.id).includes(':seed') && !withRecords.has(slot.id))
    if (!seeds.length) return false
    write('slots', readList('slots').filter((slot) => !seeds.some((seed) => seed.id === slot.id)))
    return true
  }

  const courseByName = new Map(courses.map((course) => [course.name, course]))
  const created = []
  const courseIdFor = (session) => {
    const name = String(session.name).trim()
    const found = courseByName.get(name)
    if (found) return found.id
    const id = `${termId}:${stamp}c${created.length}`
    const course = { id, termId, name, code: String(session.code ?? '').trim() }
    courseByName.set(name, course)
    created.push(course)
    return id
  }

  const used = new Set()
  const nextSlots = realSessions.map((session, index) => {
    const courseId = courseIdFor(session)
    const type = TYPE_KEY[session.type] ?? session.type ?? 'lecture'
    const day = DAY_KEY[normDay(session.day)] ?? 'sat'
    const name = String(session.name).trim()
    // نفس الحصة اللي كانت متخزنة قبل كده بتاخد نفس الـ id، عشان الحضور يفضل مربوط
    const same = slots.find((slot) => {
      const course = courses.find((item) => item.id === slot.courseId)
      return !used.has(slot.id) && course?.name === name && slot.type === type && slot.day === day
    })
    const id = same?.id ?? `${termId}:m${stamp}${index}`
    used.add(id)
    const majors = splitMajors(session.major)
    return {
      id,
      courseId,
      type,
      // لو الجدول القديم كان سايب الفرقة/التخصص فاضيين، بناخدهم من الموعد اللي كان متخزن
      // عشان الجلسة تفضل عارفة طلابها
      year: Number(session.year) || same?.year || '',
      majors: majors.length ? majors : (same?.majors ?? []),
      day,
      from: session.from,
      to: session.to,
      room: session.room,
      instructor: session.instructor ?? same?.instructor ?? '',
    }
  })

  // الحصص اللي عليها سجلات ومش موجودة في جدولها الجديد: بتفضل موجودة عشان تقاريرها ما تضيعش
  slots.forEach((slot) => {
    if (used.has(slot.id) || !withRecords.has(slot.id)) return
    nextSlots.push(slot)
    used.add(slot.id)
  })

  const otherCourses = readList('courses').filter((course) => course.termId !== termId)
  write('courses', [...otherCourses, ...courses.filter((course) => !created.some((item) => item.id === course.id)), ...created])
  write('slots', [...readList('slots').filter((slot) => !slots.some((item) => item.id === slot.id)), ...nextSlots])

  const holidays = readList('holidays')
  const newHolidays = realHolidays
    .filter((holiday) => !holidays.some((item) => item.from === holiday.from && item.to === holiday.to))
    .map((holiday, index) => ({ id: `h${stamp}${index}`, from: holiday.from, to: holiday.to, reason: holiday.reason ?? '' }))
  if (newHolidays.length) write('holidays', [...holidays, ...newHolidays])

  const cancelled = readList('cancelled')
  const newCancelled = realCancelled
    .filter((item) => used.has(item.sessionId))
    .filter((item) => !cancelled.some((row) => row.sessionId === item.sessionId && row.date === item.date))
    .map((item, index) => ({ id: `c${stamp}${index}`, sessionId: item.sessionId, date: item.date, reason: item.reason ?? '' }))
  if (newCancelled.length) write('cancelled', [...cancelled, ...newCancelled])

  return true
}

// ---- الطلاب ----

function migrateStudents(terms, currentId) {
  const v2 = readJson(OLD_STUDENTS)
  const buckets = v2 && typeof v2 === 'object' && !Array.isArray(v2) ? v2 : null
  if (!buckets) return false

  const courses = readList('courses')
  const enrollments = readList('enrollments')
  const existing = readList('students').map(normalizeStudent)
  const byId = new Map(existing.map((student) => [student.id, student]))

  // الطلاب اللي في المخزن الواحد بس ومكتوب عليهم ترم
  const termOfEnrollment = new Map(courses.map((course) => [course.id, course.termId]))
  const enrolledTerms = new Map()
  enrollments.forEach((row) => {
    const term = termOfEnrollment.get(row.courseId)
    if (!term) return
    if (!enrolledTerms.has(row.studentId)) enrolledTerms.set(row.studentId, new Set())
    enrolledTerms.get(row.studentId).add(term)
  })

  existing.forEach((student) => {
    if (student.termId) return
    const term = [...(enrolledTerms.get(student.id) ?? [])][0] ?? currentId
    if (!term) return
    byId.set(student.id, { ...student, termId: term })
  })

  // طلاب النسخة القديمة (بدون النسخة التجريبية)
  Object.entries(buckets).forEach(([termId, bucket]) => {
    if (!termId || !terms.some((term) => term.id === termId)) return
    const students = Array.isArray(bucket?.students) ? bucket.students : []
    students.forEach((student) => {
      if (!student || isDemoStudent(student)) return
      const code = studentCode(student)
      if (!code) return
      const id = makeStudentId(termId, code)
      if (byId.has(id)) return
      byId.set(id, normalizeStudent({ ...student, code, termId, id }))
    })
  })

  write('students', [...byId.values()])

  // تسجيل النسخة القديمة كان بكود المادة، بنحوّله لـ id المادة
  const rows = [...readList('enrollments')]
  Object.entries(buckets).forEach(([termId, bucket]) => {
    const termCourses = courses.filter((course) => course.termId === termId)
    const codeById = new Map((bucket?.students ?? []).map((student) => [student?.id, studentCode(student)]))
    Object.entries(bucket?.enrollments ?? {}).forEach(([courseCode, list]) => {
      const course = termCourses.find((item) => item.code === courseCode || item.name === courseCode)
      if (!course || !Array.isArray(list)) return
      list.forEach((entry) => {
        const code = codeById.get(entry?.studentId)
        if (!code) return
        const student = [...byId.values()].find((item) => item.termId === termId && item.code === code)
        if (!student) return
        if (rows.some((row) => row.courseId === course.id && row.studentId === student.id)) return
        rows.push({
          id: `${course.id}|${student.id}`,
          courseId: course.id,
          studentId: student.id,
          source: entry.method === 'manual' ? 'manual' : 'auto',
        })
      })
    })
  })
  write('enrollments', rows)
  rebuildAutoEnrollments()
  return true
}

// بيتنادى مرة واحدة قبل ما التطبيق يرسم
export function migrate() {
  let changed = false
  try {
    const { terms, currentId } = readTerms()
    changed = migrateSchedule(terms, currentId) || changed
    changed = migrateStudents(terms, currentId) || changed
  } catch (error) {
    // لو الترحيل وقع، بنسيب النسخة القديمة زي ما هي ونكمل — التطبيق مايقفش
    console.error('migration failed', error)
    return false
  }
  // بعد ما البيانات بقت في المخزن الواحد، النسخة القديمة بتتحفظ وتتشال
  archive(OLD_STUDENTS)
  archive(OLD_SCHEDULE)
  archive(OLDEST_SCHEDULE)
  return changed
}
