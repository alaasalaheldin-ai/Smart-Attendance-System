import { useState } from 'react'
import { ScheduleContext } from './scheduleContext'
import { loadSchedulesFor, saveSchedules, scheduleOf, seedSchedule } from '../Utils/scheduleStore'
import { useTerms } from './useTerms'

const uid = (p) => p + Date.now() + Math.floor(Math.random() * 1000)
const EMPTY = { sessions: [], holidays: [], cancelled: [] }

// الجدول والإجازات والجلسات الملغية، لكل ترم جدوله. متخزنة محليًا (localStorage) ومفيش سيرفر
export default function ScheduleProvider({ children }) {
  const { currentTerm } = useTerms()
  const termId = currentTerm?.id ?? null

  // لو الداتا بايظة بنخزن الخطأ ونسيب صفحة الرئيسية تعرضه
  const [state, setState] = useState(() => {
    try { return { all: loadSchedulesFor(termId), error: null } } catch (error) { return { all: {}, error } }
  })

  const data = state.error ? EMPTY : scheduleOf(state.all, termId)

  function commitFor(id, next) {
    const all = { ...state.all, [id ?? 'pending']: next }
    setState({ all, error: null })
    try { saveSchedules(all) } catch { /* ignore */ }
  }

  const commit = (next) => commitFor(termId, next)
  const of = (id) => (state.error ? EMPTY : scheduleOf(state.all, id))

  const api = {
    data,
    error: state.error,
    reload() {
      try { setState({ all: loadSchedulesFor(termId), error: null }) } catch (error) { setState({ all: {}, error }) }
    },
    // جدول أي ترم (صفحة الترم بتعدل على ترم مش شرط يكون الحالي)
    scheduleOf: of,
    // استرجاع الجدول الابتدائي للترم الحالي لو الداتا بايظة أو اتلغبطت
    reset() { commitFor(termId, seedSchedule()) },
    replaceSessions: (id, sessions) => commitFor(id, { ...of(id), sessions, cancelled: [] }),
    clearSchedule: (id) => commitFor(id, { ...of(id), sessions: [], cancelled: [] }),
    addSession: (s) => commit({ ...data, sessions: [...data.sessions, { ...s, id: uid('s') }] }),
    updateSession: (id, s) => commit({ ...data, sessions: data.sessions.map((x) => (x.id === id ? { ...x, ...s } : x)) }),
    removeSession: (id) => commit({
      ...data, sessions: data.sessions.filter((x) => x.id !== id), cancelled: data.cancelled.filter((c) => c.sessionId !== id),
    }),
    addHoliday: (h) => commit({ ...data, holidays: [...data.holidays, { ...h, id: uid('h') }] }),
    removeHoliday: (id) => commit({ ...data, holidays: data.holidays.filter((h) => h.id !== id) }),
    cancelSession: (c) => commit({ ...data, cancelled: [...data.cancelled, { ...c, id: uid('c') }] }),
    restoreSession: (id) => commit({ ...data, cancelled: data.cancelled.filter((c) => c.id !== id) }),
  }

  return <ScheduleContext.Provider value={api}>{children}</ScheduleContext.Provider>
}
