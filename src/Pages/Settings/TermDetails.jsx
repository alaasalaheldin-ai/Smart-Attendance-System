import { useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Button from '../../Components/common/Button/Button'
import ConfirmDialog from '../../Components/common/ConfirmDialog/ConfirmDialog'
import DataTable from '../../Components/common/DataTable/DataTable'
import Modal from '../../Components/common/Modal/Modal'
import PageHeader from '../../Components/common/PageHeader/PageHeader'
import StatusBadge from '../../Components/common/StatusBadge/StatusBadge'
import { useSchedule } from '../../Context/useSchedule'
import { useStudents } from '../../Context/useStudents'
import { useTerms } from '../../Context/useTerms'
import { WEEK_DAYS, fromISO, longDate, toMinutes } from '../../Utils/dates'
import { parseScheduleFile, scheduleTemplateCsv } from '../../Utils/scheduleImport'
import { termLabel } from '../../Utils/terms'
import { analyzeRows, templateCsv } from '../Courses/importStudents'
import FileDrop from '../Courses/FileDrop'
import '../Courses/Courses.css'
import { YEAR_NAMES } from '../Students/studentOptions'
import './TermDetails.css'

const SESSION_COLUMNS = [
  { key: 'name', header: 'المادة' },
  { key: 'type', header: 'النوع' },
  { key: 'instructor', header: 'الدكتور / المعيد' },
  { key: 'day', header: 'اليوم' },
  { key: 'time', header: 'الوقت', render: (s) => <span className="time-range">{s.from}–{s.to}</span> },
  { key: 'room', header: 'القاعة' },
  { key: 'group', header: 'الفرقة والتخصص', render: (s) => [s.year && `الفرقة ${YEAR_NAMES[s.year] ?? s.year}`, s.major].filter(Boolean).join(' • ') || 'الكل' },
]

const STUDENT_COLUMNS = [
  { key: 'name', header: 'الطالب' },
  { key: 'code', header: 'الكود الجامعي' },
  { key: 'email', header: 'الإيميل', className: 'td-col-email' },
  { key: 'status', header: 'الحالة', render: (s) => <StatusBadge status={s.status} /> },
]

function download(fileName, content, type) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function TermInfoEditor({ term, onSave, onClose }) {
  const [form, setForm] = useState({ startDate: term.startDate, endDate: term.endDate })
  const bad = !form.startDate || !form.endDate || form.endDate < form.startDate

  return (
    <section className="td-card">
      <div className="td-card__head">
        <h2>تعديل بيانات الفصل</h2>
        <div className="td-actions">
          <Button variant="outline" size="small" onClick={onClose}>إلغاء</Button>
          <Button size="small" onClick={() => { onSave(form); onClose() }} disabled={bad}>حفظ</Button>
        </div>
      </div>

      <div className="td-form">
        <div className="td-grid">
          <label>بداية الفصل<input type="date" className="form-control" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} data-autofocus /></label>
          <label>نهاية الفصل<input type="date" className="form-control" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></label>
        </div>
        {bad && <div className="td-alert" role="alert">نهاية الفصل لازم تكون بعد البداية.</div>}
      </div>
    </section>
  )
}

