import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import PageTitle from '../../Components/PageTitle'
import { useStoreVersion } from '../../Services/useStore'
import { TYPE_LABEL, closeSession, getSessionView, scanStudent, startSession } from '../../Services/sessionService'

const STATUS_LABEL = { present: 'حاضر', late: 'متأخر', absent: 'غائب', pending: 'لم يُحسم' }

export default function Session() {
  const { id } = useParams()
  // key={id}: أي انتقال لجلسة تانية (حتى بزرار الرجوع/التقدم) بيبدأ الصفحة من الأول
  return <SessionPage key={id} id={id} />
}

function SessionPage({ id }) {
  // رقم نسخة المخزن: أي كتابة بترفعه، ولازم يبقى في حساب القراءة عشان الصفحة
  // ترسم تاني بعد ما الجلسة تفتح أو تتقفل أو يتسجل طالب.
  const version = useStoreVersion()

  // الجلسة بتتقرا من المخزن في كل رسم، فمفيش بيانات قديمة عالقة من جلسة تانية
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const data = useMemo(() => getSessionView(id), [id, version])
  const [late, setLate] = useState(() => data?.rec?.lateAfterMinutes ?? 15)
  const [code, setCode] = useState('')
  const [notice, setNotice] = useState(null)

  if (!data) {
    return (
      <div className="attendance-page">
        <PageTitle title="الجلسة غير موجودة" />
        <Link to="/sessions">العودة للكشوف</Link>
      </div>
    )
  }

  const status = data.rec?.status ?? 'scheduled'
  const opened = status === 'open' || status === 'closed'
  const students = data.students
  const counts = {
    present: data.attendance.filter((a) => a.status === 'present').length,
    late: data.attendance.filter((a) => a.status === 'late').length,
    pending: data.attendance.filter((a) => a.status === 'pending').length,
    absent: data.attendance.filter((a) => a.status === 'absent').length,
  }

  function start() {
    const result = startSession(id, late)
    setNotice(result.ok ? null : { type: 'bad', text: result.message })
  }

  function scan(event) {
    event.preventDefault()
    const result = scanStudent(id, code)
    if (!result.ok) {
      setNotice({ type: 'bad', text: result.message })
      return
    }
    setNotice({ type: 'ok', text: `تم تسجيل ${result.student.name} — ${result.status === 'late' ? 'متأخر' : 'حاضر'}` })
    setCode('')
  }

  function close() {
    const result = closeSession(id)
    if (!result.ok) {
      setNotice({ type: 'bad', text: result.message })
      return
    }
    setNotice({ type: 'ok', text: `اتقفلت الجلسة، واتسجل غياب ${result.absent} طالب` })
  }

  return (
    <div className="attendance-page">
      <PageTitle
        title={`${data.course?.name || 'الجلسة'}: ${TYPE_LABEL[data.slot.type] || ''}`}
        subtitle={`${data.date} · الفرقة ${data.slot.year} · ${data.slot.room} · ${data.slot.from} - ${data.slot.to}`}
      />

      {!opened && (
        <section className="attendance-panel">
          <div className="qr-symbol"><i className="bi bi-qr-code-scan" /></div>
          <h2>الجلسة لسه ما اتفتحتش</h2>
          <label className="form-label mt-3">حد التأخير (بالدقائق)</label>
          <input
            className="form-control mx-auto" style={{ maxWidth: 240 }} type="number" min="0"
            value={late} onChange={(e) => setLate(e.target.value)}
          />
          <p className="text-muted mt-2">اللي يمسح بعد المدة دي من بداية الجلسة بيتسجل متأخر</p>
          <button className="btn-navy w-100" onClick={start}>ابدأ الجلسة</button>
          <p className="mt-3 mb-0">هيتم تسجيل حضور {students.length} طالب</p>
        </section>
      )}

      {opened && (
        <>
          <div className="attendance-toolbar flex-wrap">
            <span className="live-badge">● {status === 'closed' ? 'الجلسة مغلقة' : 'الجلسة مفتوحة'}</span>
            <button className="btn-outline-navy" onClick={close} disabled={status === 'closed'}>قفل الجلسة</button>
            {status === 'open' && <span className="text-muted small">القفل بيسجل غياب لكل اللي ما اتمسحش</span>}
          </div>

          <div className="row g-3 my-2">
            {[['present', 'حاضر'], ['late', 'متأخر'], ['absent', 'غائب'], ['pending', 'لم يُحسم']].map(([key, label]) => (
              <div className="col-6 col-md-3" key={key}>
                <div className="attendance-stat"><b>{counts[key]}</b><span>{label}</span></div>
              </div>
            ))}
          </div>

          {status === 'open' ? (
            <section className="attendance-panel">
              <h3>جاهز للمسح</h3>
              <p>امسح QR الطالب أو اكتب الكود الجامعي يدويًا</p>
              <form onSubmit={scan} className="d-flex gap-2">
                <input
                  className="form-control" autoFocus value={code} onChange={(e) => setCode(e.target.value)}
                  placeholder="مرر الكارنيه على القارئ أو اكتب الكود"
                />
                <button className="btn-navy">تسجيل</button>
              </form>
              {notice && <div className={`alert mt-3 ${notice.type === 'ok' ? 'alert-success' : 'alert-danger'}`}>{notice.text}</div>}
            </section>
          ) : (
            <section className="attendance-panel">
              <h3>الجلسة مقفولة</h3>
              <p className="mb-0">الحضور والغياب اتحسموا، مفيش تسجيل جديد على الجلسة دي. الكشف تحت للعرض بس.</p>
              {notice && <div className={`alert mt-3 ${notice.type === 'ok' ? 'alert-success' : 'alert-danger'}`}>{notice.text}</div>}
            </section>
          )}

          <section className="attendance-panel mt-3">
            <h3>آخر العمليات / الطلاب</h3>
            <div className="table-responsive">
              <table className="table align-middle">
                <thead><tr><th>الطالب</th><th>الكود الجامعي</th><th>الحالة</th><th>وقت المسح</th></tr></thead>
                <tbody>
                  {students.map((student) => {
                    const row = data.attendance.find((a) => a.studentId === student.id)
                    return (
                      <tr key={student.id}>
                        <td>{student.name}</td>
                        <td>{student.code}</td>
                        <td>{STATUS_LABEL[row?.status] || '—'}</td>
                        <td>{row?.scannedAt ? new Date(row.scannedAt).toLocaleTimeString('ar-EG') : '—'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      <div className="session-back">
        <Link to="/sessions" className="btn-outline-navy">العودة لكشوف الجلسات</Link>
      </div>
    </div>
  )
}
