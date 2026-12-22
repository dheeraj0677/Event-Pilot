import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getDashboardPathForRole, useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';
import { Button, Modal, PageSkeleton } from '../ui';

export function BrandMark({ light = true }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="h-9 w-9 bg-[#D9381E] border-[1.5px] border-[#0B0A08] text-[#FAF6EE] flex items-center justify-center font-poster text-lg leading-none shadow-[2px_2px_0_0_#E6A91A]">
        EP
      </div>
      <div className="leading-none">
        <div className={`font-poster text-lg tracking-wide ${light ? 'text-[#F4EEE2]' : 'text-[#11100E]'}`}>
          EVENTPILOT
        </div>
        <div className={`font-mono text-[9px] font-semibold tracking-[0.2em] uppercase ${light ? 'text-[#E6A91A]' : 'text-[#595247]'}`}>
          Live Campus Desk
        </div>
      </div>
    </div>
  );
}

export function DemoBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span
      title="Sample demonstration data"
      className="inline-flex items-center rounded-sm bg-[#E6A91A] text-[#11100E] border border-[#0B0A08] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider whitespace-nowrap"
    >
      {compact ? 'SAMPLE' : 'SAMPLE DATA'}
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
      <p className="text-sm text-[#D4C5A8] mb-6">{message}</p>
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