function ScheduleSection({ termId, sessions, isCurrent, onReplace, onClear }) {
  const navigate = useNavigate()
  const [replacing, setReplacing] = useState(false)
  const [pending, setPending] = useState(null)
  const [errors, setErrors] = useState([])
  const [clearing, setClearing] = useState(false)
  const [file, setFile] = useState(null)

  const [day, setDay] = useState('')

  const rows = [...sessions].sort(
    (a, b) => WEEK_DAYS.indexOf(a.day) - WEEK_DAYS.indexOf(b.day) || toMinutes(a.from) - toMinutes(b.from),
  )
  const perDay = WEEK_DAYS.map((d) => ({ day: d, count: rows.filter((s) => s.day === d).length })).filter((d) => d.count)
  const shown = day ? rows.filter((s) => s.day === day) : rows

  function open() {
    setFile(null)
    setPending(null)
    setErrors([])
    setReplacing(true)
  }

  function handleFile(picked) {
    setFile(picked)
    setPending(null)
    setErrors([])
    if (!picked) return
    const reader = new FileReader()
    reader.onload = () => {
      const result = parseScheduleFile(String(reader.result))
      setErrors(result.errors)
      setPending(result.errors.length ? null : result.sessions)
    }
    reader.readAsText(picked)
  }

  function apply() {
    onReplace(termId, pending)
    setReplacing(false)
    setPending(null)
  }

  return (
    <section className="td-card">
      <div className="td-card__head">
        <h2>الجدول</h2>
        <div className="td-actions">
          {isCurrent && <Button variant="outline" size="small" onClick={() => navigate('/schedule')}>إضافة مواعيد من صفحة الجدول</Button>}
          <Button variant="outline" size="small" onClick={open}><i className="bi bi-arrow-repeat" aria-hidden="true" />استبدال الجدول</Button>
          <Button variant="danger" size="small" onClick={() => setClearing(true)} disabled={!rows.length}><i className="bi bi-trash" aria-hidden="true" />حذف الجدول</Button>
        </div>
      </div>

      {rows.length ? (
        <>
          <div className="td-chips">
            {perDay.map((d) => (
              <button
                key={d.day}
                type="button"
                className={'td-chip' + (day === d.day ? ' td-chip--on' : '')}
                aria-pressed={day === d.day}
                onClick={() => setDay(day === d.day ? '' : d.day)}
              >
                {d.day} <b>{d.count}</b>
              </button>
            ))}
            <button
              type="button"
              className={'td-chip td-chip--total' + (day === '' ? ' td-chip--on' : '')}
              aria-pressed={day === ''}
              onClick={() => setDay('')}
            >
              الإجمالي <b>{rows.length}</b>
            </button>
          </div>
          <div className="td-wide">
            <DataTable caption="جدول الترم" columns={SESSION_COLUMNS} data={shown} emptyMessage={day ? `مفيش مواعيد يوم ${day}` : 'مفيش مواعيد'} />
          </div>
        </>
      ) : (
        <div className="td-empty">
          <i className="bi bi-calendar-x" aria-hidden="true" />
          <p>مفيش جدول في الترم ده لسه. ارفعي ملف جدول أو ضيفي مواعيد من صفحة الجدول.</p>
        </div>
      )}

      <Modal
        open={replacing}
        title="استبدال الجدول"
        onClose={() => setReplacing(false)}
        footer={
          <>
            <Button variant="outline" onClick={() => setReplacing(false)}>إلغاء</Button>
            <Button onClick={apply} disabled={!pending}>استبدال</Button>
          </>
        }
      >
        <div className="td-form">
          <p className="td-note">الجدول الحالي هيتشال كله ويتحط مكانه الجدول اللي في الملف. الملف يكون CSV من Excel أو JSON.</p>
          <FileDrop
            file={file}
            onFile={handleFile}
            accept=".csv,.json"
            title="اسحب شيت الجدول (CSV أو JSON) هنا أو اختار ملف"
            hint="الأعمدة: المادة · الكود · النوع · الدكتور · اليوم · من · إلى · القاعة · الفرقة · التخصص"
            templateLabel="تحميل نموذج CSV"
            onTemplate={() => download('schedule-template.csv', scheduleTemplateCsv, 'text/csv;charset=utf-8')}
          />
          {pending && <div className="td-ok" role="status"><i className="bi bi-check-circle-fill" aria-hidden="true" /> اتقرأ {pending.length} موعد من الملف.</div>}
          {errors.length > 0 && (
            <ul className="td-errors" role="alert">
              {errors.map((e) => <li key={e}>{e}</li>)}
            </ul>
          )}
          <p className="td-hint">أعمدة النموذج: المادة، الكود، النوع، الدكتور، اليوم، من، إلى، القاعة، الفرقة، التخصص.</p>
        </div>
      </Modal>

      <ConfirmDialog
        open={clearing}
        title="حذف الجدول"
        message="كل مواعيد الترم ده هتتشال. الطلاب مش هيتأثروا. متأكدة؟"
        confirmLabel="حذف الجدول"
        onConfirm={() => { onClear(termId); setClearing(false) }}
        onCancel={() => setClearing(false)}
      />
    </section>
  )
}

