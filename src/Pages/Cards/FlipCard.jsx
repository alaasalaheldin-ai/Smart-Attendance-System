import CardFace from './CardFace'

// كارنيه بيتقلب بين الوجه والضهر
export default function FlipCard({ student, flipped }) {
  return (
    <div className="flip-card">
      <div className={'flip-card__inner' + (flipped ? ' is-flipped' : '')}>
        <div className="flip-card__side"><CardFace student={student} side="front" /></div>
        <div className="flip-card__side flip-card__side--back"><CardFace student={student} side="back" /></div>
      </div>
    </div>
  )
}
