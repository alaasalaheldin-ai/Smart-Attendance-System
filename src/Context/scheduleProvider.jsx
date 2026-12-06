import { ScheduleContext } from './scheduleContext'
import { useTerms } from './useTerms'
import { useHealth, useStoreVersion } from '../Services/useStore'
import { repair, repairAll } from '../Services/health'
import {
  addHoliday, addSession, cancelSession, clearSchedule, loadView, removeHoliday, removeSession,
  replaceSessionsFromView, restoreSession, updateSession,
} from '../Services/scheduleService'

const SCHEDULE_KEYS = ['courses', 'slots', 'holidays', 'cancelled']

// الجدول والإجازات والجلسات الملغية لكل ترم — نفس مخزن الرئيسية وصفحة الحضور
export default function ScheduleProvider({ children }) {
  const { currentTerm } = useTerms()
  const termId = currentTerm?.id ?? null
  useStoreVersion()

  const issues = useHealth()
  const error = issues.find((issue) => SCHEDULE_KEYS.includes(issue.name)) ?? null

  const api = {
    data: error ? { sessions: [], holidays: [], cancelled: [] } : loadView(termId),
    error,
    // الجدول البايظ بيتشال (نسخة منه محفوظة في .corrupt) وبتبدأي من جديد
    reset() {
      const broken = issues.filter((issue) => SCHEDULE_KEYS.includes(issue.name))
      if (broken.length) broken.forEach((issue) => repair(issue.name))
      else repairAll()
    },
    // جدول أي ترم (صفحة الفصل بتعدل على ترم مش شرط يكون الحالي)
    scheduleOf: (id) => loadView(id),
    replaceSessions: (id, rows) => replaceSessionsFromView(id, rows),
    clearSchedule: (id) => clearSchedule(id),
    addSession: (values) => addSession(termId, values),
    updateSession: (id, values) => updateSession(termId, id, values),
    removeSession: (id) => removeSession(id),
    addHoliday: (holiday) => addHoliday(holiday),
    removeHoliday: (id) => removeHoliday(id),
    cancelSession: (item) => cancelSession(item),
    restoreSession: (id) => restoreSession(id),
  }

  return <ScheduleContext.Provider value={api}>{children}</ScheduleContext.Provider>
}
