import { useState } from 'react'
import { StudentsContext } from './studentsContext'
import { mockEnrollments, mockRegistry } from '../Pages/Courses/mockEnrollments'

// نسخة واحدة من الطلاب لكل الصفحات. لسه في الذاكرة بس (بتروح مع إعادة التحميل)
export default function StudentsProvider({ children }) {
  const [data, setData] = useState({ students: mockRegistry, enrollments: mockEnrollments })
  const { students, enrollments } = data

  const nextId = () => Math.max(0, ...students.map((s) => s.id)) + 1

  // courseCode اختياري: لو اتبعت الطالب الجديد بيتضاف للمادة كمان
  function addStudent(values, courseCode) {
    const id = nextId()
    setData({
      students: [...students, { ...values, id, status: 'active' }],
      enrollments: courseCode
        ? { ...enrollments, [courseCode]: [...(enrollments[courseCode] ?? []), { studentId: id, method: 'manual' }] }
        : enrollments,
    })
  }

  function updateStudent(id, values) {
    setData({ ...data, students: students.map((s) => (s.id === id ? { ...s, ...values } : s)) })
  }

  // حذف الطالب بيشيله من كل المواد كمان
  function removeStudent(id) {
    const cleaned = Object.fromEntries(
      Object.entries(enrollments).map(([code, list]) => [code, list.filter((e) => e.studentId !== id)]),
    )
    setData({ students: students.filter((s) => s.id !== id), enrollments: cleaned })
  }

  function setCourseList(code, list) {
    setData({ ...data, enrollments: { ...enrollments, [code]: list } })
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
    let id = nextId()

    for (const row of rows) {
      const index = nextStudents.findIndex((s) => s.code === row.code)
      const studentId = index === -1 ? id++ : nextStudents[index].id
      if (index === -1) nextStudents.push({ ...row, id: studentId, status: 'active' })
      else nextStudents[index] = { ...nextStudents[index], ...row, email: row.email || nextStudents[index].email }
      if (!nextList.some((e) => e.studentId === studentId)) nextList.push({ studentId, method: 'manual' })
    }

    setData({ students: nextStudents, enrollments: { ...enrollments, [code]: nextList } })
  }

  return (
    <StudentsContext.Provider
      value={{ students, enrollments, addStudent, updateStudent, removeStudent, addToCourse, removeFromCourse, importToCourse }}
    >
      {children}
    </StudentsContext.Provider>
  )
}
