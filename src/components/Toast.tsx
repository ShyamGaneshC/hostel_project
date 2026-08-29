import React from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { ToastMessage } from '../types/auth';

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastProps> = ({ toasts, onDismiss }) => {
  if (!toasts.length) return null;

  return (
    <div className="toast-container">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast-item ${toast.type}`}>
          <div style={{ marginTop: '0.15rem', flexShrink: 0 }}>
            {toast.type === 'success' && <CheckCircle2 size={22} style={{ color: '#10b981' }} />}
            {toast.type === 'error' && <AlertCircle size={22} style={{ color: '#ef4444' }} />}
            {toast.type === 'info' && <Info size={22} style={{ color: '#6366f1' }} />}
            {toast.type === 'warning' && <AlertTriangle size={22} style={{ color: '#f59e0b' }} />}
          </div>
          <div style={{ flex: 1 }}>
            <h5 style={{ fontSize: '0.9rem', fontWeight: 800 }}>{toast.title}</h5>
            <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', marginTop: '0.15rem', lineHeight: 1.4 }}>{toast.message}</p>
          </div>
          <button
            onClick={() => onDismiss(toast.id)}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--color-text-dim)',
              cursor: 'pointer',
              padding: '0.2rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 'var(--radius-xs)',
              transition: 'var(--transition-fast)'
            }}
            title="Dismiss notification"
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
};
