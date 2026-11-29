import { useState } from 'react'
import Button from '../../Components/common/Button/Button'
import ConfirmDialog from '../../Components/common/ConfirmDialog/ConfirmDialog'
import DataTable from '../../Components/common/DataTable/DataTable'
import Modal from '../../Components/common/Modal/Modal'
import PageHeader from '../../Components/common/PageHeader/PageHeader'
import SearchInput from '../../Components/common/SearchInput/SearchInput'
import StatusBadge from '../../Components/common/StatusBadge/StatusBadge'
import FilterChips from './FilterChips'
import StudentForm from './StudentForm'
import { useStudents } from '../../Context/useStudents'

const YEAR_NAMES = { 1: 'الأولى', 2: 'الثانية', 3: 'الثالثة', 4: 'الرابعة' }
const YEARS = Object.entries(YEAR_NAMES).map(([value, label]) => ({ value, label }))
const BASE_MAJORS = ['حاسب', 'رياضيات', 'عام']

const COLUMNS = [
  { key: 'name', header: 'الطالب' },
  { key: 'code', header: 'الكود الجامعي' },
  { key: 'year', header: 'الفرقة', render: (s) => YEAR_NAMES[s.year] ?? s.year },
  { key: 'major', header: 'التخصص' },
  { key: 'email', header: 'الإيميل' },
  { key: 'status', header: 'الحالة', render: (s) => <StatusBadge status={s.status} /> },
]

export default function Students() {
  const { students, addStudent, updateStudent, removeStudent } = useStudents()
  const [search, setSearch] = useState('')
  const [year, setYear] = useState('') // '' يعني الكل
  const [major, setMajor] = useState('')
  const [editing, setEditing] = useState(null) // null: مقفول، {}: طالب جديد
  const [deleting, setDeleting] = useState(null)

  const query = search.trim().toLowerCase()
  const visible = students.filter((s) =>
    (!year || s.year === year) &&
    (!major || s.major === major) &&
    (s.name.includes(query) || s.code.toLowerCase().includes(query)))

  // التخصصات الأساسية + أي تخصص جديد جه من الاستيراد
  const majors = [...new Set([...BASE_MAJORS, ...students.map((s) => s.major)])]
    .map((m) => ({ value: m, label: m }))

  // عدد كل فرقة بيتحسب حسب التخصص المختار، والعكس
  const inMajor = students.filter((s) => !major || s.major === major)
  const inYear = students.filter((s) => !year || s.year === year)
  const yearChips = [
    { value: '', label: 'الكل', count: inMajor.length },
    ...YEARS.map((y) => ({ ...y, count: inMajor.filter((s) => s.year === y.value).length })),
  ]
  const majorChips = [
    { value: '', label: 'الكل' },
    ...majors.map((m) => ({ ...m, count: inYear.filter((s) => s.major === m.value).length })),
  ]

  function handleSave(values) {
    if (editing?.id) updateStudent(editing?.id, values)
    else addStudent(values)
    setEditing(null)
  }

  function handleDelete() {
    removeStudent(deleting?.id)
    setDeleting(null)
  }

  return (
    <div className="students">
      <PageHeader
        title="الطلاب"
        description={`${students.length} طالب`}
        actions={<Button onClick={() => setEditing({})}><i className="bi bi-plus-lg" aria-hidden="true" />إضافة طالب</Button>}
      />

      <SearchInput
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        onClear={() => setSearch('')}
        placeholder="ابحث بالاسم أو الكود الجامعي"
      />
      <FilterChips label="الفرقة" options={yearChips} value={year} onChange={setYear} />
      <FilterChips label="التخصص" options={majorChips} value={major} onChange={setMajor} />

      <DataTable
        caption="قائمة الطلاب"
        columns={COLUMNS}
        data={visible}
        emptyMessage="مفيش طلاب مطابقين"
        rowActions={(s) => (
          <>
            <Button variant="outline" size="small" onClick={() => setEditing(s)} aria-label={`تعديل ${s.name}`}>تعديل</Button>
            <Button variant="danger" size="small" onClick={() => setDeleting(s)} aria-label={`حذف ${s.name}`}>حذف</Button>
          </>
        )}
      />

      <Modal
        open={editing !== null}
        title={editing?.id ? 'تعديل طالب' : 'إضافة طالب'}
        onClose={() => setEditing(null)}
        footer={
          <>
            <Button variant="outline" onClick={() => setEditing(null)}>إلغاء</Button>
            <Button type="submit" form="student-form">حفظ الطالب</Button>
          </>
        }
      >
        <StudentForm
          id="student-form"
          initial={editing?.id ? editing : null}
          takenCodes={students.filter((s) => s.id !== editing?.id).map((s) => s.code)}
          yearOptions={YEARS}
          majorOptions={majors}
          onSubmit={handleSave}
        />
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title="حذف طالب"
        message={`متأكد إنك عايز تحذف ${deleting?.name ?? ''}؟`}
        confirmLabel="حذف"
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
