// مكان تصميم الكارنيه. لما التصميم يجهز:
// 1) حطي الخلفية الفاضية (SVG أو PNG) في public/cards/
// 2) اكتبي مسارها هنا، مثلا '/cards/front.svg'
// 3) عدّلي أماكن الخانات في FIELDS (النسب من حجم الكارنيه)
export const BACKGROUND_FRONT = null
export const BACKGROUND_BACK = null

// لما يبقى للضهر تصميم، خليها true عشان يتطبع بعد الوجوه
export const PRINT_BACK = false

export const CARD_SIZE = { width: 85.6, height: 54 } // مم

// x و y و width بالنسبة المئوية من الكارنيه، و size حجم الخط نسبة من العرض
export const FIELDS = {
  name: { x: 36, y: 22, width: 60, size: 6.2 },
  code: { x: 36, y: 40, width: 60, size: 4.6 },
  info: { x: 36, y: 54, width: 60, size: 3.6 },
  photo: { x: 7, y: 25, width: 24 },
  qr: { x: 79, y: 66, width: 17 },
}
