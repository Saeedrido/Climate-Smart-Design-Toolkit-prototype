import { useState } from 'react'
import { useSettings } from '@/contexts/SettingsContext'
import { Card } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import { ChevronLeft, Mail, Layout, Bell } from 'lucide-react'

export default function Settings() {
  const { settings, updateSettings } = useSettings()
  const [saved, setSaved] = useState(false)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    updateSettings(settings)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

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
          <span>✓</span> Settings saved successfully.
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
              <div>
                <label className="block text-xs font-medium text-neutral-500 uppercase mb-1">Full Name</label>
                <input
                  type="text"
                  value={settings.userProfile.name}
                  onChange={(e) => updateSettings({ ...settings, userProfile: { ...settings.userProfile, name: e.target.value } })}
                  className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-500 uppercase mb-1">Email</label>
                <input
                  type="email"
                  value={settings.userProfile.email}
                  onChange={(e) => updateSettings({ ...settings, userProfile: { ...settings.userProfile, email: e.target.value } })}
                  className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-500 uppercase mb-1">Role</label>
                <input
                  type="text"
                  value={settings.userProfile.role}
                  onChange={(e) => updateSettings({ ...settings, userProfile: { ...settings.userProfile, role: e.target.value } })}
                  className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-500 uppercase mb-1">Organisation</label>
                <input
                  type="text"
                  value={settings.userProfile.organisation}
                  onChange={(e) => updateSettings({ ...settings, userProfile: { ...settings.userProfile, organisation: e.target.value } })}
                  className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
                />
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
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-navy-900">Default Project Location</p>
                  <p className="text-xs text-neutral-500">Used as default for new projects</p>
                </div>
                <div className="flex gap-2">
                  <select
                    value={settings.defaultLocation.city}
                    onChange={(e) => updateSettings({ ...settings, defaultLocation: { ...settings.defaultLocation, city: e.target.value } })}
                    className="bg-neutral-50 border border-neutral-200 rounded-lg text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-navy-900/50"
                  >
                    {['Lagos', 'Abuja', 'Port Harcourt', 'Kano', 'Ibadan', 'Enugu'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <select
                    value={settings.defaultLocation.state}
                    onChange={(e) => updateSettings({ ...settings, defaultLocation: { ...settings.defaultLocation, state: e.target.value } })}
                    className="bg-neutral-50 border border-neutral-200 rounded-lg text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-navy-900/50"
                  >
                    {['Lagos', 'FCT Abuja', 'Rivers', 'Kano', 'Oyo', 'Enugu'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-navy-900">Units of Measurement</p>
                  <p className="text-xs text-neutral-500">Metric or imperial</p>
                </div>
                <select
                  value={settings.units}
                  onChange={(e) => updateSettings({ ...settings, units: e.target.value as 'metric' | 'imperial' })}
                  className="bg-neutral-50 border border-neutral-200 rounded-lg text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-navy-900/50"
                >
                  <option value="metric">Metric (m², °C, kWh)</option>
                  <option value="imperial">Imperial (ft², °F, kBtu)</option>
                </select>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-navy-900">Electricity Tariff</p>
                  <p className="text-xs text-neutral-500">NGN per kWh for cost estimates</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={settings.electricityTariff}
                    onChange={(e) => updateSettings({ ...settings, electricityTariff: Number(e.target.value) || 0 })}
                    className="w-24 px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
                  />
                  <span className="text-xs text-neutral-500">NGN/kWh</span>
                </div>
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
            <div className="space-y-3">
              <SettingRow
                label="Email Notifications"
                description="Receive analysis completion emails"
                checked={settings.notifications.email}
                onChange={(v) => updateSettings({ ...settings, notifications: { ...settings.notifications, email: v } })}
              />
              <SettingRow
                label="Push Notifications"
                description="Receive browser push notifications"
                checked={settings.notifications.push}
                onChange={(v) => updateSettings({ ...settings, notifications: { ...settings.notifications, push: v } })}
              />
            </div>
          </div>
        </Card>

        <Button variant="primary" type="submit" className="w-full">
          Save Changes
        </Button>
      </form>
    </div>
  )
}

function SettingRow({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-navy-900">{label}</p>
        <p className="text-xs text-neutral-500">{description}</p>
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="rounded text-navy-900 focus:ring-navy-900"
      />
    </div>
  )
}
