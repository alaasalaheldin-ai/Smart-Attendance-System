import { useState } from 'react'
import Button from '../../Components/common/Button/Button'
import Modal from '../../Components/common/Modal/Modal'
import SearchInput from '../../Components/common/SearchInput/SearchInput'
import Select from '../../Components/common/Select/Select'
import { toEnglishDigits } from './importStudents'

// بيتعمله mount لما يتفتح بس، فالحقول بتبدأ فاضية كل مرة
export default function AddStudentModal({ candidates, onAdd, onClose }) {
  const [search, setSearch] = useState('')
  const [studentId, setStudentId] = useState('')
  const [error, setError] = useState('')

  const query = toEnglishDigits(search.trim())
  const matches = candidates.filter((s) => s.name.includes(query) || s.code.includes(query))
  const selected = matches.find((s) => String(s.id) === studentId)

  function handleSubmit(e) {
    e.preventDefault()
    if (!selected) return setError('اختار طالب')
    onAdd(selected.id)
  }

  return (
    <Modal
      open
      title="إضافة طالب للمادة"
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>إلغاء</Button>
          <Button type="submit" form="add-to-course-form">إضافة</Button>
        </>
      }
    >
      <form id="add-to-course-form" onSubmit={handleSubmit} noValidate>
        <SearchInput
          className="mb-3"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onClear={() => setSearch('')}
          placeholder="دور على الطالب بالاسم أو الكود"
          data-autofocus
        />
        <Select
          label="الطالب"
          required
          placeholder={matches.length ? 'اختار الطالب' : 'مفيش طلاب متاحين'}
          options={matches.map((s) => ({ value: String(s.id), label: `${s.name} - ${s.code}` }))}
          value={selected ? studentId : ''}
          onChange={(e) => { setStudentId(e.target.value); setError('') }}
          error={error}
          helperText="الطالب الجديد خالص بيتضاف عن طريق استيراد الشيت"
        />
      </form>
    </Modal>
  )
}
