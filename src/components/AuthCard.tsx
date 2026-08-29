import React, { useState } from 'react';
import { User, Shield, GraduationCap, Building2, Lock, UserPlus, Sparkles, CheckCircle2, QrCode, KeyRound, Users, ShieldCheck, Activity } from 'lucide-react';
import { UserRole, AuthMode, UserProfile, RegisteredAccount } from '../types/auth';
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';

interface AuthCardProps {
  registeredAccounts: RegisteredAccount[];
  onLoginSuccess: (user: UserProfile) => void;
  onRegisterSuccess: (user: UserProfile, password: string) => void;
  onForgotPasswordClick: () => void;
  addToast: (title: string, msg: string, type: 'success' | 'error' | 'info') => void;
  demoPreset?: { identifier: string; role: UserRole } | null;
}

export const AuthCard: React.FC<AuthCardProps> = ({
  registeredAccounts,
  onLoginSuccess,
  onRegisterSuccess,
  onForgotPasswordClick,
  addToast,
  demoPreset
}) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [role, setRole] = useState<UserRole>('student');

  // Sync mode and role when demo preset is selected from Navbar
  React.useEffect(() => {
    if (demoPreset) {
      setMode('login');
      setRole(demoPreset.role);
    }
  }, [demoPreset]);

  return (
    <div className="split-auth-container">
      {/* Left Storytelling & Visual Matrix Panel */}
      <div className="auth-visual-panel hide-mobile">
        <div>
          <div className="visual-badge">
            <Sparkles size={14} /> Next-Gen Campus Residence Platform
          </div>

          <h1 className="visual-title">
            Intelligent Hostel Management System.
          </h1>
          
          <p className="visual-desc">
            Streamline room allocations, attendance verification, digital outpasses, and maintenance ticketing in one unified portal.
          </p>
        </div>

        {/* Live Matrix Stat Cards */}
        <div className="hostel-matrix-illustration">
          <div className="matrix-card">
            <div className="matrix-icon-box" style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>
              <Users size={20} />
            </div>
            <div className="matrix-val">1,240+</div>
            <div className="matrix-lbl">Active Residents</div>
          </div>

          <div className="matrix-card">
            <div className="matrix-icon-box" style={{ background: 'rgba(99, 102, 241, 0.1)', color: '#6366f1' }}>
              <Building2 size={20} />
            </div>
            <div className="matrix-val">96.8%</div>
            <div className="matrix-lbl">Occupancy Rate</div>
          </div>

          <div className="matrix-card">
            <div className="matrix-icon-box" style={{ background: 'rgba(6, 182, 212, 0.1)', color: '#06b6d4' }}>
              <QrCode size={20} />
            </div>
            <div className="matrix-val">Instant</div>
            <div className="matrix-lbl">QR Gate Verification</div>
          </div>

          <div className="matrix-card">
            <div className="matrix-icon-box" style={{ background: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b' }}>
              <ShieldCheck size={20} />
            </div>
            <div className="matrix-val">24 / 7</div>
            <div className="matrix-lbl">Warden Monitoring</div>
          </div>
        </div>

        {/* Bottom Feature Pulse */}
        <div style={{ marginTop: '2.5rem', display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981', display: 'inline-block', boxShadow: '0 0 10px #10b981' }}></span>
          <span>Live Sync: Central Campus Node Connected & Encrypted</span>
        </div>
      </div>

      {/* Right Form Card */}
      <div className="glass-auth-card">
        {/* Mode Switch Tabs (Sign In vs Register) */}
        <div className="auth-mode-tabs">
          <button
            type="button"
            className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => setMode('login')}
          >
            <Lock size={16} /> Sign In
          </button>
          <button
            type="button"
            className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
            onClick={() => setMode('register')}
          >
            <UserPlus size={16} /> Register
          </button>
        </div>

        {/* Role Picker Segmented Pills */}
        <div className="role-picker-group">
          <span className="role-picker-label">Select Access Level</span>
          <div className="role-pills">
            <button
              type="button"
              className={`role-pill-btn ${role === 'student' ? 'selected' : ''}`}
              onClick={() => setRole('student')}
            >
              <GraduationCap size={20} />
              <span>Student</span>
            </button>

            <button
              type="button"
              className={`role-pill-btn ${role === 'staff' ? 'selected' : ''}`}
              onClick={() => setRole('staff')}
            >
              <Building2 size={20} />
              <span>Staff / Warden</span>
            </button>

            <button
              type="button"
              className={`role-pill-btn ${role === 'admin' ? 'selected' : ''}`}
              onClick={() => setRole('admin')}
            >
              <Shield size={20} />
              <span>Admin</span>
            </button>
          </div>
        </div>

        {/* Header Title */}
        <div style={{ marginBottom: '1.75rem' }}>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
            {mode === 'login' ? (
              role === 'student' ? 'Resident Sign In' : role === 'staff' ? 'Hostel Warden Portal' : 'Administrator Control'
            ) : (
              role === 'student' ? 'Resident Onboarding' : role === 'staff' ? 'Staff Account Setup' : 'Admin Account Registration'
            )}
          </h2>
          <p style={{ fontSize: '0.88rem', color: 'var(--color-text-muted)', marginTop: '0.35rem' }}>
            {mode === 'login'
              ? 'Enter your assigned credentials to access your hostel management workspace.'
              : 'Complete your registration details to request room allocation.'}
          </p>
        </div>

        {/* Dynamic Form Render */}
        {mode === 'login' ? (
          <LoginForm
            role={role}
            registeredAccounts={registeredAccounts}
            onLoginSuccess={onLoginSuccess}
            onForgotPasswordClick={onForgotPasswordClick}
            addToast={addToast}
            demoUserPreset={demoPreset}
          />
        ) : (
          <RegisterForm
            role={role}
            onRegisterSuccess={onRegisterSuccess}
            addToast={addToast}
          />
        )}
      </div>
    </div>
  );
};
