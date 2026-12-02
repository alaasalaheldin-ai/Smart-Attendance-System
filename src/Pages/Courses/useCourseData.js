import { useStudents } from '../../Context/useStudents'
import { mockCourses } from './mockCourses'

// بيانات صفحة المواد: المواد من هنا، والطلاب من المخزن المشترك
export function useCourseData() {
  const { students, enrollments, addStudent, addToCourse, removeFromCourse, importToCourse } = useStudents()

  function studentsOf(courseCode) {
    return (enrollments[courseCode] ?? []).map(({ studentId, method }) => ({
      ...students.find((s) => s.id === studentId),
      method,
    }))
  }

  // طالب جديد: يتسجل في البرنامج ويتضاف للمادة مرة واحدة
  const createInCourse = (courseCode, values) => addStudent(values, courseCode)

  return { courses: mockCourses, registry: students, studentsOf, createInCourse, addToCourse, removeFromCourse, importToCourse }
}
