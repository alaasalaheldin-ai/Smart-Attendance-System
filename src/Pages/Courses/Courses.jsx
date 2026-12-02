import { useState } from 'react'
import Button from '../../Components/common/Button/Button'
import ConfirmDialog from '../../Components/common/ConfirmDialog/ConfirmDialog'
import DataTable from '../../Components/common/DataTable/DataTable'
import PageHeader from '../../Components/common/PageHeader/PageHeader'
import Pagination from '../../Components/common/Pagination/Pagination'
import SearchInput from '../../Components/common/SearchInput/SearchInput'
import StatusBadge from '../../Components/common/StatusBadge/StatusBadge'
import { useTerms } from '../../Context/useTerms'
import { termLabel } from '../../Utils/terms'
import AddStudentModal from './AddStudentModal'
import CourseList from './CourseList'
import CourseSchedule from './CourseSchedule'
import ImportStudentsModal from './ImportStudentsModal'
import { toEnglishDigits } from './importStudents'
import { useCourseData } from './useCourseData'
import './Courses.css'

const PAGE_SIZE = 5

const COLUMNS = [
  {
    key: 'name',
    header: 'الطالب',
    render: (s) => (
      <span className="subjects-page__student">
        <span className="subjects-page__initial" aria-hidden="true">{s.name[0]}</span>
        {s.name}
      </span>
    ),
  },
  { key: 'code', header: 'الكود الجامعي' },
  { key: 'year', header: 'الفرقة' },
  { key: 'major', header: 'التخصص' },
  {
    key: 'method',
    header: 'طريقة الإضافة',
    render: (s) => s.method === 'manual'
      ? <StatusBadge status="scheduled" label="يدوي" />
      : <StatusBadge status="pending" label="تلقائي" />,
  },
]

export default function Courses() {
  const { courses, registry, studentsOf, addToCourse, createInCourse, removeFromCourse, importToCourse } = useCourseData()
  const { currentTerm } = useTerms()

  const [selectedCode, setSelectedCode] = useState(courses[0]?.code)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [dialog, setDialog] = useState(null) // 'add' | 'import' | null
  const [removing, setRemoving] = useState(null)

  const course = courses.find((c) => c.code === selectedCode)
  const students = studentsOf(selectedCode)
  const query = toEnglishDigits(search.trim())
  const matches = students.filter((s) => s.name.includes(query) || s.code.includes(query))
  const totalPages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const visible = matches.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const majorCounts = {}
  students.forEach((s) => { majorCounts[s.major] = (majorCounts[s.major] ?? 0) + 1 })

  function changeSearch(value) {
    setSearch(value)
    setPage(1)
  }

  function selectCourse(code) {
    setSelectedCode(code)
    changeSearch('')
  }

  function handleRemove() {
    removeFromCourse(selectedCode, removing?.id)
    setRemoving(null)
  }

  if (!course) return <PageHeader title="المواد وطلابها" description="مفيش مواد في الترم ده" />

  return (
    <div className="subjects-page">
      <PageHeader title="المواد وطلابها" description="الطلاب بيتضافوا للمادة تلقائي حسب الفرقة والتخصص" />

      <div className="subjects-page__layout">
        <CourseList
          courses={courses}
          selectedCode={selectedCode}
          countOf={(code) => studentsOf(code).length}
          onSelect={selectCourse}
          note={`مواد ${currentTerm ? termLabel(currentTerm) : 'الترم الحالي'}، بتتضاف من ملف الجدول`}
        />

        <section className="subjects-page__card subjects-page__panel">
          <div className="subjects-page__panel-head">
            <div>
              <h2 className="subjects-page__title">{course.name}</h2>
              <div className="subjects-page__majors">
                {Object.entries(majorCounts).map(([major, count]) => (
                  <span key={major} className={`subjects-page__major${major === 'رياضيات' ? ' subjects-page__major--math' : ''}`}>
                    {major} {count}
                  </span>
                ))}
              </div>
            </div>
            <div className="subjects-page__actions">
              <Button onClick={() => setDialog('import')}>استيراد شيت الطلاب</Button>
              <Button variant="outline" onClick={() => setDialog('add')}>إضافة طالب للمادة</Button>
            </div>
          </div>

          <CourseSchedule key={course.code} course={course} />

          <SearchInput
            value={search}
            onChange={(e) => changeSearch(e.target.value)}
            onClear={() => changeSearch('')}
            placeholder="ابحث بالاسم أو الكود الجامعي"
          />

          <DataTable
            caption={`طلاب ${course.name}`}
            columns={COLUMNS}
            data={visible}
            emptyMessage={students.length ? 'مفيش نتايج للبحث ده' : 'مفيش طلاب في المادة دي لسه'}
            actionsHeader="إزالة من المادة"
            rowActions={(s) => (
              <Button variant="danger" size="small" onClick={() => setRemoving(s)} aria-label={`إزالة ${s.name} من المادة`}>
                إزالة من المادة
              </Button>
            )}
          />
        </section>
      </div>

      <footer className="subjects-page__footer">
        <p className="subjects-page__info">
          <i className="bi bi-info-circle-fill" aria-hidden="true" />
          الطالب اللي بيتشال من المادة حضوره السابق محفوظ في السجلات.
        </p>
        <span className="subjects-page__count">{visible.length} من {matches.length} طالب</span>
        <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} label="صفحات طلاب المادة" />
      </footer>

      {dialog === 'add' && (
        <AddStudentModal
          courseName={course.name}
          students={registry}
          enrolled={students}
          onAdd={(id) => { addToCourse(selectedCode, id); setDialog(null) }}
          onCreate={(values) => { createInCourse(selectedCode, values); setDialog(null) }}
          onClose={() => setDialog(null)}
        />
      )}

      {dialog === 'import' && (
        <ImportStudentsModal
          courseName={course.name}
          enrolled={students}
          onImport={(rows) => { importToCourse(selectedCode, rows); changeSearch(''); setDialog(null) }}
          onClose={() => setDialog(null)}
        />
      )}

      <ConfirmDialog
        open={removing !== null}
        title="إزالة من المادة"
        message={`متأكد إنك عايز تشيل ${removing?.name ?? ''} من ${course.name}؟`}
        confirmLabel="إزالة"
        onConfirm={handleRemove}
        onCancel={() => setRemoving(null)}
      />
    </div>
  )
}
