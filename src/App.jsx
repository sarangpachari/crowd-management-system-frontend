import { Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './auth/AuthContext'
import { AppShell } from './components/AppShell'
import { WorkspaceProvider } from './context/WorkspaceContext'
import { EntriesPage } from './pages/EntriesPage'
import { LoginPage } from './pages/LoginPage'
import { OverviewPage } from './pages/OverviewPage'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route
          element={
            <WorkspaceProvider>
              <AppShell />
            </WorkspaceProvider>
          }
        >
          <Route path="/overview" element={<OverviewPage />} />
          <Route path="/entries" element={<EntriesPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/overview" replace />} />
    </Routes>
  )
}
