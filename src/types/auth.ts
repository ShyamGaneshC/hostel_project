export type UserRole = 'student' | 'staff' | 'admin';

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  roleId: string; // Roll No or Staff/Admin ID
  hostelBlock?: string;
  roomNumber?: string;
  department?: string;
  yearOfStudy?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  avatarUrl?: string;
  joinedDate: string;
}

export interface RegisteredAccount {
  roleId: string;
  password: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  hostelBlock?: string;
  roomNumber?: string;
}

export interface PasswordRequirements {
  minLength: boolean;
  hasUppercase: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
}

export type AuthMode = 'login' | 'register';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message: string;
}

export interface HostelBlockInfo {
  id: string;
  name: string;
  gender: 'Boys' | 'Girls' | 'Co-ed';
  totalRooms: number;
  availableRooms: number;
  wardenName: string;
}
