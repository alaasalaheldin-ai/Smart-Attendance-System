// اختيارات الفرقة والتخصص، مشتركة بين صفحة الطلاب وصفحة المواد
export const YEAR_NAMES = { 1: 'الأولى', 2: 'الثانية', 3: 'الثالثة', 4: 'الرابعة' }
export const YEARS = Object.entries(YEAR_NAMES).map(([value, label]) => ({ value, label }))

const BASE_MAJORS = ['حاسب', 'رياضيات', 'عام']

// التخصصات الأساسية + أي تخصص جديد جه من الاستيراد
export const majorOptionsFor = (students) =>
  [...new Set([...BASE_MAJORS, ...students.map((s) => s.major)])].map((m) => ({ value: m, label: m }))
