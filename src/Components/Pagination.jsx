export default function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null

  const start = Math.max(1, Math.min(page - 2, totalPages - 4))
  const end = Math.min(totalPages, start + 4)
  const pages = Array.from({ length: end - start + 1 }, (_, i) => start + i)

  const item = (key, target, content, disabled = false, active = false) => (
    <li key={key} className={'page-item' + (disabled ? ' disabled' : '') + (active ? ' active' : '')}>
      <button type="button" className="page-link" disabled={disabled} onClick={() => onChange(target)}>
        {content}
      </button>
    </li>
  )

  return (
    <nav aria-label="الصفحات">
      <ul className="pagination pagination-sm flex-wrap mb-0">
        {item('first', 1, <i className="bi bi-chevron-double-right" />, page === 1)}
        {item('prev', page - 1, <i className="bi bi-chevron-right" />, page === 1)}
        {pages.map((p) => item(p, p, p, false, p === page))}
        {item('next', page + 1, <i className="bi bi-chevron-left" />, page === totalPages)}
        {item('last', totalPages, <i className="bi bi-chevron-double-left" />, page === totalPages)}
      </ul>
    </nav>
  )
}