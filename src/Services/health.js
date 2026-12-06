import { KEYS, LIST_NAMES, removeKey, storageKey } from './db'

// فحص التخزين المحلي: بنقرا كل مفتاح مرة واحدة ونتأكد إن شكله صح.
// لو حاجة بايظة: بنحفظ نسخة منها في <المفتاح>.corrupt، والبرنامج بيقول للمستخدمة بدل ما يقع.
const LABEL = {
  [KEYS.students]: 'الطلاب',
  [KEYS.enrollments]: 'تسجيل الطلاب في المواد',
  [KEYS.courses]: 'المواد',
  [KEYS.slots]: 'المواعيد',
  [KEYS.holidays]: 'الإجازات',
  [KEYS.cancelled]: 'الجلسات الملغية',
  [KEYS.sessions]: 'الجلسات',
  [KEYS.attendance]: 'سجلات الحضور',
  'attendance.terms': 'الفصول',
  'attendance.user': 'بياناتك',
  'attendance.students.v2': 'طلاب النسخة القديمة',
  'attendance.schedule.v2': 'جدول النسخة القديمة',
  'attendance.schedule': 'جدول النسخة الأقدم',
}

const isRecord = (value) => !!value && typeof value === 'object' && !Array.isArray(value)

const checks = [
  ...LIST_NAMES.map((name) => ({ key: storageKey(name), name, kind: 'list' })),
  { key: 'attendance.terms', name: 'terms', kind: 'terms' },
  { key: 'attendance.user', name: 'user', kind: 'record' },
  { key: 'attendance.students.v2', name: 'students.v2', kind: 'record' },
  { key: 'attendance.schedule.v2', name: 'schedule.v2', kind: 'record' },
  { key: 'attendance.schedule', name: 'schedule', kind: 'schedule' },
]

let issues = []
const listeners = new Set()
let version = 0

function emit(next) {
  issues = next
  version += 1
  listeners.forEach((listener) => listener())
}

export function subscribeHealth(listener) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export const getHealthVersion = () => version
export const getIssues = () => issues
export const issuesFor = (names) => issues.filter((issue) => names.includes(issue.name))

function problem(check, value) {
  if (check.kind === 'list') return Array.isArray(value) ? null : 'مش لستة'
  if (check.kind === 'schedule') {
    if (!isRecord(value)) return 'مش جدول'
    return Array.isArray(value.sessions) && Array.isArray(value.holidays) && Array.isArray(value.cancelled)
      ? null
      : 'ناقصه مواعيد أو إجازات'
  }
  return isRecord(value) ? null : 'مش بيانات صالحة'
}

function preserve(check, raw) {
  try { localStorage.setItem(check.key + '.corrupt', raw) } catch { /* ignore */ }
}

export function scanStorage() {
  const found = []
  for (const check of checks) {
    let raw
    try { raw = localStorage.getItem(check.key) } catch { continue }
    if (raw === null || raw === '') continue
    let value
    let reason = null
    try { value = JSON.parse(raw) } catch { reason = 'مش JSON صالح' }
    if (!reason) {
      reason = problem(check, value)
      if (check.kind === 'terms' && !reason && !Array.isArray(value.terms)) reason = 'مفيش قايمة فصول'
    }
    if (!reason) continue
    preserve(check, raw)
    found.push({ name: check.name, key: check.key, label: LABEL[check.key] ?? check.key, reason })
  }
  emit(found)
  return found
}

// إصلاح مفتاح بايظ: بنمسحه (النسخة البايظة محفوظة في .corrupt) والتطبيق بيكمل
export function repair(name) {
  const check = checks.find((item) => item.name === name)
  if (!check) return
  if (check.kind === 'list') removeKey(name)
  else {
    try { localStorage.removeItem(check.key) } catch { /* ignore */ }
  }
  emit(issues.filter((issue) => issue.name !== name))
}

export function repairAll() {
  issues.forEach((issue) => {
    const check = checks.find((item) => item.name === issue.name)
    if (!check) return
    if (check.kind === 'list') removeKey(issue.name)
    else { try { localStorage.removeItem(check.key) } catch { /* ignore */ } }
  })
  emit([])
}
