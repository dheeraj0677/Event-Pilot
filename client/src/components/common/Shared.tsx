import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Compass, FlaskConical } from 'lucide-react';
import { getDashboardPathForRole, useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';
import { Button, Modal, PageSkeleton } from '../ui';

export function BrandMark({ light = true }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-500 text-slate-950 flex items-center justify-center shadow-[0_0_20px_rgba(34,211,238,0.35)]">
        <Compass className="h-5 w-5" strokeWidth={2.5} />
      </div>
      <div className="leading-none">
        <div
          className={`font-display font-extrabold text-base tracking-tight ${
            light ? 'text-white' : 'text-slate-900'
          }`}
        >
          Event<span className={light ? 'text-cyan-400' : 'text-cyan-600'}>Pilot</span>
        </div>
        <div
          className={`text-[10px] font-medium tracking-[0.18em] uppercase ${
            light ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          Campus Ops
        </div>
      </div>
    </div>
  );
}

export function DemoBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span
      title="Seeded demonstration data"
      className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-400/35 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300 whitespace-nowrap"
    >
      <FlaskConical className="h-3 w-3" />
      {compact ? 'Demo' : 'Demo Data'}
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
      <p className="text-sm text-slate-300 mb-6">{message}</p>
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
