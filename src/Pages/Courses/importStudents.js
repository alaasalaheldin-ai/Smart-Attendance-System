// قراءة شيت الطلاب 
export const HEADERS = ['الاسم', 'الكود الجامعي', 'الفرقة', 'التخصص', 'الإيميل']
export const KNOWN_MAJORS = ['عام', 'حاسب', 'رياضيات']

export const templateCsv = '\uFEFF' + HEADERS.join(',') + '\r\n'

export const toEnglishDigits = (text) => text.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))

// بيدعم الفاصلة أو الفاصلة المنقوطة (حسب إعدادات Excel) والقيم اللي بين "..."
export function parseCsv(text) {
  const clean = text.replace(/^\uFEFF/, '')
  const firstLine = clean.split(/\r?\n/)[0]
  const separator = firstLine.includes(';') ? ';' : ','
  const rows = []
  let row = []
  let cell = ''
  let quoted = false

  for (let i = 0; i < clean.length; i++) {
    const c = clean[i]
    if (quoted) {
      if (c !== '"') cell += c
      else if (clean[i + 1] === '"') { cell += '"'; i++ }
      else quoted = false
    } else if (c === '"') quoted = true
    else if (c === separator) { row.push(cell); cell = '' }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = '' }
    else if (c !== '\r') cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows
}

//طلاب المادة الحالية
export function analyzeRows(text, enrolled) {
  const result = { rows: [], added: 0, updated: 0, skipped: 0, errors: [], warnings: [] }

  if (text.includes('�')) {
    result.errors.push('ترميز الملف مش UTF-8. من Excel احفظه بنوع CSV UTF-8')
    return result
  }

  const [header = [], ...body] = parseCsv(text)
  if (HEADERS.slice(0, 4).some((h, i) => header[i]?.trim() !== h)) {
    result.errors.push(`أعمدة الملف لازم تكون بالترتيب: ${HEADERS.join('، ')}`)
    return result
  }

  const seen = new Set()
  const unknownMajors = new Set()

  body.forEach((cells, i) => {
    if (cells.every((c) => !c.trim())) return
    const [name = '', code = '', year = '', major = '', email = ''] = cells.map((c) => c.trim())
    const row = {
      name: name.replace(/\s+/g, ' '),
      code: toEnglishDigits(code),
      year: toEnglishDigits(year),
      major,
      email,
    }
    const fail = (message) => result.errors.push(`صف ${i + 2}: ${message}`)
    const errorsBefore = result.errors.length

    if (row.name.split(' ').filter(Boolean).length < 2) fail('الاسم لازم يكون ثنائي على الأقل')
    if (!row.code) fail('الكود الجامعي ناقص')
    else if (/e\+/i.test(row.code)) fail('Excel حوّل الكود لصيغة علمية، خلي العمود نوعه Text')
    else if (!/^\d{14}$/.test(row.code)) fail('الكود الجامعي لازم يكون 14 رقم')
    else if (seen.has(row.code)) fail(`الكود الجامعي مكرر في الملف (${row.code})`)
    seen.add(row.code)
    if (!/^[1-4]$/.test(row.year)) fail('الفرقة لازم تكون رقم من 1 لـ 4')
    if (!row.major) fail('التخصص ناقص')
    else if (!KNOWN_MAJORS.includes(row.major)) unknownMajors.add(row.major)
    if (row.email && !/^\S+@\S+\.\S+$/.test(row.email)) fail('الإيميل مش مكتوب صح')
    if (result.errors.length > errorsBefore) return

    const current = enrolled.find((s) => s.code === row.code)
    if (!current) result.added++
    else if (['name', 'year', 'major'].some((k) => current[k] !== row[k]) || (row.email && current.email !== row.email)) result.updated++
    else result.skipped++
    result.rows.push(row)
  })

  unknownMajors.forEach((m) => result.warnings.push(`تخصص جديد هيتضاف: ${m}`))
  if (!result.rows.length && !result.errors.length) result.errors.push('الملف مفيهوش طلاب')
  return result
}
