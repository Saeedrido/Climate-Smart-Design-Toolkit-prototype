import { BrowserRouter } from 'react-router-dom'
import { ProjectProvider } from '@/contexts/ProjectContext'
import { AnalysisProvider } from '@/contexts/AnalysisContext'
import { UIProvider } from '@/contexts/UIContext'
import { SettingsProvider } from '@/contexts/SettingsContext'
import MainLayout from '@/components/layout/MainLayout'
import { ErrorBoundary } from '@/components/common'

export default function App() {
  return (
    <ErrorBoundary>
      <ProjectProvider>
        <AnalysisProvider>
          <UIProvider>
            <SettingsProvider>
              <BrowserRouter>
                <MainLayout />
              </BrowserRouter>
            </SettingsProvider>
          </UIProvider>
        </AnalysisProvider>
      </ProjectProvider>
    </ErrorBoundary>
  )
}
