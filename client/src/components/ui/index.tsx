import React from 'react';
import { AlertCircle, Inbox, X } from 'lucide-react';
import { cn, humanizeStatus } from '../../lib/format';

// Button — sharp screen-print poster styling
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const variants: Record<string, string> = {
    primary:
      'bg-[#D9381E] text-[#FAF6EE] border-[1.5px] border-[#0B0A08] hover:bg-[#B82B14] shadow-[3px_3px_0_0_#0B0A08] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0_0_#0B0A08]',
    secondary:
      'bg-[#E6A91A] text-[#11100E] border-[1.5px] border-[#0B0A08] hover:bg-[#F3C959] shadow-[3px_3px_0_0_#0B0A08] active:translate-x-[1px] active:translate-y-[1px]',
    outline:
      'bg-transparent text-[#F4EEE2] border-[1.5px] border-[#595247] hover:border-[#E6A91A] hover:text-[#E6A91A]',
    ghost:
      'bg-transparent text-[#B5AB9A] hover:bg-[#24211D] hover:text-[#F4EEE2]',
    danger:
      'bg-[#42130C] text-[#FCA5A5] border-[1.5px] border-[#D9381E] hover:bg-[#D9381E] hover:text-white',
    success:
      'bg-[#1F6E4A] text-[#FAF6EE] border-[1.5px] border-[#0B0A08] hover:bg-[#175438] shadow-[3px_3px_0_0_#0B0A08]',
  };
  const sizes: Record<string, string> = {
    sm: 'px-3 py-1.5 text-[11px] gap-1.5',
    md: 'px-4 py-2 text-xs gap-2',
    lg: 'px-6 py-3 text-xs gap-2',
  };
  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center rounded-sm font-mono font-semibold uppercase tracking-wider transition-all duration-100 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap',
        variants[variant],
        sizes[size],
        className
      )}
    >
      {loading && (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </button>
  );
}

// Card — sharp matte ink frame
export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn('poster-card rounded-sm text-[#F4EEE2] dark-card-table', className)}>
      {children}
    </div>
  );
}

// Stat Card — bold printed ledger cell
export function StatCard({
  label,
  value,
  hint,
  icon,
  accent = 'navy',
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
  accent?: 'navy' | 'burgundy' | 'teal' | 'amber';
}) {
  const accentClasses: Record<string, string> = {
    navy: 'bg-[#24211D] text-[#F4EEE2] border border-[#3E3932]',
    burgundy: 'bg-[#D9381E] text-[#FAF6EE]',
    teal: 'bg-[#1F6E4A] text-[#FAF6EE]',
    amber: 'bg-[#E6A91A] text-[#11100E]',
  };
  return (
    <Card className="p-5 flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#B5AB9A]">
          {label}
        </span>
        {icon && <div className={cn('p-2 rounded-sm', accentClasses[accent])}>{icon}</div>}
      </div>
      <div>
        <div className="text-4xl font-poster text-[#F4EEE2] tabular-nums leading-none">{value}</div>
        {hint && <p className="mt-2 font-mono text-[11px] text-[#8A8072]">{hint}</p>}
      </div>
    </Card>
  );
}

// Badge — ink stamp pills
const STATUS_STYLES: Record<string, string> = {
  draft: 'bg-[#24211D] text-[#B5AB9A] border-[#4A443B]',
  published: 'bg-[#1B2838] text-[#D8E5F5] border-[#3F5A78]',
  registration_open: 'bg-[#1F6E4A] text-[#FAF6EE] border-[#1F6E4A]',
  full: 'bg-[#E6A91A] text-[#11100E] border-[#E6A91A]',
  completed: 'bg-[#F4EEE2] text-[#11100E] border-[#F4EEE2]',
  cancelled: 'bg-[#42130C] text-[#FCA5A5] border-[#D9381E]',
  pending: 'bg-[#24211D] text-[#D4C5A8] border-[#4A443B]',
  confirmed: 'bg-[#1F6E4A] text-[#FAF6EE] border-[#1F6E4A]',
  waitlisted: 'bg-[#E6A91A] text-[#11100E] border-[#E6A91A]',
  waiting: 'bg-[#E6A91A] text-[#11100E] border-[#E6A91A]',
  offered: 'bg-[#D9381E] text-[#FAF6EE] border-[#D9381E]',
  accepted: 'bg-[#1F6E4A] text-[#FAF6EE] border-[#1F6E4A]',
  declined: 'bg-[#24211D] text-[#8A8072] border-[#3E3932]',
  expired: 'bg-[#42130C] text-[#FCA5A5] border-[#D9381E]',
  bypassed: 'bg-[#24211D] text-[#8A8072] border-[#3E3932]',
  attended: 'bg-[#1F6E4A] text-[#FAF6EE] border-[#1F6E4A]',
  absent: 'bg-[#42130C] text-[#FCA5A5] border-[#D9381E]',
  present: 'bg-[#1F6E4A] text-[#FAF6EE] border-[#1F6E4A]',
  revoked: 'bg-[#42130C] text-[#FCA5A5] border-[#D9381E]',
  corrected: 'bg-[#F4EEE2] text-[#11100E] border-[#F4EEE2]',
  active: 'bg-[#1F6E4A] text-[#FAF6EE] border-[#1F6E4A]',
  suspended: 'bg-[#42130C] text-[#FCA5A5] border-[#D9381E]',
  deactivated: 'bg-[#24211D] text-[#8A8072] border-[#3E3932]',
  assigned: 'bg-[#1B2838] text-[#D8E5F5] border-[#3F5A78]',
  in_progress: 'bg-[#E6A91A] text-[#11100E] border-[#E6A91A]',
  submitted: 'bg-[#1F6E4A] text-[#FAF6EE] border-[#1F6E4A]',
  reopened: 'bg-[#E6A91A] text-[#11100E] border-[#E6A91A]',
};

