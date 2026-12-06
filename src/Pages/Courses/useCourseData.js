import { useStudents } from '../../Context/useStudents'

// بيانات صفحة المواد: المواد والطلاب من المخزن المشترك
export function useCourseData() {
  const { students, courses, enrollments, addStudent, addToCourse, removeFromCourse, importToCourse } = useStudents()

  function studentsOf(courseId) {
    return (enrollments[courseId] ?? [])
      .map(({ studentId, method }) => {
        const student = students.find((item) => item.id === studentId)
        return student ? { ...student, method } : null
      })
      .filter(Boolean)
  }

  // طالب جديد: يتسجل في البرنامج ويتضاف للمادة مرة واحدة
  const createInCourse = (courseId, values) => addStudent(values, courseId)

  return { courses, registry: students, studentsOf, createInCourse, addToCourse, removeFromCourse, importToCourse }
}
