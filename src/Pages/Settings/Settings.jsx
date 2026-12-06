import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../../Components/common/Button/Button'
import ConfirmDialog from '../../Components/common/ConfirmDialog/ConfirmDialog'
import Modal from '../../Components/common/Modal/Modal'
import PageHeader from '../../Components/common/PageHeader/PageHeader'
import { useSchedule } from '../../Context/useSchedule'
import { useTerms } from '../../Context/useTerms'
import { useUser } from '../../Context/useUser'
import { fromISO, toISO } from '../../Utils/dates'
import { collectBackup, isAppKey, lastBackupDate, markSaved, restoreBackup } from '../../Services/backupService'
import { roleLabels } from '../../Utils/roles'
import { defaultTerm, semesterLabel, termLabel } from '../../Utils/terms'
import './Settings.css'

const ROLES = Object.entries(roleLabels)
const ROLE_ICONS = { doctor: 'bi-mortarboard-fill', assistant: 'bi-people-fill' }
const SEMESTERS = Object.entries(semesterLabel)

const dayMonthYear = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' })

// تاريخ آخر نسخة بيتعرض بس لو رقمه صح، عشان قيمة قديمة ما توقفش الصفحة
function formatDay(iso) {
  if (!iso) return 'مفيش'
  try { return dayMonthYear.format(fromISO(iso)) } catch { return iso }
}

// بياناتي: بتتعرض للعرض بس، والتعديل بيظهر الفورم
function ProfileCard() {
  const { user, saveUser } = useUser()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(user?.name ?? '')
  const [role, setRole] = useState(user?.role ?? 'doctor')
  const clean = name.trim()

  function start() {
    setName(user?.name ?? '')
    setRole(user?.role ?? 'doctor')
    setEditing(true)
  }

  function save(e) {
    e.preventDefault()
    if (!clean) return
    saveUser({ ...user, name: clean, role })
    setEditing(false)
  }

  return (
    <section className="set-card">
      <div className="set-card__head">
        <h2>بياناتي</h2>
        {!editing && (
          <Button variant="outline" size="small" onClick={start}>
            <i className="bi bi-pencil-square" aria-hidden="true" />تعديل
          </Button>
        )}
      </div>

      {editing ? (
        <form onSubmit={save} className="set-form">
          <label className="set-field">الاسم
            <input className="form-control" value={name} onChange={(e) => setName(e.target.value)} data-autofocus />
          </label>
          <div className="set-field">
            <span>أنا</span>
            <div className="set-roles" role="group" aria-label="أنا">
              {ROLES.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={'set-role' + (role === value ? ' on' : '')}
                  aria-pressed={role === value}
                  onClick={() => setRole(value)}
                >
                  <i className={'bi ' + ROLE_ICONS[value]} aria-hidden="true" />
                  {label}
                  {role === value && <i className="bi bi-check-lg set-role__check" aria-hidden="true" />}
                </button>
              ))}
            </div>
          </div>
          <div className="set-actions">
            <Button type="submit" disabled={!clean}>حفظ</Button>
            <Button variant="outline" onClick={() => setEditing(false)}>إلغاء</Button>
          </div>
        </form>
      ) : (
        <div className="set-pairs">
          <div><span>الاسم</span><strong>{user?.name ?? '—'}</strong></div>
          <div><span>أنا</span><strong>{roleLabels[user?.role] ?? '—'}</strong></div>
        </div>
      )}
    </section>
  )
}

function TermRow({ term, isCurrent, onEdit }) {
  return (
    <div className={'set-term' + (isCurrent ? ' set-term--now' : '')}>
      <div className="set-term__info">
        <strong>{termLabel(term)}</strong>
        <span className="set-term__dates" dir="ltr">{term.startDate} → {term.endDate}</span>
      </div>
      <span className={'set-badge' + (isCurrent ? ' set-badge--now' : '')}>{isCurrent ? 'الحالي' : 'سابق'}</span>
      <Button variant="outline" size="small" onClick={() => onEdit(term.id)} aria-label={`${isCurrent ? 'تعديل' : 'عرض'} ${termLabel(term)}`}>
        <i className={isCurrent ? 'bi bi-pencil-square' : 'bi bi-eye'} aria-hidden="true" />{isCurrent ? 'تعديل' : 'عرض'}
      </Button>
    </div>
  )
}

