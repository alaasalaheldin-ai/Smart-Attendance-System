import { useState } from 'react'
import { TermContext } from './termContext'
import { readTerms, writeTerms } from '../Services/termsStore'

// بيحتفظ بكل الترمات والترم الحالي
export default function TermProvider({ children }) {
  // بنقرا الفصول، ولو المتخزن مش على الشكل الصح بنبدأ من الأول بدل ما الصفحة تقع
  const [state, setState] = useState(readTerms)

  function persist(next) {
    setState(next)
    writeTerms(next)
  }

  // ترم جديد بيتضاف ويبقى هو الحالي
  function addTerm(term) {
    const id = 't' + Date.now()
    persist({ terms: [...state.terms, { ...term, id }], currentId: id })
    return id
  }

  function selectTerm(id) {
    persist({ ...state, currentId: id })
  }

  // تعديل بيانات ترم موجود (التواريخ مثلًا)
  function updateTerm(id, values) {
    persist({ ...state, terms: state.terms.map((t) => (t.id === id ? { ...t, ...values } : t)) })
  }

  const terms = [...state.terms].sort((a, b) => String(b.startDate).localeCompare(String(a.startDate)))
  const currentTerm = state.terms.find((t) => t.id === state.currentId) ?? null

  return (
    <TermContext.Provider value={{ terms, currentTerm, addTerm, selectTerm, updateTerm }}>
      {children}
    </TermContext.Provider>
  )
}
