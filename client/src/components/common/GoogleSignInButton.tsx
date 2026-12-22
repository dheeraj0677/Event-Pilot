import React, { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { useAuth, getDashboardPathForRole } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../lib/api';
import { useNavigate } from 'react-router-dom';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (cfg: { client_id: string; callback: (resp: { credential: string }) => void }) => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
        };
      };
    };
  }
}

export function GoogleSignInButton({
  portal,
  label = 'Continue with Google',
  onSuccessPath,
}: {
  portal: 'student' | 'club';
  label?: string;
  onSuccessPath?: string;
}) {
  const { googleLogin } = useAuth();
  const navigate = useNavigate();
  const btnRef = useRef<HTMLDivElement | null>(null);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

  useEffect(() => {
    if (!clientId || !btnRef.current) return;
    let mounted = true;
    const init = () => {
      if (!mounted || !window.google?.accounts?.id || !btnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async ({ credential }) => {
          try {
            const user = await googleLogin(credential, portal);
            toast.success(`Signed in as ${user.name}`);
            navigate(onSuccessPath || getDashboardPathForRole(user.role), { replace: true });
          } catch (err) {
            toast.error(getApiErrorMessage(err));
          }
        },
      });
      window.google.accounts.id.renderButton(btnRef.current, {
        theme: 'outline',
        size: 'large',
        width: 340,
        shape: 'rectangular',
        text: 'continue_with',
      });
    };

    if (window.google?.accounts?.id) {
      init();
    } else {
      const timer = setInterval(() => {
        if (window.google?.accounts?.id) {
          clearInterval(timer);
          init();
        }
      }, 250);
      return () => {
        mounted = false;
        clearInterval(timer);
      };
    }
    return () => {
      mounted = false;
    };
  }, [clientId, googleLogin, navigate, onSuccessPath, portal]);

  if (!clientId) {
    return (
      <button
        type="button"
        onClick={() =>
          toast.info(
            'Google Sign-In is ready — add VITE_GOOGLE_CLIENT_ID in client/.env and GOOGLE_CLIENT_ID in server/.env to activate live Google OAuth.'
          )
        }
        className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-lg border border-[#D4D1C6] bg-white hover:bg-[#FAF9F5] text-sm font-medium text-[#1F2421] transition"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
        </svg>
        {label}
      </button>
    );
  }

  return <div ref={btnRef} className="flex justify-center" />;
}
