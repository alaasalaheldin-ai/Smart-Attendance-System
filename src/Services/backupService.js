import { toISO } from '../Utils/dates'

// النسخة الاحتياطية: بنحفظ كل مفتاح زي ما هو (نص) وبنرجّعه زي ما هو.
// الشكل القديم كان بيحفظ القيمة بعد JSON.parse وبعدين يعمل JSON.stringify وقت الاستعادة،
// فاللي زي تاريخ آخر نسخة كان بيرجع نص مقتبس وبيقع في العرض.
const LAST = 'attendance.backup.last'
const APP_PREFIX = 'attendance.'

export const isAppKey = (key) => key.startsWith(APP_PREFIX)

export function collectBackup() {
  const data = {}
  Object.keys(localStorage).filter(isAppKey).forEach((key) => {
    const raw = localStorage.getItem(key)
    if (raw !== null) data[key] = raw
  })
  return { app: 'smart-attendance', savedAt: new Date().toISOString(), data }
}

export function markSaved(date = new Date()) {
  const iso = toISO(date)
  try { localStorage.setItem(LAST, iso) } catch { /* ignore */ }
  return iso
}

// تاريخ آخر نسخة. بنقبل الشكلين: "2026-12-01" و "\"2026-12-01\"" اللي كانت بتتحفظ غلط
export function lastBackupDate() {
  let raw
  try { raw = localStorage.getItem(LAST) } catch { return null }
  if (!raw) return null
  const text = String(raw).trim().replace(/^"+|"+$/g, '')
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : null
}

// الاستعادة بترجّع كل حاجة زي ما كانت وقت النسخة. المفتاح اللي محتواه مش JSON سليم بيتخطّى.
export function restoreBackup(payload) {
  const data = payload?.data ?? payload
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, error: 'الملف مش نسخة احتياطية صالحة.', restored: 0 }
  }
  const keys = Object.keys(data).filter(isAppKey)
  if (!keys.length) return { ok: false, error: 'الملف مش نسخة احتياطية صالحة.', restored: 0 }

  const values = {}
  keys.forEach((key) => {
    const value = data[key]
    const raw = typeof value === 'string' ? value : JSON.stringify(value)
    // تاريخ آخر نسخة كان بيتحفظ نص عادي مش JSON، بنحفظه JSON عشان يرجع سليم
    if (key === LAST) {
      values[key] = JSON.stringify(raw)
      return
    }
    try { JSON.parse(raw) } catch { return }
    values[key] = raw
  })

  Object.keys(localStorage).filter(isAppKey).forEach((key) => localStorage.removeItem(key))
  Object.entries(values).forEach(([key, raw]) => {
    try { localStorage.setItem(key, raw) } catch { /* ignore */ }
  })
  return { ok: true, restored: Object.keys(values).length, skipped: keys.length - Object.keys(values).length }
}
