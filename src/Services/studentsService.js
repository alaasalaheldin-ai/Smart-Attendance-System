import { readList, write } from './db'

// الطلاب وتسجيلهم في المواد، كلهم في مخزن واحد (attendance.db.students / enrollments)
// كل طالب ليه كود جامعي واحد، وid ثابت بيتبني من الترم + الكود عشان الحضور يفضل مربوط بيه.
export const studentCode = (student) => String(student?.code ?? student?.universityCode ?? '').trim()

const toYear = (value) => {
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? n : ''
}

export const makeStudentId = (termId, code) => `s_${termId ? termId + '_' : ''}${code}`

export function normalizeStudent(student) {
  const code = studentCode(student)
  return {
    ...student,
    id: student.id ?? makeStudentId(student.termId ?? null, code),
    code,
    year: toYear(student.year),
    status: student.status ?? 'active',
  }
}

export const allStudents = () => readList('students').map(normalizeStudent)
export const allEnrollments = () => readList('enrollments').filter((e) => e && e.courseId && e.studentId)

const termOfCourse = (courseId, courses) => courses.find((c) => c.id === courseId)?.termId ?? null

// الترم اللي الطالب بيتحسب عليه: مكتوب عليه، أو الترم بتاع المواد اللي هو متسجل فيها
export function termOfStudent(student, courses = readList('courses'), enrollments = allEnrollments()) {
  if (student.termId) return student.termId
  const mine = enrollments.filter((e) => e.studentId === student.id)
  for (const row of mine) {
    const term = termOfCourse(row.courseId, courses)
    if (term) return term
  }
  return null
}

export function studentsInTerm(termId) {
  const all = allStudents()
  if (!termId) return all
  const courses = readList('courses')
  const enrollments = allEnrollments()
  return all.filter((student) => termOfStudent(student, courses, enrollments) === termId)
}

export function studentsOfCourse(courseId) {
  const ids = new Set(allEnrollments().filter((e) => e.courseId === courseId).map((e) => e.studentId))
  return allStudents().filter((student) => ids.has(student.id))
}

export function saveStudentList(list) {
  write('students', list)
}

// المواعيد بتحدد مين المفروض يحضر: نفس الفرقة والتخصص
export function rebuildAutoEnrollments() {
  const students = allStudents()
  const courses = readList('courses')
  const slots = readList('slots')
  const current = allEnrollments()
  const manual = current.filter((e) => e.source === 'manual')
  const auto = []
  courses.forEach((course) => {
    const courseSlots = slots.filter((slot) => slot.courseId === course.id)
    if (!courseSlots.length) return
    students.forEach((student) => {
      if (termOfStudent(student, courses, current) !== course.termId) return
      const match = courseSlots.some(
        (slot) => Number(slot.year) === Number(student.year) &&
          (!slot.majors?.length || slot.majors.includes(student.major)),
      )
      if (match) auto.push({ id: `${course.id}|${student.id}`, courseId: course.id, studentId: student.id, source: 'auto' })
    })
  })
  const manualIds = new Set(manual.map((e) => e.id))
  write('enrollments', [...manual, ...auto.filter((e) => !manualIds.has(e.id))])
}

function upsertStudent(values, { termId = null, courseId = null } = {}) {
  const code = studentCode(values)
  if (!code) return null
  const list = allStudents()
  const id = makeStudentId(termId, code)
  const index = list.findIndex((student) => student.id === id)
  const next = {
    ...(index === -1 ? {} : list[index]),
    ...values,
    code,
    year: toYear(values.year),
    id,
    termId: termId ?? list[index]?.termId ?? null,
    status: values.status ?? list[index]?.status ?? 'active',
  }
  const updated = index === -1 ? [...list, next] : list.map((student, i) => (i === index ? next : student))
  saveStudentList(updated)
  if (courseId) addToCourse(courseId, id)
  // الطالب الجديد بيتوزع على مواد فرقته وتخصصه زي باقي الطلاب
  rebuildAutoEnrollments()
  return id
}

