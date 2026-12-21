import { lazy, Suspense } from 'react'
import { Route, Routes, Navigate } from 'react-router-dom'
import { AuthProvider } from './lib/auth'
import { ContentProvider } from './lib/content'
import Grain from './components/Grain'
import Home from './pages/Home'
import SectionPage from './pages/Section'
import { Spinner } from './components/Feedback'

const AdminPage = lazy(() => import('./pages/admin/AdminPage'))

export default function App() {
  return (
    <AuthProvider>
      <ContentProvider>
        <Grain />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/s/:key" element={<SectionPage />} />
          <Route
            path="/admin"
            element={
              <Suspense
                fallback={
                  <div className="flex min-h-[100dvh] items-center justify-center">
                    <Spinner />
                  </div>
                }
              >
                <AdminPage />
              </Suspense>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ContentProvider>
    </AuthProvider>
  )
}
