import { EmployeeStatus } from "./employeestatus.interface";

export enum UserRole {
  HR = 'HR',
  Employee = 'Employee',
  Admin = 'Admin'
}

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
  hireDate: string; 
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

export interface CreateUser {
  firstName: string; 
  secondName: string; 
  thirdName: string; 
  lastName: string; 
  email: string;
  password: string;
  phoneNumber: string; 
  displayName: string;
  hireDate: string; 
  departmentId?: number | null;
  roleId?: number | null;
  status?: EmployeeStatus; 
  createdBy?: number | null;
}

export interface UpdateUser {
  firstName: string; 
  secondName: string; 
  thirdName: string; 
  lastName: string; 
  email: string;
  password?: string | null;
  phoneNumber: string; 
  displayName: string;
  hireDate: string; 
  isActive: boolean;
  departmentId?: number | null;
  roleId?: number | null;
  status: EmployeeStatus;
  updatedBy?: number | null;
}
