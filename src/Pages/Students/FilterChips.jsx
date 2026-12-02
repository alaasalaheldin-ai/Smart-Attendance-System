import './FilterChips.css'

// options: [{ value, label, count? }] ، والقيمة '' معناها "الكل"
export default function FilterChips({ label, options, value, onChange }) {
  return (
    <div className="students-filter" role="group" aria-label={label}>
      <span className="students-filter__label">{label}:</span>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className="students-filter__chip"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
          {o.count !== undefined && <span> ({o.count})</span>}
        </button>
      ))}
    </div>
  )
}
