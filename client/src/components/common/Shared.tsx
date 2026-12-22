import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { getDashboardPathForRole, useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';
import { Button, Modal, PageSkeleton } from '../ui';

export function BrandMark({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none group">
      <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#4F46E5] via-[#7C3AED] to-[#F43F5E] text-white flex items-center justify-center shadow-md shadow-indigo-500/25 group-hover:scale-105 transition-transform">
        <Sparkles className="h-4.5 w-4.5 h-[18px] w-[18px]" strokeWidth={2.4} />
      </div>
      <div className="leading-none">
        <div
          className={`font-display font-bold text-[19px] tracking-tight ${
            light ? 'text-white' : 'text-[#0F172A]'
          }`}
        >
          Event<span className={light ? 'text-[#A5B4FC]' : 'text-[#4F46E5]'}>Pilot</span>
        </div>
        <div
          className={`text-[10px] font-semibold tracking-[0.14em] uppercase mt-0.5 ${
            light ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          VIT-AP Campus
        </div>
      </div>
    </div>
  );
}

export function DemoBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span
      title="Sample demonstration data"
      className="inline-flex items-center rounded-full bg-amber-100/95 text-amber-900 border border-amber-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide whitespace-nowrap"
    >
      {compact ? 'Sample' : 'Sample Data'}
    </span>
  );
}

export function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto p-6">
        <PageSkeleton />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDashboardPathForRole(user.role)} replace />;
  }

  return <>{children}</>;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  variant = 'danger',
  loading = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  variant?: 'danger' | 'primary' | 'success';
  loading?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <p className="text-sm text-slate-600 mb-6">{message}</p>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button variant={variant} onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
