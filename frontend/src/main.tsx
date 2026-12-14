import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import './index.css'
import HomeScreen from './screens/HomeScreen'
import SetupScreen from './screens/SetupScreen'
import LiveScreen from './screens/LiveScreen'
import FeedbackScreen from './screens/FeedbackScreen'
import MascotScreen from './screens/MascotScreen'
import { LicenseGate } from './screens/LicenseScreen'
import { refreshInfo } from './lib/app-info'

const router = createBrowserRouter([
  { path: '/', element: <HomeScreen /> },
  { path: '/setup', element: <SetupScreen /> },
  { path: '/live', element: <LiveScreen /> },
  { path: '/feedback', element: <FeedbackScreen /> },
  { path: '/maskot', element: <MascotScreen /> },
])

void refreshInfo()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LicenseGate>
      <RouterProvider router={router} />
    </LicenseGate>
  </StrictMode>,
)
