import { useStudents } from '../../Context/useStudents'
import { mockCourses } from './mockCourses'

// بيانات صفحة المواد: المواد من هنا، والطلاب من المخزن المشترك
export function useCourseData() {
  const { students, enrollments, addToCourse, removeFromCourse, importToCourse } = useStudents()

  function studentsOf(courseCode) {
    return (enrollments[courseCode] ?? []).map(({ studentId, method }) => ({
      ...students.find((s) => s.id === studentId),
      method,
    }))
  }

  return { courses: mockCourses, registry: students, studentsOf, addToCourse, removeFromCourse, importToCourse }
}
