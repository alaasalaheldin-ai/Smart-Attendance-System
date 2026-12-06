import { useState } from 'react'
import { HashRouter } from 'react-router-dom'

import App from './App.jsx'
import Splash from './Components/Splash/Splash.jsx'
import  UserProvider  from './Context/userProvider.jsx'
import  TermProvider  from './Context/termProvider.jsx'
import StudentsProvider from './Context/studentsProvider.jsx'
import ScheduleProvider from './Context/scheduleProvider.jsx'

export default function Root() {
    const [splashDone, setSplashDone] = useState(false)

    return (
        <>
            <HashRouter>
                <UserProvider>
                    <TermProvider>
                        <StudentsProvider>
                            <ScheduleProvider>
                                <App />
                            </ScheduleProvider>
                        </StudentsProvider>
                    </TermProvider>
                </UserProvider>
            </HashRouter>

            {!splashDone && <Splash onDone={() => setSplashDone(true)} />}
        </>
    )
}
