import { useEffect, useState } from 'react'
import Button from '../../Components/common/Button/Button'
import PageHeader from '../../Components/common/PageHeader/PageHeader'
import { Link } from 'react-router-dom'
import EmptyState from '../../Components/common/EmptyState/EmptyState'
import { useStudents } from '../../Context/useStudents'
import CardFace from './CardFace'
import FlipCard from './FlipCard'
import StudentPicker from './StudentPicker'
import { PRINT_BACK } from './cardTemplate'
import './Cards.css'

export default function Cards() {
  const { students, courses, enrollments } = useStudents()
  const [selected, setSelected] = useState(() => new Set())
  const [focusId, setFocusId] = useState(null)
  const [flipped, setFlipped] = useState(false)
  const [view, setView] = useState('preview') // preview | all
  const [printIds, setPrintIds] = useState(null)

  const chosen = students.filter((s) => selected.has(s.id))
  const previewStudent = students.find((s) => s.id === focusId && selected.has(s.id)) ?? chosen[0] ?? null
  const printing = printIds ? students.filter((s) => printIds.includes(s.id)) : []

  function step(dir) {
    if (chosen.length < 2) return
    const i = chosen.findIndex((s) => s.id === previewStudent?.id)
    setFocusId(chosen[(i + dir + chosen.length) % chosen.length].id)
  }

  function toggle(id) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
    setFocusId(id)
  }

  function toggleMany(ids, on) {
    setSelected((prev) => {
      const next = new Set(prev)
      ids.forEach((id) => (on ? next.add(id) : next.delete(id)))
      return next
    })
  }

  // الطباعة بعد ما الكروت المطلوبة تترسم في الصفحة
  useEffect(() => {
    if (!printIds) return
    const done = () => setPrintIds(null)
    window.addEventListener('afterprint', done, { once: true })
    window.print()
    return () => window.removeEventListener('afterprint', done)
  }, [printIds])

  const printOne = () => previewStudent && setPrintIds([previewStudent.id])
  const printSelected = () => chosen.length && setPrintIds(chosen.map((s) => s.id))

  return (
    <div className="cards-page">
      <PageHeader title="الكارنيهات" description="معاينة وطباعة كارنيهات QR" />

      {!students.length ? (
        <EmptyState icon="bi-person-vcard" title="مفيش طلاب" description="ضيفي طلاب الأول من صفحة الطلاب" action={<Link to="/students" className="btn-navy">صفحة الطلاب</Link>} />
      ) : (
        <div className="cards-layout">
          <StudentPicker
            students={students}
            courses={courses}
            enrollments={enrollments}
            selected={selected}
            onToggle={toggle}
            onToggleMany={toggleMany}
            onFocus={setFocusId}
          />

          <section className="cards-panel" aria-label="معاينة">
            <div className="cards-panel__head">
              <h2 className="cards-panel__title">{view === 'preview' ? 'معاينة' : `الكارنيهات المحددة (${chosen.length})`}</h2>
              <div className="cards-toolbar">
                {view === 'preview' && (
                  <>
                <Button variant="outline" size="small" disabled={chosen.length < 2} onClick={() => step(-1)}>
                  <i className="bi bi-chevron-right" aria-hidden="true" /> السابق
                </Button>
                <Button variant="outline" size="small" disabled={chosen.length < 2} onClick={() => step(1)}>
                  التالي <i className="bi bi-chevron-left" aria-hidden="true" />
                </Button>
                  </>
                )}
                <Button variant="outline" size="small" disabled={!chosen.length} onClick={() => setView(view === 'preview' ? 'all' : 'preview')}>
                  <i className={'bi ' + (view === 'preview' ? 'bi-grid-3x3-gap' : 'bi-card-heading')} aria-hidden="true" />{' '}
                  {view === 'preview' ? 'عرض كل المحدد' : 'رجوع للمعاينة'}
                </Button>
              </div>
            </div>

            <div className="cards-sides" role="group" aria-label="الأمام والخلف">
              <button type="button" aria-pressed={!flipped} onClick={() => setFlipped(false)}>الأمام</button>
              <button type="button" aria-pressed={flipped} onClick={() => setFlipped(true)}>الخلف</button>
            </div>

            {view === 'preview' || !chosen.length ? (
              <div className="cards-preview">
                <FlipCard student={previewStudent} flipped={flipped} />
                {!previewStudent && <p className="cards-preview__hint">اختاري طالب علشان يظهر كارنيهه</p>}
              </div>
            ) : (
              <div className="cards-grid">
                {chosen.map((s) => <FlipCard key={s.id} student={s} flipped={flipped} />)}
              </div>
            )}

            <div className="cards-actions">
              <Button disabled={!chosen.length} onClick={printSelected}>طباعة المحدد</Button>
              <Button variant="outline" disabled={!previewStudent} onClick={printOne}>طباعة كارنيه واحد</Button>
            </div>
            <p className="cards-note"><i className="bi bi-info-circle" aria-hidden="true" /> يُطبع بمقاس 85.6×54 مم.</p>
            <p className="cards-count"><i className="bi bi-people" aria-hidden="true" /> محدد {chosen.length} كارنيهاً</p>
          </section>
        </div>
      )}

      {printing.length > 0 && (
        <div className="cards-print" aria-hidden="true">
          {printing.map((s) => <CardFace key={s.id} student={s} side="front" />)}
          {PRINT_BACK && printing.map((s) => <CardFace key={'b' + s.id} student={s} side="back" />)}
        </div>
      )}
    </div>
  )
}
