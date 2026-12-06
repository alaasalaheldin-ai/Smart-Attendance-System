import { useCallback, useMemo } from 'react'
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
  // رقم نسخة المخزن: أي كتابة بترفعه. لازم يبقى جزء من حساب كل قراءة تحت،
  // عشان الـ memo التلقائي ما يسيبهوش قيمة قديمة عالقة بعد أي تعديل.
  const version = useStoreVersion()

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const students = useMemo(() => studentsInTerm(termId), [termId, version])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const courses = useMemo(() => coursesWithSessions(termId), [termId, version])

  // { [courseId]: [{ studentId, method }] } — method: manual | auto
   
  const enrollments = useMemo(() => {
    const map = {}
    allEnrollments().forEach((row) => {
      if (!courses.some((course) => course.id === row.courseId)) return
      if (!map[row.courseId]) map[row.courseId] = []
      map[row.courseId].push({ studentId: row.studentId, method: row.source ?? 'manual' })
    })
    return map
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courses, version])

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const studentsOf = useCallback((id) => studentsInTerm(id), [version])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const coursesOf = useCallback((id) => coursesWithSessions(id), [version])

   
  const api = useMemo(() => ({
    students,
    courses,
    enrollments,
    studentsOf,
    coursesOf,
    // courseId اختياري: لو اتبعت الطالب الجديد بيتضاف للمادة كمان
    addStudent: (values, courseId) => addStudentToStore({ ...values, year: Number(values.year) }, { termId, courseId }),
    updateStudent: (id, values) => updateStudentInStore(id, values),
    removeStudent: (id) => removeStudentInStore(id),
    addToCourse: (courseId, studentId) => addToCourseInStore(courseId, studentId),
    removeFromCourse: (courseId, studentId) => removeFromCourseInStore(courseId, studentId),
    importToCourse: (courseId, rows) => importToCourseInStore(courseId, rows, termId),
    replaceStudents: (id, rows) => replaceStudentsInStore(id, rows),
    clearStudents: (id) => clearStudentsInStore(id),
  }), [students, courses, enrollments, studentsOf, coursesOf, termId])

  return <StudentsContext.Provider value={api}>{children}</StudentsContext.Provider>
}
