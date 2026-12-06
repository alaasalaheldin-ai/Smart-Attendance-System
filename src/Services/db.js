// مخزن واحد للتطبيق كله: attendance.db.*
// كل الصفحات بتقرا وتكتب من هنا بس، عشان ميبقاش فيه نسختين من نفس البيانات.
const PREFIX = 'attendance.db.'

export class LocalDataError extends Error {
  constructor(name, reason) {
    super(`بيانات ${name} غير صالحة (${reason})`)
    this.name = 'LocalDataError'
    this.storageName = name
    this.reason = reason
  }
}

// أسماء المجموعات المتخزنة كلاستة (لكل واحدة مفاتيحها)
export const KEYS = {
  students: 'students',
  enrollments: 'enrollments',
  courses: 'courses',
  slots: 'slots',
  holidays: 'holidays',
  cancelled: 'cancelled',
  sessions: 'sessions',
  attendance: 'attendance',
}

export const LIST_NAMES = Object.values(KEYS)
export const storageKey = (name) => PREFIX + name
export const corruptKey = (name) => PREFIX + name + '.corrupt'

export function getRaw(name) {
  try { return localStorage.getItem(storageKey(name)) } catch { return null }
}

export function setRaw(name, raw) {
  try { localStorage.setItem(storageKey(name), raw) } catch { /* المساحة مليانة أو التخزين مقفول */ }
  bump()
}

export function removeKey(name) {
  try { localStorage.removeItem(storageKey(name)) } catch { /* ignore */ }
  bump()
}

const isRecord = (value) => !!value && typeof value === 'object' && !Array.isArray(value)

// قراءة لستة: أي حاجة مش لستة أو مش JSON بترجع [] بدل ما الصفحة تقع.
// الحاجة البايظة بتتحفظ نسخة منها في <name>.corrupt قبل ما تتشال، والصفحة بتقول للمستخدمة.
export function readList(name) {
  const raw = getRaw(name)
  if (raw === null || raw === '') return []
  let value
  try { value = JSON.parse(raw) } catch { return [] }
  if (!Array.isArray(value)) return []
  return value.filter(isRecord)
}

// قراءة كائن: نفس الحكاية، بترجع fallback لو الشكل غلط
export function readObject(name, fallback = null) {
  const raw = getRaw(name)
  if (raw === null || raw === '') return fallback
  try {
    const value = JSON.parse(raw)
    return isRecord(value) ? value : fallback
  } catch { return fallback }
}

export function write(name, items) {
  setRaw(name, JSON.stringify(Array.isArray(items) ? items : []))
}

// المشتركين في التغيير: أي كتابة بتبلّغ الصفحات المفتوحة عشان تحدّث نفسها
let version = 0
const listeners = new Set()

export function subscribe(listener) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export const getVersion = () => version

function bump() {
  version += 1
  listeners.forEach((listener) => listener())
}

// alias قديم: الصفحات اللي كانت بتنادي read('slots') لسه شغالة
export const read = readList
