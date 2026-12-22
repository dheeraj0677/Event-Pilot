import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getDashboardPathForRole, useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';
import { Button, Modal, PageSkeleton } from '../ui';

export function BrandMark({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`h-8 w-8 rounded-lg flex items-center justify-center font-display font-bold text-sm leading-none ${
          light ? 'bg-[#E8EFEA] text-[#163A2F]' : 'bg-[#163A2F] text-[#F7F5F0]'
        }`}
      >
        E
      </div>
      <div className="leading-none">
        <div
          className={`font-display font-semibold text-[17px] tracking-tight ${
            light ? 'text-white' : 'text-[#163A2F]'
          }`}
        >
          EventPilot
        </div>
        <div
          className={`text-[10px] font-medium tracking-wider uppercase mt-0.5 ${
            light ? 'text-[#BDD0C4]' : 'text-[#686B64]'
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
      className="inline-flex items-center rounded-full bg-[#FBF6EB] text-[#85580D] border border-[#E8D09E] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap"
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
      <p className="text-sm text-[#3D423E] mb-6">{message}</p>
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
