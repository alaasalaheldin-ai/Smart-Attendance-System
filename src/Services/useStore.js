import { useSyncExternalStore } from 'react'
import { getVersion, subscribe } from './db'
import { getHealthVersion, getIssues, subscribeHealth } from './health'

// أي كتابة في المخزن بترفع رقم النسخة، فالصفحة اللي بتقرا بتترسم من جديد
export function useStoreVersion() {
  return useSyncExternalStore(subscribe, getVersion, getVersion)
}

// مشاكل التخزين المحلي (بيانات بايظة)
export function useHealth() {
  useSyncExternalStore(subscribeHealth, getHealthVersion, getHealthVersion)
  return getIssues()
}
