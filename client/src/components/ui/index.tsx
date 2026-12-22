import React from 'react';
import { AlertCircle, Inbox, X } from 'lucide-react';
import { cn, humanizeStatus } from '../../lib/format';

// Button — institutional luminous styling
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
      'bg-gradient-to-r from-cyan-400 to-sky-500 text-slate-950 hover:from-cyan-300 hover:to-sky-400 shadow-[0_0_20px_rgba(34,211,238,0.28)] font-semibold',
    secondary:
      'bg-white text-slate-950 hover:bg-slate-200 shadow-[0_4px_20px_rgba(255,255,255,0.12)] font-semibold',
    outline:
      'bg-slate-900/60 text-slate-200 border border-slate-700/80 hover:border-cyan-400/60 hover:bg-slate-800/80 hover:text-white',
    ghost:
      'bg-transparent text-slate-400 hover:bg-white/5 hover:text-white',
    danger:
      'bg-rose-500/20 text-rose-200 border border-rose-500/40 hover:bg-rose-500/30',
    success:
      'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 hover:bg-emerald-500/30',
  };
  const sizes: Record<string, string> = {
    sm: 'px-3.5 py-1.5 text-xs gap-1.5',
    md: 'px-4 py-2 text-sm gap-2',
    lg: 'px-6 py-3 text-sm gap-2 font-semibold',
  };
  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center rounded-full font-medium transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap',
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

// Card — dark bento glass surface
export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'glass-surface rounded-2xl text-slate-200 dark-card-table transition-all duration-200',
        className
      )}
    >
      {children}
    </div>
  );
}

// Stat Card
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
    navy: 'bg-sky-500/15 text-sky-300 border border-sky-400/25',
    burgundy: 'bg-indigo-500/15 text-indigo-300 border border-indigo-400/25',
    teal: 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25',
    amber: 'bg-amber-500/15 text-amber-300 border border-amber-400/25',
  };
  return (
    <Card className="p-5 flex flex-col justify-between gap-3 hover:border-cyan-400/35">
      <div className="flex items-start justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">{label}</span>
        {icon && <div className={cn('p-2 rounded-xl', accentClasses[accent])}>{icon}</div>}
      </div>
      <div>
        <div className="text-3xl font-display font-bold text-white tabular-nums tracking-tight">{value}</div>
        {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
      </div>
    </Card>
  );
}

// Badge — luminous dark-mode pills
const STATUS_STYLES: Record<string, string> = {
  draft: 'bg-slate-800/80 text-slate-300 border-slate-600/50',
  published: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
  registration_open: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  full: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
  completed: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30',
  cancelled: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
  pending: 'bg-slate-800/80 text-slate-300 border-slate-600/50',
  confirmed: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  waitlisted: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
  waiting: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
  offered: 'bg-cyan-500/15 text-cyan-200 border-cyan-400/40',
  accepted: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  declined: 'bg-slate-800/80 text-slate-400 border-slate-700',
  expired: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
  bypassed: 'bg-slate-800/80 text-slate-400 border-slate-700',
  attended: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/35',
  absent: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
  present: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/35',
  revoked: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
  corrected: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30',
  active: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  suspended: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
  deactivated: 'bg-slate-800/80 text-slate-400 border-slate-700',
  assigned: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
  in_progress: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
  submitted: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  reopened: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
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
  const tone = (status && STATUS_STYLES[status]) || 'bg-slate-800/80 text-slate-300 border-slate-700/70';
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border whitespace-nowrap',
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
      <label className="block text-[11px] font-semibold text-slate-300 uppercase tracking-wider">
        {label}
        {required && <span className="text-cyan-400 ml-0.5">*</span>}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-slate-400">{hint}</p>}
      {error && <p className="text-xs font-medium text-rose-400">{error}</p>}
    </div>
  );
}

export const inputCls =
  'w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition outline-none';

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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div
        className={cn(
          'w-full glass-surface rounded-2xl overflow-hidden max-h-[90vh] flex flex-col border border-slate-700/70',
          maxWidth
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-800 flex items-start justify-between gap-4">
          <div>
            <h2 id="modal-title" className="text-lg font-display font-bold text-white">
              {title}
            </h2>
            {description && <p className="text-xs text-slate-400 mt-0.5">{description}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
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
  return <div className={cn('animate-pulse bg-slate-800/70 rounded-xl border border-white/5', className)} />;
}

export function PageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-9 w-32" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-2xl" />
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
    <div className="text-center py-12 px-6 border border-dashed border-slate-700/80 rounded-2xl bg-slate-900/40">
      <div className="mx-auto w-11 h-11 rounded-full bg-slate-800 text-cyan-300 border border-slate-700 flex items-center justify-center mb-3">
        {icon || <Inbox className="h-5 w-5" />}
      </div>
      <h3 className="text-sm font-semibold text-white">{title}</h3>
      <p className="mt-1 text-xs text-slate-400 max-w-sm mx-auto">{description}</p>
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
    <div className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-rose-400 mt-0.5 shrink-0" />
        <div>
          <h3 className="text-sm font-semibold text-rose-200">Unable to load data</h3>
          <p className="text-xs text-rose-300/90 mt-0.5">{message}</p>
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
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
      <div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white tracking-tight">{title}</h1>
          {badge}
        </div>
        {subtitle && <p className="text-sm text-slate-400 mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2.5 flex-wrap">{actions}</div>}
    </div>
  );
}
