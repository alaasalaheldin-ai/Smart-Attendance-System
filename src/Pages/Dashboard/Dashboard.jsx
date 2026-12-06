import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import PageTitle from '../../Components/PageTitle'
import StatBox from '../../Components/StatBox'
import StatusBadge from '../../Components/StatusBadge'
import EmptyState from '../../Components/EmptyState'
import { useUser } from '../../Context/useUser'
import { useTerms } from '../../Context/useTerms'
import { termLabel } from '../../Utils/terms'
import { getDashboard, TYPE_LABEL, toMinutes } from '../../Services/sessionService'

const groupLabel = (s) => `الفرقة ${s.year} · ${s.majors.length ? s.majors.join(' و') : 'كل التخصصات'}`
const sessionLink = (s) => `/session/${encodeURIComponent(s.id)}`

export default function Dashboard() {
  const { user } = useUser()
  const { currentTerm } = useTerms()
  const [params] = useSearchParams()
  const override = params.get('today') ?? params.get('date')
  const [data, setData] = useState(null)
  const [error, setError] = useState(params.get('state') === 'error')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    getDashboard(currentTerm, override)
      .then((d) => { if (!cancelled) setData(d) })
      .catch(() => { if (!cancelled) setError(true) })
    return () => { cancelled = true }
  }, [currentTerm, override, attempt])

  function retry() {
    setError(false)
    setData(null)
    setAttempt((a) => a + 1)
  }

  const title = `أهلاً يا ${user.name}`

  if (error) {
    return (
      <>
        <PageTitle title={title} />
        <EmptyState
          tone="error"
          title="البرنامج مش قادر يكلم السيرفر المحلي"
          text="اقفل البرنامج وافتحه تاني. لو المشكلة فضلت، كلم المسؤول."
          actionLabel="جرب تاني"
          onAction={retry}
        />
      </>
    )
  }
  if (!data) return <PageTitle title={title} />

  const { today, nowMinutes, holiday, week, todaySessions, openSession: open } = data
  const staleOpen = data.staleOpen ?? []
  const dateLabel = new Date(today + 'T00:00:00').toLocaleDateString('ar-EG-u-nu-latn', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })
  const subtitle = `${dateLabel} · ${termLabel(currentTerm)}`

  // جلسة اتفتحت يوم فات واتنسيت مفتوحة: مالهاش علاقة بالنهارده، بس لازم تبان عشان تتقفل
  const staleNotice = staleOpen.length > 0 && (
    <div className="alert alert-warning d-flex flex-wrap align-items-center gap-2" role="status">
      <i className="bi bi-exclamation-circle-fill" aria-hidden="true" />
      <span className="flex-grow-1">
        فيه جلسة مفتوحة من يوم {staleOpen[0].date} ({staleOpen[0].courseName}) لسه ما اتقفلتش.
      </span>
      <Link to={sessionLink(staleOpen[0])} className="btn btn-sm btn-outline-navy">افتحها واقفلها</Link>
    </div>
  )

  if (!open && todaySessions.length === 0) {
    return (
      <>
        <PageTitle title={title} subtitle={subtitle} />
        {staleNotice}
        <EmptyState
          title={holiday ? 'النهارده إجازة' : 'مفيش جلسات النهارده'}
          text={holiday ? holiday.reason : 'تقدر تراجع جدولك الأسبوعي أو تدخل على كشوف الجلسات القديمة.'}
          actionLabel="شوف جدولي"
          to="/schedule"
        />
      </>
    )
  }

  const rest = todaySessions.filter((s) => s.id !== open?.id)

  return (
    <>
      <PageTitle title={title} subtitle={subtitle} />
      {staleNotice}

      {open && (
        <section className="open-card mb-4">
          <div className="row g-3 align-items-center">
            <div className="col-12 col-lg-auto d-grid gap-2 order-2 order-lg-1">
              <Link to={sessionLink(open)} className="btn-navy">متابعة أخد الحضور</Link>
              <Link to={`/sessions/${encodeURIComponent(open.id)}`} className="btn-outline-navy">كشف الجلسة</Link>
            </div>
            <div className="col-12 col-lg order-1 order-lg-2">
              <span className="live-badge"><i className="bi bi-circle-fill" /> جلسة مفتوحة الآن</span>
              <h2 className="h4 fw-bold my-2">{open.courseName}: {TYPE_LABEL[open.type]}</h2>
              <div className="mb-2"><span className="chip">{groupLabel(open)}</span></div>
              <div className="text-muted mb-3">
                {open.room} · <span className="time-range">{open.from} – {open.to}</span> · حد التأخير {open.lateAfterMinutes} دقيقة
              </div>
              <div className="row g-2">
                <div className="col-4"><StatBox value={open.counts.present} label="حاضر" tone="present" /></div>
                <div className="col-4"><StatBox value={open.counts.late} label="متأخر" tone="late" /></div>
                <div className="col-4"><StatBox value={open.counts.pending} label="لم يُحسم" tone="pending" /></div>
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="row g-3">
        <div className="col-12 col-lg-6">
          <section className="panel">
            <h3 className="panel-title">باقي جلسات النهارده</h3>
            {rest.length === 0 && <div className="text-muted p-3">مفيش جلسات تانية النهارده</div>}
            {rest.map((s) => {
              const canStart = s.status === 'scheduled' && nowMinutes >= toMinutes(s.from) - 15 && nowMinutes < toMinutes(s.to)
              return (
                <div key={s.id} className="rest-row">
                  <div>
                    <strong><span className="time-range">{s.from}</span> · {s.courseName}</strong>
                    <div className="text-muted small">{TYPE_LABEL[s.type]} · {groupLabel(s)} · {s.room}</div>
                  </div>
                  {canStart
                    ? <Link to={sessionLink(s)} className="btn-outline-navy">ابدأ الجلسة</Link>
                    : <StatusBadge status={s.status} />}
                </div>
              )
            })}
          </section>
        </div>

        <div className="col-12 col-lg-6">
          <section className="panel">
            <h3 className="panel-title">جدولي الأسبوعي</h3>
            {week.map((d) => (
              <div key={d.key} className={'week-row' + (d.date === today ? ' today' : '')}>
                <div className="week-day">
                  {d.label}{d.date === today && <i className="bi bi-circle-fill today-dot" />}
                </div>
                <div className="week-body">
                  {d.holiday && <><StatusBadge status="holiday" /> <span className="text-muted">{d.holiday.reason}</span></>}
                  {!d.holiday && d.sessions.length === 0 && <span className="text-muted">لا يوجد</span>}
                  {!d.holiday && d.sessions.map((s) => (
                    <div key={s.id}>
                      {s.courseName}: {TYPE_LABEL[s.type]} · <span className="time-range">{s.from} – {s.to}</span> · {s.room}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </section>
        </div>
      </div>
    </>
  )

}