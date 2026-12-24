import { BrowserRouter } from 'react-router-dom'
import { ProjectProvider } from '@/contexts/ProjectContext'
import { AnalysisProvider } from '@/contexts/AnalysisContext'
import { UIProvider } from '@/contexts/UIContext'
import { SettingsProvider } from '@/contexts/SettingsContext'
import { AuthProvider } from '@/contexts/AuthContext'
import { ErrorBoundary } from '@/components/common'
import MainLayout from '@/components/layout/MainLayout'

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        {() => (
          <BrowserRouter>
            <ProjectProvider>
              <AnalysisProvider>
                <UIProvider>
                  <SettingsProvider>
                    <MainLayout />
                  </SettingsProvider>
                </UIProvider>
              </AnalysisProvider>
            </ProjectProvider>
          </BrowserRouter>
        )}
      </AuthProvider>
    </ErrorBoundary>
  )
}
