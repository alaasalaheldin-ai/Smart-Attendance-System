import { Outlet } from 'react-router-dom'
import Header from '../Components/Header'
import DataHealthBanner from '../Components/DataHealthBanner'
import { useUser } from '../Context/useUser'

export default function SetupLayout() {
  const { user } = useUser()

  return (
    <div className="layout">
      <Header user={user} />
      <main className="layout-content p-3 p-lg-4">
        <DataHealthBanner />
        <Outlet />
      </main>
    </div>
  )
}
