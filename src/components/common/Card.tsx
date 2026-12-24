import type { ReactNode } from 'react'

export interface CardProps {
  children: ReactNode
  className?: string
  padding?: 'none' | 'sm' | 'md' | 'lg'
  onClick?: () => void
  onKeyDown?: (e: React.KeyboardEvent) => void
}

export function Card({
  children,
  className = '',
  padding = 'md',
  onClick,
  onKeyDown,
}: CardProps) {
  const paddingMap = {
    none: '',
    sm: 'p-3',
    md: 'p-5',
    lg: 'p-8',
  }
  return (
    <div
      onClick={onClick}
      onKeyDown={onKeyDown}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      className={`bg-white border border-neutral-200 rounded-xl shadow-sm ${paddingMap[padding]} ${className} ${onClick ? 'cursor-pointer hover:shadow-md transition-shadow' : ''}`}
    >
      {children}
    </div>
  )
}

export interface CardHeaderProps {
  children: ReactNode
  className?: string
}
export function CardHeader({ children, className = '' }: CardHeaderProps) {
  return (
    <div className={`flex flex-col space-y-1.5 pb-5 ${className}`}>{children}</div>
  )
}

export interface CardTitleProps {
  children: ReactNode
  className?: string
}
export function CardTitle({ children, className = '' }: CardTitleProps) {
  return <h3 className={`text-lg font-semibold text-navy-900 ${className}`}>{children}</h3>
}

export interface CardDescriptionProps {
  children: ReactNode
  className?: string
}
export function CardDescription({ children, className = '' }: CardDescriptionProps) {
  return <p className={`text-sm text-neutral-600 ${className}`}>{children}</p>
}

export interface CardContentProps {
  children: ReactNode
  className?: string
}
export function CardContent({ children, className = '' }: CardContentProps) {
  return <div className={`pt-0 ${className}`}>{children}</div>
}

export interface CardFooterProps {
  children: ReactNode
  className?: string
}
export function CardFooter({ children, className = '' }: CardFooterProps) {
  return <div className={`mt-5 flex items-center gap-2 ${className}`}>{children}</div>
}