function StudentsSection({ termId, students, isCurrent, onReplace, onClear }) {
  const navigate = useNavigate()
  const [replacing, setReplacing] = useState(false)
  const [pending, setPending] = useState(null)
  const [errors, setErrors] = useState([])
  const [clearing, setClearing] = useState(false)
  const [file, setFile] = useState(null)

  const [openYear, setOpenYear] = useState('')

  const yearCards = Object.keys(YEAR_NAMES).map((y) => ({
    year: y,
    label: `الفرقة ${YEAR_NAMES[y]}`,
    count: students.filter((s) => String(s.year) === y).length,
  }))
  const yearStudents = openYear ? students.filter((s) => String(s.year) === openYear) : []
  const majorCards = [...new Set(yearStudents.map((s) => s.major || 'غير محدد'))].map((major) => ({
    major,
    count: yearStudents.filter((s) => (s.major || 'غير محدد') === major).length,
  }))

  function open() {
    setFile(null)
    setPending(null)
    setErrors([])
    setReplacing(true)
  }

  function handleFile(picked) {
    setFile(picked)
    setPending(null)
    setErrors([])
    if (!picked) return
    const reader = new FileReader()
    reader.onload = () => {
      const result = analyzeRows(String(reader.result), [])
      setErrors(result.errors)
      setPending(result.errors.length ? null : result.rows)
    }
    reader.readAsText(picked)
  }

  function apply() {
    onReplace(termId, pending)
    setReplacing(false)
    setPending(null)
  }

  return (
    <section className="td-card">
      <div className="td-card__head">
        <h2>الطلاب</h2>
        <div className="td-actions">
          {isCurrent && <Button variant="outline" size="small" onClick={() => navigate('/students')}>إضافة طالب من صفحة الطلاب</Button>}
          <Button variant="outline" size="small" onClick={open}><i className="bi bi-arrow-repeat" aria-hidden="true" />استبدال القايمة</Button>
          <Button variant="danger" size="small" onClick={() => setClearing(true)} disabled={!students.length}><i className="bi bi-trash" aria-hidden="true" />حذف القايمة</Button>
        </div>
      </div>

      {students.length ? (
        <>
          <div className="td-chips">
            {yearCards.map((c) => (
              <button
                key={c.year}
                type="button"
                className={'td-chip' + (openYear === c.year ? ' td-chip--on' : '')}
                aria-pressed={openYear === c.year}
                onClick={() => setOpenYear(openYear === c.year ? '' : c.year)}
              >
                {c.label} <b>{c.count}</b>
              </button>
            ))}
            <button
              type="button"
              className={'td-chip td-chip--total' + (openYear === '' ? ' td-chip--on' : '')}
              aria-pressed={openYear === ''}
              onClick={() => setOpenYear('')}
            >
              الإجمالي <b>{students.length}</b>
            </button>
          </div>

          {openYear && (
            majorCards.length ? (
              <div className="td-chips td-chips--sub">
                {majorCards.map((m) => (
                  <span key={m.major} className="td-chip td-chip--major">{m.major} <b>{m.count}</b></span>
                ))}
              </div>
            ) : (
              <p className="td-hint">مفيش طلاب في الفرقة دي.</p>
            )
          )}
        </>
      ) : (
        <div className="td-empty">
          <i className="bi bi-people" aria-hidden="true" />
          <p>مفيش طلاب في الترم ده لسه. ارفعي ملف الطلاب أو ضيفي طالب من صفحة الطلاب.</p>
        </div>
      )}

      <Modal
        open={replacing}
        title="استبدال قايمة الطلاب"
        onClose={() => setReplacing(false)}
        footer={
          <>
            <Button variant="outline" onClick={() => setReplacing(false)}>إلغاء</Button>
            <Button onClick={apply} disabled={!pending}>استبدال</Button>
          </>
        }
      >
        <div className="td-form">
          <p className="td-note">قايمة الطلاب الحالية هتتشال كلها وتتحط مكانها اللي في الملف. تسجيل الطلاب في المواد بيتنقل للطلاب اللي لسه موجودين بنفس الكود الجامعي.</p>
          <FileDrop
            file={file}
            onFile={handleFile}
            accept=".csv"
            title="اسحب شيت الطلاب (CSV) هنا أو اختار ملف"
            hint="الأعمدة: الاسم · الكود الجامعي · الفرقة · التخصص · الإيميل (اختياري)"
            templateLabel="تحميل القالب"
            onTemplate={() => download('students-template.csv', templateCsv, 'text/csv;charset=utf-8')}
          />
          {pending && <div className="td-ok" role="status"><i className="bi bi-check-circle-fill" aria-hidden="true" /> اتقرأ {pending.length} طالب من الملف.</div>}
          {errors.length > 0 && (
            <ul className="td-errors" role="alert">
              {errors.slice(0, 6).map((e) => <li key={e}>{e}</li>)}
              {errors.length > 6 && <li>و{errors.length - 6} مشكلة كمان</li>}
            </ul>
          )}
          <p className="td-hint">أعمدة النموذج: الاسم، الكود الجامعي، الفرقة، التخصص، الإيميل.</p>
        </div>
      </Modal>

      <ConfirmDialog
        open={clearing}
        title="حذف قايمة الطلاب"
        message="كل طلاب الترم ده وتسجيلهم في المواد هيتشالوا. الجدول مش هيتأثر. متأكدة؟"
        confirmLabel="حذف القايمة"
        onConfirm={() => { onClear(termId); setClearing(false) }}
        onCancel={() => setClearing(false)}
      />
    </section>
  )
}

