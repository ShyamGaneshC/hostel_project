import React, { useState } from 'react';
import { Navbar } from './components/Navbar';
import { AuthCard } from './components/AuthCard';
import { ForgotPasswordModal } from './components/ForgotPasswordModal';
import { DashboardPreview } from './components/DashboardPreview';
import { ToastContainer } from './components/Toast';
import { UserProfile, UserRole, RegisteredAccount } from './types/auth';
import { useTheme, useToast, useLocalStorage } from './hooks';

// Pre-seeded demo registered accounts
const INITIAL_REGISTERED_ACCOUNTS: RegisteredAccount[] = [
  {
    roleId: '2026-CS-104',
    password: 'HostelSecure2026!',
    fullName: 'Alex Rivera',
    email: 'alex@hostel.edu',
    phone: '+1 (555) 234-5678',
    role: 'student',
    hostelBlock: 'Krishna'
  },
  {
    roleId: 'STF-8842',
    password: 'HostelSecure2026!',
    fullName: 'Shyam (Warden)',
    email: 'warden@hostel.edu',
    phone: '+1 (555) 888-9999',
    role: 'staff',
    hostelBlock: 'Krishna'
  },
  {
    roleId: 'krishna001',
    password: 'HostelSecure2026!',
    fullName: 'Shyam (Warden)',
    email: 'krishna001@hostel.edu',
    phone: '+1 (555) 888-9999',
    role: 'staff',
    hostelBlock: 'Krishna'
  },
  {
    roleId: 'admin@hostel.edu',
    password: 'HostelSecure2026!',
    fullName: 'Sarah Jenkins',
    email: 'admin@hostel.edu',
    phone: '+1 (555) 777-6666',
    role: 'admin',
    hostelBlock: 'Central Campus'
  }
];

export function App() {
  const { theme, toggleTheme } = useTheme('light');
  const { toasts, addToast, dismissToast } = useToast();
  const [user, setUser] = useState<UserProfile | null>(null);

  // Registered Accounts State (Persisted in LocalStorage via custom hook)
  const [registeredAccounts, setRegisteredAccounts] = useLocalStorage<RegisteredAccount[]>(
    'hostel_registered_accounts',
    INITIAL_REGISTERED_ACCOUNTS
  );

  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [demoPreset, setDemoPreset] = useState<{ identifier: string; role: UserRole } | null>(null);

  const handleSelectDemoUser = (role: UserRole) => {
    let identifier = '2026-CS-104';
    if (role === 'staff') identifier = 'STF-8842';
    if (role === 'admin') identifier = 'admin@hostel.edu';

    setDemoPreset({ identifier, role });
    addToast('Demo Preset Loaded', `Switched role to ${role.toUpperCase()} with registered credentials filled.`, 'info');
  };

  const handleLoginSuccess = (profile: UserProfile) => {
    setUser(profile);
  };

  const handleRegisterSuccess = (profile: UserProfile, password: string) => {
    // Save new account into registeredAccounts store
    const newAccount: RegisteredAccount = {
      roleId: profile.roleId,
      password: password,
      fullName: profile.fullName,
      email: profile.email,
      phone: profile.phone,
      role: profile.role,
      hostelBlock: profile.hostelBlock
    };

    setRegisteredAccounts((prev) => [...prev, newAccount]);
    setUser(profile);
  };

  return (
    <div className="auth-page-wrapper">
      {/* Background Animated Lighting Mesh Canvas */}
      <div className="ambient-bg-glow">
        <div className="orb orb-1"></div>
        <div className="orb orb-2"></div>
        <div className="orb orb-3"></div>
        <div className="grid-pattern"></div>
      </div>

      {/* Main Top Navigation Navbar */}
      <Navbar
        theme={theme}
        onToggleTheme={toggleTheme}
        onSelectDemoUser={handleSelectDemoUser}
      />

      {/* Main Content Area */}
      <main className="auth-content-area">
        {user ? (
          <DashboardPreview
            user={user}
            onLogout={() => setUser(null)}
            addToast={addToast}
          />
        ) : (
          <AuthCard
            registeredAccounts={registeredAccounts}
            onLoginSuccess={handleLoginSuccess}
            onRegisterSuccess={handleRegisterSuccess}
            onForgotPasswordClick={() => setIsForgotOpen(true)}
            addToast={addToast}
            demoPreset={demoPreset}
          />
        )}
      </main>

      {/* Footer copyright */}
      <footer
        style={{
          position: 'relative',
          zIndex: 10,
          textAlign: 'center',
          padding: '1rem',
          fontSize: '0.78rem',
          color: 'var(--color-text-dim)',
          borderTop: '1px solid var(--color-border-glass)',
          backdropFilter: 'blur(10px)'
        }}
      >
        © {new Date().getFullYear()} HostelHaven SaaS Platform. High Security Campus Residence Management.
      </footer>

      {/* Forgot Password Modal */}
      <ForgotPasswordModal
        isOpen={isForgotOpen}
        onClose={() => setIsForgotOpen(false)}
        addToast={addToast}
      />

      {/* Global Toast Container */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
