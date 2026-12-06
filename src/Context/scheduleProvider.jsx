import { useCallback, useMemo } from 'react'
import { ScheduleContext } from './scheduleContext'
import { useTerms } from './useTerms'
import { useHealth, useStoreVersion } from '../Services/useStore'
import { repair, repairAll } from '../Services/health'
import {
  addHoliday, addSession, cancelSession, clearSchedule, loadView, removeHoliday, removeSession,
  replaceSessionsFromView, restoreSession, updateSession,
} from '../Services/scheduleService'

const SCHEDULE_KEYS = ['courses', 'slots', 'holidays', 'cancelled']
const EMPTY = { sessions: [], holidays: [], cancelled: [] }

// الجدول والإجازات والجلسات الملغية لكل ترم — نفس مخزن الرئيسية وصفحة الحضور
export default function ScheduleProvider({ children }) {
  const { currentTerm } = useTerms()
  const termId = currentTerm?.id ?? null
  // رقم نسخة المخزن: أي كتابة بترفعه. لازم يبقى جزء من حساب كل حاجة بتتقرا من المخزن،
  // لأن React Compiler بيعمل memo تلقائي للقراءة، ولو النسخة مش موجودة في الحساب
  // القيمة القديمة بتفضل عالقة لحد ما الصفحة تتعمل لها reload.
  const version = useStoreVersion()

  const issues = useHealth()
  const error = issues.find((issue) => SCHEDULE_KEYS.includes(issue.name)) ?? null

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const data = useMemo(() => (error ? EMPTY : loadView(termId)), [termId, error, version])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const scheduleOf = useCallback((id) => loadView(id), [version])

   
  const api = useMemo(() => ({
    data,
    error,
    // الجدول البايظ بيتشال (نسخة منه محفوظة في .corrupt) وبتبدأي من جديد
    reset() {
      const broken = issues.filter((issue) => SCHEDULE_KEYS.includes(issue.name))
      if (broken.length) broken.forEach((issue) => repair(issue.name))
      else repairAll()
    },
    // جدول أي ترم (صفحة الفصل بتعدل على ترم مش شرط يكون الحالي)
    scheduleOf,
    replaceSessions: (id, rows) => replaceSessionsFromView(id, rows),
    clearSchedule: (id) => clearSchedule(id),
    addSession: (values) => addSession(termId, values),
    updateSession: (id, values) => updateSession(termId, id, values),
    removeSession: (id) => removeSession(id),
    addHoliday: (holiday) => addHoliday(holiday),
    removeHoliday: (id) => removeHoliday(id),
    cancelSession: (item) => cancelSession(item),
    restoreSession: (id) => restoreSession(id),
  }), [data, error, issues, scheduleOf, termId])

  return <ScheduleContext.Provider value={api}>{children}</ScheduleContext.Provider>
}
