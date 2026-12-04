import { useState } from 'react'
import { ScheduleContext } from './scheduleContext'
import { loadSchedule, saveSchedule } from '../Utils/scheduleStore'

const uid = (p) => p + Date.now() + Math.floor(Math.random() * 1000)

// الجدول والإجازات والجلسات الملغية. متخزنة محليًا (localStorage) ومفيش سيرفر
export default function ScheduleProvider({ children }) {
  // لو الداتا بايظة بنخزن الخطأ ونسيب صفحة الرئيسية تعرضه
  const [state, setState] = useState(() => {
    try { return { data: loadSchedule(), error: null } } catch (error) { return { data: null, error } }
  })

  function commit(data) {
    setState({ data, error: null })
    try { saveSchedule(data) } catch { /* ignore */ }
  }

  const d = state.data
  const api = {
    data: d,
    error: state.error,
    reload() {
      try { setState({ data: loadSchedule(), error: null }) } catch (error) { setState({ data: null, error }) }
    },
    // استرجاع الجدول الابتدائي لو الداتا بايظة
    reset() {
      try { localStorage.removeItem('attendance.schedule') } catch { /* ignore */ }
      api.reload()
    },
    addSession: (s) => commit({ ...d, sessions: [...d.sessions, { ...s, id: uid('s') }] }),
    updateSession: (id, s) => commit({ ...d, sessions: d.sessions.map((x) => (x.id === id ? { ...x, ...s } : x)) }),
    removeSession: (id) => commit({
      ...d, sessions: d.sessions.filter((x) => x.id !== id), cancelled: d.cancelled.filter((c) => c.sessionId !== id),
    }),
    addHoliday: (h) => commit({ ...d, holidays: [...d.holidays, { ...h, id: uid('h') }] }),
    removeHoliday: (id) => commit({ ...d, holidays: d.holidays.filter((h) => h.id !== id) }),
    cancelSession: (c) => commit({ ...d, cancelled: [...d.cancelled, { ...c, id: uid('c') }] }),
    restoreSession: (id) => commit({ ...d, cancelled: d.cancelled.filter((c) => c.id !== id) }),
  }

  return <ScheduleContext.Provider value={api}>{children}</ScheduleContext.Provider>
}
