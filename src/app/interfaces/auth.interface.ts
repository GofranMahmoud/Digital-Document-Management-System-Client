

export interface AuthResponse {
  token: string;
  email: string;
  displayName: string;
  userId: number;
  roleName?: string | null;
  expiresAt: string;
  mustChangePassword?: boolean; 
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  displayName: string;
  roleId?: number | null;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword?: string; 
}