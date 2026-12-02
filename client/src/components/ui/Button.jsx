import { Loader2 } from 'lucide-react'

const variantStyles = {
  primary:
    'bg-indigo-600 text-white shadow-xs hover:bg-indigo-700 focus-visible:ring-indigo-500',
  secondary:
    'border border-slate-300 bg-white text-slate-700 shadow-xs hover:bg-slate-50 focus-visible:ring-slate-400',
}

/**
 * Reusable accessible button supporting variants and loading state.
 */
function Button({
  type = 'button',
  variant = 'primary',
  fullWidth = false,
  isLoading = false,
  loadingText = 'Please wait...',
  disabled = false,
  onClick,
  children,
  className = '',
}) {
  const isDisabled = disabled || isLoading

  return (
    <button
      type={type}
      disabled={isDisabled}
      onClick={onClick}
      aria-busy={isLoading || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
        variantStyles[variant] || variantStyles.primary
      } ${fullWidth ? 'w-full' : ''} ${
        isDisabled ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'
      } ${className}`}
    >
      {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      <span>{isLoading ? loadingText : children}</span>
    </button>
  )
}

export default Button
