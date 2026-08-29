import React, { useState, useEffect, useRef } from 'react';
import { ShieldAlert, CheckCircle2, RotateCcw, ArrowRight, X } from 'lucide-react';

interface OtpModalProps {
  isOpen: boolean;
  userEmail: string;
  onClose: () => void;
  onVerifySuccess: () => void;
  addToast: (title: string, msg: string, type: 'success' | 'error' | 'info') => void;
}

export const OtpModal: React.FC<OtpModalProps> = ({
  isOpen,
  userEmail,
  onClose,
  onVerifySuccess,
  addToast
}) => {
  const [otp, setOtp] = useState<string[]>(Array(6).fill(''));
  const [timer, setTimer] = useState<number>(59);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    setOtp(Array(6).fill(''));
    setTimer(59);
    // Focus first input
    setTimeout(() => {
      inputRefs.current[0]?.focus();
    }, 150);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || timer <= 0) return;
    const interval = setInterval(() => setTimer((t) => t - 1), 1000);
    return () => clearInterval(interval);
  }, [isOpen, timer]);

  if (!isOpen) return null;

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const updated = [...otp];
    updated[index] = value.slice(-1);
    setOtp(updated);

    // Auto advance
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleResend = () => {
    setTimer(59);
    setOtp(Array(6).fill(''));
    addToast('New OTP Sent', `A fresh 6-digit verification code has been sent to ${userEmail}`, 'info');
    inputRefs.current[0]?.focus();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length < 6) {
      addToast('Incomplete Code', 'Please enter all 6 digits of the verification code.', 'error');
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      addToast('Verification Successful', 'Your identity has been verified securely.', 'success');
      onVerifySuccess();
    }, 1200);
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '1rem',
            right: '1rem',
            background: 'transparent',
            border: 'none',
            color: 'var(--color-text-muted)',
            cursor: 'pointer'
          }}
        >
          <X size={20} />
        </button>

        <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: '50%',
              background: 'var(--color-primary-light)',
              color: 'var(--color-primary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '0.85rem'
            }}
          >
            <ShieldAlert size={28} />
          </div>
          <h3 style={{ fontSize: '1.35rem', fontWeight: 700 }}>Security Verification</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginTop: '0.35rem' }}>
            We've sent a 6-digit verification code to <br />
            <strong style={{ color: 'var(--color-text-main)' }}>{userEmail || 'your email'}</strong>
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="otp-inputs-grid">
            {otp.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => (inputRefs.current[idx] = el)}
                type="text"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                className="otp-cell"
              />
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', fontSize: '0.82rem' }}>
            <span style={{ color: 'var(--color-text-dim)' }}>
              Didn't receive code?
            </span>
            {timer > 0 ? (
              <span style={{ color: 'var(--color-text-muted)', fontWeight: 600 }}>
                Resend in {timer}s
              </span>
            ) : (
              <button
                type="button"
                onClick={handleResend}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--color-primary)',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.25rem'
                }}
              >
                <RotateCcw size={14} /> Resend OTP
              </button>
            )}
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={isSubmitting || otp.join('').length < 6}
          >
            {isSubmitting ? (
              <span>Verifying Code...</span>
            ) : (
              <>
                <span>Confirm & Complete Registration</span>
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
