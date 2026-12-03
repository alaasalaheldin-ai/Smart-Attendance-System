export default function CourseList({ courses, selectedCode, countOf, onSelect, note }) {
  return (
    <aside className="subjects-page__card subjects-page__courses" aria-label="المواد">
      <ul className="subjects-page__course-list">
        {courses.map((course) => (
          <li key={course.code}>
            <button
              type="button"
              className="subjects-page__course"
              aria-pressed={course.code === selectedCode}
              onClick={() => onSelect(course.code)}
            >
              <strong>{course.name}</strong>
              <span>{countOf(course.code)} طالب</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="subjects-page__note">{note}</p>
    </aside>
  )
}
