import React, { useState } from 'react';
import {
  User, Mail, Phone, Lock, Eye, EyeOff, Building, DoorClosed,
  CheckCircle2, ArrowRight, ArrowLeft, ShieldAlert, Sparkles, UserCheck, Shield
} from 'lucide-react';
import { UserRole, PasswordRequirements, UserProfile } from '../types/auth';

interface RegisterFormProps {
  role: UserRole;
  onRegisterSuccess: (user: UserProfile, password: string) => void;
  addToast: (title: string, msg: string, type: 'success' | 'error' | 'info' | 'warning') => void;
}

import { downloadCSV } from '../utils/csvExporter';

export const RegisterForm: React.FC<RegisterFormProps> = ({
  role,
  onRegisterSuccess,
  addToast
}) => {
  const isStudent = role === 'student';

  // Step state for student
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Common Fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [roleId, setRoleId] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // Student specific fields
  const [hostelBlock, setHostelBlock] = useState('Krishna');
  const [roomNumber, setRoomNumber] = useState('');
  const [department, setDepartment] = useState('Computer Science');
  const [yearOfStudy, setYearOfStudy] = useState('3rd Year');

  // Student emergency fields
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');

  // Password requirements calculation
  const passReqs: PasswordRequirements = {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[!@#$%^&*(),.?":{}|<>]/.test(password)
  };

  const metCount = Object.values(passReqs).filter(Boolean).length;
  const strengthClass = metCount <= 1 ? 'weak' : metCount <= 3 ? 'medium' : 'strong';

  // Handle phone input change (digits only, max 10 digits)
  const handlePhoneChange = (val: string, setter: (v: string) => void) => {
    const digitsOnly = val.replace(/\D/g, '').slice(0, 10);
    setter(digitsOnly);
  };

  // Form submission handler
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (isStudent) {
      if (step === 1) {
        if (!fullName.trim()) {
          addToast('Required Field', 'Please enter your full legal name.', 'error');
          return;
        }
        if (!email.includes('@')) {
          addToast('Invalid Email', 'Please enter a valid institution email address.', 'error');
          return;
        }
        const cleanPhone = phone.replace(/\D/g, '');
        if (cleanPhone.length !== 10) {
          addToast('Invalid Mobile Number', 'Mobile number must be exactly 10 digits (e.g. 9876543210).', 'error');
          return;
        }
        if (password.length < 6) {
          addToast('Weak Password', 'Password must be at least 6 characters.', 'error');
          return;
        }
        setStep(2);
      } else if (step === 2) {
        if (!roleId.trim()) {
          addToast('ID Required', 'Please enter your Roll Number / Student ID.', 'error');
          return;
        }
        setStep(3);
      } else if (step === 3) {
        if (!emergencyName.trim()) {
          addToast('Required Field', 'Please enter emergency contact guardian name.', 'error');
          return;
        }
        const cleanEmergPhone = emergencyPhone.replace(/\D/g, '');
        if (cleanEmergPhone.length !== 10) {
          addToast('Invalid Emergency Phone', 'Emergency contact phone number must be exactly 10 digits (e.g. 9876543210).', 'error');
          return;
        }
        if (!acceptedTerms) {
          addToast('Consent Required', 'Please accept the Hostel Code of Conduct.', 'error');
          return;
        }
        completeRegistration();
      }
    } else {
      if (!fullName.trim()) {
        addToast('Required Field', 'Please enter your full legal name.', 'error');
        return;
      }
      if (!roleId.trim()) {
        addToast('ID Required', `Please enter your ${role === 'staff' ? 'Employee ID' : 'Admin Handle'}.`, 'error');
        return;
      }
      if (!email.includes('@')) {
        addToast('Invalid Email', 'Please enter a valid institution email address.', 'error');
        return;
      }
      const cleanPhone = phone.replace(/\D/g, '');
      if (cleanPhone.length !== 10) {
        addToast('Invalid Mobile Number', 'Official contact phone number must be exactly 10 digits (e.g. 9876543210).', 'error');
        return;
      }
      if (password.length < 6) {
        addToast('Weak Password', 'Password must be at least 6 characters.', 'error');
        return;
      }
      if (!acceptedTerms) {
        addToast('Consent Required', 'Please accept the Terms & Conduct policy.', 'error');
        return;
      }
      completeRegistration();
    }
  };

  const completeRegistration = () => {
    const newProfile: UserProfile = {
      id: `usr_${Math.random().toString(36).substr(2, 9)}`,
      fullName: fullName || (role === 'staff' ? 'Warden Officer' : 'Student Resident'),
      email: email,
      phone: phone || '9876543210',
      role: role,
      roleId: roleId || (role === 'student' ? '2026-REG-101' : 'STF-701'),
      hostelBlock: hostelBlock,
      roomNumber: isStudent ? (roomNumber || 'Room 101') : 'Warden Quarters 1',
      department: isStudent ? department : 'Hostel Management',
      yearOfStudy: isStudent ? yearOfStudy : undefined,
      emergencyContactName: emergencyName || undefined,
      emergencyContactPhone: emergencyPhone || undefined,
      joinedDate: 'Aug 2026'
    };

    // Auto-generate & download CSV file for student registration
    const csvHeaders = ['Full Name', 'Role', 'ID / Reg No', 'Email', 'Phone', 'Hostel Block', 'Room Number', 'Department', 'Year', 'Emergency Contact', 'Emergency Phone'];
    const csvRow = [
      `"${newProfile.fullName}"`,
      `"${newProfile.role.toUpperCase()}"`,
      `"${newProfile.roleId}"`,
      `"${newProfile.email}"`,
      `"${newProfile.phone}"`,
      `"${newProfile.hostelBlock}"`,
      `"${newProfile.roomNumber}"`,
      `"${newProfile.department || ''}"`,
      `"${newProfile.yearOfStudy || ''}"`,
      `"${newProfile.emergencyContactName || ''}"`,
      `"${newProfile.emergencyContactPhone || ''}"`
    ].join(',');
    
    const csvContent = [csvHeaders.join(','), csvRow].join('\n');
    downloadCSV(`student_${newProfile.roleId.replace(/[^a-zA-Z0-9]/g, '_')}_details.csv`, csvContent);

    addToast(
      'Account Created & CSV Saved!',
      `Registration complete & CSV file generated for ${newProfile.fullName}!`,
      'success'
    );

    onRegisterSuccess(newProfile, password);
  };

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      {/* Show Wizard Step Progress Node ONLY for Students */}
      {isStudent && (
        <div className="wizard-progress-bar">
          <div className={`step-node ${step >= 1 ? (step > 1 ? 'completed' : 'active') : ''}`}>
            {step > 1 ? <CheckCircle2 size={18} /> : '1'}
          </div>
          <div className={`step-node ${step >= 2 ? (step > 2 ? 'completed' : 'active') : ''}`}>
            {step > 2 ? <CheckCircle2 size={18} /> : '2'}
          </div>
          <div className={`step-node ${step === 3 ? 'active' : ''}`}>
            3
          </div>
        </div>
      )}

      <div style={{ marginBottom: '1.5rem' }}>
        <h4 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
          {isStudent ? (
            step === 1 ? 'Account & Personal Details' : step === 2 ? 'Hostel & Room Allocation' : 'Security & Emergency Profile'
          ) : (
            role === 'staff' ? 'Warden / Staff Registration' : 'Administrator Onboarding'
          )}
        </h4>
        <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', marginTop: '0.2rem' }}>
          {isStudent ? (
            `Step ${step} of 3: ${step === 1 ? 'Personal credentials' : step === 2 ? 'Room assignment details' : 'Emergency verification'}`
          ) : (
            'Enter your staff credentials for quick campus account activation.'
          )}
        </p>
      </div>

      <form onSubmit={handleFormSubmit}>
        {/* STUDENT REGISTRATION - STEP 1 */}
        {isStudent && step === 1 && (
          <>
            <div className="form-group">
              <label className="form-label" htmlFor="reg-fullName">Full Name</label>
              <div className="input-wrapper">
                <User size={18} className="input-icon" />
                <input
                  id="reg-fullName"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Alex Rivera"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  autoFocus
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-email">Institution Email</label>
              <div className="input-wrapper">
                <Mail size={18} className="input-icon" />
                <input
                  id="reg-email"
                  type="email"
                  className="form-input"
                  placeholder="student@hostel.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Mobile Number with 10-digit constraint */}
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="form-label" htmlFor="reg-phone">Mobile Number (10 Digits)</label>
                <span style={{ fontSize: '0.75rem', color: phone.length === 10 ? '#10b981' : 'var(--color-text-dim)', fontWeight: 600 }}>
                  {phone.length}/10 digits
                </span>
              </div>
              <div className="input-wrapper">
                <Phone size={18} className="input-icon" />
                <input
                  id="reg-phone"
                  type="tel"
                  className="form-input"
                  placeholder="e.g. 9876543210"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => handlePhoneChange(e.target.value, setPhone)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-password">Account Password</label>
              <div className="input-wrapper">
                <Lock size={18} className="input-icon" />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Create password"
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

              {password.length > 0 && (
                <div className="password-strength-box">
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '0.4rem', fontWeight: 600 }}>
                    <span>Password Security</span>
                    <span style={{ textTransform: 'capitalize', color: metCount >= 4 ? '#10b981' : metCount >= 2 ? '#f59e0b' : '#ef4444' }}>
                      {strengthClass}
                    </span>
                  </div>
                  <div className="strength-meter-bar">
                    <div className={`strength-fill ${strengthClass}`}></div>
                  </div>
                  <div className="req-checklist">
                    <span className={`req-item ${passReqs.minLength ? 'met' : ''}`}>
                      <CheckCircle2 size={12} /> Min 8 characters
                    </span>
                    <span className={`req-item ${passReqs.hasUppercase ? 'met' : ''}`}>
                      <CheckCircle2 size={12} /> Uppercase letter
                    </span>
                    <span className={`req-item ${passReqs.hasNumber ? 'met' : ''}`}>
                      <CheckCircle2 size={12} /> Number (0-9)
                    </span>
                    <span className={`req-item ${passReqs.hasSpecial ? 'met' : ''}`}>
                      <CheckCircle2 size={12} /> Special char (!@#)
                    </span>
                  </div>
                </div>
              )}
            </div>

            <button type="submit" className="btn-primary">
              <span>Continue to Hostel Info</span>
              <ArrowRight size={18} />
            </button>
          </>
        )}

        {/* STUDENT REGISTRATION - STEP 2 */}
        {isStudent && step === 2 && (
          <>
            <div className="form-group">
              <label className="form-label" htmlFor="reg-roleId">Roll Number / Student ID</label>
              <div className="input-wrapper">
                <UserCheck size={18} className="input-icon" />
                <input
                  id="reg-roleId"
                  type="text"
                  className="form-input"
                  placeholder="e.g. 2026-CS-104"
                  value={roleId}
                  onChange={(e) => setRoleId(e.target.value)}
                  autoFocus
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-hostelBlock">Hostel Block</label>
              <div className="input-wrapper">
                <Building size={18} className="input-icon" />
                <select
                  id="reg-hostelBlock"
                  className="form-select"
                  value={hostelBlock}
                  onChange={(e) => setHostelBlock(e.target.value)}
                >
                  <option value="Krishna">Krishna</option>
                  <option value="New Krishna">New Krishna</option>
                  <option value="Noyyal">Noyyal</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-roomNumber">Assigned Room Number</label>
              <div className="input-wrapper">
                <DoorClosed size={18} className="input-icon" />
                <input
                  id="reg-roomNumber"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Room 204-B"
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-department">Department</label>
                <select
                  id="reg-department"
                  className="form-select"
                  style={{ paddingLeft: '0.85rem' }}
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                >
                  <option value="Computer Science">Computer Science</option>
                  <option value="Electronics Eng">Electronics Eng</option>
                  <option value="Mechanical Eng">Mechanical Eng</option>
                  <option value="Business Admin">Business Admin</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-year">Academic Year</label>
                <select
                  id="reg-year"
                  className="form-select"
                  style={{ paddingLeft: '0.85rem' }}
                  value={yearOfStudy}
                  onChange={(e) => setYearOfStudy(e.target.value)}
                >
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                </select>
              </div>
            </div>

            <div className="form-actions-row">
              <button type="button" className="btn-secondary" onClick={() => setStep(1)}>
                <ArrowLeft size={16} /> Back
              </button>
              <button type="submit" className="btn-primary" style={{ flex: 1 }}>
                <span>Continue to Step 3</span>
                <ArrowRight size={18} />
              </button>
            </div>
          </>
        )}

        {/* STUDENT REGISTRATION - STEP 3 */}
        {isStudent && step === 3 && (
          <>
            <div className="form-group">
              <label className="form-label" htmlFor="reg-emergName">Emergency Contact Name</label>
              <div className="input-wrapper">
                <User size={18} className="input-icon" />
                <input
                  id="reg-emergName"
                  type="text"
                  className="form-input"
                  placeholder="Guardian / Parent Name"
                  value={emergencyName}
                  onChange={(e) => setEmergencyName(e.target.value)}
                  autoFocus
                  required
                />
              </div>
            </div>

            {/* Emergency Phone with 10-digit constraint */}
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="form-label" htmlFor="reg-emergPhone">Emergency Phone (10 Digits)</label>
                <span style={{ fontSize: '0.75rem', color: emergencyPhone.length === 10 ? '#10b981' : 'var(--color-text-dim)', fontWeight: 600 }}>
                  {emergencyPhone.length}/10 digits
                </span>
              </div>
              <div className="input-wrapper">
                <Phone size={18} className="input-icon" />
                <input
                  id="reg-emergPhone"
                  type="tel"
                  className="form-input"
                  placeholder="e.g. 9876543210"
                  maxLength={10}
                  value={emergencyPhone}
                  onChange={(e) => handlePhoneChange(e.target.value, setEmergencyPhone)}
                  required
                />
              </div>
            </div>

            <div
              style={{
                margin: '1.4rem 0',
                padding: '1rem',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--color-bg-card)',
                border: '1px solid var(--color-border-glass)',
                fontSize: '0.82rem'
              }}
            >
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', cursor: 'pointer', color: 'var(--color-text-muted)' }}>
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  style={{ marginTop: '0.2rem', accentColor: 'var(--color-primary)', width: 16, height: 16, borderRadius: 4 }}
                />
                <span>
                  I agree to abide by the <strong>Hostel Code of Conduct</strong> and campus residence policy.
                </span>
              </label>
            </div>

            <div className="form-actions-row">
              <button type="button" className="btn-secondary" onClick={() => setStep(2)}>
                <ArrowLeft size={16} /> Back
              </button>
              <button type="submit" className="btn-primary" style={{ flex: 1 }}>
                <span>Create Resident Account</span>
                <ArrowRight size={18} />
              </button>
            </div>
          </>
        )}

        {/* WARDEN / STAFF / ADMIN SINGLE-STEP REGISTRATION */}
        {!isStudent && (
          <>
            <div className="form-group">
              <label className="form-label" htmlFor="staff-fullName">Full Name</label>
              <div className="input-wrapper">
                <User size={18} className="input-icon" />
                <input
                  id="staff-fullName"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Dr. Robert Vance"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  autoFocus
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="staff-roleId">
                {role === 'staff' ? 'Staff Employee ID' : 'Admin Handle / ID'}
              </label>
              <div className="input-wrapper">
                <UserCheck size={18} className="input-icon" />
                <input
                  id="staff-roleId"
                  type="text"
                  className="form-input"
                  placeholder={role === 'staff' ? 'e.g. STF-8842' : 'e.g. ADM-001'}
                  value={roleId}
                  onChange={(e) => setRoleId(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="staff-email">Official Institution Email</label>
              <div className="input-wrapper">
                <Mail size={18} className="input-icon" />
                <input
                  id="staff-email"
                  type="email"
                  className="form-input"
                  placeholder="warden@hostel.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            {role === 'staff' && (
              <div className="form-group">
                <label className="form-label" htmlFor="staff-assignedBlock">Assigned Hostel Block</label>
                <div className="input-wrapper">
                  <Building size={18} className="input-icon" />
                  <select
                    id="staff-assignedBlock"
                    className="form-select"
                    value={hostelBlock}
                    onChange={(e) => setHostelBlock(e.target.value)}
                  >
                    <option value="Krishna">Krishna</option>
                    <option value="New Krishna">New Krishna</option>
                    <option value="Noyyal">Noyyal</option>
                    <option value="All Blocks Admin">All Hostel Blocks (Chief Warden)</option>
                  </select>
                </div>
              </div>
            )}

            {/* Official Contact Phone for Staff/Admin with 10-digit constraint */}
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="form-label" htmlFor="staff-phone">Official Contact Phone (10 Digits)</label>
                <span style={{ fontSize: '0.75rem', color: phone.length === 10 ? '#10b981' : 'var(--color-text-dim)', fontWeight: 600 }}>
                  {phone.length}/10 digits
                </span>
              </div>
              <div className="input-wrapper">
                <Phone size={18} className="input-icon" />
                <input
                  id="staff-phone"
                  type="tel"
                  className="form-input"
                  placeholder="e.g. 9876543210"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => handlePhoneChange(e.target.value, setPhone)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="staff-password">Account Password</label>
              <div className="input-wrapper">
                <Lock size={18} className="input-icon" />
                <input
                  id="staff-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Create password"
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

              {password.length > 0 && (
                <div className="password-strength-box">
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '0.3rem', fontWeight: 600 }}>
                    <span>Password Security</span>
                    <span style={{ textTransform: 'capitalize', color: metCount >= 4 ? '#10b981' : metCount >= 2 ? '#f59e0b' : '#ef4444' }}>
                      {strengthClass}
                    </span>
                  </div>
                  <div className="strength-meter-bar">
                    <div className={`strength-fill ${strengthClass}`}></div>
                  </div>
                </div>
              )}
            </div>

            <div
              style={{
                margin: '1.4rem 0',
                padding: '1rem',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--color-bg-card)',
                border: '1px solid var(--color-border-glass)',
                fontSize: '0.82rem'
              }}
            >
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', cursor: 'pointer', color: 'var(--color-text-muted)' }}>
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  style={{ marginTop: '0.2rem', accentColor: 'var(--color-primary)', width: 16, height: 16, borderRadius: 4 }}
                />
                <span>
                  I confirm my official appointment as <strong>{role === 'staff' ? 'Hostel Warden' : 'System Administrator'}</strong> and agree to terms.
                </span>
              </label>
            </div>

            <button type="submit" className="btn-primary">
              <span>{role === 'staff' ? 'Activate Warden Account' : 'Create Admin Account'}</span>
              <ArrowRight size={18} />
            </button>
          </>
        )}
      </form>
    </div>
  );
};
