import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import LoadingState from './Components/common/LoadingState/LoadingState'
import MainLayout from './layouts/mainLayout'
import SessionLayout from './layouts/sessionLayout'
import SetupLayout from './layouts/setupLayout'

// كل صفحة بتتحمّل وقت ما تفتح، عشان ملف البداية يفضل صغير
const Setup = lazy(() => import('./Pages/Setup/Setup'))
const Dashboard = lazy(() => import('./Pages/Dashboard/Dashboard'))
const Session = lazy(() => import('./Pages/Session/Session'))
const Sessions = lazy(() => import('./Pages/Sessions/Sessions'))
const SessionDetails = lazy(() => import('./Pages/Sessions/SessionDetails'))
const Students = lazy(() => import('./Pages/Students/Students'))
const Attendance = lazy(() => import('./Pages/Attendance/Attendance'))
const MyReports = lazy(() => import('./Pages/Reports/MyReports'))
const Cards = lazy(() => import('./Pages/Cards/Cards'))
const Courses = lazy(() => import('./Pages/Courses/Courses'))
const Schedule = lazy(() => import('./Pages/Schedule/Schedule'))
const Settings = lazy(() => import('./Pages/Settings/Settings'))
const TermDetails = lazy(() => import('./Pages/Settings/TermDetails'))

export default function App() {
  return (
    <Suspense fallback={<LoadingState />}>
      <Routes>
        <Route element={<SetupLayout />}>
          <Route path="/setup" element={<Setup />} />
        </Route>

        <Route element={<SessionLayout />}>
          <Route path="/session/:id" element={<Session />} />
        </Route>

        <Route element={<MainLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/sessions" element={<Sessions />} />
          <Route path="/sessions/:id" element={<SessionDetails />} />
          <Route path="/attendance" element={<Attendance />} />
          <Route path="/my-reports" element={<MyReports />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/students" element={<Students />} />
          <Route path="/cards" element={<Cards />} />
          <Route path="/schedule" element={<Schedule />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/settings/term/:id" element={<TermDetails />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
