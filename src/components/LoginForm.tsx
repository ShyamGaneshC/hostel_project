import React, { useState } from 'react';
import { User, Lock, Eye, EyeOff, ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import { UserRole, UserProfile, RegisteredAccount } from '../types/auth';

interface LoginFormProps {
  role: UserRole;
  registeredAccounts: RegisteredAccount[];
  onLoginSuccess: (user: UserProfile) => void;
  onForgotPasswordClick: () => void;
  addToast: (title: string, msg: string, type: 'success' | 'error' | 'info' | 'warning') => void;
  demoUserPreset?: { identifier: string; role: UserRole } | null;
}

export const LoginForm: React.FC<LoginFormProps> = ({
  role,
  registeredAccounts,
  onLoginSuccess,
  onForgotPasswordClick,
  addToast,
  demoUserPreset
}) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  // Sync demo presets if selected from Navbar
  React.useEffect(() => {
    if (demoUserPreset && demoUserPreset.role === role) {
      setIdentifier(demoUserPreset.identifier);
      setPassword('HostelSecure2026!');
    }
  }, [demoUserPreset, role]);

  const getIdentifierLabel = () => {
    switch (role) {
      case 'student':
        return 'Roll Number / Student ID';
      case 'staff':
        return 'Staff Employee ID';
      case 'admin':
        return 'Admin Handle / Email';
    }
  };

  const getIdentifierPlaceholder = () => {
    switch (role) {
      case 'student':
        return 'e.g. 2026-CS-104';
      case 'staff':
        return 'e.g. STF-8842';
      case 'admin':
        return 'e.g. admin@hostel.edu';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = identifier.trim().toLowerCase();
    const cleanPass = password;

    if (!cleanId) {
      addToast('Missing ID', `Please enter your ${getIdentifierLabel()}`, 'error');
      return;
    }
    if (!cleanPass) {
      addToast('Missing Password', 'Please enter your account password', 'error');
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      setIsLoading(false);

      // STRICT VALIDATION: Check if account exists in registeredAccounts
      const matchedAccount = registeredAccounts.find(
        (acc) =>
          acc.role === role &&
          (acc.roleId.toLowerCase() === cleanId || acc.email.toLowerCase() === cleanId)
      );

      // 1. Check if account exists
      if (!matchedAccount) {
        addToast(
          'Account Not Found',
          `No registered ${role} account found with ID '${identifier}'. Please click Register to create your account.`,
          'error'
        );
        return; // REJECT LOGIN!
      }

      // 2. Check if password matches
      if (matchedAccount.password !== cleanPass) {
        addToast(
          'Incorrect Password',
          'The password you entered is incorrect. Please check your password and try again.',
          'error'
        );
        return; // REJECT LOGIN!
      }

      // SUCCESSFUL AUTHENTICATION
      const loggedUser: UserProfile = {
        id: `usr_${Math.random().toString(36).substr(2, 9)}`,
        fullName: matchedAccount.fullName,
        email: matchedAccount.email,
        phone: matchedAccount.phone || '+1 (555) 234-5678',
        role: matchedAccount.role,
        roleId: matchedAccount.roleId,
        hostelBlock: matchedAccount.hostelBlock || 'Krishna',
        roomNumber: matchedAccount.roomNumber || 'Room 101',
        joinedDate: 'Aug 2026'
      };

      addToast(
        'Login Successful!',
        `Welcome back, ${loggedUser.fullName}!`,
        'success'
      );

      onLoginSuccess(loggedUser);
    }, 900);
  };

  return (
    <form onSubmit={handleSubmit} style={{ animation: 'fadeIn 0.3s ease' }}>
      <div className="form-group">
        <label className="form-label" htmlFor="login-identifier">{getIdentifierLabel()}</label>
        <div className="input-wrapper">
          <User size={18} className="input-icon" />
          <input
            id="login-identifier"
            type="text"
            className="form-input"
            placeholder={getIdentifierPlaceholder()}
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            autoFocus
            required
          />
        </div>
      </div>

      <div className="form-group">
        <div className="form-label">
          <label htmlFor="login-password">Password</label>
          <button
            type="button"
            onClick={onForgotPasswordClick}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--color-primary)',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Forgot Password?
          </button>
        </div>
        <div className="input-wrapper">
          <Lock size={18} className="input-icon" />
          <input
            id="login-password"
            type={showPassword ? 'text' : 'password'}
            className="form-input"
            placeholder="••••••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button
            type="button"
            className="input-action-btn"
            onClick={() => setShowPassword(!showPassword)}
            title={showPassword ? 'Hide Password' : 'Show Password'}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          margin: '1.4rem 0',
          fontSize: '0.85rem'
        }}
      >
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer', color: 'var(--color-text-muted)', fontWeight: 500 }}>
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            style={{ accentColor: 'var(--color-primary)', width: 16, height: 16, borderRadius: 4 }}
          />
          Keep me signed in
        </label>
        <span style={{ fontSize: '0.78rem', color: 'var(--color-accent-emerald)', display: 'flex', alignItems: 'center', gap: '0.3rem', fontWeight: 600 }}>
          <ShieldCheck size={14} /> SSO Encrypted
        </span>
      </div>

      <button type="submit" className="btn-primary" disabled={isLoading}>
        {isLoading ? (
          <span>Authenticating Session...</span>
        ) : (
          <>
            <span>Sign In to Dashboard</span>
            <ArrowRight size={18} />
          </>
        )}
      </button>

      {/* Auto fill helper */}
      <div
        style={{
          marginTop: '1.75rem',
          padding: '0.85rem 1rem',
          borderRadius: 'var(--radius-sm)',
          background: 'var(--color-primary-light)',
          border: '1px dashed var(--color-border-glow)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '0.8rem'
        }}
      >
        <span style={{ color: 'var(--color-text-muted)', fontWeight: 500 }}>Testing workspace?</span>
        <button
          type="button"
          onClick={() => {
            if (role === 'student') setIdentifier('2026-CS-104');
            else if (role === 'staff') setIdentifier('STF-8842');
            else setIdentifier('admin@hostel.edu');
            setPassword('HostelSecure2026!');
            addToast('Demo Autofilled', 'Credentials pre-filled. Click Sign In.', 'info');
          }}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--color-primary)',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem'
          }}
        >
          <Sparkles size={14} /> Fill Demo Credentials
        </button>
      </div>
    </form>
  );
};
