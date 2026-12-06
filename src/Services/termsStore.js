export const TERMS_KEY = 'attendance.terms'

const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value ?? ''))

export function validTerm(term) {
  return !!term && typeof term === 'object' && typeof term.id === 'string' && term.id !== '' &&
    isDate(term.startDate) && isDate(term.endDate) && term.endDate >= term.startDate &&
    Number.isFinite(Number(term.year)) && ['first', 'second'].includes(term.semester)
}

// الفصول المتخزنة: بنتأكد من الشكل قبل ما نرجّعها، عشان قيمة بايظة ما توقفش التطبيق
export function readTerms() {
  let parsed = null
  try {
    const raw = localStorage.getItem(TERMS_KEY)
    parsed = raw ? JSON.parse(raw) : null
  } catch { parsed = null }

  const terms = Array.isArray(parsed?.terms) ? parsed.terms.filter(validTerm) : []
  if (!terms.length) return { terms: [], currentId: null }
  const currentId = terms.some((term) => term.id === parsed.currentId) ? parsed.currentId : terms[0].id
  return { terms, currentId }
}

export function writeTerms(state) {
  try { localStorage.setItem(TERMS_KEY, JSON.stringify(state)) } catch { /* ignore */ }
}
