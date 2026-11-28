<<<<<<< HEAD
import { Outlet } from 'react-router-dom'
import Header from '../Components/Header'
import { useUser } from '../Context/useUser'

export default function SetupLayout() {
  const { user } = useUser()

  return (
    <div className="layout">
      <Header user={user} />
      <main className="layout-content p-3 p-lg-4"><Outlet /></main>
    </div>
  )
=======
import { Outlet } from 'react-router-dom'
import Header from '../Components/Header'
import { useUser } from '../Context/useUser'

export default function SetupLayout() {
  const { user } = useUser()

  return (
    <div className="layout">
      <Header user={user} />
      <main className="layout-content p-3 p-lg-4"><Outlet /></main>
    </div>
  )
>>>>>>> 87419ff32b3db36fa0f97bffe4375492d1371428
}