function TermCard() {
  const { terms, currentTerm, addTerm } = useTerms()
  const navigate = useNavigate()
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState(() => defaultTerm())
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const year = Number(form.year)
  const bad = !year || !form.startDate || !form.endDate || form.endDate < form.startDate
  const exists = terms.some((t) => t.year === year && t.semester === form.semester)
  const others = terms.filter((t) => t.id !== currentTerm?.id)

  function open() {
    setForm(defaultTerm())
    setAdding(true)
  }

  // الفصل الجديد بيفتح على صفحته عشان تضيفي جدوله وطلابه
  function save() {
    if (bad || exists) return
    const id = addTerm({ ...form, year })
    setAdding(false)
    navigate(`/settings/term/${id}`)
  }

  return (
    <section className="set-card">
      <div className="set-card__head">
        <h2>الفصل</h2>
        <Button size="small" onClick={open}><i className="bi bi-plus-lg" aria-hidden="true" />فصل جديد</Button>
      </div>

      {currentTerm
        ? <TermRow term={currentTerm} isCurrent onEdit={(id) => navigate(`/settings/term/${id}`)} />
        : <p className="set-note">مفيش فصل حالي. ضيفي فصل جديد عشان تبدأي.</p>}

      {others.length > 0 && (
        <>
          <h3 className="set-subtitle">الفصول القديمة</h3>
          <div className="set-terms">
            {others.map((t) => (
              <TermRow key={t.id} term={t} onEdit={(id) => navigate(`/settings/term/${id}`)} />
            ))}
          </div>
        </>
      )}

      <Modal
        open={adding}
        title="فصل جديد"
        onClose={() => setAdding(false)}
        footer={
          <>
            <Button variant="outline" onClick={() => setAdding(false)}>إلغاء</Button>
            <Button onClick={save} disabled={bad || exists}>إضافة وتفعيل</Button>
          </>
        }
      >
        <div className="set-form">
          <div className="set-grid">
            <label>العام الدراسي (سنة البداية)<input type="number" className="form-control" value={form.year} onChange={set('year')} data-autofocus /></label>
            <label>الفصل
              <select className="form-select" value={form.semester} onChange={set('semester')}>
                {SEMESTERS.map(([v, l]) => <option key={v} value={v}>{l.trim()}</option>)}
              </select>
            </label>
            <label>بداية الفصل<input type="date" className="form-control" value={form.startDate} onChange={set('startDate')} /></label>
            <label>نهاية الفصل<input type="date" className="form-control" value={form.endDate} onChange={set('endDate')} /></label>
          </div>
          {form.endDate && form.endDate < form.startDate && <div className="set-alert" role="alert">نهاية الفصل لازم تكون بعد البداية.</div>}
          {exists && <div className="set-alert" role="alert">الفصل ده موجود قبل كده.</div>}
          <p className="set-hint">الفصل الجديد بيبدأ بجدول وطلاب فاضيين، وتقدري تضيفيهم من صفحة الفصل.</p>
        </div>
      </Modal>
    </section>
  )
}

