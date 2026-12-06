import { studentsInTerm, addStudent, knownMajors, rebuildAutoEnrollments } from './studentsService'
import { replaceSessionsFromSlots } from './scheduleService'
import { readTerms } from './termsStore'

// خطوات البداية: بنكتب في نفس المخزن اللي كل الصفحات بتقرا منه
export async function getStudents(termId) {
  const { currentId } = readTerms()
  return studentsInTerm(termId ?? currentId)
}

export async function getKnownMajors() {
  return knownMajors()
}

// استبدال مواد ومواعيد الترم باللي في الملف
export async function saveSchedule(termId, rows) {
  replaceSessionsFromSlots(termId, rows)
}

// الطالب الموجود بيتحدّث والجديد بيتضاف، وكلهم على الترم
export async function saveStudents(rows, termId) {
  const { currentId } = readTerms()
  const id = termId ?? currentId
  rows.forEach((row) => addStudent({ ...row, code: row.code ?? row.universityCode }, { termId: id }))
  // بعد ما القايمة كلها اتسجلت، بنوزع الطلاب على المواد مرة واحدة
  rebuildAutoEnrollments()
}
