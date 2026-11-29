// بيانات تجريبية بالكامل: مين مسجل في أنهي مادة
import { mockStudents } from '../Students/mockStudents' // قراءة بس

const extra = [
  ['عمر خالد', '4', 'حاسب'], ['مريم عادل', '4', 'حاسب'], ['كريم محمود', '4', 'رياضيات'],
  ['هبة ممدوح', '4', 'حاسب'], ['محمود سعيد', '4', 'رياضيات'], ['آية حسن', '4', 'حاسب'],
  ['مصطفى جمال', '4', 'حاسب'],
].map(([name, year, major], i) => ({
  id: 101 + i, name, code: String(20412029502200 + i), year, major, email: '', status: 'active',
}))

export const mockRegistry = [...mockStudents, ...extra]

const enroll = (ids, manualIds = []) =>
  ids.map((studentId) => ({ studentId, method: manualIds.includes(studentId) ? 'manual' : 'auto' }))

// ر469 فاضية عمدًا لتجربة حالة "مفيش طلاب"
export const mockEnrollments = {
  'ر463': enroll([1, 2, 4, 5, 101, 102, 103, 104, 105, 106, 107, 3], [101]),
  'ر471': enroll([1, 2, 3, 101, 102, 104]),
  'ر467': enroll([4, 5, 103, 105]),
  'ر461': enroll([1, 4, 106], [106]),
  'ر465': enroll([2, 5, 107]),
  'ر469': [],
}
