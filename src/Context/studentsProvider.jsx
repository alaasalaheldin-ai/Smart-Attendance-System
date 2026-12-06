import { StudentsContext } from './studentsContext'
import { useTerms } from './useTerms'
import { useStoreVersion } from '../Services/useStore'
import { coursesWithSessions } from '../Services/scheduleService'
import {
  addStudent as addStudentToStore,
  addToCourse as addToCourseInStore,
  clearStudents as clearStudentsInStore,
  importToCourse as importToCourseInStore,
  removeFromCourse as removeFromCourseInStore,
  removeStudent as removeStudentInStore,
  replaceStudents as replaceStudentsInStore,
  studentsInTerm,
  allEnrollments,
  updateStudent as updateStudentInStore,
} from '../Services/studentsService'

// الطلاب والمواد: قارئ واحد للمخزن، فصفحة الطلاب والمواد والكارنيهات والفصل
// كلهم بيشوفوا نفس البيانات اللي الجلسات والحضور بيقروا منها.
export default function StudentsProvider({ children }) {
  const { currentTerm } = useTerms()
  const termId = currentTerm?.id ?? null
  useStoreVersion()

  const students = studentsInTerm(termId)
  const courses = coursesWithSessions(termId)

  // { [courseId]: [{ studentId, method }] } — method: manual | auto
  const enrollments = {}
  allEnrollments().forEach((row) => {
    if (!courses.some((course) => course.id === row.courseId)) return
    if (!enrollments[row.courseId]) enrollments[row.courseId] = []
    enrollments[row.courseId].push({ studentId: row.studentId, method: row.source ?? 'manual' })
  })

  const api = {
    students,
    courses,
    enrollments,
    studentsOf: (id) => studentsInTerm(id),
    coursesOf: (id) => coursesWithSessions(id),
    // courseId اختياري: لو اتبعت الطالب الجديد بيتضاف للمادة كمان
    addStudent: (values, courseId) => addStudentToStore({ ...values, year: Number(values.year) }, { termId, courseId }),
    updateStudent: (id, values) => updateStudentInStore(id, values),
    removeStudent: (id) => removeStudentInStore(id),
    addToCourse: (courseId, studentId) => addToCourseInStore(courseId, studentId),
    removeFromCourse: (courseId, studentId) => removeFromCourseInStore(courseId, studentId),
    importToCourse: (courseId, rows) => importToCourseInStore(courseId, rows, termId),
    replaceStudents: (id, rows) => replaceStudentsInStore(id, rows),
    clearStudents: (id) => clearStudentsInStore(id),
  }

  return <StudentsContext.Provider value={api}>{children}</StudentsContext.Provider>
}
