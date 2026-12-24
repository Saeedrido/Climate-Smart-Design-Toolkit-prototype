import { useState } from 'react'
import { useSettings } from '@/contexts/SettingsContext'
import { Card } from '@/components/common'
import { Button } from '@/components/common/Button'
import {
  ChevronLeft,
  Mail,
  Layout,
  Bell,
  CheckCircle2,
} from 'lucide-react'
import type { Settings } from '@/types'

const cities = ['Lagos', 'Abuja', 'Port Harcourt', 'Kano', 'Ibadan', 'Enugu']
const states = ['Lagos', 'FCT Abuja', 'Rivers', 'Kano', 'Oyo', 'Enugu']

export default function Settings() {
  const { settings, updateSettings } = useSettings()
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [dirty, setDirty] = useState(false)

  // Form validation
  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}
    if (!settings.userProfile.name.trim()) {
      newErrors['name'] = 'Full name is required'
    }
    if (!settings.userProfile.email.trim()) {
      newErrors['email'] = 'Email is required'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.userProfile.email)) {
      newErrors['email'] = 'Please enter a valid email address'
    }
    if (!settings.userProfile.role.trim()) {
      newErrors['role'] = 'Role is required'
    }
    if (!settings.userProfile.organisation.trim()) {
      newErrors['organisation'] = 'Organisation is required'
    }
    if (settings.electricityTariff < 0) {
      newErrors['tariff'] = 'Electricity tariff must be a positive number'
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleInputChange = (
    key: string,
    value: string | boolean,
    nestedKey?: string
  ) => {
    setDirty(true)
    if (nestedKey) {
      updateSettings({
        ...settings,
        [key]: { ...(settings as Record<string, any>)[key], [nestedKey]: value },
      } as Settings)
    } else {
      updateSettings({ ...settings, [key]: value } as Settings)
    }
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    setSaving(true)
    setSaved(false)
    // Simulate save delay
    setTimeout(() => {
      updateSettings(settings)
      setSaving(false)
      setSaved(true)
      setDirty(false)
      setTimeout(() => setSaved(false), 3000)
    }, 600)
  }

  const fieldError = (field: string) => errors[field] ? (
    <span className="text-[10px] text-red-600 mt-1 block">{errors[field]}</span>
  ) : null

  const hasChanges = dirty || saved

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <button
          onClick={() => {}}
          className="flex items-center gap-2 text-sm font-medium text-navy-700 hover:text-navy-900"
        >
          <ChevronLeft className="w-4 h-4" /> Back to Dashboard
        </button>
      </div>

      <h1 className="text-2xl font-bold text-navy-900">Settings</h1>
      <p className="text-neutral-500">
        Manage your profile, organisation, and preferences.
      </p>

      {saved && (
        <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>Settings saved successfully.</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* User Profile */}
        <Card>
          <div className="p-4">
            <h2 className="text-sm font-semibold text-navy-900 mb-4 flex items-center gap-2">
              <Mail className="w-4 h-4" /> User Profile
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-xs font-medium text-neutral-500 uppercase mb-1">Full Name</label>
                <input
                  type="text"
                  value={settings.userProfile.name}
                  onChange={(e) => handleInputChange('userProfile', e.target.value, 'name')}
                  className={`w-full px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 ${
                    errors['name'] ? 'border-red-500 focus:ring-red-500' : 'border-neutral-200 focus:ring-navy-900/50'
                  } bg-neutral-50`}
                  placeholder="e.g. Alex Morgan"
                />
                {fieldError('name')}
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-medium text-neutral-500 uppercase mb-1">Email</label>
                <input
                  type="email"
                  value={settings.userProfile.email}
                  onChange={(e) => handleInputChange('userProfile', e.target.value, 'email')}
                  className={`w-full px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 ${
                    errors['email'] ? 'border-red-500 focus:ring-red-500' : 'border-neutral-200 focus:ring-navy-900/50'
                  } bg-neutral-50`}
                  placeholder="architect@example.com"
                />
                {fieldError('email')}
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-medium text-neutral-500 uppercase mb-1">Role</label>
                <input
                  type="text"
                  value={settings.userProfile.role}
                  onChange={(e) => handleInputChange('userProfile', e.target.value, 'role')}
                  className={`w-full px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 ${
                    errors['role'] ? 'border-red-500 focus:ring-red-500' : 'border-neutral-200 focus:ring-navy-900/50'
                  } bg-neutral-50`}
                  placeholder="e.g. Principal Architect"
                />
                {fieldError('role')}
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-medium text-neutral-500 uppercase mb-1">Organisation</label>
                <input
                  type="text"
                  value={settings.userProfile.organisation}
                  onChange={(e) => handleInputChange('userProfile', e.target.value, 'organisation')}
                  className={`w-full px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 ${
                    errors['organisation'] ? 'border-red-500 focus:ring-red-500' : 'border-neutral-200 focus:ring-navy-900/50'
                  } bg-neutral-50`}
                  placeholder="e.g. Design Studio"
                />
                {fieldError('organisation')}
              </div>
            </div>
          </div>
        </Card>

        {/* Preferences */}
        <Card>
          <div className="p-4">
            <h2 className="text-sm font-semibold text-navy-900 mb-4 flex items-center gap-2">
              <Layout className="w-4 h-4" /> Preferences
            </h2>
            <div className="space-y-5">
              <div className="space-y-2">
                <label className="block text-xs font-medium text-neutral-500 uppercase mb-1">Default Project Location</label>
                <p className="text-xs text-neutral-500">Used as default for new projects</p>
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={settings.defaultLocation.city}
                    onChange={(e) => handleInputChange('defaultLocation', e.target.value, 'city')}
                    className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50 bg-neutral-50 border border-neutral-200"
                  >
                    {cities.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <select
                    value={settings.defaultLocation.state}
                    onChange={(e) => handleInputChange('defaultLocation', e.target.value, 'state')}
                    className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50 bg-neutral-50 border border-neutral-200"
                  >
                    {states.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-medium text-neutral-500 uppercase mb-1">Units of Measurement</label>
                <p className="text-xs text-neutral-500">Metric or imperial</p>
                <select
                  value={settings.units}
                  onChange={(e) => handleInputChange('units', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50 bg-neutral-50 border border-neutral-200"
                >
                  <option value="metric">Metric (m², °C, kWh)</option>
                  <option value="imperial">Imperial (ft², °F, kBtu)</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-medium text-neutral-500 uppercase mb-1">Electricity Tariff</label>
                <p className="text-xs text-neutral-500">NGN per kWh for cooling cost estimates</p>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={settings.electricityTariff || 0}
                    onChange={(e) => handleInputChange('electricityTariff', e.target.value)}
                    className={`w-32 px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 ${
                      errors['tariff'] ? 'border-red-500 focus:ring-red-500' : 'border-neutral-200 focus:ring-navy-900/50'
                    } bg-neutral-50`}
                  />
                  <span className="text-xs text-neutral-500">NGN/kWh</span>
                </div>
                {fieldError('tariff')}
              </div>
            </div>
          </div>
        </Card>

        {/* Notifications */}
        <Card>
          <div className="p-4">
            <h2 className="text-sm font-semibold text-navy-900 mb-4 flex items-center gap-2">
              <Bell className="w-4 h-4" /> Notification Preferences
            </h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-navy-900">Email Notifications</p>
                  <p className="text-xs text-neutral-500">Receive analysis completion emails</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.notifications.email}
                  onChange={(e) => handleInputChange('notifications', e.target.checked, 'email')}
                  className="rounded text-navy-900 focus:ring-navy-900"
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-navy-900">Push Notifications</p>
                  <p className="text-xs text-neutral-500">Receive browser push notifications</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.notifications.push}
                  onChange={(e) => handleInputChange('notifications', e.target.checked, 'push')}
                  className="rounded text-navy-900 focus:ring-navy-900"
                />
              </div>
            </div>
          </div>
        </Card>

        <div className="pt-2">
          <Button
            variant="primary"
            type="submit"
            disabled={saving || !hasChanges}
            className="w-full"
            isLoading={saving}
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
          {!hasChanges && (
            <p className="text-[10px] text-neutral-400 mt-2 text-center">No unsaved changes.</p>
          )}
        </div>
      </form>
    </div>
  )
}
