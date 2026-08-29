import React from 'react';
import { Building2, Sun, Moon, ShieldCheck, Sparkles, ChevronDown, User, GraduationCap, Shield } from 'lucide-react';
import { UserRole } from '../types/auth';

interface NavbarProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onSelectDemoUser: (role: UserRole) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  theme,
  onToggleTheme,
  onSelectDemoUser
}) => {
  const [dropdownOpen, setDropdownOpen] = React.useState(false);

  return (
    <header className="navbar-container">
      <div className="brand-logo">
        <div className="logo-badge">
          <Building2 size={24} />
        </div>
        <div>
          <span style={{ color: 'var(--color-text-main)', fontWeight: 800, fontSize: '1.4rem', letterSpacing: '-0.03em' }}>
            Hostel<span style={{ color: 'var(--color-primary)' }}>Haven</span>
          </span>
          <div style={{ fontSize: '0.72rem', color: 'var(--color-text-dim)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '-0.15rem' }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#10b981', display: 'inline-block', boxShadow: '0 0 8px #10b981' }}></span>
            Campus Living Portal
          </div>
        </div>
      </div>

      <div className="nav-actions">
        {/* Demo Preset Dropdown */}
        <div style={{ position: 'relative' }}>
          <button
            className="icon-button"
            style={{ width: 'auto', padding: '0 1rem', gap: '0.45rem', fontSize: '0.85rem', fontWeight: 600 }}
            onClick={() => setDropdownOpen(!dropdownOpen)}
            title="Auto-fill Demo Credentials"
          >
            <Sparkles size={16} style={{ color: '#f59e0b' }} />
            <span className="hide-mobile">Demo Roles</span>
            <ChevronDown size={14} />
          </button>

          {dropdownOpen && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 10px)',
                right: 0,
                width: '210px',
                background: 'var(--color-bg-elevated)',
                border: '1px solid var(--color-border-glass)',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-elevated)',
                padding: '0.6rem',
                zIndex: 100,
                animation: 'scaleUp 0.2s ease-out'
              }}
            >
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--color-text-dim)', fontWeight: 700, padding: '0.4rem 0.6rem', letterSpacing: '0.05em' }}>
                Quick Demo Presets
              </div>
              <button
                className="btn-secondary"
                style={{ width: '100%', justifyContent: 'flex-start', padding: '0.5rem 0.75rem', fontSize: '0.85rem', marginBottom: '0.35rem', border: 'none' }}
                onClick={() => {
                  onSelectDemoUser('student');
                  setDropdownOpen(false);
                }}
              >
                <GraduationCap size={16} style={{ color: '#6366f1' }} /> Student Profile
              </button>
              <button
                className="btn-secondary"
                style={{ width: '100%', justifyContent: 'flex-start', padding: '0.5rem 0.75rem', fontSize: '0.85rem', marginBottom: '0.35rem', border: 'none' }}
                onClick={() => {
                  onSelectDemoUser('staff');
                  setDropdownOpen(false);
                }}
              >
                <Building2 size={16} style={{ color: '#06b6d4' }} /> Hostel Warden
              </button>
              <button
                className="btn-secondary"
                style={{ width: '100%', justifyContent: 'flex-start', padding: '0.5rem 0.75rem', fontSize: '0.85rem', border: 'none' }}
                onClick={() => {
                  onSelectDemoUser('admin');
                  setDropdownOpen(false);
                }}
              >
                <Shield size={16} style={{ color: '#10b981' }} /> Campus Admin
              </button>
            </div>
          )}
        </div>

        {/* Theme Toggle Button */}
        <button
          className="icon-button"
          onClick={onToggleTheme}
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* System Security Badge */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.45rem 0.85rem',
            borderRadius: 'var(--radius-full)',
            background: 'var(--color-accent-emerald-light)',
            border: '1px solid rgba(16, 185, 129, 0.25)',
            color: 'var(--color-accent-emerald)',
            fontSize: '0.78rem',
            fontWeight: 700
          }}
        >
          <ShieldCheck size={16} />
          <span className="hide-mobile">256-bit Encrypted</span>
        </div>
      </div>
    </header>
  );
};
