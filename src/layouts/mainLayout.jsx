import { Outlet, Navigate } from 'react-router-dom'
import Header from '../Components/Header'
import Sidebar from '../Components/Sidebar'
import DataHealthBanner from '../Components/DataHealthBanner'
import { useUser } from '../Context/useUser'
import { useTerms } from '../Context/useTerms'

export default function MainLayout() {
  const { user } = useUser()
  const { currentTerm } = useTerms()
  if (!user || !currentTerm) return <Navigate to="/setup" replace />

  return (
    <div className="layout">
      <Header user={user} withMenu />
      <div className="layout-body">
        <Sidebar />
        <main className="layout-content p-3 p-lg-4">
          <DataHealthBanner />
          <Outlet />
        </main>
      </div>
    </div>
  )
}
