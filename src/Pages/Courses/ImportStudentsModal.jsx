import { useState } from 'react'
import Button from '../../Components/common/Button/Button'
import Modal from '../../Components/common/Modal/Modal'
import FileDrop from './FileDrop'
import { analyzeRows, templateCsv } from './importStudents'

function downloadTemplate() {
  const url = URL.createObjectURL(new Blob([templateCsv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'students-template.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000) // بنستنى التحميل يبدأ
}

function Summary({ label, value, tone }) {
  return (
    <div className={`subjects-page__summary subjects-page__summary--${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

export default function ImportStudentsModal({ courseName, enrolled, onImport, onClose }) {
  const [file, setFile] = useState(null)
  const [result, setResult] = useState(null)

  function handleFile(picked) {
    setFile(picked)
    setResult(null)
  }

  async function handleCheck() {
    try {
      setResult(analyzeRows(await file.text(), enrolled))
    } catch {
      setResult({ rows: [], added: 0, updated: 0, skipped: 0, warnings: [], errors: ['مقدرناش نقرا الملف، اختاره تاني'] })
    }
  }

  const canImport = result !== null && result.errors.length === 0 && result.added + result.updated > 0

  return (
    <Modal
      open
      size="large"
      title="استيراد شيت الطلاب"
      onClose={onClose}
      footer={
        <>
          {result?.errors.length > 0 && (
            <p className="subjects-page__modal-hint">الاستيراد كله أو لا شيء: صلّح الأخطاء وارفع الملف تاني.</p>
          )}
          <Button variant="outline" onClick={onClose}>إلغاء</Button>
          <Button disabled={!canImport} onClick={() => onImport(result?.rows)}>
            <i className="bi bi-upload" aria-hidden="true" />نفّذ الاستيراد
          </Button>
        </>
      }
    >
      <p>الطلاب هيتضافوا لمادة <strong>{courseName}</strong>.</p>

      <FileDrop file={file} onFile={handleFile} onTemplate={downloadTemplate} />

      <Button disabled={!file} onClick={handleCheck}>
        <i className="bi bi-check-lg" aria-hidden="true" />تحقّق بس
      </Button>

      {result && (
        <div className="subjects-page__result" aria-live="polite">
          <div className="subjects-page__summaries">
            <Summary label="هيتضاف" value={result.added} tone="added" />
            <Summary label="هيتحدّث" value={result.updated} tone="updated" />
            <Summary label="هيتخطّى" value={result.skipped} tone="skipped" />
          </div>
          {result.warnings.length > 0 && (
            <div className="alert alert-warning">
              <strong>تنبيهات (مش بتمنع الاستيراد):</strong>
              <ul className="mb-0">{result.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
            </div>
          )}
          {result.errors.length > 0 && (
            <div className="alert alert-danger">
              <strong>أخطاء لازم تتصلّح قبل الاستيراد ({result.errors.length}):</strong>
              <ul className="mb-0">{result.errors.map((err) => <li key={err}>{err}</li>)}</ul>
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}
