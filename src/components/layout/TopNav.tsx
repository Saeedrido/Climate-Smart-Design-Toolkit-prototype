import { Bell, Search, LayoutDashboard, Menu } from 'lucide-react'
import { useUI } from '@/contexts/UIContext'

export function TopNav() {
  const { toggleMobileSidebar } = useUI()

  return (
    <header className="h-16 border-b border-neutral-200 bg-white flex items-center justify-between px-4 md:px-6">
      <div className="flex items-center gap-4">
        <button
          onClick={toggleMobileSidebar}
          className="p-2 rounded hover:bg-neutral-100 text-neutral-600 md:hidden"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="relative hidden md:flex w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Search projects, buildings, analyses..."
            className="w-full pl-10 pr-4 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button className="relative p-2 rounded hover:bg-neutral-100 text-neutral-600 hidden md:flex">
          <LayoutDashboard className="w-5 h-5" />
        </button>
        <button className="relative p-2 rounded hover:bg-neutral-100 text-neutral-600">
          <Bell className="w-5 h-5" />
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500"></span>
        </button>
        <div className="flex items-center gap-2 pl-4 border-l border-neutral-200 hidden md:flex">
          <div className="flex-col items-end">
            <span className="text-sm font-medium text-navy-900">Alex Morgan</span>
            <span className="text-xs text-neutral-500">Principal Architect</span>
          </div>
          <div className="w-8 h-8 rounded-full bg-navy-900 flex items-center justify-center text-white text-xs font-medium">
            AM
          </div>
        </div>
      </div>
    </header>
  )
}
