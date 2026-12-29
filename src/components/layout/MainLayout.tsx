import { TopNav } from '@/components/layout/TopNav'
import { Routes, Route, useLocation, useNavigate } from 'react-router-dom'
import { useUI } from '@/contexts/UIContext'
import {
  Dashboard,
  Projects,
  NewProject,
  BuildingUpload,
  ProjectDetails,
  ClimateAnalysis,
  StoryMode,
  Recommendations,
  CompareDesigns,
  ReportGeneration,
  ProjectHistory,
  Settings,
} from '@/pages'
import { useProject } from '@/contexts/ProjectContext'
import { useAuth } from '@/contexts/AuthContext'
import Login from '@/pages/Login'
import { Building2, BarChart3, Leaf, Sun, Plus, FileText, History, Settings as SettingsIcon, LogOut, User2, X } from 'lucide-react'

const UploadIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
)

const pageIcons: Record<string, React.ElementType> = {
  Dashboard: BarChart3,
  Projects: Building2,
  NewProject: Plus,
  BuildingUpload: UploadIcon,
  ProjectDetails: Building2,
  ClimateAnalysis: Sun,
  Recommendations: Leaf,
  CompareDesigns: BarChart3,
  ReportGeneration: FileText,
  ProjectHistory: History,
  Settings: SettingsIcon,
}

export default function MainLayout() {
  const { sidebarCollapsed, toggleSidebar } = useUI()
  const { mobileSidebarOpen, toggleMobileSidebar, setMobileSidebarOpen } = useUI()
  const { setActiveProject, activeProject } = useProject()
  const { user, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // If not authenticated and not already on login, redirect to login
  if (!isAuthenticated && location.pathname !== '/login') {
    navigate('/login', { replace: true })
    return null
  }

  // Login page — full screen, no sidebar
  if (!isAuthenticated) {
    return <Login />
  }

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/')

  const navItems = [
    { key: 'Dashboard', label: 'Overview', href: '/', icon: pageIcons.Dashboard },
    { key: 'Projects', label: 'Projects', href: '/projects', icon: pageIcons.Projects },
    { key: 'NewProject', label: 'New Project', href: '/new-project', icon: pageIcons.NewProject },
    { key: 'BuildingUpload', label: 'Upload Model', href: '/building-upload', icon: pageIcons.BuildingUpload },
    { key: 'ClimateAnalysis', label: 'Climate Analysis', href: '/climate-analysis', icon: pageIcons.ClimateAnalysis },
    { key: 'Recommendations', label: 'Design Recommendations', href: '/recommendations', icon: pageIcons.Recommendations },
    { key: 'CompareDesigns', label: 'Compare Designs', href: '/compare', icon: pageIcons.CompareDesigns },
    { key: 'ReportGeneration', label: 'Reports', href: '/reports', icon: pageIcons.ReportGeneration },
    { key: 'ProjectHistory', label: 'Project History', href: '/history', icon: pageIcons.ProjectHistory },
    { key: 'Settings', label: 'Settings', href: '/settings', icon: pageIcons.Settings },
  ]

  return (
    <div className="flex h-screen overflow-hidden bg-neutral-50">
      {/* Mobile sidebar overlay backdrop */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm md:hidden"
          onClick={toggleMobileSidebar}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 transition-all duration-300 bg-white border-r border-neutral-200 shadow-2xl ${
          sidebarCollapsed ? 'w-16' : 'w-64'
        } ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 md:static md:z-auto md:shadow-none md:border-r md:border-neutral-200`}
      >
        <div className="flex h-16 items-center gap-3 px-4 border-b border-neutral-200">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-navy-900 flex items-center justify-center text-white">
                <Building2 className="w-5 h-5" />
              </div>
              <span className="font-semibold text-navy-900 tracking-tight">Climate<span className="text-navy-900/80">Smart</span></span>
            </div>
          )}
          <button
            onClick={toggleSidebar}
            className="ml-auto p-2 rounded hover:bg-neutral-100 text-neutral-600 md:hidden"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 5h14m0 0l-7 7m7-7-7-7"/></svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 35H4m20 0h-4M4 35h4"/></svg>
            )}
          </button>
          {/* Mobile close button */}
          <button
            onClick={toggleMobileSidebar}
            className="p-2 rounded hover:bg-neutral-100 text-neutral-600 md:hidden"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 py-4 overflow-y-auto">
          {navItems.map((item) => {
            const active = isActive(item.href)
            return (
              <button
                key={item.key}
                onClick={() => {
                  navigate(item.href)
                  setMobileSidebarOpen(false)
                  if (item.key === 'Projects') setActiveProject(null)
                }}
                className={`flex w-full items-center gap-3 px-4 py-3 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-navy-50 text-navy-900 border-r-2 border-navy-900'
                    : 'text-neutral-600 hover:bg-neutral-100 hover:text-navy-900'
                } ${sidebarCollapsed ? 'justify-center px-2' : ''}`}
                aria-pressed={active}
              >
                {!sidebarCollapsed && <item.icon className="w-5 h-5" />}
                {!sidebarCollapsed && item.label}
              </button>
            )
          })}
        </nav>

        <div className="p-4 border-t border-neutral-200">
          <button
            onClick={() => {
              navigate('/new-project')
              setMobileSidebarOpen(false)
            }}
            className="flex w-full items-center gap-3 px-4 py-3 text-sm font-medium bg-navy-900 text-white rounded-lg hover:bg-navy-800 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span className={sidebarCollapsed ? 'hidden' : 'block'}>New Project</span>
          </button>
          <div className="mt-4 p-3 rounded-lg bg-neutral-50 border border-neutral-200">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded bg-navy-900 flex items-center justify-center text-white">
                <User2 className="w-5 h-5" />
              </div>
              <div className={sidebarCollapsed ? 'hidden' : 'block'}>
                <p className="text-sm font-medium text-navy-900">{user?.name}</p>
                <p className="text-xs text-neutral-500">{user?.email}</p>
              </div>
            </div>
            <button
              onClick={() => {
                logout()
                setMobileSidebarOpen(false)
              }}
              className="flex w-full items-center gap-3 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 hover:text-red-700 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className={sidebarCollapsed ? 'hidden' : 'block'}>Sign out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className={`flex-1 flex flex-col overflow-hidden relative ${sidebarCollapsed ? 'md:pl-16' : 'md:pl-64'}`}>
        <TopNav />
        <main className="flex-1 overflow-y-auto p-6 md:p-6">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/login" element={<Login />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:id" element={<ProjectDetails />} />
            <Route path="/new-project" element={<NewProject />} />
            <Route path="/building-upload" element={<BuildingUpload />} />
            <Route path="/climate-analysis" element={<ClimateAnalysis />} />
            <Route
              path="/story"
              element={<StoryMode project={activeProject} onExit={() => navigate('/climate-analysis')} />}
            />
            <Route path="/recommendations" element={<Recommendations />} />
            <Route path="/compare" element={<CompareDesigns />} />
            <Route path="/reports" element={<ReportGeneration />} />
            <Route path="/history" element={<ProjectHistory />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}
