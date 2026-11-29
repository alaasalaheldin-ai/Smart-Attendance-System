// خاصة بالصفحة دي حاليًا: لو صفحات تانية احتاجتها ننقلها لـ Components/common
export default function Pagination({ page, totalPages, onChange }) {
  // بنعرض 3 أرقام حوالين الصفحة الحالية
  const start = Math.max(1, Math.min(page - 1, totalPages - 2))
  const numbers = Array.from({ length: Math.min(3, totalPages) }, (_, i) => start + i)

  const item = (icon, target, aria, disabled) => (
    <button type="button" className="subjects-page__page" aria-label={aria} disabled={disabled} onClick={() => onChange(target)}>
      <i className={`bi bi-${icon}`} aria-hidden="true" />
    </button>
  )

  return (
    <nav className="subjects-page__pagination" dir="ltr" aria-label="صفحات الطلاب">
      {item('chevron-double-left', 1, 'أول صفحة', page === 1)}
      {item('chevron-left', page - 1, 'الصفحة السابقة', page === 1)}
      {numbers.map((n) => (
        <button key={n} type="button" className="subjects-page__page" aria-current={n === page ? 'page' : undefined} onClick={() => onChange(n)}>
          {n}
        </button>
      ))}
      {item('chevron-right', page + 1, 'الصفحة التالية', page === totalPages)}
      {item('chevron-double-right', totalPages, 'آخر صفحة', page === totalPages)}
    </nav>
  )
}
