import { EmployeeStatus } from "./employeestatus.interface";

export enum UserRole {
  HR = 'HR',
  Employee = 'Employee',
  Admin = 'Admin'
}

// Updated User interface - now includes all employee fields
export interface User {
  id: number;
  firstName: string;
  secondName: string;
  thirdName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  phoneNumberConfirmed: boolean;
  emailConfirmed: boolean;
  displayName: string;
  hireDate: string; // DateOnly format (YYYY-MM-DD)
  isActive: boolean;
  departmentId?: number | null;
  departmentName?: string | null;
  roleId?: number | null;
  roleName?: string | null;
  status: EmployeeStatus;
  createdAt?: string | null;
  updatedAt?: string | null;
  lastLoginAt?: string | null;
}

// Updated CreateUser interface - includes all required employee fields
export interface CreateUser {
  firstName: string; // Required
  secondName: string; // Required
  thirdName: string; // Required
  lastName: string; // Required
  email: string;
  password: string;
  phoneNumber: string; // Required
  displayName: string;
  hireDate: string; // Required - DateOnly format (YYYY-MM-DD)
  departmentId?: number | null;
  roleId?: number | null;
  status?: EmployeeStatus; // Defaults to Onboarding
  createdBy?: number | null;
}

// Updated UpdateUser interface - includes all required employee fields
export interface UpdateUser {
  firstName: string; // Required
  secondName: string; // Required
  thirdName: string; // Required
  lastName: string; // Required
  email: string;
  password?: string | null;
  phoneNumber: string; // Required
  displayName: string;
  hireDate: string; // Required - DateOnly format (YYYY-MM-DD)
  isActive: boolean;
  departmentId?: number | null;
  roleId?: number | null;
  status: EmployeeStatus; // Required
  updatedBy?: number | null;
}
