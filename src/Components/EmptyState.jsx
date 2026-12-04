import { Link } from 'react-router-dom'

export default function EmptyState({ tone = 'empty', title, text, actionLabel, to, onAction }) {
  const icon = tone === 'error' ? 'bi-exclamation-triangle-fill' : 'bi-calendar-check'
  return (
    <div className={'empty-state empty-' + tone}>
      <i className={'bi ' + icon + ' empty-icon'} />
      <h2 className="h4 fw-bold">{title}</h2>
      {text && <p className="text-muted">{text}</p>}
      {actionLabel && (to
        ? <Link to={to} className="btn-navy">{actionLabel}</Link>
        : <button type="button" className="btn-navy" onClick={onAction}>{actionLabel}</button>)}
    </div>
  )
}