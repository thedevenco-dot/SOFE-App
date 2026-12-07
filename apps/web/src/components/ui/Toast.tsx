'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

export interface ToastContextType {
  showToast: (input: { title: string; description?: string; variant?: ToastVariant }) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

const NOOP_TOAST: ToastContextType = {
  showToast: () => {},
  dismissToast: () => {},
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const existing = timersRef.current.get(id);
    if (existing) {
      clearTimeout(existing);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (input: { title: string; description?: string; variant?: ToastVariant }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const variant: ToastVariant = input.variant || 'info';

      setToasts((prev) => [
        ...prev.slice(-3),
        { id, title: input.title, description: input.description, variant },
      ]);

      const timer = setTimeout(() => {
        dismissToast(id);
      }, 4500);
      timersRef.current.set(id, timer);
    },
    [dismissToast],
  );

  const value = useMemo(() => ({ showToast, dismissToast }), [showToast, dismissToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          style={{
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            zIndex: 80,
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            maxWidth: '380px',
            width: 'calc(100vw - 32px)',
          }}
        >
          {toasts.map((toast) => {
            const borderColor =
              toast.variant === 'success'
                ? 'rgba(61, 214, 140, 0.45)'
                : toast.variant === 'error'
                  ? 'rgba(255, 92, 92, 0.5)'
                  : 'rgba(255, 132, 41, 0.4)';
            const iconColor =
              toast.variant === 'success'
                ? 'var(--color-success)'
                : toast.variant === 'error'
                  ? 'var(--color-error)'
                  : 'var(--color-orange)';

            return (
              <div
                key={toast.id}
                role="status"
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '12px',
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-lg)',
                  backgroundColor: 'var(--color-slate)',
                  border: `1px solid ${borderColor}`,
                  boxShadow: '0 14px 36px rgba(3, 19, 32, 0.65)',
                }}
              >
                <span style={{ color: iconColor, flexShrink: 0, marginTop: '1px' }}>
                  {toast.variant === 'success' ? (
                    <CheckCircle2 size={18} />
                  ) : toast.variant === 'error' ? (
                    <AlertCircle size={18} />
                  ) : (
                    <Info size={18} />
                  )}
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-cream)' }}>
                    {toast.title}
                  </p>
                  {toast.description && (
                    <p
                      style={{
                        fontSize: '12px',
                        color: 'var(--color-muted)',
                        marginTop: '3px',
                        lineHeight: 1.45,
                      }}
                    >
                      {toast.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss notification"
                  style={{
                    color: 'var(--color-muted)',
                    padding: '2px',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <X size={15} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextType {
  const ctx = useContext(ToastContext);
  return ctx ?? NOOP_TOAST;
}