// طالب جديد من صفحة الطلاب أو من مودال "طالب جديد" جوه المادة
export function addStudent(values, options = {}) {
  return upsertStudent(values, options)
}

export function updateStudent(id, values) {
  const list = allStudents()
  saveStudentList(list.map((student) => (
    student.id === id
      ? { ...student, ...values, code: studentCode({ ...student, ...values }), year: toYear(values.year ?? student.year) }
      : student
  )))
}

// حذف الطالب بيشيله من المواد، وسجلات الحضور القديمة بتفضل زي ما هي
export function removeStudent(id) {
  saveStudentList(allStudents().filter((student) => student.id !== id))
  write('enrollments', allEnrollments().filter((row) => row.studentId !== id))
}

export function addToCourse(courseId, studentId) {
  const rows = allEnrollments()
  if (rows.some((row) => row.courseId === courseId && row.studentId === studentId)) return
  write('enrollments', [...rows, { id: `${courseId}|${studentId}`, courseId, studentId, source: 'manual' }])
}

export function removeFromCourse(courseId, studentId) {
  write('enrollments', allEnrollments().filter((row) => !(row.courseId === courseId && row.studentId === studentId)))
}

export function setCourseStudents(courseId, studentIds, source = 'manual') {
  const others = allEnrollments().filter((row) => row.courseId !== courseId)
  const rows = studentIds.map((studentId) => ({
    id: `${courseId}|${studentId}`, courseId, studentId, source,
  }))
  write('enrollments', [...others, ...rows])
}

// استيراد شيت طلاب لمادة: الطالب الموجود بيتحدّث والجديد بيتضاف
export function importToCourse(courseId, rows, termId) {
  const ids = []
  rows.forEach((row) => {
    const id = upsertStudent({ ...row, code: row.code ?? row.universityCode }, { termId })
    if (id) ids.push(id)
  })
  const existing = allEnrollments().filter((row) => row.courseId === courseId)
  const already = new Set(existing.map((row) => row.studentId))
  const added = ids.filter((id) => !already.has(id)).map((studentId) => ({
    id: `${courseId}|${studentId}`, courseId, studentId, source: 'manual',
  }))
  if (added.length) write('enrollments', [...allEnrollments(), ...added])
  rebuildAutoEnrollments()
}

// استبدال قايمة طلاب ترم بقايمة جديدة: التسجيل في المواد بيتنقل بالكود الجامعي
export function replaceStudents(termId, rows) {
  const before = studentsInTerm(termId)
  const oldCode = new Map(before.map((student) => [student.id, student.code]))
  const enrollments = allEnrollments()
  const others = allStudents().filter((student) => !before.some((item) => item.id === student.id))
  const next = rows.map((row) => normalizeStudent({ ...row, code: row.code ?? row.universityCode, termId, id: makeStudentId(termId, row.code ?? row.universityCode) }))
  const newIdByCode = new Map(next.map((student) => [student.code, student.id]))
  const moved = enrollments
    .filter((row) => oldCode.has(row.studentId))
    .flatMap((row) => {
      const id = newIdByCode.get(oldCode.get(row.studentId))
      return id ? [{ ...row, id: `${row.courseId}|${id}`, studentId: id }] : []
    })
  const kept = enrollments.filter((row) => !oldCode.has(row.studentId))
  saveStudentList([...others, ...next])
  write('enrollments', [...kept, ...moved])
}

export function clearStudents(termId) {
  const removed = new Set(studentsInTerm(termId).map((student) => student.id))
  saveStudentList(allStudents().filter((student) => !removed.has(student.id)))
  write('enrollments', allEnrollments().filter((row) => !removed.has(row.studentId)))
}

export function knownMajors() {
  const fromSlots = readList('slots').flatMap((slot) => slot.majors ?? [])
  const fromStudents = allStudents().map((student) => student.major)
  return [...new Set([...fromSlots, ...fromStudents].filter(Boolean))]
}
