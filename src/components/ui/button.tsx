import { type ButtonHTMLAttributes, forwardRef } from 'react'
import { cn } from '@/lib/utils'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  size?: 'sm' | 'md'
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all focus:outline-none focus:ring-2 focus:ring-amber-500/40 disabled:pointer-events-none disabled:opacity-50',
          size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm',
          variant === 'primary' && 'bg-ink-900 text-white shadow-sm hover:bg-ink-800',
          variant === 'secondary' && 'border border-ink-200 bg-white text-ink-700 hover:bg-ink-50',
          variant === 'danger' && 'bg-red-600 text-white shadow-sm hover:bg-red-700',
          variant === 'ghost' && 'text-ink-600 hover:bg-ink-100 hover:text-ink-900',
          className,
        )}
        {...props}
      />
    )
  },
)
Button.displayName = 'Button'
