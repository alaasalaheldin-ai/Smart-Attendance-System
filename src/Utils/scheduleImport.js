import { parseCsv, toEnglishDigits } from '../Pages/Courses/importStudents'
import { WEEK_DAYS, normDay, toMinutes } from './dates'

// استبدال جدول ترم بجدول جاي من ملف: CSV (من Excel) أو JSON
export const SCHEDULE_HEADERS = ['المادة', 'الكود', 'النوع', 'الدكتور', 'اليوم', 'من', 'إلى', 'القاعة', 'الفرقة', 'التخصص']
export const REQUIRED_HEADERS = SCHEDULE_HEADERS.slice(0, 8)

export const scheduleTemplateCsv =
  '\uFEFF' + SCHEDULE_HEADERS.join(',') + '\r\n' +
  'ذكاء اصطناعي,ر463,محاضرة,د/ رشا,السبت,08:30,10:10,قاعة 6,3,حاسب\r\n' +
  'ذكاء اصطناعي,ر463,سكشن,د/ ايمان,الأحد,08:30,10:10,معمل الشبكة,3,حاسب\r\n'

const TYPES = ['محاضرة', 'سكشن', 'معمل']
const TIME = /^([01]?\d|2[0-3]):([0-5]\d)$/

const text = (v) => String(v ?? '').trim()
const cleanTime = (v) => {
  const t = toEnglishDigits(text(v))
  const m = t.match(TIME)
  return m ? `${m[1].padStart(2, '0')}:${m[2]}` : ''
}

// صف واحد (من CSV أو JSON) بيتحول لموعد، وأي مشكلة بتتسجل في errors
function toSession(row, index, errors) {
  const line = `صف ${index}`
  const name = text(row.name ?? row['المادة'])
  const day = normDay(text(row.day ?? row['اليوم']))
  const from = cleanTime(row.from ?? row['من'])
  const to = cleanTime(row.to ?? row['إلى'])
  const type = text(row.type ?? row['النوع'])
  const year = toEnglishDigits(text(row.year ?? row['الفرقة']))
  const before = errors.length

  if (!name) errors.push(`${line}: المادة ناقصة`)
  if (!WEEK_DAYS.includes(day)) errors.push(`${line}: اليوم "${text(row.day ?? row['اليوم'])}" مش من أيام الأسبوع`)
  if (!from || !to) errors.push(`${line}: الوقت لازم يكون بالشكل 08:30`)
  else if (toMinutes(to) <= toMinutes(from)) errors.push(`${line}: وقت النهاية لازم يكون بعد البداية`)
  if (year && !/^[1-4]$/.test(year)) errors.push(`${line}: الفرقة لازم تكون رقم من 1 لـ 4`)
  if (errors.length > before) return null

  return {
    code: text(row.code ?? row['الكود']),
    name,
    type: TYPES.includes(type) ? type : TYPES[0],
    instructor: text(row.instructor ?? row['الدكتور']),
    day,
    from,
    to,
    room: text(row.room ?? row['القاعة']),
    year,
    major: text(row.major ?? row['التخصص']),
  }
}

// مواعيد متعارضة جوه نفس الملف
function conflictsOf(sessions) {
  const out = []
  for (let i = 0; i < sessions.length; i++) {
    for (let j = i + 1; j < sessions.length; j++) {
      const a = sessions[i]
      const b = sessions[j]
      if (a.day === b.day && toMinutes(a.from) < toMinutes(b.to) && toMinutes(b.from) < toMinutes(a.to)) {
        out.push(`${a.name} (${a.day} ${a.from}–${a.to}) و${b.name} (${b.day} ${b.from}–${b.to})`)
      }
    }
  }
  return out
}

function fromJson(parsed) {
  if (Array.isArray(parsed)) return parsed
  if (Array.isArray(parsed?.sessions)) return parsed.sessions
  if (Array.isArray(parsed?.data?.sessions)) return parsed.data.sessions
  return null
}

export function parseScheduleFile(content) {
  const result = { sessions: [], errors: [] }
  const clean = String(content ?? '').replace(/^\uFEFF/, '').trim()
  if (!clean) {
    result.errors.push('الملف فاضي')
    return result
  }

  let rows
  let firstLine = 2 // في CSV أول صف بيانات هو الصف 2

  if (clean.startsWith('{') || clean.startsWith('[')) {
    let parsed
    try { parsed = JSON.parse(clean) } catch {
      result.errors.push('الملف مش JSON صالح')
      return result
    }
    rows = fromJson(parsed)
    firstLine = 1
    if (!rows) {
      result.errors.push('ملف JSON لازم يكون فيه sessions')
      return result
    }
  } else {
    if (clean.includes('\uFFFD')) {
      result.errors.push('ترميز الملف مش UTF-8. من Excel احفظه بنوع CSV UTF-8')
      return result
    }
    const table = parseCsv(clean)
    const header = (table[0] ?? []).map((h) => text(h))
    if (REQUIRED_HEADERS.some((h, i) => header[i] !== h)) {
      result.errors.push(`أعمدة الملف لازم تكون بالترتيب: ${REQUIRED_HEADERS.join('، ')}`)
      return result
    }
    rows = table.slice(1).filter((cells) => cells.some((c) => text(c))).map((cells) => {
      const row = {}
      SCHEDULE_HEADERS.forEach((h, i) => { row[h] = cells[i] ?? '' })
      return row
    })
  }

  if (!rows.length) {
    result.errors.push('الملف مفيهوش مواعيد')
    return result
  }

  rows.forEach((row, i) => {
    const session = toSession(row, i + firstLine, result.errors)
    if (session) result.sessions.push(session)
  })

  if (result.errors.length) return result

  const conflicts = conflictsOf(result.sessions)
  if (conflicts.length) {
    result.errors.push(`المواعيد دي متعارضة مع بعض في الملف: ${conflicts.join(' / ')}`)
    return result
  }

  const stamp = Date.now()
  result.sessions = result.sessions.map((s, i) => ({ ...s, id: `s${stamp}${i}` }))
  return result
}