export default function TermDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [editingTerm, setEditingTerm] = useState(false)
  const { terms, currentTerm, updateTerm, selectTerm } = useTerms()
  const { scheduleOf, replaceSessions, clearSchedule } = useSchedule()
  const { studentsOf, replaceStudents, clearStudents } = useStudents()

  const term = terms.find((t) => t.id === id)

  if (!term) {
    return (
      <div className="term-details">
        <PageHeader title="الترم مش موجود" description="يمكن اتمسح أو الرابط قديم" />
        <Button onClick={() => navigate('/settings')}>رجوع للإعدادات</Button>
      </div>
    )
  }

  const isCurrent = currentTerm?.id === term.id
  const sessions = scheduleOf(term.id).sessions
  const students = studentsOf(term.id).students

  return (
    <div className="term-details">
      <PageHeader
        title={termLabel(term)}
        description={`${longDate(fromISO(term.startDate))} ← ${longDate(fromISO(term.endDate))} • ${sessions.length} موعد • ${students.length} طالب${isCurrent ? ' • الفصل الحالي' : ' • للعرض فقط'}`}
        actions={
          <>
            {!isCurrent && <Button variant="outline" onClick={() => selectTerm(term.id)}>خليه الفصل الحالي</Button>}
            <Button variant="outline" onClick={() => setEditingTerm(true)}><i className="bi bi-pencil-square" aria-hidden="true" />تعديل البيانات</Button>
            <Button variant="outline" onClick={() => navigate('/settings')}><i className="bi bi-arrow-right" aria-hidden="true" />رجوع للإعدادات</Button>
          </>
        }
      />

      {editingTerm && (
        <TermInfoEditor
          term={term}
          onSave={(values) => updateTerm(term.id, values)}
          onClose={() => setEditingTerm(false)}
        />
      )}

      <ScheduleSection
        termId={term.id}
        sessions={sessions}
        isCurrent={isCurrent}
        onReplace={replaceSessions}
        onClear={clearSchedule}
      />

      <StudentsSection
        termId={term.id}
        students={students}
        isCurrent={isCurrent}
        onReplace={replaceStudents}
        onClear={clearStudents}
      />

      <p className="td-foot">
        <i className="bi bi-info-circle" aria-hidden="true" />
        كل ترم ليه جدوله وطلابه. اللي بتعدليه هنا بيظهر في صفحة الجدول والطلاب والرئيسية لما الترم ده يكون هو الحالي.
      </p>
    </div>
  )
}
