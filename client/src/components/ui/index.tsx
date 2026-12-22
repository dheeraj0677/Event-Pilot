import React from 'react';
import { AlertCircle, Inbox, X } from 'lucide-react';
import { cn, humanizeStatus } from '../../lib/format';

// Button — calm, crisp editorial styling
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
    primary: 'bg-[#163A2F] text-[#FFFFFF] hover:bg-[#102B22] shadow-sm',
    secondary: 'bg-[#BF5333] text-[#FFFFFF] hover:bg-[#A34327] shadow-sm',
    outline: 'bg-[#FFFFFF] text-[#1F2421] border border-[#D4D1C6] hover:border-[#163A2F] hover:bg-[#F3F7F4]',
    ghost: 'bg-transparent text-[#525651] hover:bg-[#ECEAE3] hover:text-[#1F2421]',
    danger: 'bg-[#FDF3F0] text-[#9B2C1B] border border-[#F1C1B1] hover:bg-[#BF5333] hover:text-white',
    success: 'bg-[#1F5E48] text-white hover:bg-[#164535]',
  };
  const sizes: Record<string, string> = {
    sm: 'px-3 py-1.5 text-xs gap-1.5',
    md: 'px-4 py-2 text-sm gap-2',
    lg: 'px-5 py-2.5 text-sm gap-2 font-semibold',
  };
  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center rounded-lg font-medium transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap',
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

// Card
export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn('editorial-card rounded-xl text-[#1F2421]', className)}>{children}</div>;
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
    navy: 'bg-[#E8EFEA] text-[#163A2F]',
    burgundy: 'bg-[#FDF3F0] text-[#BF5333]',
    teal: 'bg-[#E8EFEA] text-[#1F5E48]',
    amber: 'bg-[#FBF6EB] text-[#A87214]',
  };
  return (
    <Card className="p-5 flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#686B64]">{label}</span>
        {icon && <div className={cn('p-2 rounded-lg', accentClasses[accent])}>{icon}</div>}
      </div>
      <div>
        <div className="text-3xl font-display font-semibold text-[#163A2F] tabular-nums">{value}</div>
        {hint && <p className="mt-1 text-xs text-[#686B64]">{hint}</p>}
      </div>
    </Card>
  );
}

// Badge
const STATUS_STYLES: Record<string, string> = {
  draft: 'bg-[#ECEAE3] text-[#525651] border-[#D4D1C6]',
  published: 'bg-[#E8EFEA] text-[#163A2F] border-[#BDD0C4]',
  registration_open: 'bg-[#163A2F] text-white border-[#163A2F]',
  full: 'bg-[#FBF6EB] text-[#85580D] border-[#E8D09E]',
  completed: 'bg-[#ECEAE3] text-[#3D423E] border-[#CFCBC0]',
  cancelled: 'bg-[#FDF3F0] text-[#9B2C1B] border-[#F1C1B1]',
  pending: 'bg-[#ECEAE3] text-[#525651] border-[#D4D1C6]',
  confirmed: 'bg-[#E8EFEA] text-[#163A2F] border-[#BDD0C4]',
  waitlisted: 'bg-[#FBF6EB] text-[#85580D] border-[#E8D09E]',
  waiting: 'bg-[#FBF6EB] text-[#85580D] border-[#E8D09E]',
  offered: 'bg-[#FDF3F0] text-[#A34327] border-[#F1C1B1]',
  accepted: 'bg-[#E8EFEA] text-[#163A2F] border-[#BDD0C4]',
  declined: 'bg-[#ECEAE3] text-[#686B64] border-[#D4D1C6]',
  expired: 'bg-[#FDF3F0] text-[#9B2C1B] border-[#F1C1B1]',
  bypassed: 'bg-[#ECEAE3] text-[#686B64] border-[#D4D1C6]',
  attended: 'bg-[#163A2F] text-white border-[#163A2F]',
  absent: 'bg-[#FDF3F0] text-[#9B2C1B] border-[#F1C1B1]',
  present: 'bg-[#E8EFEA] text-[#163A2F] border-[#BDD0C4]',
  revoked: 'bg-[#FDF3F0] text-[#9B2C1B] border-[#F1C1B1]',
  corrected: 'bg-[#E8EFEA] text-[#163A2F] border-[#BDD0C4]',
  active: 'bg-[#E8EFEA] text-[#163A2F] border-[#BDD0C4]',
  suspended: 'bg-[#FDF3F0] text-[#9B2C1B] border-[#F1C1B1]',
  deactivated: 'bg-[#ECEAE3] text-[#686B64] border-[#D4D1C6]',
  assigned: 'bg-[#E8EFEA] text-[#163A2F] border-[#BDD0C4]',
  in_progress: 'bg-[#FBF6EB] text-[#85580D] border-[#E8D09E]',
  submitted: 'bg-[#E8EFEA] text-[#163A2F] border-[#BDD0C4]',
  reopened: 'bg-[#FBF6EB] text-[#85580D] border-[#E8D09E]',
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
  const tone = (status && STATUS_STYLES[status]) || 'bg-[#ECEAE3] text-[#3D423E] border-[#D4D1C6]';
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
      <label className="block text-xs font-semibold text-[#2E3330]">
        {label}
        {required && <span className="text-[#BF5333] ml-0.5">*</span>}
      </label>
      {children}
      {hint && !error && <p className="text-[11px] text-[#686B64]">{hint}</p>}
      {error && <p className="text-[11px] font-medium text-[#BF5333]">{error}</p>}
    </div>
  );
}

export const inputCls =
  'w-full rounded-lg border border-[#D4D1C6] bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#1F2421] placeholder:text-[#989A92] focus:border-[#163A2F] focus:ring-2 focus:ring-[#163A2F]/15 transition outline-none';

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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#102B22]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div
        className={cn(
          'w-full bg-white rounded-2xl overflow-hidden max-h-[90vh] flex flex-col border border-[#DFDDD3] shadow-2xl',
          maxWidth
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#ECEAE3] flex items-start justify-between gap-4 bg-[#FAF9F5]">
          <div>
            <h2 id="modal-title" className="text-lg font-display font-semibold text-[#163A2F]">
              {title}
            </h2>
            {description && <p className="text-xs text-[#686B64] mt-0.5">{description}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#686B64] hover:bg-[#ECEAE3] hover:text-[#1F2421]"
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
  return <div className={cn('animate-pulse bg-[#E8E5DC] rounded-xl', className)} />;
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
    <div className="text-center py-12 px-6 border border-dashed border-[#D4D1C6] rounded-2xl bg-white">
      <div className="mx-auto w-11 h-11 rounded-full bg-[#E8EFEA] text-[#163A2F] flex items-center justify-center mb-3">
        {icon || <Inbox className="h-5 w-5" />}
      </div>
      <h3 className="text-sm font-semibold text-[#163A2F]">{title}</h3>
      <p className="mt-1 text-xs text-[#686B64] max-w-sm mx-auto">{description}</p>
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
    <div className="rounded-xl border border-[#F1C1B1] bg-[#FDF3F0] p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-[#BF5333] mt-0.5 shrink-0" />
        <div>
          <h3 className="text-sm font-semibold text-[#84341E]">Unable to load data</h3>
          <p className="text-xs text-[#A34327] mt-0.5">{message}</p>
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
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 pb-4 border-b border-[#DFDDD3]">
      <div>
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-3xl font-display font-semibold text-[#163A2F] tracking-tight leading-tight">
            {title}
          </h1>
          {badge}
        </div>
        {subtitle && <p className="text-sm text-[#686B64] mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2.5 flex-wrap">{actions}</div>}
    </div>
  );
}
