import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import PageTitle from '../../Components/PageTitle'
import EmptyState from '../../Components/EmptyState'
import { useTerms } from '../../Context/useTerms'
import { getDashboard, pickAttendanceSession } from '../../Services/sessionService'

export default function Attendance() {
  const { currentTerm } = useTerms()
  const [target, setTarget] = useState(undefined)

  useEffect(() => {
    let alive = true
    getDashboard(currentTerm).then((data) => {
      if (!alive) return
      // المفتوحة الأول، وبعدين اللي لسه ما اتقفلتش، وبعدين آخر جلسة في اليوم —
      // فمهما كان الوقت، لو فيه جلسة النهارده بتفتح
      const session = pickAttendanceSession(data)
      setTarget(session ? session.id : null)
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
