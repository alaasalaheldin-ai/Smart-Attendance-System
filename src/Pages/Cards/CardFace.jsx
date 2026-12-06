import { QRCodeSVG } from 'qrcode.react'
import { YEAR_NAMES } from '../Students/studentOptions'
import { BACKGROUND_BACK, BACKGROUND_FRONT, FIELDS } from './cardTemplate'

const place = ({ x, y, width }) => ({ right: x + '%', top: y + '%', width: width + '%' })

// وجه واحد من الكارنيه. الخلفية فاضية لحد ما التصميم يتحط في cardTemplate.js
export default function CardFace({ student, side = 'front' }) {
  const background = side === 'front' ? BACKGROUND_FRONT : BACKGROUND_BACK
  return (
    <div className="card-face" style={background ? { backgroundImage: `url(${background})` } : undefined}>
      {side === 'front' && student && (
        <>
          <div className="card-face__photo" style={{ ...place(FIELDS.photo), aspectRatio: '1' }}>
            {student.photo ? <img src={student.photo} alt="" /> : <span>{student.name.trim().charAt(0)}</span>}
          </div>
          <div className="card-face__name" style={{ ...place(FIELDS.name), fontSize: FIELDS.name.size + 'cqw' }}>{student.name}</div>
          <div className="card-face__code" style={{ ...place(FIELDS.code), fontSize: FIELDS.code.size + 'cqw' }}>{student.code}</div>
          <div className="card-face__info" style={{ ...place(FIELDS.info), fontSize: FIELDS.info.size + 'cqw' }}>
            الفرقة {YEAR_NAMES[student.year] ?? student.year} - {student.major}
          </div>
          <div className="card-face__qr" style={{ ...place(FIELDS.qr), aspectRatio: '1' }} aria-hidden="true">
            <QRCodeSVG value={String(student.code || student.id)} level="M" marginSize={0} bgColor="#ffffff" fgColor="#000000" />
          </div>
        </>
      )}
    </div>
  )
}
