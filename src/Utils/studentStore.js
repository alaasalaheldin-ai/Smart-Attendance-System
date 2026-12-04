import { mockEnrollments, mockRegistry } from '../Pages/Courses/mockEnrollments'

// طلاب كل ترم لوحدهم: { [termId]: { students, enrollments } }
const KEY = 'attendance.students.v2'
const EMPTY = { students: [], enrollments: {} }

const valid = (s) => !!s && Array.isArray(s.students) && !!s.enrollments && typeof s.enrollments === 'object'

// أول ترم في التطبيق بياخد الطلاب التجريبيين، والترمات الجديدة بتبدأ فاضية
export function seedStudents() {
  return {
    students: mockRegistry.map((s) => ({ ...s })),
    enrollments: Object.fromEntries(
      Object.entries(mockEnrollments).map(([code, list]) => [code, list.map((e) => ({ ...e }))]),
    ),
  }
}

// طلاب ترم معين
export function studentsOf(all, termId) {
  if (termId && valid(all[termId])) return all[termId]
  if (Object.keys(all).length) return EMPTY
  return seedStudents()
}

export function loadStudents(termId) {
  let all = null
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) all = parsed
    }
  } catch { /* ملف بايظ: بنبدأ من الأول */ }
  if (all && Object.keys(all).length) return all
  const next = termId ? { [termId]: seedStudents() } : {}
  saveStudents(next)
  return next
}

export function saveStudents(all) {
  try { localStorage.setItem(KEY, JSON.stringify(all)) } catch { /* ignore */ }
}

// قايمة طلاب جديدة: كل طالب بياخد id جديد، والمواد بتتنقل بالكود الجامعي
export function rebuildStudents(rows, old) {
  const students = rows.map((row, i) => ({ ...row, id: i + 1, status: row.status ?? 'active' }))
  const oldCode = new Map(old.students.map((s) => [s.id, s.code]))
  const newId = new Map(students.map((s) => [s.code, s.id]))
  const enrollments = Object.fromEntries(
    Object.entries(old.enrollments).map(([code, list]) => [
      code,
      list.flatMap((e) => {
        const id = newId.get(oldCode.get(e.studentId))
        return id ? [{ ...e, studentId: id }] : []
      }),
    ]),
  )
  return { students, enrollments }
}
