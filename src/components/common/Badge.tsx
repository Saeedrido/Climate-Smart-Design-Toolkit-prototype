import type { ReactNode } from 'react'
import { Card } from './Card'

export interface BadgeProps {
  children: ReactNode
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
  className?: string
}

export function Badge({
  children,
  variant = 'default',
  className = '',
}: BadgeProps) {
  const variants = {
    default: 'bg-navy-900 text-white',
    success: 'bg-green-100 text-green-800',
    warning: 'bg-amber-100 text-amber-800',
    danger: 'bg-red-100 text-red-800',
    info: 'bg-blue-100 text-blue-800',
    neutral: 'bg-neutral-100 text-neutral-700',
  }
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  )
}

export interface StatCardProps {
  title: string
  value: string | number
  subtitle?: string
  trend?: { label: string; positive: boolean }
  icon?: ReactNode
}

export function StatCard({
  title,
  value,
  subtitle,
  trend,
  icon,
}: StatCardProps) {
  return (
    <Card padding="md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-neutral-500">{title}</p>
          <p className="text-2xl font-bold text-navy-900">{value}</p>
          {subtitle && <p className="text-xs text-neutral-400">{subtitle}</p>}
        </div>
        {icon && <div className="p-2 bg-neutral-100 rounded-lg text-navy-900">{icon}</div>}
      </div>
      {trend && (
        <p className="mt-2 text-xs flex items-center gap-1">
          <span className={trend.positive ? 'text-green-600' : 'text-red-600'}>
            {trend.positive ? '↑' : '↓'}
          </span>
          {trend.label}
        </p>
      )}
    </Card>
  )
}
