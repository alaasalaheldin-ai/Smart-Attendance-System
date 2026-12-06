import { useState } from 'react'
import { useHealth } from '../Services/useStore'
import { repairAll } from '../Services/health'

// رسالة واحدة واضحة لو في بيانات محفوظة بايظة، بدل ما البيانات تختفي في صمت
export default function DataHealthBanner() {
  const issues = useHealth()
  const [hidden, setHidden] = useState(false)
  if (!issues.length || hidden) return null

  const labels = issues.map((issue) => issue.label).join('، ')

  return (
    <div className="alert alert-warning d-flex flex-wrap align-items-center gap-2" role="alert">
      <i className="bi bi-exclamation-triangle-fill" aria-hidden="true" />
      <span className="flex-grow-1">
        في بيانات محفوظة على الجهاز مش مقروءة ({labels}). نسخة منها اتحفظت، والبرنامج شغال بباقي بياناتك.
      </span>
      <div className="d-flex gap-2">
        <button type="button" className="btn btn-sm btn-outline-navy" onClick={() => setHidden(true)}>سيبها</button>
        <button type="button" className="btn btn-sm btn-navy" onClick={repairAll}>امسح البيانات البايظة</button>
      </div>
    </div>
  )
}
