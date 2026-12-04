import { Link, useSearchParams } from 'react-router-dom'
import Button from '../../Components/common/Button/Button'
import { useSchedule } from '../../Context/useSchedule'
import { useTerms } from '../../Context/useTerms'
import { useUser } from '../../Context/useUser'
import { dayName, fromISO, longDate, toISO, toMinutes, weekOf } from '../../Utils/dates'
import { holidayOn, sessionsOn } from '../../Utils/scheduleStore'
import { semesterLabel } from '../../Utils/terms'
import './Dashboard.css'


function useDebug() {
  const [params] = useSearchParams()
  const date = params.get('date')
  return { forceError: params.get('state') === 'error', today: date ? fromISO(date) : new Date() }
}

function statusOf(s, now) {
  const mins = now.getHours() * 60 + now.getMinutes()
  if (mins >= toMinutes(s.to)) return 'ended'
  if (mins >= toMinutes(s.from)) return 'now'
  return 'scheduled'
}
const STATUS = { ended: ['انتهت', 'pending'], now: ['جارية دلوقتي', 'present'], scheduled: ['مجدولة', 'info'] }

const meta = (s) => [s.type, s.year && `الفرقة ${s.year}`, s.major, s.room].filter(Boolean).join(' • ')

function ErrorState({ onRetry }) {
  return (
    <section className="dash-card dash-state dash-state--error" role="alert">
      <i className="bi bi-exclamation-triangle-fill dash-state__icon" aria-hidden="true" />
      <h2>البرنامج مش قادر يكلّم السيرفر المحلي</h2>
      <p>اقفل البرنامج وافتحه تاني. لو المشكلة فضلت، كلّم المسؤول.</p>
      <Button onClick={onRetry}>جرّب تاني</Button>
    </section>
  )
}

function EmptyState() {
  return (
    <section className="dash-card dash-state dash-state--full">
      <i className="bi bi-calendar2-check dash-state__icon" aria-hidden="true" />
      <h2>مفيش جلسات النهارده حسب مواعيد الجدول</h2>
      <p>تقدر تراجع جدولك الأسبوعي أو تدخل على كشوف الجلسات القديمة.</p>
      <Link to="/schedule" className="btn-navy">شوف جدولي</Link>
    </section>
  )
}

function Today({ list, now }) {
  return (
    <section className="dash-card">
      <h2 className="dash-card__title">جلسات النهارده</h2>
      <ul className="dash-list">
        {list.map((s) => {
          const [label, tone] = STATUS[statusOf(s, now)]
          return (
            <li key={s.id}>
              <div>
                <strong>{s.from} • {s.name}</strong>
                <small>{meta(s)}</small>
              </div>
              <span className={'dash-badge dash-badge--' + tone}>{label}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Week({ data, today }) {
  const todayISO = toISO(today)
  return (
    <section className="dash-card">
      <h2 className="dash-card__title">جدولي الأسبوعي</h2>
      <ul className="dash-week">
        {weekOf(today).map((d) => {
          const holiday = holidayOn(data, toISO(d))
          const list = sessionsOn(data, d)
          return (
            <li key={toISO(d)} className={toISO(d) === todayISO ? 'is-today' : ''}>
              <b>{dayName(d)}</b>
              <span>
                {holiday ? <><em className="dash-badge dash-badge--pending">إجازة</em> {holiday.reason}</>
                  : list.length === 0 ? 'لا يوجد'
                  : list.map((s) => `${s.name}: ${s.type} • ${s.from} - ${s.to} • ${s.room}`).join(' | ')}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default function Dashboard() {
  const { user } = useUser()
  const { currentTerm } = useTerms()
  const { data, error, reload } = useSchedule()
  const { forceError, today } = useDebug()
  const [, setParams] = useSearchParams()

  const failed = forceError || error
  const list = failed ? [] : sessionsOn(data, today)
  const term = currentTerm ? ` • الفصل ${semesterLabel[currentTerm.semester].trim()} ${currentTerm.year}` : ''

  function retry() {
    setParams({}, { replace: true }) // يشيل state=error
    reload()
  }

  return (
    <div className="dashboard">
      <div className="page-title">
        <h1 className="h2">أهلاً يا {user.name}</h1>
        <p>{longDate(today)}{term}</p>
      </div>

      {failed ? <ErrorState onRetry={retry} />
        : list.length === 0 ? <EmptyState />
        : (
          <div className="row g-3">
            <div className="col-lg-6"><Today list={list} now={new Date()} /></div>
            <div className="col-lg-6"><Week data={data} today={today} /></div>
          </div>
        )}
    </div>
  )
}
