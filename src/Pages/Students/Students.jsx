import { useState } from 'react'
import Button from '../../Components/common/Button/Button'
import ConfirmDialog from '../../Components/common/ConfirmDialog/ConfirmDialog'
import DataTable from '../../Components/common/DataTable/DataTable'
import Modal from '../../Components/common/Modal/Modal'
import PageHeader from '../../Components/common/PageHeader/PageHeader'
import Pagination from '../../Components/common/Pagination/Pagination'
import SearchInput from '../../Components/common/SearchInput/SearchInput'
import StatusBadge from '../../Components/common/StatusBadge/StatusBadge'
import FilterChips from './FilterChips'
import StudentForm from './StudentForm'
import { YEAR_NAMES, YEARS, majorOptionsFor } from './studentOptions'
import { useStudents } from '../../Context/useStudents'
import './Students.css'

const PAGE_SIZE = 7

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
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(null) // null: مقفول، {}: طالب جديد
  const [deleting, setDeleting] = useState(null)

  const query = search.trim().toLowerCase()
  const visible = students.filter((s) =>
    (!year || String(s.year) === year) &&
    (!major || s.major === major) &&
    (s.name.toLowerCase().includes(query) || s.code.toLowerCase().includes(query)))

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages) // لو حذفنا آخر طالب في الصفحة
  const pageRows = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const majors = majorOptionsFor(students)

  // عدد كل فرقة بيتحسب حسب التخصص المختار، والعكس
  const inMajor = students.filter((s) => !major || s.major === major)
  const inYear = students.filter((s) => !year || s.year === year)
  const yearChips = [
    { value: '', label: 'الكل', count: inMajor.length },
    ...YEARS.map((y) => ({ ...y, count: inMajor.filter((s) => String(s.year) === y.value).length })),
  ]
  const majorChips = [
    { value: '', label: 'الكل' },
    ...majors.map((m) => ({ ...m, count: inYear.filter((s) => s.major === m.value).length })),
  ]

  // أي تغيير في البحث أو الفلترة يرجعنا للصفحة الأولى
  function applyFilter(setValue, value) {
    setValue(value)
    setPage(1)
  }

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
        onChange={(e) => applyFilter(setSearch, e.target.value)}
        onClear={() => applyFilter(setSearch, '')}
        placeholder="ابحث بالاسم أو الكود الجامعي"
      />
      <FilterChips label="الفرقة" options={yearChips} value={year} onChange={(v) => applyFilter(setYear, v)} />
      <FilterChips label="التخصص" options={majorChips} value={major} onChange={(v) => applyFilter(setMajor, v)} />

      <DataTable
        caption="قائمة الطلاب"
        columns={COLUMNS}
        data={pageRows}
        emptyMessage="مفيش طلاب مطابقين"
        rowActions={(s) => (
          <>
            <Button variant="outline" size="small" onClick={() => setEditing(s)} aria-label={`تعديل ${s.name}`}>تعديل</Button>
            <Button variant="danger" size="small" onClick={() => setDeleting(s)} aria-label={`حذف ${s.name}`}>حذف</Button>
          </>
        )}
      />

      <footer className="students__footer">
        <span className="students__count">{pageRows.length} من {visible.length} طالب</span>
        <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} label="صفحات الطلاب" />
      </footer>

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
          initial={editing?.id ? { ...editing, year: String(editing.year) } : null}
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
