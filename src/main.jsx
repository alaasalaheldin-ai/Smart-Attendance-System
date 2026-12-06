import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import 'bootstrap/dist/css/bootstrap.rtl.min.css'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap/dist/js/bootstrap.bundle.min.js'
import 'bootstrap-icons/font/bootstrap-icons.min.css'
import '@fontsource/cairo/400.css'
import '@fontsource/cairo/600.css'
import '@fontsource/cairo/700.css'

import './index.css'
import App from './App.jsx'
import ErrorBoundary from './Components/ErrorBoundary.jsx'
import UserProvider from './Context/userProvider.jsx'
import TermProvider from './Context/termProvider.jsx'
import StudentsProvider from './Context/studentsProvider.jsx'
import ScheduleProvider from './Context/scheduleProvider.jsx'
import { migrate } from './Services/migrate'
import { scanStorage } from './Services/health'

// قبل أي رسم: بنرحّل البيانات القديمة لمخزن واحد، وبنفحص التخزين عشان
// أي قيمة بايظة تبقى رسالة للمستخدمة مش شاشة بيضا.
migrate()
scanStorage()

createRoot(document.getElementById('root')).render(
    <HashRouter>
        <ErrorBoundary>
            <UserProvider>
                <TermProvider>
                    <StudentsProvider>
                        <ScheduleProvider>
                            <App />
                        </ScheduleProvider>
                    </StudentsProvider>
                </TermProvider>
            </UserProvider>
        </ErrorBoundary>
    </HashRouter>
)
