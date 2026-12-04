import { useState } from 'react'
import { StudentsContext } from './studentsContext'
import { loadStudents, rebuildStudents, saveStudents, studentsOf } from '../Utils/studentStore'
import { useTerms } from './useTerms'

const nextIdOf = (students) => Math.max(0, ...students.map((s) => Number(s.id) || 0)) + 1

// نسخة واحدة من الطلاب لكل الصفحات، لكل ترم طلابه
export default function StudentsProvider({ children }) {
  const { currentTerm } = useTerms()
  const termId = currentTerm?.id ?? null
  const [all, setAll] = useState(() => loadStudents(termId))

  const current = studentsOf(all, termId)
  const { students, enrollments } = current

  function commitFor(id, next) {
    const map = { ...all, [id ?? 'pending']: next }
    setAll(map)
    saveStudents(map)
  }

  const commit = (next) => commitFor(termId, next)
  const of = (id) => studentsOf(all, id)

  // courseCode اختياري: لو اتبعت الطالب الجديد بيتضاف للمادة كمان
  function addStudent(values, courseCode) {
    const id = nextIdOf(students)
    commit({
      students: [...students, { ...values, id, status: 'active' }],
      enrollments: courseCode
        ? { ...enrollments, [courseCode]: [...(enrollments[courseCode] ?? []), { studentId: id, method: 'manual' }] }
        : enrollments,
    })
  }

  function updateStudent(id, values) {
    commit({ ...current, students: students.map((s) => (s.id === id ? { ...s, ...values } : s)) })
  }

  // حذف الطالب بيشيله من كل المواد كمان
  function removeStudent(id) {
    const cleaned = Object.fromEntries(
      Object.entries(enrollments).map(([code, list]) => [code, list.filter((e) => e.studentId !== id)]),
    )
    commit({ students: students.filter((s) => s.id !== id), enrollments: cleaned })
  }

  function setCourseList(code, list) {
    commit({ ...current, enrollments: { ...enrollments, [code]: list } })
  }

  function addToCourse(code, studentId) {
    setCourseList(code, [...(enrollments[code] ?? []), { studentId, method: 'manual' }])
  }

  function removeFromCourse(code, studentId) {
    setCourseList(code, (enrollments[code] ?? []).filter((e) => e.studentId !== studentId))
  }

  // rows جاية من analyzeRows بعد ما اتأكدنا إن مفيش أخطاء
  function importToCourse(code, rows) {
    const nextStudents = [...students]
    const nextList = [...(enrollments[code] ?? [])]
    let id = nextIdOf(students)

    for (const row of rows) {
      const index = nextStudents.findIndex((s) => s.code === row.code)
      const studentId = index === -1 ? id++ : nextStudents[index].id
      if (index === -1) nextStudents.push({ ...row, id: studentId, status: 'active' })
      else nextStudents[index] = { ...nextStudents[index], ...row, email: row.email || nextStudents[index].email }
      if (!nextList.some((e) => e.studentId === studentId)) nextList.push({ studentId, method: 'manual' })
    }

    commit({ students: nextStudents, enrollments: { ...enrollments, [code]: nextList } })
  }

  // استبدال قايمة طلاب ترم بقايمة جديدة (صفحة الترم)
  function replaceStudents(id, rows) {
    commitFor(id, rebuildStudents(rows, of(id)))
  }

  // حذف قايمة طلاب ترم
  function clearStudents(id) {
    commitFor(id, { students: [], enrollments: {} })
  }

  return (
    <StudentsContext.Provider
      value={{
        students,
        enrollments,
        studentsOf: of,
        addStudent,
        updateStudent,
        removeStudent,
        addToCourse,
        removeFromCourse,
        setCourseList,
        importToCourse,
        replaceStudents,
        clearStudents,
      }}
    >
      {children}
    </StudentsContext.Provider>
  )
}
