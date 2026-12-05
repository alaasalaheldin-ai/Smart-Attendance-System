import { useMemo, useState } from 'react'
import PageTitle from '../../Components/PageTitle'
import { read } from '../../Services/db'
import { useTerms } from '../../Context/useTerms'

export default function MyReports() {
  const { currentTerm } = useTerms()
  const [selectedCourse, setSelectedCourse] = useState('all')

  const report = useMemo(() => {
    const courses = read('courses').filter((course) => !currentTerm || course.termId === currentTerm.id)
    const slots = read('slots')
    const sessions = read('sessions')
    const attendance = read('attendance')
    const courseIds = new Set(courses.map((course) => course.id))
    const termSlots = slots.filter((slot) => courseIds.has(slot.courseId))
    const termSessions = sessions.filter((session) => {
      const slot = termSlots.find((item) => item.id === session.slotId)
      return slot && (session.status === 'open' || session.status === 'closed')
    })
    const rows = courses.map((course) => {
      const courseSlotIds = new Set(termSlots.filter((slot) => slot.courseId === course.id).map((slot) => slot.id))
      const courseSessions = termSessions.filter((session) => courseSlotIds.has(session.slotId))
      const sessionIds = new Set(courseSessions.map((session) => session.id))
      const records = attendance.filter((item) => sessionIds.has(item.sessionId))
      const present = records.filter((item) => item.status === 'present').length
      const late = records.filter((item) => item.status === 'late').length
      const absent = records.filter((item) => item.status === 'absent').length
      const decided = present + late + absent
      return { course, sessions: courseSessions.length, present, late, absent, decided, rate: decided ? Math.round(((present + late) / decided) * 100) : 0 }
    })
    return rows
  }, [currentTerm])

  const visible = report.filter((row) => selectedCourse === 'all' || row.course.id === selectedCourse)
  const totals = visible.reduce((sum, row) => ({ sessions: sum.sessions + row.sessions, present: sum.present + row.present, late: sum.late + row.late, absent: sum.absent + row.absent }), { sessions: 0, present: 0, late: 0, absent: 0 })
  const decided = totals.present + totals.late + totals.absent
  const rate = decided ? Math.round(((totals.present + totals.late) / decided) * 100) : 0

  return (
    <div className="attendance-page">
      <PageTitle title="تقارير موادي" subtitle="ملخص الحضور والغياب لكل مادة في الترم الحالي" />
      <div className="attendance-toolbar flex-wrap">
        <label className="d-flex align-items-center gap-2">
          المادة
          <select className="form-select" style={{ minWidth: 220 }} value={selectedCourse} onChange={(event) => setSelectedCourse(event.target.value)}>
            <option value="all">كل المواد</option>
            {report.map(({ course }) => <option key={course.id} value={course.id}>{course.name}</option>)}
          </select>
        </label>
        <span>عدد المواد: {visible.length}</span>
      </div>
      <div className="row g-3 mb-3">
        <div className="col-6 col-lg-3"><div className="attendance-panel h-100"><strong>الجلسات المسجلة</strong><h3>{totals.sessions}</h3></div></div>
        <div className="col-6 col-lg-3"><div className="attendance-panel h-100"><strong>حاضر</strong><h3>{totals.present}</h3></div></div>
        <div className="col-6 col-lg-3"><div className="attendance-panel h-100"><strong>متأخر</strong><h3>{totals.late}</h3></div></div>
        <div className="col-6 col-lg-3"><div className="attendance-panel h-100"><strong>غائب</strong><h3>{totals.absent}</h3></div></div>
      </div>
      <section className="attendance-panel table-responsive">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
          <h5 className="mb-0">تقرير الحضور حسب المادة</h5>
          <span>متوسط نسبة الحضور: {rate}%</span>
        </div>
        <table className="table align-middle">
          <thead><tr><th>المادة</th><th>الجلسات</th><th>حاضر</th><th>متأخر</th><th>غائب</th><th>نسبة الحضور</th></tr></thead>
          <tbody>
            {visible.map((row) => <tr key={row.course.id}><td>{row.course.name}</td><td>{row.sessions}</td><td>{row.present}</td><td>{row.late}</td><td>{row.absent}</td><td>{row.decided ? `${row.rate}%` : '—'}</td></tr>)}
          </tbody>
        </table>
        {visible.length === 0 && <p className="text-center text-muted py-4 mb-0">لا توجد مواد مسجلة في الترم الحالي.</p>}
        <small className="text-muted">النسبة محسوبة من سجلات الحضور المحسومة فقط، ولا تشمل الحالات المعلقة أو الجلسات التي لم تبدأ.</small>
      </section>
    </div>
  )
}