export function Badge({
  children,
  status,
  className,
}: {
  children?: React.ReactNode;
  status?: string;
  className?: string;
}) {
  const tone = (status && STATUS_STYLES[status]) || 'bg-[#24211D] text-[#E8DEC8] border-[#4A443B]';
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-sm font-mono text-[10px] font-bold uppercase tracking-wider border whitespace-nowrap',
        tone,
        className
      )}
    >
      {children ?? (status ? humanizeStatus(status) : '')}
    </span>
  );
}

// Form Fields
export function FormField({
  label,
  error,
  hint,
  required,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block font-mono text-[10px] font-bold text-[#D4C5A8] uppercase tracking-[0.14em]">
        {label}
        {required && <span className="text-[#EE5236] ml-0.5">*</span>}
      </label>
      {children}
      {hint && !error && <p className="font-mono text-[11px] text-[#8A8072]">{hint}</p>}
      {error && <p className="font-mono text-[11px] font-semibold text-[#EE5236]">{error}</p>}
    </div>
  );
}

export const inputCls =
  'w-full rounded-sm border-[1.5px] border-[#3E3932] bg-[#0F0E0C] px-3.5 py-2.5 text-sm text-[#F4EEE2] placeholder:text-[#6E6659] focus:border-[#E6A91A] transition outline-none';

// Modal
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div
        className={cn(
          'w-full bg-[#1A1815] rounded-sm overflow-hidden max-h-[90vh] flex flex-col border-2 border-[#E6A91A] shadow-[8px_8px_0_0_#0B0A08]',
          maxWidth
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#332F29] flex items-start justify-between gap-4 bg-[#11100E]">
          <div>
            <h2 id="modal-title" className="text-xl font-poster text-[#F4EEE2]">
              {title}
            </h2>
            {description && <p className="font-mono text-[11px] text-[#B5AB9A] mt-0.5">{description}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-sm text-[#B5AB9A] hover:bg-[#D9381E] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

// Skeleton
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse bg-[#24211D] rounded-sm border border-[#332F29]', className)} />;
}

export function PageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-9 w-32" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}

// Empty State
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="text-center py-12 px-6 border-[1.5px] border-dashed border-[#4A443B] rounded-sm bg-[#161411]">
      <div className="mx-auto w-11 h-11 rounded-sm bg-[#24211D] text-[#E6A91A] border border-[#3E3932] flex items-center justify-center mb-3">
        {icon || <Inbox className="h-5 w-5" />}
      </div>
      <h3 className="text-sm font-bold text-[#F4EEE2] uppercase tracking-wide">{title}</h3>
      <p className="mt-1 text-xs text-[#B5AB9A] max-w-sm mx-auto">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

// Error State
export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="rounded-sm border-[1.5px] border-[#D9381E] bg-[#42130C]/60 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-[#EE5236] mt-0.5 shrink-0" />
        <div>
          <h3 className="text-sm font-bold text-[#FAF6EE] uppercase tracking-wide">Unable to load data</h3>
          <p className="text-xs text-[#FCA5A5] mt-0.5">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try Again
        </Button>
      )}
    </div>
  );
}

// Page Header
export function PageHeader({
  title,
  subtitle,
  badge,
  actions,
}: {
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 pb-4 border-b-[1.5px] border-[#2E2A24]">
      <div>
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-3xl sm:text-4xl font-poster text-[#F4EEE2] leading-none">{title}</h1>
          {badge}
        </div>
        {subtitle && <p className="text-sm text-[#B5AB9A] mt-2">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2.5 flex-wrap">{actions}</div>}
    </div>
  );
}
