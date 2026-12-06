import { useMemo, useState } from 'react'
import PageTitle from '../../Components/PageTitle'
import { useTerms } from '../../Context/useTerms'
import { useStoreVersion } from '../../Services/useStore'
import { getCourseReport } from '../../Services/sessionService'

export default function MyReports() {
  const { currentTerm } = useTerms()
  const [selectedCourse, setSelectedCourse] = useState('all')
  const version = useStoreVersion()

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const report = useMemo(() => getCourseReport(currentTerm), [currentTerm, version])

  const visible = report.filter((row) => selectedCourse === 'all' || row.course.id === selectedCourse)
  const totals = visible.reduce(
    (sum, row) => ({
      sessions: sum.sessions + row.sessions,
      present: sum.present + row.present,
      late: sum.late + row.late,
      absent: sum.absent + row.absent,
    }),
    { sessions: 0, present: 0, late: 0, absent: 0 },
  )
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
        {visible.length === 0 && <p className="text-center text-muted mb-0">لا توجد مواد مسجلة في الترم الحالي.</p>}
        <small className="text-muted">النسبة محسوبة من سجلات الحضور المحسومة فقط، ولا تشمل الحالات المعلقة أو الجلسات التي لم تبدأ.</small>
      </section>
    </div>
  )
}