function BackupCard() {
  const [last, setLast] = useState(() => lastBackupDate())
  const [pending, setPending] = useState(null)
  const [error, setError] = useState('')
  const fileRef = useRef(null)

  // بنحفظ كل مفتاح زي ما هو نص، وبيرجع زي ما هو وقت الاستعادة
  function exportBackup() {
    const payload = collectBackup()

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `attendance-backup-${toISO(new Date())}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)

    setLast(markSaved())
  }

  function pick(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError('')

    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        const data = parsed?.data ?? parsed
        if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('bad shape')
        const keys = Object.keys(data).filter(isAppKey)
        if (!keys.length) throw new Error('no attendance data')
        setPending({ data, keys })
      } catch {
        setError('الملف مش نسخة احتياطية صالحة.')
      }
    }
    reader.readAsText(file)
  }

  // الاستعادة بترجّع كل حاجة زي ما كانت وقت النسخة (نفس النص، من غير تحويل تاني)
  function restore() {
    const result = restoreBackup(pending.data)
    if (!result.ok) {
      setPending(null)
      setError(result.error)
      return
    }
    window.location.reload()
  }

  return (
    <section className="set-card">
      <div className="set-card__head">
        <h2>نسخة احتياطية</h2>
        <div className="set-head-actions">
          <Button size="small" onClick={exportBackup}><i className="bi bi-download" aria-hidden="true" />تصدير نسخة</Button>
          <Button variant="outline" size="small" onClick={() => fileRef.current?.click()}>
            <i className="bi bi-upload" aria-hidden="true" />استعادة نسخة
          </Button>
          <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={pick} />
        </div>
      </div>

      <p className="set-note"><i className="bi bi-hdd-fill" aria-hidden="true" /> كل بياناتك متخزنة على الجهاز ده بس. اعمل نسخة احتياطية بشكل دوري.</p>
      <p className="set-last"><i className="bi bi-calendar3" aria-hidden="true" /> آخر نسخة: {formatDay(last)}</p>
      {error && <div className="set-alert" role="alert">{error}</div>}

      <ConfirmDialog
        open={pending !== null}
        title="استعادة نسخة احتياطية"
        message="البيانات الحالية هتتبدل باللي في النسخة، ومش هتقدر ترجّعيها. متأكدة؟"
        confirmLabel="استعادة"
        onConfirm={restore}
        onCancel={() => setPending(null)}
      />
    </section>
  )
}

function ResetCard() {
  const { reset } = useSchedule()
  const navigate = useNavigate()
  const [confirm, setConfirm] = useState(null) // 'schedule' | 'all'

  function run() {
    if (confirm === 'schedule') {
      reset()
      setConfirm(null)
      return
    }
    // مسح كل بيانات التطبيق المحلية والرجوع لشاشة البداية
    Object.keys(localStorage).filter(isAppKey).forEach((k) => localStorage.removeItem(k))
    window.location.hash = '#/setup'
    window.location.reload()
  }

  return (
    <section className="set-card">
      <div className="set-card__head"><h2>بيانات التطبيق</h2></div>
      <div className="set-row">
        <div><strong>إعادة الإعداد</strong><span>تفتح شاشة البداية تاني من غير ما تمسح أي بيانات، لو عايزة ترفعي جدول أو طلاب من الأول.</span></div>
        <Button variant="outline" size="small" onClick={() => navigate('/setup')}>إعادة الإعداد</Button>
      </div>
      <div className="set-row">
        <div><strong>استرجاع الجدول الابتدائي</strong><span>بيمسح تعديلات جدول الفصل الحالي ويرجّع جدول الـ Excel الأصلي.</span></div>
        <Button variant="outline" size="small" onClick={() => setConfirm('schedule')}>استرجاع</Button>
      </div>
      <div className="set-row">
        <div><strong>مسح كل البيانات</strong><span>بيمسح بياناتك والفصول والطلاب والجدول ويرجّعك لشاشة البداية.</span></div>
        <Button variant="danger" size="small" onClick={() => setConfirm('all')}>مسح الكل</Button>
      </div>

      <ConfirmDialog
        open={confirm !== null}
        title={confirm === 'all' ? 'مسح كل البيانات' : 'استرجاع الجدول الابتدائي'}
        message={confirm === 'all' ? 'كل البيانات هتتمسح ومش هتقدر ترجّعها. متأكدة؟' : 'تعديلاتك على جدول الفصل الحالي هتتمسح. متأكدة؟'}
        confirmLabel={confirm === 'all' ? 'مسح الكل' : 'استرجاع'}
        onConfirm={run}
        onCancel={() => setConfirm(null)}
      />
    </section>
  )
}

export default function Settings() {
  return (
    <div className="settings">
      <PageHeader title="الإعدادات" description="بياناتك والفصل والنسخة الاحتياطية" />
      <ProfileCard />
      <TermCard />
      <BackupCard />
      <ResetCard />
    </div>
  )
}
