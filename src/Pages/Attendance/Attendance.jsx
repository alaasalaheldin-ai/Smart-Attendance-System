import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import PageTitle from '../../Components/PageTitle'
import EmptyState from '../../Components/EmptyState'
import { useTerms } from '../../Context/useTerms'
import { getDashboard, toMinutes } from '../../Services/sessionService'


export default function Attendance() {
  const { currentTerm } = useTerms()
  const [target, setTarget] = useState(undefined) 

  useEffect(() => {
    let alive = true
    getDashboard(currentTerm).then((d) => {
      if (!alive) return
      const next = d.todaySessions.find((s) => s.status === 'scheduled' && toMinutes(s.to) > d.nowMinutes)
      const s = d.openSession ?? next
      setTarget(s ? s.id : null)
    })
    return () => { alive = false }
  }, [currentTerm])

  if (target === undefined) return null
  if (target === null) {
    return (
      <>
        <PageTitle title="أخد الحضور" />
        <EmptyState
          title="مفيش جلسة النهارده"
          text="تقدري تراجعي كشوف الجلسات القديمة."
          actionLabel="كشوف الجلسات"
          to="/sessions"
        />
      </>
    )
  }
  return <Navigate to={`/session/${encodeURIComponent(target)}`} replace />
}