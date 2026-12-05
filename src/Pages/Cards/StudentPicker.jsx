import { useState } from 'react'
import SearchInput from '../../Components/common/SearchInput/SearchInput'
import Select from '../../Components/common/Select/Select'
import { mockCourses } from '../Courses/mockCourses'
import { YEARS, majorOptionsFor } from '../Students/studentOptions'

const TABS = [
  { id: 'course', label: 'مادة' },
  { id: 'group', label: 'فرقة وتخصص' },
  { id: 'picked', label: 'طلاب محددون' },
]

// panel اختيار الطلاب: التحديد نفسه بيتحفظ في الصفحة (selected)
export default function StudentPicker({ students, enrollments, selected, onToggle, onToggleMany, onFocus }) {
  const [tab, setTab] = useState('course')
  const [courseCode, setCourseCode] = useState(mockCourses[0]?.code ?? '')
  const [year, setYear] = useState('')
  const [major, setMajor] = useState('')
  const [search, setSearch] = useState('')

  let pool
  if (tab === 'course') {
    const ids = new Set((enrollments[courseCode] ?? []).map((e) => e.studentId))
    pool = students.filter((s) => ids.has(s.id))
  } else if (tab === 'group') {
    pool = students.filter((s) => (!year || s.year === year) && (!major || s.major === major))
  } else {
    pool = students.filter((s) => selected.has(s.id))
  }

  const query = search.trim().toLowerCase()
  const shown = pool.filter((s) => s.name.includes(query) || s.code.toLowerCase().includes(query))
  const allOn = shown.length > 0 && shown.every((s) => selected.has(s.id))

  const courseOptions = mockCourses.map((c) => ({
    value: c.code,
    label: `${c.name} (${(enrollments[c.code] ?? []).length})`,
  }))
  const yearOptions = [{ value: '', label: 'كل الفرق' }, ...YEARS]
  const majorOptions = [{ value: '', label: 'كل التخصصات' }, ...majorOptionsFor(students)]

  return (
    <section className="cards-panel" aria-label="اختيار الطلاب">
      <h2 className="cards-panel__title">اختيار الطلاب</h2>

      <div className="cards-tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className="cards-tabs__tab"
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'course' && (
        <Select label="المادة" value={courseCode} onChange={(e) => setCourseCode(e.target.value)} options={courseOptions} />
      )}
      {tab === 'group' && (
        <div className="cards-picker__row">
          <Select label="الفرقة" value={year} onChange={(e) => setYear(e.target.value)} options={yearOptions} />
          <Select label="التخصص" value={major} onChange={(e) => setMajor(e.target.value)} options={majorOptions} />
        </div>
      )}

      <SearchInput
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        onClear={() => setSearch('')}
        placeholder="ابحث بالاسم أو الكود الجامعي..."
      />

      <label className="cards-check cards-check--all">
        <input type="checkbox" checked={allOn} disabled={!shown.length} onChange={() => onToggleMany(shown.map((s) => s.id), !allOn)} />
        تحديد الكل
      </label>

      <ul className="cards-list">
        {shown.map((s) => (
          <li key={s.id}>
            <label className="cards-list__row">
              <input type="checkbox" checked={selected.has(s.id)} onChange={() => onToggle(s.id)} onFocus={() => onFocus(s.id)} />
              <span className="cards-list__avatar">{s.name.trim().charAt(0)}</span>
              <span className="cards-list__name">{s.name}</span>
              <span className="cards-list__code">{s.code}</span>
            </label>
          </li>
        ))}
        {!shown.length && (
          <li className="cards-list__empty">
            {tab === 'picked' && !selected.size ? 'لسه ما اخترتيش طلاب' : 'مفيش طلاب مطابقين'}
          </li>
        )}
      </ul>
    </section>
  )
}
