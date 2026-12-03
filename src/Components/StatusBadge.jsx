const STATUS = {
  present:   { label: 'حاضر',     tone: 'present' },
  late:      { label: 'متأخر',    tone: 'late' },
  absent:    { label: 'غائب',     tone: 'absent' },
  pending:   { label: 'لم يُحسم', tone: 'pending' },
  rejected:  { label: 'مرفوض',    tone: 'absent' },
  open:      { label: 'مفتوحة',   tone: 'present' },
  closed:    { label: 'مغلقة',    tone: 'closed' },
  scheduled: { label: 'مجدولة',   tone: 'scheduled' },
  cancelled: { label: 'ملغاة',    tone: 'absent' },
  holiday:   { label: 'إجازة',    tone: 'pending' },
}

export default function StatusBadge({ status, label }) {
  const s = STATUS[status]
  if (!s) return null
  return <span className={'status-badge status-' + s.tone}>{label ?? s.label}</span>
}