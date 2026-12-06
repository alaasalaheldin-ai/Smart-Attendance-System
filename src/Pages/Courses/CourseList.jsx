export default function CourseList({ courses, selectedId, countOf, onSelect, note }) {
  return (
    <aside className="subjects-page__card subjects-page__courses" aria-label="المواد">
      <ul className="subjects-page__course-list">
        {courses.map((course) => (
          <li key={course.id}>
            <button
              type="button"
              className="subjects-page__course"
              aria-pressed={course.id === selectedId}
              onClick={() => onSelect(course.id)}
            >
              <strong>{course.name}</strong>
              <span>{countOf(course.id)} طالب</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="subjects-page__note">{note}</p>
    </aside>
  )
}
